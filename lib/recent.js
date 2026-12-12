// "Recent" order for projects: the last time anything happened on one (a version, a note, an update) or you opened it.
const KEY = 'ctrl-room:opened';
const opened = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };

/** Remember you worked on a project just now (opening it counts). */
export function touchProject(id) {
  if (!id || typeof window === 'undefined') return;
  try { const m = opened(); m[id] = new Date().toISOString(); localStorage.setItem(KEY, JSON.stringify(m)); } catch {}
  try { window.dispatchEvent(new Event('ctrl-room:recent')); } catch {}
}

/** The latest moment of activity on a project (expects songs with versions/notes/updates created_at when available). */
export function recentAt(p) {
  let t = p.created_at || '';
  const bump = (x) => { if (x && x > t) t = x; };
  for (const s of p.songs || []) {
    for (const v of s.versions || []) bump(v.created_at);
    for (const n of s.notes || []) bump(n.created_at);
    for (const u of s.updates || []) bump(u.created_at);
  }
  bump(opened()[p.id]);
  return t;
}

export const byRecent = (list) => [...list].sort((a, b) => recentAt(b).localeCompare(recentAt(a)));
