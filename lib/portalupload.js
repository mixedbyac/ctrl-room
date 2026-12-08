'use client';
// Sends files into a Portal send's Dropbox folders (used by the Portal and by the engineer's New project window).
import { api } from '@/lib/supabase';

export const DIRECT_MAX = 150 * 1024 * 1024; // bigger files go up in pieces

export function putFile(link, file, onProgress) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('POST', link);
    x.setRequestHeader('Content-Type', 'application/octet-stream');
    x.upload.onprogress = (e) => onProgress(e.loaded);
    x.onload = () => (x.status >= 200 && x.status < 300 ? resolve() : reject(new Error(`Upload of ${file.name} failed (${x.status}).`)));
    x.onerror = () => reject(new Error(`Upload of ${file.name} failed. Check your connection and try again.`));
    x.send(file);
  });
}

const PIECE = 4 * 1024 * 1024;
/** Files over 150 MB: send 4 MB pieces (retrying each a few times) that Dropbox joins back into one file. */
export async function putChunked(meta, file, onProgress) {
  const send = async (step, blob, extra = {}) => {
    for (let attempt = 0; ; attempt++) {
      try {
        const r = await fetch('/api/portal/chunk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream', 'x-upload-id': meta.uploadId, 'x-song-id': meta.songId, 'x-name': encodeURIComponent(meta.name), 'x-size': String(file.size), 'x-step': step, ...extra },
          body: blob,
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw Object.assign(new Error(j.error || `Upload of ${file.name} failed (${r.status}).`), { fatal: r.status < 500 && r.status !== 429 });
        return j;
      } catch (e) {
        if (e.fatal || attempt >= 3) throw e;
        await new Promise((res) => setTimeout(res, 1000 * (attempt + 1)));
      }
    }
  };
  const first = file.slice(0, PIECE);
  const { session } = await send('start', first);
  let offset = first.size;
  onProgress(offset);
  while (offset < file.size) {
    const piece = file.slice(offset, offset + PIECE);
    const last = offset + piece.size >= file.size;
    await send(last ? 'finish' : 'append', piece, { 'x-session': session, 'x-offset': String(offset) });
    offset += piece.size;
    onProgress(offset);
  }
  if (first.size >= file.size) await send('finish', new Blob([]), { 'x-session': session, 'x-offset': String(offset) });
}

/** Sends one file to a song's folder in a Portal send: a one-time link for small files, pieces for big ones. */
export async function sendOneFile({ uploadId, songId, file, onProgress = () => {} }) {
  const rel = file.webkitRelativePath || file.name;
  if (file.size > DIRECT_MAX) return putChunked({ uploadId, songId, name: rel }, file, onProgress);
  // Dropbox sometimes says “too many at once” (429/503): wait a moment and try again with a fresh link
  for (let attempt = 0; ; attempt++) {
    try { const { link } = await api('/api/portal/link', { uploadId, songId, name: rel, size: file.size }); return await putFile(link, file, onProgress); }
    catch (e) { if (attempt >= 3 || !/\((429|503|500)\)|connection/i.test(e.message)) throw e; await new Promise((res) => setTimeout(res, 1500 * (attempt + 1))); }
  }
}
