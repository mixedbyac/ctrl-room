import { admin, userFrom, canSee, isEngineer, json, fail } from '@/lib/server';
import { readWav, isWav } from '@/lib/mp3';
import { limit } from '@/lib/ratelimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

// The waveform for a version that doesn't have one yet (files that came in through the Portal, or where the browser
// couldn't measure it at upload). Made once from the WAV on the server, saved on the version, and returned.
// body: { versionId, t? }  (t = a share-link token, for listeners on a link)
export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  if (!b.versionId) return fail('Which version?', 400);
  const db = admin();
  const { data: v } = await db.from('versions').select('id, song_id, storage_path, file_name, file_format, peaks').eq('id', b.versionId).maybeSingle();
  if (!v) return fail('Not found.', 404);
  const { data: song } = await db.from('songs').select('id, project_id, share_token').eq('id', v.song_id).maybeSingle();
  if (!song) return fail('Not found.', 404);
  // who may ask: someone who can see the project, or a listener holding this song's (or its project's) share link
  let ok = false;
  if (b.t) {
    if (song.share_token === b.t) ok = true;
    else { const { data: p } = await db.from('projects').select('id').eq('id', song.project_id).eq('share_token', b.t).maybeSingle(); ok = !!p; }
  } else {
    const user = await userFrom(req);
    ok = !!user && ((await isEngineer(user)) || (await canSee(user, song.project_id)));
  }
  if (!ok) return fail('Not allowed.', 403);
  if (Array.isArray(v.peaks) && v.peaks.length) return json({ peaks: v.peaks });
  if (!isWav(v)) return json({ peaks: null });
  const slow = limit(req, `peaks:${v.id}`, 4, 600_000, 'v'); if (slow) return json({ peaks: null }); // at most a few tries per version every 10 minutes
  try {
    const { data: blob } = await db.storage.from('mixes').download(v.storage_path);
    const { data, rate } = readWav(new Uint8Array(await blob.arrayBuffer()));
    const peaks = rmsPeaks(data, 1000);
    const duration = data[0].length / rate;
    await db.from('versions').update({ peaks, ...(duration ? { duration } : {}) }).eq('id', v.id);
    return json({ peaks });
  } catch (e) { return json({ peaks: null, error: e.message }); }
}

// loudness (RMS) per slice, scaled to the loudest slice — the same shape the upload measures in the browser
function rmsPeaks([a, b = a], n) {
  const step = Math.max(1, Math.floor(a.length / n)), out = new Array(n).fill(0), cnt = new Array(n).fill(0);
  for (let i = 0; i < a.length; i++) { const j = Math.min(n - 1, Math.floor(i / step)); out[j] += (a[i] * a[i] + b[i] * b[i]) / 2; cnt[j]++; }
  for (let j = 0; j < n; j++) out[j] = cnt[j] ? Math.sqrt(out[j] / cnt[j]) : 0;
  const top = Math.max(1e-6, ...out);
  return out.map((x) => Math.round((x / top) * 1000) / 1000);
}
