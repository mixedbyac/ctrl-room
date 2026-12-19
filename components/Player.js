'use client';
import { showFor } from '@/lib/hidden';
import ArtistName from '@/components/ArtistName';
import NoteComposer from '@/components/NoteComposer';
import { SongProgress, SongDetails } from '@/components/SongInfo';
import QualityBadge from '@/components/QualityBadge';
import ApproveButton from '@/components/ApproveButton';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { drawWave } from '@/lib/wavedraw';
import { onlyOne } from '@/lib/onlyone';
import { usePeaks } from '@/lib/peaksclient';
import { pingPush, pingDownload } from '@/lib/pushclient';
import { emailArtistOn, notifyArtist } from '@/lib/notifyartist';
import Cover, { CoverTint } from '@/components/Cover';
import { mmss, deviceName, orderVersions, latestMix, currentMix, stackOrder, shortDate } from '@/lib/format';
import { makeArt, artOf } from '@/lib/art';

/** Save one mix version to the computer/phone, named “Song v3.wav”. */
export async function downloadVersion(song, v) {
  const name = `${String(song.title || 'Untitled').replace(/[\\/:*?"<>|]+/g, '-').trim()}${(v.file_name || '').match(/\.[a-z0-9]{2,5}$/i)?.[0] || ''}`;
  const { data, error } = await supabase().storage.from('mixes').createSignedUrl(v.storage_path, 300, { download: name });
  if (error) return window.alert?.(error.message);
  const a = document.createElement('a'); a.href = data.signedUrl; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  pingDownload([v.id]);
}

/*
  One player for the whole app. It lives above the pages, so music keeps playing while you move around.
  Files play exactly as uploaded: a plain <audio> element at full volume, no processing.
*/
const Ctx = createContext(null);
export const usePlayer = () => useContext(Ctx);
const BINS = 100;

export function PlayerProvider({ eng, children }) {
  const audios = useRef({});           // versionId -> HTMLAudioElement
  const urls = useRef({});             // storage_path -> { url, exp }
  const [current, setCurrent] = useState(null); // { song, project, versions, versionId }
  const [queue, setQueue] = useState([]);       // song ids, in order
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [composeReq, setComposeReq] = useState(0); // bump to open Now Playing with the comment box up
  const wantCompose = useRef(false);
  const openComment = useCallback(() => { wantCompose.current = true; setExpanded(true); setComposeReq((n) => n + 1); }, []);
  // when a cover changes anywhere, the mini player and Now Playing change with it
  useEffect(() => {
    const on = (e) => {
      const { table, id, patch } = e.detail || {};
      setCurrent((c) => {
        if (!c) return c;
        let next = c;
        if (table === 'songs' && c.song?.id === id) next = { ...c, song: { ...c.song, ...patch } };
        if (table === 'projects' && c.project?.id === id) next = { ...c, project: { ...c.project, ...patch } };
        if (next !== c) curRef.current = next;
        return next;
      });
    };
    window.addEventListener('ctrl-room:cover', on);
    return () => window.removeEventListener('ctrl-room:cover', on);
  }, []);
  const curRef = useRef(null);
  curRef.current = current;

  const signed = useCallback(async (paths) => {
    const now = Date.now(), need = paths.filter((p) => !urls.current[p] || urls.current[p].exp < now + 60_000);
    if (need.length) {
      // short-lived play links: they only work for people on the project, and expire after 2 hours
      const { data } = await supabase().storage.from('mixes').createSignedUrls(need, 2 * 3600);
      (data || []).forEach((x, i) => { if (x.signedUrl) urls.current[need[i]] = { url: x.signedUrl, exp: now + 2 * 3600 * 1000 }; });
    }
  }, []);

  const audioFor = useCallback((v) => {
    if (!v) return null;
    let a = audios.current[v.id];
    if (!a) {
      const u = urls.current[v.storage_path]?.url;
      if (!u) return null;
      a = onlyOne(new Audio());
      a.preload = 'metadata'; // just the header until it's the one playing (or next up): big WAVs shouldn't all download at once
      a.volume = 1;
      a.src = u; a._v = v;
      a.addEventListener('ended', () => { if (!a._handed && curRef.current?.versionId === a._v.id) nextRef.current?.(true); });
      a.addEventListener('loadedmetadata', () => { if (curRef.current?.versionId === a._v.id) setDuration(a.duration || 0); });
      // the one you hear ran short of data: give it all the bandwidth (pause the silent ones until it has a cushion again)
      const starved = () => { if (curRef.current?.versionId !== a._v.id) return; Object.values(audios.current).forEach((x) => { if (x !== a && x.muted && !x.paused) x.pause(); }); warm.current = performance.now() + 5000; };
      a.addEventListener('waiting', starved); a.addEventListener('stalled', starved);
      a.addEventListener('ctrl-room:stopped', () => { if (a._handed) return; if (curRef.current?.versionId === a._v.id) { stopAll(); setPlaying(false); } }); // something else started playing (not our own hand-off to the next song)
      // runs off the audio clock, which keeps going with the screen off (the frame loop doesn't): line up the next song, and hand off to it
      a.addEventListener('timeupdate', () => nearEndRef.current?.(a, a._v.id));
      a.addEventListener('seeking', () => { clearTimeout(a._handTimer); a._handSched = false; });
      // link expired (left paused a long time): get a fresh one and carry on from the same spot
      a.addEventListener('error', async () => {
        if (a._renewing) return;
        a._renewing = true;
        const vv = a._v, at = a.currentTime || 0, wasOn = curRef.current?.versionId === vv.id;
        delete urls.current[vv.storage_path];
        await signed([vv.storage_path]);
        const fresh = urls.current[vv.storage_path]?.url;
        if (fresh) { a.src = fresh; a.addEventListener('loadedmetadata', () => { try { a.currentTime = at; } catch {} if (wasOn) a.play().catch(() => {}); a._renewing = false; }, { once: true }); }
      });
      audios.current[v.id] = a;
    }
    return a;
  }, []);
  // phones: carry on in the SAME audio element, loading the next song into it. iPhone only lets an element that's already been
  // playing start again on its own (screen off, or in another app); a fresh one needs a tap, so moving on with a new one stopped.
  const adopt = (a, v) => {
    const u = urls.current[v.storage_path]?.url;
    if (!a || !u) return false;
    const old = audios.current[v.id];
    if (old && old !== a) { try { old.pause(); old.removeAttribute('src'); old.load(); } catch {} }
    Object.keys(audios.current).forEach((k) => { if (audios.current[k] === a) delete audios.current[k]; });
    a._v = v; a._handed = false; a._handSched = false; clearTimeout(a._handTimer);
    a.preload = 'auto'; a.muted = false; a.src = u;
    audios.current[v.id] = a;
    return true;
  };

  const curAudio = () => {
    const c = curRef.current;
    return c ? audios.current[c.versionId] || audioFor(c.versions.find((v) => v.id === c.versionId)) : null;
  };

  const stopAll = () => Object.values(audios.current).forEach((a) => a.pause());
  // the one other version most likely to be compared (the mix just before this one) stays warmed up in sync; the rest wait.
  // Streaming every version at once was eating the bandwidth the playing one needs
  // phones/tablets: never stream a second version alongside the one you hear. Two big WAV streams (plus the seeks that keep
  // them in sync) share the phone's connection and audio decoder, and that's what made playback skip. Switching versions
  // on a phone lines the other one up at the same spot when you tap instead (a beat slower, never a skip).
  const touch = useRef(false);
  useEffect(() => { touch.current = !!window.matchMedia?.('(pointer: coarse)').matches || /iPhone|iPad|Android/i.test(navigator.userAgent); }, []);
  const siblings = () => {
    if (touch.current) return [];
    const c = curRef.current; if (!c) return [];
    const i = c.versions.findIndex((x) => x.id === c.versionId);
    const near = c.versions[i + 1] || c.versions[i - 1];
    const a = near && near.id !== c.versionId ? audios.current[near.id] : null;
    return a ? [a] : [];
  };
  // the other versions play along silently, in sync, so switching is instant (started from the same tap)
  // started silently from the tap (phones need that), but kept paused until the one you hear has buffered well ahead (the frame loop starts it)
  const playSiblings = (a) => siblings().forEach((x) => { x.muted = true; try { x.currentTime = a.currentTime; } catch {} x.play().then(() => { if (aheadOf(a) < 20) x.pause(); }).catch(() => {}); });
  // seconds of audio buffered ahead of the playhead
  const aheadOf = (a) => { try { const t = a.currentTime; for (let k = 0; k < a.buffered.length; k++) if (a.buffered.start(k) <= t + 0.1 && a.buffered.end(k) >= t) return a.buffered.end(k) - t; } catch {} return 0; };

  /** Load a song (by id or object) and play it. */
  const play = useCallback(async ({ songId, song, project, versions, versionId, at = 0, queue: q, autoplay = true, handoff = null, reuse = null }) => {
    const sb = supabase();
    let s = song, p = project, vs = versions;
    const id = songId || s?.id;
    if (!s || !p) {
      const { data } = await sb.from('songs').select('*, projects(*)').eq('id', id).single();
      if (!data) return false;
      s = data; p = data.projects;
    }
    if (!vs) {
      const { data } = await sb.from('versions').select('*').eq('song_id', id).order('created_at');
      vs = data || [];
    }
    vs = orderVersions(showFor(vs, p, eng));
    if (!vs.length) return false; // nothing playable (no mix yet, just files from the Portal): the caller moves on
    await signed(vs.map((v) => v.storage_path));
    const v = vs.find((x) => x.id === versionId) || currentMix(s, vs) || vs[vs.length - 1];
    // phones moving on by themselves: same element, next song, and start it right now (still inside the end-of-song moment)
    if (reuse && adopt(reuse, v) && autoplay) reuse.play().then(() => setPlaying(true)).catch(() => {});
    Object.values(audios.current).forEach((x) => { if (x !== handoff && x !== reuse) x.pause(); });
    const next = { song: s, project: p, versions: vs, versionId: v.id };
    curRef.current = next;
    setCurrent(next);
    if (q) setQueue(q);
    const a = audioFor(v);
    if (!a) return false;
    a.preload = 'auto'; a._handSched = false; clearTimeout(a._handTimer);
    if (handoff && a === handoff && !a.paused) { setDuration(a.duration || v.duration || 0); setPlaying(true); return true; } // already rolling from the end of the last song
    // the other versions get ready too (just the start; they buffer around the playhead as the song plays)
    vs.forEach((x) => { if (x.id !== v.id) { const o = audioFor(x); if (o && o.paused && o.readyState < 2) o.preload = 'metadata'; } });
    setDuration(a.duration || v.duration || 0);
    const go = () => { try { a.currentTime = at || 0; } catch {} setTime(at || 0); a.muted = false; if (autoplay) { a.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); playSiblings(a); } };
    if (a.readyState >= 1) go(); else a.addEventListener('loadedmetadata', go, { once: true });
    return true;
  }, [audioFor, signed, eng]);

  const pause = useCallback(() => { const a = curAudio(); if (a) a.pause(); siblings().forEach((x) => x.pause()); setPlaying(false); }, []); // eslint-disable-line
  const resume = useCallback(() => { const a = curAudio(); if (a) { a.muted = false; a.play().then(() => setPlaying(true)).catch(() => {}); playSiblings(a); } }, []); // eslint-disable-line
  const toggle = useCallback(() => (playing ? pause() : resume()), [playing, pause, resume]);
  // dragging through a song: the playhead follows your finger right away, but the audio only jumps every ~80ms
  // (a seek on every pointer move made it choke and stutter); the last spot always lands
  const seekQ = useRef({ t: null, timer: 0, last: 0 });
  const seek = useCallback((t) => {
    const a = curAudio(); if (!a) return;
    const x = Math.max(0, Math.min(t, a.duration || t)), q = seekQ.current;
    setTime(x); q.t = x;
    const apply = () => { q.timer = 0; q.last = performance.now(); if (q.t == null) return; try { a.currentTime = q.t; } catch {} q.t = null; };
    if (performance.now() - q.last > 80 && !q.timer) apply();
    else if (!q.timer) q.timer = setTimeout(apply, 80);
  }, []); // eslint-disable-line

  /** Same song, different version, same spot in the song. Seamless: the old one keeps playing until the new one is ready right there. */
  const switching = useRef(0);
  const switchVersion = useCallback(async (versionId) => {
    const c = curRef.current;
    if (!c || versionId === c.versionId) return;
    const v = c.versions.find((x) => x.id === versionId);
    if (!v) return;
    const old = curAudio(), was = playing;
    const token = ++switching.current;
    const hot = audios.current[v.id];
    if (hot && old && hot !== old && (!was || (!hot.paused && Math.abs(hot.currentTime - old.currentTime) < 0.2))) {
      try { if (Math.abs(hot.currentTime - old.currentTime) > 0.04) hot.currentTime = old.currentTime; } catch {}
      old.muted = true; hot.muted = false; // quiet the old one first; it keeps running for flipping back
      if (!was) { hot.pause(); old.pause(); }
      const next = { ...c, versionId };
      curRef.current = next; setCurrent(next); setDuration(hot.duration || v.duration || 0);
      return;
    }
    if (!urls.current[v.storage_path]) await signed([v.storage_path]);
    const b = audioFor(v);
    if (!b) return;
    const now = () => (old ? old.currentTime : 0);
    const swap = () => {
      if (token !== switching.current) { if (b !== curAudio()) { b.pause(); b.muted = false; } return; } // they tapped another version meanwhile
      try { b.currentTime = Math.min(now(), (b.duration || Infinity) - 0.05); } catch {}
      const next = { ...curRef.current, versionId };
      curRef.current = next; setCurrent(next); setDuration(b.duration || v.duration || 0);
      if (was) {
        b.muted = false;
        b.play().then(() => { if (old && old !== b) old.pause(); setPlaying(true); }).catch(() => { if (old) old.pause(); setPlaying(false); });
      } else if (old && old !== b) old.pause();
    };
    // already buffered at this spot: switch right away
    const ready = () => { const t = now(); for (let k = 0; k < b.buffered.length; k++) if (b.buffered.start(k) <= t && b.buffered.end(k) > t + 1) return true; return false; };
    if (b.readyState >= 3 && ready()) return swap();
    // otherwise: line the new one up a hair ahead, let it buffer while the old one keeps playing, then swap
    const prime = () => {
      try { b.currentTime = Math.min(now() + 0.25, (b.duration || Infinity) - 0.05); } catch {}
      // phones (iPhone especially) only start audio from the tap itself: start the new one silently now, unmute on the swap
      if (was) { b.muted = true; b.play().catch(() => {}); }
      let done = false;
      const fin = () => { if (done) return; done = true; b.removeEventListener('canplay', fin); clearTimeout(cap); swap(); };
      b.addEventListener('canplay', fin);
      const cap = setTimeout(fin, 2500); // never wait forever
      if (b.readyState >= 3) fin();
    };
    if (b.readyState >= 1) prime(); else b.addEventListener('loadedmetadata', prime, { once: true });
  }, [playing, audioFor, signed]); // eslint-disable-line

  // keep the other versions of this song warmed up near the playhead, so switching is instant
  const warm = useRef(0);
  const warmSiblings = useCallback((t) => {
    const c = curRef.current;
    if (!c || touch.current) return; // phones: don't pull other versions over the connection while one is playing
    c.versions.filter((x) => x.id !== c.versionId).slice(-4).forEach((x) => {
      const b = audioFor(x);
      if (!b || !b.paused || b.readyState < 1) return;
      let ok = false;
      for (let k = 0; k < b.buffered.length; k++) if (b.buffered.start(k) <= t && b.buffered.end(k) > t + 4) ok = true;
      if (!ok) { try { b.currentTime = t; } catch {} }
    });
  }, [audioFor]);

  /** Refresh the current song's versions (after a delivery or rename) without stopping. */
  const refresh = useCallback((songId, versions) => {
    const c = curRef.current;
    if (!c || c.song.id !== songId) return;
    signed(versions.map((v) => v.storage_path)).then(() => {
      const next = { ...c, versions };
      curRef.current = next;
      setCurrent(next);
    });
  }, [signed]);

  // a version was added or reordered anywhere: every player picks it up right away
  useEffect(() => {
    const on = async (e) => {
      const { songId, activeId } = e.detail || {};
      const c = curRef.current;
      if (!c || c.song.id !== songId) return;
      const sb = supabase();
      const [{ data: vs }, { data: s }] = await Promise.all([
        sb.from('versions').select('*').eq('song_id', songId).order('created_at'),
        sb.from('songs').select('*, projects(*)').eq('id', songId).single(),
      ]);
      if (!vs?.length) return;
      const list = orderVersions(showFor(vs, s?.projects, eng));
      if (!list.length) return;
      await signed(list.map((v) => v.storage_path));
      const now = curRef.current; if (!now || now.song.id !== songId) return;
      const next = { ...now, song: s ? { ...now.song, ...s } : now.song, versions: list };
      curRef.current = next; setCurrent(next);
      // not playing right now: line up the new active version so it's what plays next
      const want = activeId || s?.active_version;
      const a = audios.current[now.versionId];
      if (want && want !== now.versionId && (!a || a.paused)) switchVersion(want);
    };
    window.addEventListener('ctrl-room:versions', on);
    return () => window.removeEventListener('ctrl-room:versions', on);
  }, [signed, switchVersion]);

  const step = useCallback(async (dir, auto = false) => {
    const c = curRef.current;
    if (!c) return;
    if (dir < 0) { const a = curAudio(); if (a && a.currentTime > 3) { seek(0); return; } }
    const ids = queue.length ? queue : [c.song.id];
    const i = ids.indexOf(c.song.id);
    // the next song with something to play: songs with no mix yet (or just Portal files) are skipped, not a dead end
    for (let k = i + dir; k >= 0 && k < ids.length; k += dir) {
      const to = ids[k];
      const pre = nextData.current?.songId === to && nextData.current.versions ? nextData.current : null; // already fetched near the end of the last song
      const reuse = auto && touch.current ? curAudio() : null; // phones: keep the element that's been playing (see adopt)
      if (await play(pre ? { songId: to, song: pre.song, project: pre.project, versions: pre.versions, queue: ids, reuse } : { songId: to, queue: ids, reuse })) return;
    }
    if (auto) setPlaying(false);
  }, [queue, play, seek]); // eslint-disable-line
  // last stretch of a song: fetch and start loading the next one so it starts with no gap
  const nextData = useRef(null);
  const prepareNext = useCallback(async () => {
    const c = curRef.current;
    if (!c) return;
    const ids = queue.length ? queue : [c.song.id];
    const from = ids.indexOf(c.song.id);
    if (from < 0 || nextData.current?.after === c.song.id) return;
    nextData.current = { after: c.song.id };
    const sb = supabase();
    // the next song that has something playable (skip ones with no mix yet)
    let s = null, list = [], to = null;
    for (let k = from + 1; k < ids.length && k <= from + 8; k++) {
      const [{ data: sd }, { data: vs }] = await Promise.all([sb.from('songs').select('*, projects(*)').eq('id', ids[k]).single(), sb.from('versions').select('*').eq('song_id', ids[k]).order('created_at')]);
      const l = orderVersions(showFor(vs || [], sd?.projects, eng));
      if (sd && l.length) { s = sd; list = l; to = ids[k]; break; }
    }
    if (!s) { nextData.current = { after: c.song.id }; return; }
    await signed(list.map((v) => v.storage_path));
    const v = currentMix(s, list) || list[list.length - 1];
    const a = touch.current ? null : audioFor(v); if (a) { a.preload = 'auto'; try { a.load(); } catch {} }
    nextData.current = { after: c.song.id, songId: to, song: s, project: s.projects, versions: list, versionId: v.id, audio: a };
  }, [queue, signed, audioFor]);
  const nextRef = useRef(null);
  nextRef.current = (auto) => step(1, auto);
  // hand off to the next song while this one is still playing (iPhone lets a new song start then, even with the screen off;
  // once everything has stopped it needs a tap)
  const handOffRef = useRef(null);
  handOffRef.current = (a) => {
    if (!a || a._handed || a.paused) return;
    const n = nextData.current?.after === curRef.current?.song?.id ? nextData.current : null, b = n?.audio; // only the song lined up after this one
    if (!b || b.readyState < 3) return; // not ready: the normal end-of-song step runs instead
    a._handed = true;
    try { b.currentTime = 0; } catch {}
    b.muted = false;
    // only let go of this song once the next one is really playing (phones can refuse)
    b.play().then(() => {
      play({ songId: n.songId, song: n.song, project: n.project, versions: n.versions, versionId: n.versionId, queue: queue.length ? queue : undefined, handoff: b });
      setTimeout(() => { a.pause(); a._handed = false; a._handSched = false; }, 120);
    }).catch(() => { a._handed = false; });
  };
  // on the audio clock (works with the screen off): get the next song ready near the end, and time the hand-off
  const nearEndRef = useRef(null);
  nearEndRef.current = (a, vid) => {
    if (curRef.current?.versionId !== vid || a.paused || !a.duration) return;
    const rem = a.duration - a.currentTime;
    if (rem < 25 && (aheadOf(a) >= rem - 0.5 || rem < 10)) prepareNext();
    if (rem < 1.6 && !a._handSched && !a._handed) {
      a._handSched = true;
      clearTimeout(a._handTimer);
      a._handTimer = setTimeout(() => handOffRef.current?.(a), Math.max(0, (rem - 0.06) * 1000));
    }
  };

  /* frame loop: time, turntable, listen tracking */
  const rot = useRef({ angle: 0, vel: 0, last: 0, lastSet: 0 });
  const phone = useRef(false);
  useEffect(() => { const m = window.matchMedia('(max-width: 900px)'); const f = () => { phone.current = m.matches; }; f(); m.addEventListener?.('change', f); return () => m.removeEventListener?.('change', f); }, []);
  const track = useRef(null);
  useEffect(() => {
    let raf;
    const loop = (ts) => {
      const r = rot.current, dt = Math.min(0.05, (ts - (r.last || ts)) / 1000); r.last = ts;
      const a = curAudio();
      if (a && playing && ts - r.lastSet > 200) { r.lastSet = ts; setTime(a.currentTime); }
      if (a && playing && !a.paused && ts - warm.current > 1000 && aheadOf(a) > 20) { // only once the song you hear has a healthy cushion: otherwise the other version steals its bandwidth and it stutters
        warm.current = ts;
        siblings().forEach((x) => { if (x.paused) { x.muted = true; x.play().catch(() => {}); } if (Math.abs(x.currentTime - a.currentTime) > 0.06) { try { x.currentTime = a.currentTime; } catch {} } });
      }
      const target = playing ? 1 : 0;
      r.vel += (target - r.vel) * (target > r.vel ? 2.2 : 1.1) * dt;
      // (covers spin with a CSS animation now; writing a style on <body> every frame made scrolling choppy while music played)
      if (!eng && a && playing && a.duration) listen(a);
      // line up the next song near the end, but only once this one is fully downloaded, so it never competes for bandwidth
      if (a && playing && a.duration && a.duration - a.currentTime < 25 && (aheadOf(a) >= a.duration - a.currentTime - 0.5 || a.duration - a.currentTime < 6)) prepareNext();
      // back to back with no gap: the next song (already buffered) starts in the last few milliseconds of this one
      if (a && playing && !a.paused && a.duration && a.duration - a.currentTime < 0.09 && !a._handed) handOffRef.current?.(a);
      if (!playing && Math.abs(r.vel) < 0.001) { r.last = 0; return; } // nothing moving: stop until play starts again (saves battery)
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  });
  useEffect(() => { document.body.classList.toggle('playing', playing); }, [playing]);

  /* iPhone / Mac lock screen, Control Center, AirPods and keyboard media keys: cover art, title, artist, controls */
  const cur = current;
  useEffect(() => {
    const ms = typeof navigator !== 'undefined' && navigator.mediaSession;
    if (!ms || !cur) return;
    let live = true;
    (async () => {
      const art = artOf(cur.song, cur.project);
      let src = '';
      if (art.path) { const { data } = await supabase().storage.from('mixes').createSignedUrl(art.path, 24 * 3600).catch(() => ({ data: null })); src = data?.signedUrl || ''; }
      if (!src) src = makeArt(art.seed, 512);
      let artist = cur.project?.artist || '';
      try { const { data } = await supabase().from('artists').select('display_name').ilike('name', artist).maybeSingle(); if (data?.display_name) artist = data.display_name; } catch {}
      if (!live || typeof MediaMetadata === 'undefined') return;
      const v = cur.versions.find((x) => x.id === cur.versionId);
      ms.metadata = new MediaMetadata({
        title: cur.song.title,
        artist: [artist, v?.label].filter(Boolean).join(' · '),
        album: cur.project?.title || 'CTRL ROOM',
        artwork: [{ src, sizes: '512x512', type: src.startsWith('data:image/jpeg') ? 'image/jpeg' : src.startsWith('data:image/png') ? 'image/png' : 'image/jpeg' }, { src: '/logo.png', sizes: '512x512', type: 'image/png' }],
      });
    })();
    return () => { live = false; };
  }, [cur?.song?.id, cur?.versionId, cur?.song?.title, cur?.song?.cover_path, cur?.project?.cover_path]); // eslint-disable-line
  useEffect(() => {
    const ms = typeof navigator !== 'undefined' && navigator.mediaSession;
    if (!ms) return;
    const set = (k, fn) => { try { ms.setActionHandler(k, fn); } catch {} };
    set('play', () => resume());
    set('pause', () => pause());
    set('previoustrack', () => step(-1));
    set('nexttrack', () => step(1));
    set('seekbackward', (d) => { const a = curAudio(); if (a) seek(a.currentTime - (d?.seekOffset || 15)); });
    set('seekforward', (d) => { const a = curAudio(); if (a) seek(a.currentTime + (d?.seekOffset || 15)); });
    set('seekto', (d) => { if (d?.seekTime != null) seek(d.seekTime); });
  }, [resume, pause, step, seek]); // eslint-disable-line
  const posAt = useRef(0);
  useEffect(() => {
    const ms = typeof navigator !== 'undefined' && navigator.mediaSession;
    if (!ms) return;
    try { ms.playbackState = cur ? (playing ? 'playing' : 'paused') : 'none'; } catch {}
    const now = Date.now();
    if (cur && duration > 0 && ms.setPositionState && (now - posAt.current > 1000 || !playing)) {
      posAt.current = now;
      try { ms.setPositionState({ duration, playbackRate: 1, position: Math.min(time, duration) }); } catch {}
    }
  }, [playing, time, duration, cur]);

  function listen(a) {
    const c = curRef.current;
    let t = track.current;
    if (!t || t.vid !== c.versionId) t = track.current = { vid: c.versionId, songId: c.song.id, bins: new Uint8Array(BINS), last: null, rowId: null, creating: false, savedAt: 0 };
    const d = a.duration, pos = a.currentTime, b = Math.min(BINS - 1, Math.floor((pos / d) * BINS));
    if (t.last != null && pos >= t.last && pos - t.last < 1 && t.lastBin !== b) t.bins[b] = Math.min(255, t.bins[b] + 1);
    t.lastBin = b; t.last = pos;
    const listened = (t.bins.reduce((n, x) => n + (x ? 1 : 0), 0) / BINS) * d, now = Date.now();
    if (!t.rowId && !t.creating) {
      t.creating = true;
      const from = new URLSearchParams(window.location.search).get('from');
      supabase().from('plays').insert({ song_id: t.songId, version_id: t.vid, device: deviceName(), source: from === 'text' ? 'from your text' : 'in CTRL ROOM', duration: d, listened: 0 })
        .select('id').single().then(({ data }) => { if (data) t.rowId = data.id; t.creating = false; });
    } else if (t.rowId && now - t.savedAt > 5000) {
      t.savedAt = now;
      supabase().from('plays').update({ listened, duration: d, bins: Array.from(t.bins).join(','), updated_at: new Date().toISOString() }).eq('id', t.rowId).then(() => {});
    }
  }

  // space bar plays/pauses anywhere (pages can still handle their own keys)
  useEffect(() => {
    const k = (e) => {
      if (e.code !== 'Space' || e.target.closest('textarea,input,select,button,[contenteditable]') || !curRef.current) return;
      e.preventDefault(); toggle();
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [toggle]);

  useEffect(() => () => { Object.values(audios.current).forEach((a) => { a.pause(); a.src = ''; }); }, []);

  const version = current ? current.versions.find((v) => v.id === current.versionId) : null;
  const value = { eng, current, version, queue, playing, time, expanded, setExpanded, composeReq, wantCompose, openComment, duration: duration || version?.duration || 0, play, pause, resume, toggle, seek, switchVersion, refresh, next: () => step(1), prev: () => step(-1) };
  return <Ctx.Provider value={value}>{children}<MiniPlayer />{expanded && current && <NowPlaying />}</Ctx.Provider>;
}

const PLAY = <path d="M7 4.5v15l13-7.5z" />;
const PAUSE = <path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z" />;

function MiniPlayer() {
  const pl = usePlayer();
  const cv = useRef(null), wrap = useRef(null);
  const c = pl.current, v = pl.version;
  const peaks = usePeaks(v);
  useEffect(() => {
    drawWave(cv.current, { peaks, prog: pl.duration ? pl.time / pl.duration : 0, size: 'sm' });
  });
  if (!c || !v) return null;
  const seekAt = (e) => { const r = wrap.current.getBoundingClientRect(); pl.seek(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * pl.duration); };
  const i = pl.queue.indexOf(c.song.id);
  return (
    <div className="mini">
      <div className="minibar">
        <button className={`mopen ${pl.playing ? 'on' : ''}`} onClick={pl.toggle} aria-label={pl.playing ? `Pause ${c.song.title}` : `Play ${c.song.title}`} title={pl.playing ? 'Pause' : 'Play'}><Cover as="div" {...artOf(c.song, c.project)} size={120} className="mart spin" /><span className="mopen-ico" aria-hidden="true"><svg viewBox="0 0 24 24">{pl.playing ? PAUSE : PLAY}</svg></span></button>
        <button className="mtext" onClick={() => pl.setExpanded(!pl.expanded)}>
          <b><span id="mtitle">{c.song.title}</span>{pl.playing && <span className="eq"><span /><span /><span /></span>}</b>
          <span>{c.project.title}</span>
        </button>
        {c.versions.length > 1 && <VersionPicker up compact />}
        <div className="mwave" ref={wrap} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); seekAt(e); }} onPointerMove={(e) => { if (e.buttons) seekAt(e); }}><canvas ref={cv} /></div>
        <span className="mtime mono">{mmss(pl.time)} / {mmss(pl.duration)}</span>
        <div className="mctl">
          <button onClick={pl.prev} aria-label="Previous song"><svg viewBox="0 0 24 24"><path d="M11 12l9-6.5v13zM2 12l9-6.5v13z" /></svg></button>
          <button className="mp" onClick={pl.toggle} aria-label={pl.playing ? 'Pause' : 'Play'}><svg viewBox="0 0 24 24">{pl.playing ? PAUSE : PLAY}</svg></button>
          <button onClick={pl.next} disabled={i < 0 || i >= pl.queue.length - 1} aria-label="Next song"><svg viewBox="0 0 24 24"><path d="M13 12L4 5.5v13zM22 12l-9-6.5v13z" /></svg></button>
          <button onClick={() => pl.setExpanded(!pl.expanded)} aria-label={pl.expanded ? 'Close the player' : 'Open the player'} aria-expanded={pl.expanded} className={`mexp ${pl.expanded ? 'on' : ''}`}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 15l6-6 6 6" /></svg></button>
        </div>
      </div>
    </div>
  );
}

/* ---------- full-screen Now Playing ---------- */
function Wave({ version, time, duration, onSeek, height = 72 }) {
  const cv = useRef(null), wrap = useRef(null);
  const peaks = usePeaks(version);
  useEffect(() => {
    const el = cv.current; if (!el) return;
    drawWave(el, { peaks, prog: duration ? time / duration : 0 });
  });
  const at = (e) => { const r = wrap.current.getBoundingClientRect(); onSeek(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * duration); };
  return (
    <div ref={wrap} className="npwave" style={{ height }} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); at(e); }} onPointerMove={(e) => { if (e.buttons) at(e); }}>
      <canvas ref={cv} />
    </div>
  );
}

/** One small button showing the version you're on; tap it for the list (active on top). Switching keeps your spot. */
function VersionPicker({ up = false, compact = false }) {
  const pl = usePlayer();
  const c = pl.current;
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', off); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', esc); };
  }, [open]);
  if (!c) return null;
  const cur = c.versions.find((x) => x.id === c.versionId);
  const list = stackOrder(c.song, c.versions);
  const active = currentMix(c.song, c.versions);
  return (
    <span className={`vpick ${compact ? 'compact' : ''} ${up ? 'up' : ''}`} ref={box} onClick={(e) => e.stopPropagation()}>
      <button type="button" className="vpickbtn" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="listbox" title="Switch version (keeps your spot)">
        <span className="mono">{cur?.label || 'Version'}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 10l5 5 5-5" /></svg>
      </button>
      {open && (
        <div className="vpicklist" role="listbox" aria-label="Versions">
          {list.map((x) => (
            <button key={x.id} role="option" aria-selected={x.id === c.versionId} onClick={() => { pl.switchVersion(x.id); setOpen(false); }}>
              <span className="mono">{x.label}</span>
              <small>{/^demo/i.test(x.label || '') ? '' : x.id === active?.id ? 'Active' : x.created_at ? shortDate(x.created_at) : ''}{c.song.approved_version === x.id ? ' · Approved' : ''}</small>
              {x.id === c.versionId && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
            </button>
          ))}
        </div>
      )}
    </span>
  );
}

const initialOf = (n) => String(n.author_name || (n.from_client ? 'C' : 'E')).replace(/\(.*?\)/g, '').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '•';

function NowPlaying() {
  const pl = usePlayer();
  const c = pl.current, v = pl.version;
  const [upNext, setUpNext] = useState([]);
  const [deck, setDeck] = useState('next');
  const [songNotes, setSongNotes] = useState([]);
  const close = () => pl.setExpanded(false);
  const sheet = useRef(null), drag = useRef(null); // swipe down to close (phones)
  const composeBox = useRef(null);
  // quick comment at the exact moment (phone friendly)
  const [composing, setComposing] = useState(false);
  const [pinAt, setPinAt] = useState(0);
  const [text, setText] = useState('');
  const [posting, setPosting] = useState(false);
  const [posted, setPosted] = useState('');
  useEffect(() => { if (pl.wantCompose.current) { pl.wantCompose.current = false; setPinAt(pl.time); setComposing(true); } }, [pl.composeReq]); // eslint-disable-line
  // keep the comment box above the phone keyboard
  useEffect(() => {
    if (!composing) return;
    const vv = window.visualViewport; if (!vv) return;
    const fit = () => document.documentElement.style.setProperty('--kb', `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`);
    fit(); vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit);
    return () => { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); document.documentElement.style.setProperty('--kb', '0px'); };
  }, [composing]);
  useEffect(() => { if (composing) requestAnimationFrame(() => sheet.current?.scrollTo({ top: 0, behavior: 'smooth' })); }, [composing]);
  const postComment = async (bodyIn, atIn) => {
    const text = bodyIn ?? '';
    if (!text.trim()) return false;
    setPosting(true);
    const sb = supabase();
    const { data: sess } = await sb.auth.getSession();
    const name = sess.session?.user?.user_metadata?.name || null;
    const { data: made, error } = await sb.from('notes').insert({ song_id: c.song.id, version_id: c.versionId, t: atIn == null ? null : Math.round(atIn * 10) / 10, body: text.trim(), author_name: pl.eng ? (name ? `${name} (Engineer)` : 'Engineer') : name, from_client: !pl.eng }).select('id').single();
    setPosting(false);
    if (error) { setPosted(error.message); return false; }
    pingPush({ kind: 'note', songId: c.song.id, body: text.trim() });
    if (pl.eng && made?.id && emailArtistOn()) notifyArtist(made.id);
    setComposing(false); setText(''); setPosted(atIn == null ? `General note added on ${pl.version?.label || 'this mix'}.` : `Comment added at ${mmss(atIn)} on ${pl.version?.label || 'this mix'}.`);
    setTimeout(() => setPosted(''), 3500);
  };
  useEffect(() => {
    const k = (e) => {
      if (e.key === 'Escape') close();
      if ((e.key === 'x' || e.key === 'X') && !e.target.closest('input,textarea,select') && c.versions.length > 1) flip();
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  });
  useEffect(() => {
    const ids = pl.queue.length ? pl.queue : [c.song.id];
    supabase().from('songs').select('id,title,seed,cover_path,status').in('id', ids).then(({ data }) => {
      const byId = Object.fromEntries((data || []).map((x) => [x.id, x]));
      setUpNext(ids.map((id) => byId[id]).filter(Boolean));
    });
  }, [pl.queue.join(','), c.song.id]); // eslint-disable-line
  useEffect(() => { if (upNext.length <= 1 && deck === 'next') setDeck('notes'); }, [upNext.length]); // eslint-disable-line
  useEffect(() => {
    let live = true;
    supabase().from('notes').select('id, t, body, author_name, from_client, version_id, resolved, parent_id, created_at').eq('song_id', c.song.id).is('parent_id', null).order('t', { ascending: true, nullsFirst: false })
      .then(({ data }) => { if (live) setSongNotes(data || []); });
    return () => { live = false; };
  }, [c.song.id, posted]); // eslint-disable-line
  const waveNotes = songNotes.filter((n) => n.t != null && (!n.version_id || n.version_id === c.versionId));
  const active = [...waveNotes].reverse().find((n) => pl.time >= n.t && pl.time - n.t < 4.5) || null;
  const vi = c.versions.findIndex((x) => x.id === c.versionId);
  const flip = () => { const prev = c.versions[vi - 1] || c.versions[vi + 1]; if (prev) pl.switchVersion(prev.id); };
  return (
    <>
    <div className="npscrim" onClick={close} aria-hidden="true" />
    <div className={`np ${composing ? 'composing' : ''}`} role="dialog" aria-label="Now playing" ref={sheet}
      onTouchStart={(e) => { const el = sheet.current; if (!el || el.scrollTop > 0 || e.target.closest('.npwave, textarea, input, .npq, .npvers')) return; drag.current = { y: e.touches[0].clientY, dy: 0 }; }}
      onTouchMove={(e) => {
        const d = drag.current; if (!d) return;
        d.dy = Math.max(0, e.touches[0].clientY - d.y);
        if (d.dy > 4) { sheet.current.style.transition = 'none'; sheet.current.style.transform = `translateY(${d.dy}px)`; }
      }}
      onTouchEnd={() => {
        const d = drag.current; drag.current = null; if (!d || !sheet.current) return;
        const el = sheet.current;
        el.style.transition = 'transform .25s cubic-bezier(.2,.8,.2,1)';
        if (d.dy > 110) { el.style.transform = 'translateY(100%)'; setTimeout(close, 220); } else el.style.transform = '';
      }}>
      <span className="npgrab" aria-hidden="true" />
      <CoverTint {...artOf(c.song, c.project)} className="covertint np-tint" />
      <div className="npinner">
        <div className="nptop">
          <span className="npfrom">Playing from <b>{c.project.title}</b></span>
          <button className="npclose" onClick={close} aria-label="Close the player"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg></button>
        </div>
        <div className="npdisc"><Cover as="div" {...artOf(c.song, c.project)} size={640} className="npart spin" /><span className="nphole" /></div>
        <Cover as="div" {...artOf(c.song, c.project)} size={900} className="npsquare" />
        <div className="nphead">
          <div className="nphead-t">
            <h2 className="ttl">{c.song.title}{v && /^demo\b/i.test(v.label || '') && <em className="rdemo">Demo</em>}</h2>
            <p className="npsub"><ArtistName name={c.project.artist} />{c.project.title && c.project.title.toLowerCase() !== c.song.title.toLowerCase() ? <> · {c.project.title}</> : null}</p>
          </div>
        </div>
        {/* one quiet row: versions on the left, comment + download on the right */}
        <div className="nprow">
          {c.versions.length > 1 ? (
            <VersionPicker />
          ) : <span />}
          {!pl.eng && v && !/^demo/i.test(v.label || '') && (
            <ApproveButton songId={c.song.id} versionId={v.id} label={v.label} title={c.song.title} approved={c.song.approved_version === v.id} eng={pl.eng} />
          )}
          <span className="npicons">
            <button className={`npicon ${composing ? 'on' : ''}`} onClick={() => { if (composing) { setComposing(false); return; } setPinAt(pl.time); setComposing(true); }} aria-pressed={composing} aria-label={composing ? 'Close the comment box' : 'Comment at this moment'} title="Comment">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 5h14a1 1 0 011 1v9a1 1 0 01-1 1h-7l-4 3v-3H5a1 1 0 01-1-1V6a1 1 0 011-1z" /></svg>
            </button>
            {v?.storage_path && (pl.eng || c.project?.allow_download) && <button className="npicon" onClick={() => downloadVersion(c.song, v)} aria-label={`Download ${v.label}`} title="Download">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
            </button>}
          </span>
        </div>
        <div>
          <div className="npwavewrap">
            <Wave version={v} time={pl.time} duration={pl.duration} onSeek={pl.seek} height={52} />
            {composing && pinAt != null && pl.duration > 0 && <span className="nppin" style={{ left: `${Math.min(100, (pinAt / pl.duration) * 100)}%` }} aria-hidden="true" />}
            {/* comments on the waveform, SoundCloud style: a dot where each one sits, and a bubble as the song passes it */}
            {pl.duration > 0 && waveNotes.map((n) => (
              <button key={n.id} className={`npmark ${active?.id === n.id ? 'on' : ''}`} style={{ left: `${Math.min(100, (n.t / pl.duration) * 100)}%` }}
                onClick={() => pl.seek(n.t)} aria-label={`${n.author_name || 'Note'} at ${mmss(n.t)}: ${n.body}`} title={`${mmss(n.t)} · ${n.body}`}>
                <span>{initialOf(n)}</span>
              </button>
            ))}
            {active && !composing && pl.duration > 0 && (
              <span className="npbubble" key={active.id} style={{ '--x': `${Math.min(100, (active.t / pl.duration) * 100)}%` }}>
                <b>{active.author_name || (active.from_client ? 'Client' : 'Engineer')}</b> {active.body}
              </span>
            )}
          </div>
          <div className="nptimes mono"><span>{mmss(pl.time)}</span><span className="npfmt"><QualityBadge v={v} info /></span><span className="npdur">{mmss(pl.duration)}</span><span className="npleft">-{mmss(Math.max(0, pl.duration - pl.time))}</span></div>
        </div>
            {composing && (
          <NoteComposer now={pl.time} start={pinAt} duration={pl.duration} label={`On ${pl.version?.label || 'this mix'}`} onAt={(t) => setPinAt(t)}
            onCancel={() => { setComposing(false); setText(''); }} onPost={(body, at) => postComment(body, at)} />
        )}
        <div className="npctl">
          <button className="npskip" onClick={() => pl.seek(Math.max(0, pl.time - 15))} aria-label="Back 15 seconds"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 103-6.7L3 8" /><path d="M3 3v5h5" /><text x="12" y="15.5" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="currentColor" stroke="none">15</text></svg></button>
          <button onClick={pl.prev} aria-label="Previous song (or back to the start)"><svg viewBox="0 0 24 24"><path d="M11 12l9-6.5v13zM2 12l9-6.5v13z" /></svg></button>
          <button className="npplay" onClick={pl.toggle} aria-label={pl.playing ? 'Pause' : 'Play'}><svg viewBox="0 0 24 24">{pl.playing ? PAUSE : PLAY}</svg></button>
          <button onClick={pl.next} aria-label="Next song"><svg viewBox="0 0 24 24"><path d="M13 12L4 5.5v13zM22 12l-9-6.5v13z" /></svg></button>
          <button className="npskip" onClick={() => pl.seek(Math.min(pl.duration || 0, pl.time + 15))} aria-label="Forward 15 seconds"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 11-3-6.7L21 8" /><path d="M21 3v5h-5" /><text x="12" y="15.5" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="currentColor" stroke="none">15</text></svg></button>
        </div>
        {posted && <p className="npposted" role="status">{posted}</p>}
        <div className="npdeck">
          <div className="npdtabs" role="tablist" aria-label="More about this song">
            {upNext.length > 1 && <button role="tab" aria-selected={deck === 'next'} onClick={() => setDeck('next')}>Playlist</button>}
            <button role="tab" aria-selected={deck === 'notes'} onClick={() => setDeck('notes')}>Notes{songNotes.length ? <i>{songNotes.length}</i> : null}</button>
            <button role="tab" aria-selected={deck === 'progress'} onClick={() => setDeck('progress')}>Progress</button>
            <button role="tab" aria-selected={deck === 'details'} onClick={() => setDeck('details')}>Details</button>
          </div>
          {deck === 'next' && upNext.length > 1 && (
            <div className="npq">
              {upNext.map((s, n) => (
                <button key={s.id} className={`npqi ${s.id === c.song.id ? 'on' : ''}`} onClick={() => (s.id === c.song.id ? pl.toggle() : pl.play({ songId: s.id, queue: pl.queue }))}>
                  <span className="npqn mono">{n + 1}</span>
                  <Cover {...artOf(s, c.project)} size={80} />
                  <span className="npqt">{s.title}</span>
                  {s.id === c.song.id && pl.playing && <span className="eq"><span /><span /><span /></span>}
                </button>
              ))}
            </div>
          )}
          {deck === 'notes' && (
            <div className="npnotes">
              {songNotes.length ? songNotes.map((n) => (
                <button key={n.id} className={`npnote ${n.resolved && pl.eng ? 'done' : ''}`} onClick={() => { if (n.version_id && n.version_id !== c.versionId) pl.switchVersion(n.version_id); if (n.t != null) pl.seek(n.t); }}>
                  <span className="npnt mono">{n.t != null ? mmss(n.t) : '—'}</span>
                  <span className="npnb"><b>{n.author_name || (n.from_client ? 'Client' : 'Engineer')}{n.version_id ? ` · ${c.versions.find((v) => v.id === n.version_id)?.label || ''}` : ''}</b><span>{n.body}</span></span>
                </button>
              )) : <p className="npempty">No notes yet. Tap Comment at the moment you hear something.</p>}
              <Link className="npmore" href={`/s/${c.song.id}#notes`} onClick={close}>All notes &amp; replies ›</Link>
            </div>
          )}
          {deck === 'progress' && <SongProgress steps={{ received: c.song.received_at, mixing: c.song.mixing_at, review: (c.versions.filter((x) => !/^demo/i.test(x.label)).at(-1)?.created_at || '').slice(0, 10) || null, approved: c.song.approved_at }} />}
          {deck === 'details' && <SongDetails rows={[
            ['Version', v?.label], ['Length', v?.duration ? mmss(v.duration) : null], ['BPM', c.song.bpm], ['Key', c.song.musical_key],
            ['Format', v?.file_format ? [v.file_format, v.sample_rate ? `${(v.sample_rate / 1000).toFixed(1).replace(/\.0$/, '')} kHz` : '', v.bit_depth ? `${v.bit_depth}-bit` : ''].filter(Boolean).join(' · ') : null],
            ['Versions', c.versions.length], ['Delivered', v?.created_at ? new Date(v.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : null],
          ]} />}
        </div>
      </div>
    </div>
    </>
  );
}
