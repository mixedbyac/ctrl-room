'use client';
import { isPlaylist } from '@/lib/playlist';
import { askChoice } from '@/lib/askchoice';
import { supabase, api } from '@/lib/supabase';
import { analyseFile } from '@/lib/audio';
import { nextLabel, todayISO } from '@/lib/format';
import { parseMixName, pickLabel } from '@/lib/filename';
import { readFileInfo } from '@/lib/fileinfo';
import { uploadWithProgress } from '@/lib/upload';
import { viewerIsEng } from '@/lib/hidden';
import { makePrivate } from '@/lib/hiddenclient';

/**
 * Uploads one mix file as a new version of a song.
 * The version label comes from the file name ("Mix 2" -> v2) when it's free, otherwise the next number.
 */
export async function deliverFile({ song, versions, file, project, text = true, onStatus = () => {}, onProgress = () => {} }) {
  const sb = supabase();
  const parsed = parseMixName(file.name, { artist: project?.artist, project: project?.title });

  // the same file is already on this song (same name, or same size)? ask before stacking a copy as a new version.
  // A version you deleted is gone from the list, so re-uploading it just goes in, no questions.
  const { data: have } = await sb.from('versions').select('id, label, file_name, file_size').eq('song_id', song.id);
  const twin = (have || []).find((v) => (v.file_name && v.file_name.toLowerCase() === file.name.toLowerCase()) || (v.file_size && v.file_size === file.size));
  if (twin) {
    onStatus('Waiting on you…');
    const pick = await askChoice({
      title: `This looks like ${song.title} ${twin.label}`,
      body: `“${file.name}” matches a file that's already there. Is it a new version of ${song.title}, or its own song?`,
      choices: [{ k: 'version', label: 'New version', primary: true }, { k: 'song', label: 'Its own song' }, { k: 'skip', label: 'Skip it' }],
    });
    if (pick === 'skip') return { skipped: true, label: 'skipped (already there)', song };
    if (pick === 'song') {
      const { data: sibs } = await sb.from('songs').select('position').eq('project_id', song.project_id);
      const { data: made, error } = await sb.from('songs').insert({ project_id: song.project_id, title: `${song.title} (2)`, position: (sibs || []).reduce((m, x) => Math.max(m, x.position), -1) + 1, seed: Math.floor(Math.random() * 1e9) }).select('*').single();
      if (error) throw new Error(error.message);
      return deliverFile({ song: { ...made, projects: song.projects }, versions: [], file, project, text, onStatus, onProgress });
    }
  }
  const label = pickLabel(parsed.label, versions, nextLabel);

  // upload and read the file at the same time (reading a long WAV for the waveform and loudness takes a few seconds)
  onStatus(`Uploading ${label}…`);
  const safe = file.name.replace(/[^\w.\- ]+/g, '_');
  const path = `${song.project_id}/${song.id}/${Date.now()}-${safe}`;
  const upP = uploadWithProgress({ path, file: file.type ? file : new File([file], file.name, { type: 'audio/wav' }), onProgress });
  const [up, stats, info] = await Promise.all([
    upP,
    analyseFile(file).catch(() => ({})),
    readFileInfo(file).catch(() => ({})),
  ]);
  const upErr = up?.error;
  onStatus('Saving…');
  if (upErr) {
    const mb = Math.round(file.size / 1e6);
    if (/size|large|maximum|413|payload/i.test(upErr.message || '') || /413/.test(String(upErr.statusCode || '')))
      throw new Error(`${file.name} is ${mb} MB, over your storage’s per-file limit. Raise it in Supabase › Storage › Settings (Global file size limit) and on the mixes bucket, or bounce a FLAC.`);
    throw new Error(`${file.name} didn’t upload: ${upErr.message}`);
  }

  const { bpm: dBpm, key: dKey, ...measured } = stats; // tempo and key belong to the song
  const row = { song_id: song.id, label, note: parsed.note || null, storage_path: path, ...measured };
  let { data: made, error: vErr } = await sb.from('versions').insert({ ...row, ...info }).select('id').single();
  if (vErr && /column/i.test(vErr.message)) ({ data: made, error: vErr } = await sb.from('versions').insert({ ...row, ...info, lufs: undefined }).select('id').single()); // loudness column not added yet
  if (vErr && /column/i.test(vErr.message)) { const { lufs, ...old } = row; ({ data: made, error: vErr } = await sb.from('versions').insert(old).select('id').single()); } // database not updated yet
  if (vErr) throw new Error(vErr.message);
  // the newest upload becomes the active version (top of the list, what plays first)
  if (made?.id) {
    await sb.from('songs').update({ active_version: made.id }).eq('id', song.id).then(() => {}, () => {});
    await sb.from('versions').update({ position: null }).eq('song_id', song.id).then(() => {}, () => {}); // fresh order: newest first
  }

  // listen first: an engineer's upload starts private — clients don't see it, and the "ready to listen" update/text
  // (and the move back to review) wait until you tap Make live
  const body = `${label}${parsed.note ? ` (${parsed.note})` : ''} is ready to listen.`;
  const pl = isPlaylist(project) || isPlaylist(song.projects);
  const priv = !!(made?.id && viewerIsEng() && song.project_id) && !pl; // a playlist is already just yours
  if (priv) await makePrivate(song.project_id, made.id, { body, text, song: song.id, reset: true }).catch(() => {});

  const today = todayISO();
  await sb.from('songs').update({
    ...(!song.bpm && dBpm ? { bpm: dBpm } : {}), ...(!song.musical_key && dKey ? { musical_key: dKey } : {}),
    ...(priv || pl ? {} : { status: 'review', eta: null, approved_version: null, approved_at: null }),
    mixing_at: song.mixing_at || today, downloaded_at: song.downloaded_at || today, received_at: song.received_at || today,
  }).eq('id', song.id);

  if (priv || pl) {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('ctrl-room:versions', { detail: { songId: song.id, activeId: made?.id || null } }));
    return { label, texted: false, parsed, info, id: made?.id || null, private: priv };
  }
  let texted = false;
  if (text) { try { texted = (await api('/api/sms', { songId: song.id, body })).sent; } catch {} }
  await sb.from('updates').insert({ song_id: song.id, body, texted });
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('ctrl-room:versions', { detail: { songId: song.id, activeId: made?.id || null } }));
  return { label, texted, parsed, info, id: made?.id || null };
}
