import { getConfig, setConfig } from '@/lib/server';
import { engineerEmails } from '@/lib/invite';
import { clientEmails } from '@/lib/nudges';

// Team approvals: when an artist has a team, each person approves for themselves, and the song is approved (final)
// once everyone on the team has. Anyone can take back their own; the engineer can remove anyone's.
// Kept per song in app_config  approvals:<songId> = { v: versionId, by: { email: { name, at } } }  (a new version starts fresh).

export async function readApprovals(songId) {
  try { return JSON.parse((await getConfig(`approvals:${songId}`)) || 'null') || { v: null, by: {} }; } catch { return { v: null, by: {} }; }
}
export const saveApprovals = (songId, st) => setConfig(`approvals:${songId}`, JSON.stringify(st));

/** Who approves for this project: the client and the artist's team (engineers aren't counted). */
export async function teamOf(db, project) {
  const engs = new Set(await engineerEmails(db));
  return clientEmails(db, project, engs);
}

/** The state for one song's current version: who has approved, who's on the team, how many it needs. */
export function shape(st, versionId, team) {
  const by = st.v === versionId ? st.by || {} : {};
  const all = [...new Set([...team, ...Object.keys(by)])]; // someone who approved but isn't on the list still counts
  return { versionId, by: Object.entries(by).map(([email, x]) => ({ email, name: x.name || email.split('@')[0], at: x.at })), team: all, need: Math.max(1, all.length), have: Object.keys(by).length };
}
