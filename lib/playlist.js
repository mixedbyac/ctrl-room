// Playlists: a project you keep just for yourself — a plain list of songs, no mix workflow
// (no review status, demo tags, due dates, approvals, updates or texts), and no client or artist sees it.
// Stored on the project: settings.playlist = true.
export const isPlaylist = (p) => !!(p?.settings && p.settings.playlist);
