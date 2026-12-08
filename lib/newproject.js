// Sorts files dropped into the New project window into songs, and guesses the project's name and artist.
// Each file gets a role:  demo  = the song's Demo (the before)
//                         mix   = a mix you're delivering (v1, v2…)
//                         files = the client's files (stems, sessions, zips), kept in Dropbox like a Portal send
import { parseMixName } from '@/lib/filename';
import { isAudio, fileKind, titleSource, pickListenFile } from '@/lib/detect';

const norm = (s) => String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '');
const key = () => Math.random().toString(36).slice(2);
const STEMMY = ['Stem', 'Lead vocal', 'Vocal', 'Background vocal'];
const relPath = (f) => f.webkitRelativePath || f.name;

/** A song title from a folder or file name ("He Is Holy STEMS 140bpm" -> "He Is Holy"). */
export function songTitle(name, opts = {}) {
  const src = titleSource(name);
  if (!src) return ''; // nothing but "Stems", "Demo", "Mix 2"…
  return parseMixName(`${src}.wav`, opts).title || src;
}

/** The role a lone audio file gets: a version in the name ("Mix 2", "v3") makes it a mix, otherwise it's the demo. */
function looseRole(file, opts) {
  const p = parseMixName(file.name, opts);
  if (p.label) return 'mix';
  if (/\b(final|master(ed)?|mixed)\b/i.test(file.name)) return 'mix';
  return 'demo';
}

/** One file entry. */
const entry = (file, role) => ({ k: key(), file, role, kind: fileKind(relPath(file)) });

/** Song folder: everything is the client's files; the rough mix (or the lone MP3 next to WAVs) is also the demo. */
function folderSong(title, files) {
  const items = files.map((f) => entry(f, 'files'));
  const audio = files.filter((f) => isAudio(f.name));
  const lonelyMp3 = audio.length > 1 && audio.filter((f) => /\.(mp3|m4a|aac)$/i.test(f.name));
  const demo = audio.find((f) => fileKind(relPath(f)) === 'Rough mix')
    || (lonelyMp3 && lonelyMp3.length === 1 ? lonelyMp3[0] : null)
    || (audio.length === 1 ? audio[0] : null)
    || (audio.length > 1 && STEMMY.every((k) => !audio.some((f) => fileKind(relPath(f)) === k)) ? pickListenFile(audio) : null);
  if (demo) items.find((i) => i.file === demo).role = 'demo';
  return { k: key(), title, items };
}

/**
 * Turns a drop ({ files, folders } from filesFromDrop, or a plain file list) into
 * { title, artist, songs: [{ k, title, items: [{ k, file, role, kind }] }] }, merging into songs already there.
 */
export function sortDrop(drop, { knownArtists = [], artist = '', songs: have = [] } = {}) {
  let { files = [], folders = [] } = Array.isArray(drop) ? { files: drop } : drop;
  const opts = { artist, knownArtists };
  let songs = have.map((s) => ({ ...s, items: [...s.items] }));
  let title = '', foundArtist = artist;
  const find = (t) => songs.find((s) => norm(s.title) === norm(t));
  const add = (t, items) => {
    const hit = find(t);
    if (hit) { const seen = new Set(hit.items.map((i) => `${i.file.name}:${i.file.size}`)); hit.items.push(...items.filter((i) => !seen.has(`${i.file.name}:${i.file.size}`))); return hit; }
    const s = { k: key(), title: t, items }; songs.push(s); return s;
  };

  // one folder that holds a folder per song (an album or EP): the folder names the project, each inside it is a song
  if (folders.length === 1 && !files.length) {
    const fo = folders[0];
    const subs = new Map();
    const loose = [];
    fo.files.forEach((f) => { const parts = relPath(f).split('/'); if (parts.length > 2) { const n = parts[1]; if (!subs.has(n)) subs.set(n, []); subs.get(n).push(f); } else loose.push(f); });
    if (subs.size >= 2 && loose.filter((f) => isAudio(f.name)).length <= 1) {
      title = folderName(fo.name, opts);
      foundArtist = foundArtist || folderArtist(fo.name, knownArtists);
      folders = [...subs].map(([name, list]) => ({ name, files: list }));
      files = loose; // a cover or notes at the top level go with the first song
    }
  }

  for (const fo of folders) {
    const t = songTitle(fo.name, { ...opts, artist: foundArtist });
    const made = folderSong(t, fo.files);
    const hit = find(t);
    if (hit) add(t, made.items); else songs.push({ ...made, title: t });
    foundArtist = foundArtist || folderArtist(fo.name, knownArtists);
  }

  // loose files: a pile of stems (Kick, Snare, Lead Vox…) is one song's files; otherwise each audio file names its song
  const audio = files.filter((f) => isAudio(f.name));
  const stemmy = audio.filter((f) => STEMMY.includes(fileKind(f.name)));
  if (audio.length >= 3 && stemmy.length >= audio.length * 0.6) {
    const t = songs.length === 1 ? songs[0].title : commonTitle(audio, opts) || (songs.length ? '' : 'Untitled');
    const made = folderSong(t, files);
    if (t && find(t)) add(t, made.items); else songs.push(made);
    files = [];
  }
  const other = [];
  for (const f of files) {
    if (!isAudio(f.name)) { other.push(f); continue; }
    const p = parseMixName(f.name, { ...opts, artist: foundArtist });
    if (!foundArtist && p.artist) foundArtist = p.artist;
    add(songTitle(f.name, { ...opts, artist: foundArtist }) || p.title || 'Untitled', [entry(f, looseRole(f, opts))]);
  }
  // zips, sessions, notes: the song they're named after, else the only (or first) song
  for (const f of other) {
    const t = songTitle(f.name, opts);
    const target = find(t) || songs[0];
    if (target) target.items.push(entry(f, 'files'));
    else add(t || 'Untitled', [entry(f, 'files')]);
  }

  songs.forEach(oneDemo);
  return { title, artist: foundArtist || '', songs };
}

/** Only one demo per song: extra demos become mixes (loose) or files (folders). */
export function oneDemo(s) {
  const demos = s.items.filter((i) => i.role === 'demo');
  const hasFiles = s.items.some((i) => i.role === 'files');
  demos.slice(1).forEach((i) => { i.role = hasFiles ? 'files' : 'mix'; });
}

/** "Artist - Project", "Project (Stems)" -> "Project" */
function folderName(name, opts) {
  const t = String(name || '').replace(/[_]+/g, ' ');
  const parts = t.split(/\s+[-–—|]\s+/);
  const pick = parts.length > 1 && opts.knownArtists.some((k) => norm(k) === norm(parts[0])) ? parts.slice(1).join(' - ') : parts.length > 1 ? parts.slice(1).join(' - ') : t;
  return (titleSource(pick) || pick).trim();
}
function folderArtist(name, knownArtists) {
  const parts = String(name || '').replace(/[_]+/g, ' ').split(/\s+[-–—|]\s+/);
  if (parts.length < 2) return '';
  return knownArtists.find((k) => norm(k) === norm(parts[0])) || parts[0].trim();
}
/** The words every file name starts with ("He Is Holy Kick", "He Is Holy Snare" -> "He Is Holy"). */
function commonTitle(files, opts) {
  const words = files.map((f) => f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_\-.]+/g, ' ').trim().split(/\s+/));
  const out = [];
  for (let i = 0; i < Math.min(...words.map((w) => w.length)); i++) {
    const w = words[0][i];
    if (words.every((x) => x[i].toLowerCase() === w.toLowerCase())) out.push(w); else break;
  }
  return out.length ? songTitle(out.join(' '), opts) : '';
}

/** Single, EP or Album from how many songs there are. */
export const typeFor = (n) => (n <= 1 ? 'Single' : n <= 6 ? 'EP' : 'Album');
