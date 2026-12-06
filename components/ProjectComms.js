'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useLive } from '@/lib/live';
import { ago } from '@/lib/format';

const SHOW = 10;
const firstName = (s) => String(s || '').replace(/\s*\(.*?\)\s*/g, ' ').trim().split(/\s+/)[0] || 'Client';

const ICONS = {
  note: <path d="M4 5h16v11H9l-5 4z" />,
  reply: <path d="M9 14L4 9l5-5M4 9h10a6 6 0 016 6v5" />,
  update: <><path d="M4 11l16-7-5 16-3-7z" /></>,
  text: <><rect x="6" y="3" width="12" height="18" rx="3" /><path d="M10 17h4" /></>,
  files: <path d="M12 3v12M7 10l5 5 5-5M5 20h14" />,
  money: <><circle cx="12" cy="12" r="9" /><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2" /></>,
};
const Icon = ({ k }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[k] || ICONS.update}</svg>;
export const CommsIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h11v8H7l-4 3zM10 17h7l4 3V9h-4" /></svg>;

/**
 * COMMS: everything that went back and forth on a project, as one short timeline, folded like Nerd stuff.
 * Notes don't show their text here, just that they happened ("Kristian left 5 notes on v2"); updates, texts,
 * file sends, downloads and invoices show as written. Click a line to open that song right there.
 */
export default function ProjectComms({ songs, eng, onOpen }) {
  const [open, setOpen] = useState(() => { try { return localStorage.getItem('ctrl-room:comms') === '1'; } catch { return false; } });
  const [items, setItems] = useState(null);
  const [all, setAll] = useState(false);
  const ids = songs.map((s) => s.id).join(',');
  const load = () => {
    if (!ids) { setItems([]); return; }
    const sb = supabase(), list = ids.split(',');
    Promise.all([
      sb.from('notes').select('id, song_id, version_id, parent_id, author_name, author_email, from_client, created_at').in('song_id', list).order('created_at', { ascending: false }).limit(300),
      sb.from('updates').select('id, song_id, body, from_client, texted, created_at').in('song_id', list).order('created_at', { ascending: false }).limit(150),
    ]).then(([{ data: ns }, { data: us }]) => setItems(build(ns || [], us || [])));
  };
  useEffect(() => { if (open) load(); }, [ids, open]); // eslint-disable-line
  useLive(() => { if (open) load(); });
  const toggle = () => { setOpen(!open); try { localStorage.setItem('ctrl-room:comms', open ? '0' : '1'); } catch {} };

  const song = (id) => songs.find((s) => s.id === id);
  const vlabel = (sid, vid) => (song(sid)?.versions || []).find((v) => v.id === vid)?.label || '';
  const who = (n) => (n.from_client ? firstName(n.author_name || (n.author_email || '').split('@')[0]) : eng ? 'You' : 'Your engineer');

  // a run of notes from one person on one version within a few hours reads as one line
  function build(ns, us) {
    const out = [];
    for (const n of [...ns].sort((a, b) => b.created_at.localeCompare(a.created_at))) {
      const key = `${n.song_id}|${n.version_id}|${who(n)}|${n.parent_id ? 'r' : 'n'}`;
      const last = out.find((o) => o.key === key && Math.abs(new Date(o.from).getTime() - new Date(n.created_at).getTime()) < 4 * 3600e3);
      if (last) { last.count++; last.from = n.created_at; continue; }
      out.push({ kind: n.parent_id ? 'reply' : 'note', key, song_id: n.song_id, version_id: n.version_id, who: who(n), client: n.from_client, count: 1, at: n.created_at, from: n.created_at });
    }
    for (const u of us) {
      const b = u.body || '';
      const kind = u.texted ? 'text' : /invoice|paid/i.test(b) ? 'money' : /file|download|demo/i.test(b) ? 'files' : 'update';
      out.push({ kind, song_id: u.song_id, who: u.from_client ? 'Client' : eng ? 'You' : 'Your engineer', client: u.from_client, body: b, texted: u.texted, at: u.created_at });
    }
    return out.sort((a, b) => b.at.localeCompare(a.at));
  }
  const line = (it) => {
    const v = vlabel(it.song_id, it.version_id);
    if (it.kind === 'note') return <><b>{it.who}</b> left {it.count > 1 ? `${it.count} notes` : 'a note'}{v ? <> on <b>{v}</b></> : null}</>;
    if (it.kind === 'reply') return <><b>{it.who}</b> {it.count > 1 ? `replied ${it.count} times` : 'replied'}{v ? <> on <b>{v}</b></> : null}</>;
    return <><b>{it.who}</b> <span className="commsbody">{it.body}</span>{it.texted ? <em> · texted</em> : null}</>;
  };
  const shown = items ? (all ? items : items.slice(0, SHOW)) : [];
  return (
    <div className="comms">
      <button className={`nerdbtn commsbtn ${open ? 'on' : ''}`} onClick={toggle} aria-expanded={open}>
        <CommsIcon />Comms<span className="vp-chev" aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="commspanel">
          {items === null ? <p className="muted small">Loading…</p> : !items.length ? <p className="muted small">Nothing yet. Notes, replies and updates on this project show up here.</p> : (
            <ul className="commslist">
              {shown.map((it, i) => (
                <li key={i}>
                  <button className={`commsrow ${it.client ? 'them' : 'us'}`} onClick={() => onOpen?.(it.song_id, it.version_id || null)}>
                    <span className={`commsico k-${it.kind}`}><Icon k={it.kind} /></span>
                    <span className="commsline">{line(it)}</span>
                    <span className="commsong">{song(it.song_id)?.title || ''}</span>
                    <span className="cwhen">{ago(it.at)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {items && items.length > SHOW && <button className="pnmore" onClick={() => setAll(!all)}>{all ? 'Show less' : `Show all ${items.length}`}</button>}
        </div>
      )}
    </div>
  );
}
