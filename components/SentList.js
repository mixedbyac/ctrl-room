'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/supabase';

const fmt = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${Math.round(b / 1e6)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
const when = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

/** Files you've sent to anyone: who to, how big, downloaded or not, when it expires. Copy the link again or end it early. */
export default function SentList({ onCount }) {
  const [list, setList] = useState(null);
  const [copied, setCopied] = useState('');
  const load = () => api('/api/transfer', { step: 'list', files: [{}] }).then((r) => { setList(r.sent); onCount?.(r.sent.length); }).catch(() => setList([]));
  useEffect(() => { load(); const on = () => load(); window.addEventListener('ctrl-room:sent', on); return () => window.removeEventListener('ctrl-room:sent', on); }, []); // eslint-disable-line
  if (list === null) return <p className="muted">Loading…</p>;
  if (!list.length) return <div className="empty-state"><strong>Nothing sent yet</strong>Use Send files above. Everything you send shows up here.</div>;
  const copy = async (x) => { try { await navigator.clipboard.writeText(x.url); setCopied(x.id); setTimeout(() => setCopied(''), 2000); } catch {} };
  const end = async (x) => { if (!confirm('End this link now? People won’t be able to download from it anymore.')) return; await api('/api/transfer', { step: 'end', id: x.id, files: [{}] }); load(); };
  return (
    <ul className="sentlist">
      {list.map((x) => {
        const live = new Date(x.exp) > new Date();
        return (
          <li key={x.id} className={live ? '' : 'gone'}>
            <div className="sentmain">
              <b>{x.title || x.names.join(', ') || `${x.files} files`}</b>
              <small>{x.files} file{x.files > 1 ? 's' : ''} · {fmt(x.bytes)} · {x.to.length ? `to ${x.to.join(', ')}` : 'link only'} · sent {when(x.at)}</small>
            </div>
            <span className={`sentstate ${x.downloads ? 'got' : ''}`}>{x.downloads ? `Downloaded${x.downloads > 1 ? ` ×${x.downloads}` : ''}` : live ? 'Not downloaded yet' : 'Expired'}</span>
            <span className="sentexp">{live ? `Expires ${when(x.exp)}` : `Ended ${when(x.exp)}`}</span>
            <div className="sentacts">
              {live && <button className="btn small" onClick={() => copy(x)}>{copied === x.id ? '✓ Copied' : 'Copy link'}</button>}
              {live && <button className="btn small quiet" onClick={() => end(x)}>End</button>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
