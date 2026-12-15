import { admin, userFrom, isEngineer, canSee, json, fail, verifyDownload } from '@/lib/server';
import { ensureMp3, isWav } from '@/lib/mp3';
import { isPrivate } from '@/lib/hidden';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const safe = (s) => String(s || 'Untitled').replace(/[\\/:*?"<>|]+/g, '-').trim();

// MP3 (256 kbps) copies of approved WAV mixes.
// GET  ?k=<ticket>            → (from the finals email) makes the MP3 if needed, then sends you to the download
// POST { versionId }          → signed in: { url, name } to download it (engineer: any WAV; team: the approved mix, if downloads are on)
// POST { songId, warm: true } → right after an approval: makes the approved mix's MP3 ahead of time
export async function GET(req) {
  const u = new URL(req.url);
  const id = verifyDownload(u.searchParams.get('k'));
  if (!id?.startsWith('mp3-')) return new Response('This link has expired. Open the song in CTRL ROOM to download it again.', { status: 410 });
  const db = admin();
  const { data: v } = await db.from('versions').select('*').eq('id', id.slice(4)).maybeSingle();
  if (!v) return new Response('That file isn’t here anymore.', { status: 404 });
  const { data: s } = await db.from('songs').select('title').eq('id', v.song_id).maybeSingle();
  try {
    const path = await ensureMp3(db, v);
    const { data } = await db.storage.from('mixes').createSignedUrl(path, 3600, { download: `${safe(s?.title || v.label)}.mp3` });
    return Response.redirect(data.signedUrl, 302);
  } catch (e) { return new Response(e.message || 'Couldn’t make the MP3.', { status: 500 }); }
}

export async function POST(req) {
  const user = await userFrom(req);
  if (!user) return fail('Sign in first.', 401);
  const b = await req.json().catch(() => ({}));
  const db = admin();
  const eng = await isEngineer(user);
  let v, song;
  if (b.versionId) {
    ({ data: v } = await db.from('versions').select('*').eq('id', b.versionId).maybeSingle());
    if (v) ({ data: song } = await db.from('songs').select('*').eq('id', v.song_id).maybeSingle());
  } else if (b.songId) {
    ({ data: song } = await db.from('songs').select('*').eq('id', b.songId).maybeSingle());
    if (song?.approved_version) ({ data: v } = await db.from('versions').select('*').eq('id', song.approved_version).maybeSingle());
  }
  if (!v || !song) return fail('Couldn’t find that mix.', 404);
  if (!eng) {
    if (!(await canSee(user, song.project_id))) return fail('You can’t see this project.', 403);
    const { data: proj } = await db.from('projects').select('settings').eq('id', song.project_id).maybeSingle();
    if (isPrivate(proj, v)) return fail('This mix isn’t out yet.', 403);
    if (song.status !== 'approved' || song.approved_version !== v.id) return fail('The MP3 comes once this mix is approved.', 403);
    if (!b.warm) {
      const { data: p } = await db.from('projects').select('allow_download').eq('id', song.project_id).maybeSingle();
      if (!p?.allow_download) return fail('Downloads aren’t on for this project yet.', 403);
    }
  }
  if (!isWav(v)) return fail('MP3s are made from WAV mixes.', 400);
  try {
    const path = await ensureMp3(db, v);
    if (b.warm) return json({ ok: true });
    const name = `${safe(song.title)}.mp3`;
    const { data } = await db.storage.from('mixes').createSignedUrl(path, 900, { download: name });
    return json({ url: data.signedUrl, name });
  } catch (e) { return fail(e.message || 'Couldn’t make the MP3.', 500); }
}
