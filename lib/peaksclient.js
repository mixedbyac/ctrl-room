'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

// The waveform for a version, fetched when the version we were handed doesn't carry it (lists load without it to stay light).
// Signed in: read it from the version, and if it was never made, have the server make it from the WAV. On a share link: t = token.
const cache = {}, pending = {};
export function peaksFor(versionId, { t } = {}) {
  if (!versionId) return Promise.resolve(null);
  if (versionId in cache) return Promise.resolve(cache[versionId]);
  if (pending[versionId]) return pending[versionId];
  pending[versionId] = (async () => {
    let peaks = null;
    if (!t) { try { const { data } = await supabase().from('versions').select('peaks').eq('id', versionId).maybeSingle(); peaks = data?.peaks || null; } catch {} }
    if (!peaks?.length) {
      try {
        const headers = { 'Content-Type': 'application/json' };
        if (!t) { const { data } = await supabase().auth.getSession(); if (data?.session) headers.Authorization = `Bearer ${data.session.access_token}`; }
        const r = await fetch('/api/peaks', { method: 'POST', headers, body: JSON.stringify({ versionId, t }) });
        peaks = (await r.json()).peaks || null;
      } catch {}
    }
    cache[versionId] = peaks; delete pending[versionId];
    return peaks;
  })();
  return pending[versionId];
}

/** The version's waveform: what it carries, or fetched (and made, if it never was) when it doesn't. */
export function usePeaks(v, opts) {
  const has = Array.isArray(v?.peaks) && v.peaks.length ? v.peaks : null;
  const [got, setGot] = useState(null);
  const id = v?.id;
  useEffect(() => {
    setGot(null);
    if (!id || has) return;
    let on = true;
    peaksFor(id, opts).then((p) => { if (on && p?.length) { v.peaks = p; setGot(p); } }); // keep it on the version so other views have it too
    return () => { on = false; };
  }, [id, !!has]); // eslint-disable-line
  return has || got;
}
