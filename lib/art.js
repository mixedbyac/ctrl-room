'use client';
import { artPixels } from '@/lib/artcore';
// Generated blurred-gradient cover art, the same look as the prototype.
const cache = new Map();

// drawn from lib/artcore.js, the same pixels the server draws for link previews
export function makeArt(seed, size = 480) {
  const key = `${seed}:${size}`;
  if (cache.has(key)) return cache.get(key);
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const px = artPixels(seed, size), im = g.createImageData(size, size), d = im.data;
  for (let i = 0, j = 0; i < px.length; i += 3, j += 4) { d[j] = px[i]; d[j + 1] = px[i + 1]; d[j + 2] = px[i + 2]; d[j + 3] = 255; }
  g.putImageData(im, 0, 0);
  const url = c.toDataURL('image/jpeg', 0.88);
  cache.set(key, url);
  return url;
}

export const hashStr = (s) => {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
};

/**
 * The one rule for artwork, used everywhere (lists, song page, mini player, Now Playing, share links):
 * a song uses its project's cover unless it was given its own (an uploaded image, or "gen:<seed>" from Shuffle).
 */
export function artOf(song, project) {
  const own = song?.cover_path;
  if (own && String(own).startsWith('gen:')) return { seed: Number(String(own).slice(4)) || song.seed, path: null };
  if (own) return { seed: song.seed, path: own };
  if (project) return { seed: project.seed ?? song?.seed, path: project.cover_path || null };
  return { seed: song?.seed, path: null };
}
export const hasOwnArt = (song) => !!song?.cover_path;
