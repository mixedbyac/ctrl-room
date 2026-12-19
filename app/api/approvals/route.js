import { admin, userFrom, isEngineer, canSee, json, fail } from '@/lib/server';
import { readApprovals, saveApprovals, teamOf, shape } from '@/lib/approvals';
import { isDemo } from '@/lib/format';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const nameOf = (u) => String(u?.user_metadata?.name || u?.user_metadata?.full_name || '').trim() || String(u?.email || '').split('@')[0];

async function load(db, songId) {
  const { data: song } = await db.from('songs').select('id, title, status, approved_version, project_id').eq('id', songId).maybeSingle();
  if (!song) return {};
  const { data: project } = await db.from('projects').select('id, artist, client_email').eq('id', song.project_id).maybeSingle();
  return { song, project };
}

// GET ?song=<id>&v=<versionId>  → { versionId, by:[{email,name,at}], team, need, have, mine, approved }
export async function GET(req) {
  const u = new URL(req.url), songId = u.searchParams.get('song'), vId = u.searchParams.get('v');
  const user = await userFrom(req);
  if (!user) return fail('Sign in first.', 401);
  const db = admin();
  const { song, project } = await load(db, songId);
  if (!song) return fail('Not found.', 404);
  if (!(await canSee(user, song.project_id))) return fail('Not allowed.', 403);
  const st = shape(await readApprovals(song.id), vId, await teamOf(db, project));
  const me = String(user.email || '').toLowerCase();
  return json({ ...st, mine: st.by.some((x) => x.email === me), approved: song.status === 'approved' && song.approved_version === vId });
}

// POST { songId, versionId, action: 'approve' | 'unapprove' | 'remove', email? }
//   approve / unapprove: your own approval.  remove: the engineer takes someone's off.
export async function POST(req) {
  const user = await userFrom(req);
  if (!user) return fail('Sign in to approve.', 401);
  const b = await req.json().catch(() => ({}));
  const db = admin();
  const { song, project } = await load(db, b.songId);
  if (!song) return fail('Not found.', 404);
  if (!(await canSee(user, song.project_id))) return fail('Only the artist’s team can approve. Sign in with the email your engineer has for you.', 403);
  const eng = await isEngineer(user);
  const { data: v } = await db.from('versions').select('id, label, file_name, storage_path').eq('id', b.versionId).eq('song_id', song.id).maybeSingle();
  if (!v || isDemo(v)) return fail('That version can’t be approved.', 400);
  const me = String(user.email || '').toLowerCase();
  const team = await teamOf(db, project);
  let st = await readApprovals(song.id);
  if (st.v !== v.id) st = { v: v.id, by: {} }; // a new version starts fresh
  const finalNow = song.status === 'approved' && song.approved_version === v.id;

  if (b.action === 'approve') {
    if (eng) return fail('Use Approve on your side to mark it final.', 400);
    st.by[me] = { name: nameOf(user), at: new Date().toISOString() };
    await saveApprovals(song.id, st);
    const s = shape(st, v.id, team);
    if (s.have >= s.need && !finalNow) {
      await db.from('songs').update({ status: 'approved', approved_version: v.id, approved_at: new Date().toISOString(), eta: null }).eq('id', song.id);
      await db.from('updates').insert({ song_id: song.id, from_client: true, body: s.need > 1 ? `Approved ${v.label}. Everyone on the team signed off.` : `Approved ${v.label}.` });
    } else if (!finalNow) {
      await db.from('updates').insert({ song_id: song.id, from_client: true, body: `${nameOf(user)} approved ${v.label} (${s.have} of ${s.need}).` });
    }
    return json({ ...s, mine: true, approved: s.have >= s.need || finalNow, final: s.have >= s.need && !finalNow });
  }

  if (b.action === 'unapprove' || b.action === 'remove') {
    const who = b.action === 'remove' ? String(b.email || '').toLowerCase() : me;
    if (b.action === 'remove' && !eng) return fail('Only the engineer can remove someone’s approval.', 403);
    const name = st.by[who]?.name || who.split('@')[0];
    delete st.by[who];
    await saveApprovals(song.id, st);
    if (finalNow) await db.from('songs').update({ status: 'review', approved_version: null, approved_at: null }).eq('id', song.id);
    await db.from('updates').insert({ song_id: song.id, from_client: b.action !== 'remove', body: b.action === 'remove' ? `Removed ${name}’s approval of ${v.label}.` : `${name} took back their approval of ${v.label}.` });
    const s = shape(st, v.id, team);
    return json({ ...s, mine: s.by.some((x) => x.email === me), approved: false });
  }
  return fail('Unknown action.', 400);
}
