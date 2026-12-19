import { limit } from '@/lib/ratelimit';
import { realSongId } from '@/lib/portalref';
import { admin, json, fail, sendText, dropboxFolder, userFrom, isEngineer } from '@/lib/server';
import { portalReceipt, alertEngineers } from '@/lib/invite';
import { sendTitle } from '@/lib/heldsend';

export const runtime = 'nodejs';

const fmtBytes = (b) => (b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? Math.round(b / 1e6) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB');

// Called when the browser finishes sending files: updates each song's progress.
export async function POST(req) {
  const slow = limit(req, 'portal-done', 60, 600000); if (slow) return slow;
  const b = await req.json().catch(() => null);
  if (!b?.uploadId || !Array.isArray(b.results)) return fail('Missing results.');
  const db = admin();
  const { data: up } = await db.from('uploads').select('*').eq('id', b.uploadId).single();
  if (!up) return fail('Unknown send.', 404);
  const p = { title: await sendTitle(db, up) };
  // the engineer's own files (New project window): already on their computer, so no emails and nothing new in the inbox
  const self = !!b.selfSend && await (async () => { const u = await userFrom(req); return !!u && (await isEngineer(u)); })();
  const today = new Date().toISOString().slice(0, 10);

  const songs = await Promise.all((up.songs || []).map(async (s) => {
    const r = b.results.find((x) => x.songId === s.songId) || {};
    return { ...s, files: Number(r.files) || 0, bytes: Number(r.bytes) || 0, folder: await dropboxFolder(up.artist, p?.title, s.folderSong || s.title, up.created_at).then((f) => (s.sub ? `${f}/${s.sub}` : f)).catch(() => s.folder || null) };
  }));
  await db.from('uploads').update({ songs }).eq('id', up.id).then(() => {}, () => {});

  const total = songs.reduce((n, s) => n + (s.files || 0), 0);
  for (const s of songs) try {
    if (s.held) continue; // waits in the Portal inbox until the engineer adds it
    if (s.refOf) { // a reference for one of the songs: note it on that song (it isn't a song of its own)
      if (s.files) await db.from('updates').insert({ song_id: realSongId(s.songId), from_client: !self, body: `Sent a reference (${s.files} file${s.files > 1 ? 's' : ''}, ${fmtBytes(s.bytes)}): “${s.title}”.` });
      continue;
    }
    if (s.files) {
      const { data: song } = await db.from('songs').select('received_at').eq('id', s.songId).single();
      await db.from('songs').update({ received_at: song?.received_at || today, files_summary: `${s.files} files · ${fmtBytes(s.bytes)}` }).eq('id', s.songId);
      if (self) await db.from('updates').insert({ song_id: s.songId, from_client: false, body: `Added ${s.files} file${s.files > 1 ? 's' : ''} (${fmtBytes(s.bytes)}).` });
      else await db.from('updates').insert({ song_id: s.songId, from_client: true, body: `Sent ${s.files} file${s.files > 1 ? 's' : ''} (${fmtBytes(s.bytes)}) through the Portal.${up.message ? ` “${up.message}”` : ''}` });
    } else if (!self) {
      await db.from('updates').insert({ song_id: s.songId, from_client: true, body: 'Added this song. Files coming soon.' });
    }
  } catch {} // a timeline hiccup never stops the emails below

  if (self) {
    await db.from('uploads').update({ downloaded_at: new Date().toISOString(), archived: true }).eq('id', up.id).then(() => {}, () => {});
    for (const s of songs) if (s.files && !s.held && !s.refOf) await db.from('songs').update({ downloaded_at: today }).eq('id', s.songId).then(() => {}, () => {});
    return json({ ok: true, emailed: null });
  }
  // “your files were sent” email to whoever sent them (once per send), and a heads-up to the engineers
  const emailed = { receipt: null, alert: null };
  if (total && up.email && !b.noReceipt) {
    const bytes = songs.reduce((n, s) => n + (s.bytes || 0), 0);
    emailed.receipt = await portalReceipt(db, { up, project: p, songs, total, bytes }).catch((e) => ({ sent: false, reason: e.message }));
  }
  if (total) emailed.alert = await alertEngineers(db, { kind: 'uploads', subject: `New files from ${up.artist || up.name}`, text: `${up.name} (${up.artist}) sent ${total} file${total > 1 ? 's' : ''}${p?.title ? ` for ${p.title}` : ''}.${songs.some((s) => s.held) ? ' It’s waiting in your Portal inbox: add it to your projects when you’re ready.' : ''}`, link: '/portal/inbox', linkLabel: 'Open the Portal inbox' }).catch((e) => ({ sent: false, reason: e.message }));
  return json({ ok: true, emailed });
}
