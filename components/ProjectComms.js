'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useLive } from '@/lib/live';
import { hashStr } from '@/lib/art';
import { ago } from '@/lib/format';

const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const initials = (s) => String(s || '?').replace(/\(.*?\)/g, '').split(/[\s._@-]+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';
const SHOW = 8;

/** COMMS: the latest back-and-forth on a project's songs, newest first, at the bottom of the project page. Click one to open it on its song. */
export default function ProjectComms({ songs, eng, onOpen }) {
  const [notes, setNotes] = useState(null);
  const [all, setAll] = useState(false);
  const ids = songs.map((s) => s.id).join(',');
  const load = () => {
    if (!ids) { setNotes([]); return; }
    supabase().from('notes').select('id, song_id, version_id, parent_id, t, body, author_name, author_email, from_client, resolved, created_at')
      .in('song_id', ids.split(',')).order('created_at', { ascending: false }).limit(60)
      .then(({ data }) => setNotes(data || []));
  };
  useEffect(load, [ids]); // eslint-disable-line
  useLive(load);
  if (!notes?.length) return null;
  const song = (id) => songs.find((s) => s.id === id);
  const vlabel = (s, vid) => (s?.versions || []).find((v) => v.id === vid)?.label || '';
  const who = (n) => n.author_name || (n.from_client ? (n.author_email || 'Client').split('@')[0] : eng ? 'You' : 'Your engineer');
  const shown = all ? notes : notes.slice(0, SHOW);
  return (
    <section className="comms" aria-label="Comms">
      <div className="commshead"><b>Comms</b><span className="muted small">Latest notes and replies across this project</span></div>
      <ul className="commslist">
        {shown.map((n) => {
          const s = song(n.song_id), name = who(n);
          return (
            <li key={n.id}>
              <button className={`commsrow ${n.resolved && eng ? 'done' : ''}`} onClick={() => onOpen?.(n.song_id, n.version_id)}>
                <span className="cav" style={{ '--h': hashStr(String(name)) % 360 }} aria-hidden="true">{initials(name)}</span>
                <span className="commsmain">
                  <span className="commsmeta"><b>{name}</b>{n.parent_id ? <em>replied</em> : null}<span className="commsong">{s?.title || 'Song'}{vlabel(s, n.version_id) ? ` · ${vlabel(s, n.version_id)}` : ''}</span><span className="cwhen">{ago(n.created_at)}</span></span>
                  <span className="commstext">{n.t != null && !n.parent_id ? <span className="ctime">{mmss(n.t)}</span> : null}{n.body}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {notes.length > SHOW && <button className="pnmore" onClick={() => setAll(!all)}>{all ? 'Show less' : `Show more (${notes.length - SHOW})`}</button>}
    </section>
  );
}
