'use client';
import { supabase, api } from '@/lib/supabase';
import { privateMap } from '@/lib/hidden';

// one change at a time per project, so parallel uploads don't overwrite each other's settings
const queues = {};
const serial = (pid, fn) => (queues[pid] = (queues[pid] || Promise.resolve()).then(fn, fn));

async function editPrivate(projectId, edit) {
  return serial(projectId, async () => {
    const sb = supabase();
    const { data: p, error } = await sb.from('projects').select('settings').eq('id', projectId).single();
    if (error) throw new Error(error.message);
    const settings = { ...(p?.settings || {}) };
    const map = { ...privateMap(p) };
    const out = edit(map);
    settings.private = map;
    const { error: e2 } = await sb.from('projects').update({ settings }).eq('id', projectId);
    if (e2) throw new Error(e2.message);
    return out;
  });
}

/** Keep a version private (only you can play it). info = { body, text } to send when it goes live. */
export const makePrivate = (projectId, versionId, info = {}) => editPrivate(projectId, (m) => { m[versionId] = { body: info.body || null, text: !!info.text, song: info.song || null, reset: !!info.reset }; });

/** Release a private version to clients: then post its "ready to listen" update (and text, if asked). */
export async function makeLive(projectId, versionId) {
  const was = await editPrivate(projectId, (m) => { const w = m[versionId]; delete m[versionId]; return w; });
  if (!was?.song) return;
  const sb = supabase();
  if (was.reset) await sb.from('songs').update({ status: 'review', eta: null, approved_version: null, approved_at: null }).eq('id', was.song).then(() => {}, () => {});
  if (was.body) {
    let texted = false;
    if (was.text) { try { texted = (await api('/api/sms', { songId: was.song, body: was.body })).sent; } catch {} }
    await sb.from('updates').insert({ song_id: was.song, body: was.body, texted }).then(() => {}, () => {});
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('ctrl-room:versions', { detail: { songId: was.song } }));
}
