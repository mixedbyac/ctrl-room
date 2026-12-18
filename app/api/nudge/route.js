import { admin, engineerFrom, json, fail } from '@/lib/server';
import { nudgeNow } from '@/lib/nudges';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Engineer only: send the "waiting on your notes" reminder now. body: { projectId, songId? }
export async function POST(req) {
  const eng = await engineerFrom(req);
  if (!eng) return fail('Only the engineer can send reminders.', 403);
  const b = await req.json().catch(() => ({}));
  if (!b.projectId) return fail('Which project?', 400);
  try { return json(await nudgeNow(admin(), { projectId: b.projectId, songId: b.songId || null })); }
  catch (e) { return fail(e.message || 'Couldn’t send the reminder.', 500); }
}
