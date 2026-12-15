'use client';
import NotifyClient from '@/components/NotifyClient';
import { pingDownload } from '@/lib/pushclient';
import { downloadMp3, isWavFile } from '@/lib/mp3client';
import { isPrivate } from '@/lib/hidden';
import { makeLive, makePrivate } from '@/lib/hiddenclient';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase, api } from '@/lib/supabase';
import { usePlayer } from '@/components/Player';
import InlineText from '@/components/InlineText';
import QualityBadge from '@/components/QualityBadge';
import { deliverFile } from '@/lib/deliver';
import { orderVersions, latestMix, currentMix, isDemo, shortDate, mmss, stackOrder } from '@/lib/format';

export const StackIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l9 5-9 5-9-5 9-5z" /><path d="M3 13l9 5 9-5" /><path d="M3 17.5l9 5 9-5" opacity=".55" /></svg>
);
const NoteIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 5h14a1 1 0 011 1v9a1 1 0 01-1 1h-7l-4 3v-3H5a1 1 0 01-1-1V6a1 1 0 011-1z" /><path d="M8 9.5h8M8 12.5h5" /></svg>
);
const baseName = (n) => String(n || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/^\d+-/, '').replace(/[_]+/g, ' ').trim();

/**
 * The versions of one song, opened under its row: play any version, see notes per version,
 * and (engineer) rename on hover, add a version, or delete one.
 */
export default function VersionStack({ song, project, versions, noteCounts = {}, eng, canEdit = eng, viaAdmin = false, queue, onChange, selectedId = null, onSelect = null, title = null, onOpen = null }) {
  const pl = usePlayer();
  const [local, setLocal] = useState(null); // order while you drag, before it saves
  useEffect(() => { setLocal(null); }, [versions, song.active_version]);
  const base = stackOrder(song, versions); // active on top, then your order, demo at the bottom
  const list = local ? local.map((id) => versions.find((v) => v.id === id)).filter(Boolean).concat(base.filter((v) => !local.includes(v.id))) : base;
  const [dragId, setDragId] = useState(null);
  const latest = latestMix(versions), active = currentMix(song, versions);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [editing, setEditing] = useState(null); // `${versionId}:name` or `:label` while renaming from the ⋯ menu
  const [menu, setMenu] = useState(null);
  const [just, setJust] = useState([]);
  const file = useRef(null);
  useEffect(() => {
    if (!menu) return;
    const off = (e) => { if (!e.target.closest('.vs-menu, .vs-more')) setMenu(null); };
    document.addEventListener('pointerdown', off);
    return () => document.removeEventListener('pointerdown', off);
  }, [menu]);

  const playing = (v) => pl.current?.song?.id === song.id && pl.current?.versionId === v.id;
  const play = (v) => {
    if (onOpen) { onOpen(v); if (!playing(v)) { if (pl.current?.song?.id === song.id) pl.switchVersion(v.id) || (!pl.playing && pl.resume()); else pl.play({ songId: song.id, project, versionId: v.id, queue }); } return; } // project page: open its comments right here
    if (onSelect && !playing(v)) { onSelect(v.id); return; } // song page: switch at the same spot (keeps playing if it was)
    if (playing(v)) return pl.toggle();
    if (pl.current?.song?.id === song.id) return pl.switchVersion(v.id) || (!pl.playing && pl.resume());
    pl.play({ songId: song.id, project, versionId: v.id, queue });
  };
  const save = async (v, patch, ok) => {
    const { error } = await supabase().from('versions').update(patch).eq('id', v.id);
    setMsg(error ? error.message : ok); onChange?.();
  };
  const rename = (v, t) => {
    if (!t) return;
    if (versions.some((x) => x.id !== v.id && x.label.toLowerCase() === t.toLowerCase())) return setMsg(`There's already a ${t}.`);
    save(v, { label: t.slice(0, 20) }, `Renamed to ${t}.`);
  };
  const makeActive = async (v) => {
    setMenu(null);
    const next = song.active_version === v.id ? null : v.id;
    try {
      if (viaAdmin) await api('/api/admin', { action: 'active', songId: song.id, versionId: next });
      else { const { error } = await supabase().from('songs').update({ active_version: next }).eq('id', song.id); if (error) throw new Error(/active_version/.test(error.message) ? 'Run supabase/011_admins.sql in Supabase first.' : error.message); }
      setMsg(next ? `${v.label} is now the active version.` : 'Back to the newest version.'); onChange?.();
    } catch (e) { setMsg(e.message); }
  };
  // your order: the one on top is the active version (it's what plays first)
  const reorder = async (ids) => {
    const mixIds = ids.filter((id) => { const v = versions.find((x) => x.id === id); return v && !isDemo(v); });
    if (!mixIds.length) return;
    setLocal(ids); setMenu(null);
    try {
      const sb = supabase();
      if (viaAdmin) await api('/api/admin', { action: 'active', songId: song.id, versionId: mixIds[0] });
      else { const { error } = await sb.from('songs').update({ active_version: mixIds[0] }).eq('id', song.id); if (error) throw error; }
      const res = await Promise.all(mixIds.map((id, i) => sb.from('versions').update({ position: i }).eq('id', id)));
      const bad = res.find((r) => r.error);
      const top = versions.find((v) => v.id === mixIds[0]);
      setMsg(bad && /position/.test(bad.error.message) ? `${top?.label} is now the active version. To keep the rest of your order, run supabase/020_version_order.sql in Supabase once.` : `${top?.label} is on top and plays first.`);
      window.dispatchEvent(new CustomEvent('ctrl-room:versions', { detail: { songId: song.id, activeId: mixIds[0] } }));
      onChange?.();
    } catch (e) { setMsg(e.message); setLocal(null); }
  };
  const move = (v, dir) => {
    const ids = list.filter((x) => !isDemo(x)).map((x) => x.id), i = ids.indexOf(v.id), j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]]; reorder(ids);
  };
  const dropOn = (target) => {
    if (!dragId || dragId === target.id || isDemo(target)) return setDragId(null);
    const ids = list.filter((x) => !isDemo(x)).map((x) => x.id).filter((id) => id !== dragId);
    ids.splice(ids.indexOf(target.id), 0, dragId);
    setDragId(null); reorder(ids);
  };
  const remove = async (v) => {
    setMenu(null);
    if (!window.confirm(`Delete ${v.label} of ${song.title}? Its file and notes go too. This can’t be undone.`)) return;
    const sb = supabase();
    if (song.approved_version === v.id) await sb.from('songs').update({ approved_version: null, approved_at: null, status: 'review' }).eq('id', song.id);
    const { data: gone, error } = await sb.from('versions').delete().eq('id', v.id).select('id');
    if (error) return setMsg(error.message);
    if (!gone?.length) return setMsg(`Couldn’t delete ${v.label}. Refresh the page and try again.`);
    window.dispatchEvent(new CustomEvent('ctrl-room:versions', { detail: { songId: song.id } }));
    if (v.storage_path) await sb.storage.from('mixes').remove([v.storage_path, `mp3/${v.id}.mp3`]).catch(() => {});
    setMsg(`Deleted ${v.label}.`); onChange?.();
  };
  const setLive = async (v, live) => {
    setMenu(null);
    try {
      if (live) { setMsg(`Making ${v.label} live…`); await makeLive(project.id, v.id); setMsg(`${v.label} is live. Clients can listen now.`); }
      else { await makePrivate(project.id, v.id); setMsg(`${v.label} is private. Only you can play it.`); }
      onChange?.();
    } catch (e) { setMsg(e.message); }
  };
  const download = async (v) => {
    setMenu(null);
    const ext = (v.file_name || v.storage_path || '').match(/\.[a-z0-9]{2,5}$/i)?.[0] || '';
    const name = `${String(song.title || 'Untitled').replace(/[\\/:*?"<>|]+/g, '-').trim()} ${v.label}${ext}`;
    const { data, error } = await supabase().storage.from('mixes').createSignedUrl(v.storage_path, 300, { download: name });
    if (error) return setMsg(error.message);
    const a = document.createElement('a'); a.href = data.signedUrl; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    pingDownload([v.id]);
  };
  const add = async (files) => {
    const picked = Array.from(files || []).filter((f) => /\.(wav|aiff?|mp3|m4a|flac)$/i.test(f.name)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    if (!picked.length) return;
    let current = versions;
    for (let i = 0; i < picked.length; i++) {
      try {
        const r = await deliverFile({ song: { ...song, projects: project }, versions: current, file: picked[i], project, text: false, onStatus: (m) => setBusy(m) });
        setJust((j) => [...j, { songId: song.id, songTitle: song.title, label: r.label }]);
        const { data } = await supabase().from('versions').select('id,label,created_at').eq('song_id', song.id).order('created_at');
        current = data || current;
      } catch (e) { setMsg(`Couldn’t add ${picked[i].name}: ${e.message}`); }
    }
    setBusy(''); onChange?.();
  };

  return (
    <div className={`vstack ${title ? 'standalone' : ''}`}>
      {title && <p className="vs-title">{title}</p>}
      {eng && (
        <button className="vs-add" onClick={() => file.current?.click()} disabled={!!busy}>
          <span className="vs-plus" aria-hidden="true">+</span>{busy || 'Add Version'}
          <input ref={file} type="file" multiple className="vh" accept="audio/*,.wav,.aif,.aiff,.mp3,.m4a,.flac" onChange={(e) => { const l = Array.from(e.target.files || []); e.target.value = ''; add(l); }} />
        </button>
      )}
      {list.map((v) => {
        const on = playing(v) || (selectedId === v.id && !(pl.current?.song?.id === song.id)), n = noteCounts[v.id] || 0;
        const name = v.note && !/^the starting point$/i.test(v.note) ? v.note : baseName(v.file_name) || `${song.title} ${v.label}`;
        return (
          <div key={v.id} className={`vs-item ${eng && isPrivate(project, v) ? 'priv' : ''} ${on ? 'on' : ''} ${on && pl.playing ? 'live' : ''} ${isDemo(v) ? 'demo' : ''} ${dragId === v.id ? 'dragging' : ''}`} onClick={() => play(v)} role="button" tabIndex={0}
            draggable={canEdit && !isDemo(v)} onDragStart={(e) => { setDragId(v.id); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', v.id); } catch {} }}
            onDragOver={(e) => { if (dragId && !isDemo(v)) { e.preventDefault(); e.stopPropagation(); } }} onDrop={(e) => { if (dragId) { e.preventDefault(); e.stopPropagation(); dropOn(v); } }} onDragEnd={() => setDragId(null)}
            onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) play(v); }} aria-label={`Play ${v.label}`}>
            <span className="vs-node" aria-hidden="true">{on && pl.playing ? <span className="eq"><span /><span /><span /></span> : null}</span>
            <span className="vs-main">
              {/* clicking the name plays it; renaming lives in the ⋯ menu */}
              {eng && editing === `${v.id}:name` ? <InlineText autoFocus value={name} onSave={(t) => save(v, { note: t || null }, 'Saved.')} onDone={() => setEditing(null)} width={14} label="Version name" className="vs-name" /> : <b className="vs-name">{name}</b>}
              <small>{[isDemo(v) ? 'Demo' : v.id === active?.id ? (song.active_version ? 'Active' : 'Latest') : '', song.approved_version === v.id ? 'Approved' : '', shortDate(v.created_at), v.duration ? mmss(v.duration) : ''].filter(Boolean).join(' · ')}<QualityBadge v={v} short /></small>
            </span>
            {eng && isPrivate(project, v) && <button className="vs-golive" onClick={(e) => { e.stopPropagation(); setLive(v, true); }} title="Only you can hear this. Tap to let clients listen.">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" /></svg>
              <span>Private</span><b>Make live</b></button>}
            <Link className={`vs-notes ${n ? '' : 'none'}`} href={`/s/${song.id}?v=${v.id}#notes`} onClick={(e) => { e.stopPropagation(); if (onOpen) { e.preventDefault(); onOpen(v); } }} title={n ? `${n} note${n > 1 ? 's' : ''}` : 'No notes yet'}><NoteIcon /><span>{n}</span></Link>
            <span className="vs-label" onClick={(e) => { if (editing === `${v.id}:label`) e.stopPropagation(); }}>{eng && editing === `${v.id}:label` ? <InlineText autoFocus value={v.label} onSave={(t) => rename(v, t)} onDone={() => setEditing(null)} width={3} label={`Rename ${v.label}`} className="vs-lab" /> : <span className="mono">{v.label}</span>}</span>
            <span className="vs-moreWrap" onClick={(e) => e.stopPropagation()}>
              <button className="vs-more" aria-label="More" onClick={() => setMenu(menu === v.id ? null : v.id)}>⋯</button>
              {menu === v.id && (
                <div className="vs-menu" role="menu">
                  <button role="menuitem" onClick={() => { setMenu(null); play(v); }}>{on && pl.playing ? 'Pause' : 'Play'}</button>
                  {eng && !isDemo(v) && project?.id && (isPrivate(project, v)
                    ? <button role="menuitem" onClick={() => setLive(v, true)}>Make live (clients can listen)</button>
                    : <button role="menuitem" onClick={() => setLive(v, false)}>Make private (only you)</button>)}
                  <Link role="menuitem" href={`/s/${song.id}?v=${v.id}`}>Open with notes</Link>
                  {v.storage_path && (eng || project?.allow_download) && <button role="menuitem" onClick={() => download(v)}>Download {v.label}</button>}
                  {v.storage_path && isWavFile(v) && (eng || (project?.allow_download && song.status === 'approved' && song.approved_version === v.id)) && <button role="menuitem" onClick={async () => { setMenu(null); setMsg('Making the MP3…'); try { await downloadMp3(v.id); setMsg(''); pingDownload([v.id]); } catch (e) { setMsg(e.message); } }}>Download MP3 · 256 kbps</button>}
                  {eng && <button role="menuitem" onClick={() => { setMenu(null); setEditing(`${v.id}:name`); }}>Rename</button>}
                  {eng && <button role="menuitem" onClick={() => { setMenu(null); setEditing(`${v.id}:label`); }}>Change number ({v.label})</button>}
                  {canEdit && !isDemo(v) && v.id !== active?.id && <button role="menuitem" onClick={() => reorder([v.id, ...list.filter((x) => !isDemo(x) && x.id !== v.id).map((x) => x.id)])}>Make active (move to top)</button>}
                  {canEdit && !isDemo(v) && list.filter((x) => !isDemo(x)).length > 1 && <>
                    {list.filter((x) => !isDemo(x))[0]?.id !== v.id && <button role="menuitem" onClick={() => move(v, -1)}>Move up</button>}
                    {list.filter((x) => !isDemo(x)).at(-1)?.id !== v.id && <button role="menuitem" onClick={() => move(v, 1)}>Move down</button>}
                  </>}
                  {eng && <button role="menuitem" className="danger" onClick={() => remove(v)}>Delete version</button>}
                </div>
              )}
            </span>
          </div>
        );
      })}
      {!list.length && <p className="muted small" style={{ margin: '4px 0 4px 34px' }}>No versions yet.</p>}
      {msg && <p className="toast-inline" style={{ margin: '4px 0 0 34px' }}>{msg}</p>}
      {just.length > 0 && !busy && <p className="row-actions" style={{ margin: '6px 0 0 34px', alignItems: 'center' }}><span className="muted small">Added. The timeline is updated.</span><NotifyClient deliveries={just} /></p>}
    </div>
  );
}
