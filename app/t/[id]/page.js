'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { zipFromUrls } from '@/lib/streamzip';
import PoweredBy from '@/components/PoweredBy';

const fmt = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${Math.round(b / 1e6)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
const ext = (n) => (String(n).match(/\.([a-z0-9]{1,5})$/i)?.[1] || 'file').toUpperCase();

// The page a send-to-anyone link opens: who sent it, their note, the files, one Download button.
export default function Transfer() {
  const { id } = useParams();
  const [t, setT] = useState(null);
  const [err, setErr] = useState('');
  const [gone, setGone] = useState(null); // expired: who sent it, what, when it ran out
  const [busy, setBusy] = useState('');
  const [got, setGot] = useState(false);
  useEffect(() => {
    fetch(`/api/transfer?id=${encodeURIComponent(id)}`).then((r) => r.json().then((j) => { if (j.expired) { setGone(j); return null; } return r.ok ? j : Promise.reject(new Error(j.error)); })).then((j) => j && setT(j), (e) => setErr(e.message));
  }, [id]);
  const counted = () => { if (got) return; setGot(true); fetch('/api/transfer', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ step: 'got', id }) }).catch(() => {}); };
  const one = (f) => { counted(); const a = document.createElement('a'); a.href = f.url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); };
  const all = async () => {
    if (t.files.length === 1) return one(t.files[0]);
    counted(); setBusy('Getting your files ready…');
    try {
      const blob = await zipFromUrls(t.files.map((f) => ({ path: f.name, url: f.url })), (ev) => setBusy(`Zipping ${Math.min(ev.done + 1, ev.total)} of ${ev.total}…`));
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = href; a.download = `CTRL-ROOM_${String(t.title || t.files[0]?.name?.replace(/\.[a-z0-9]{1,5}$/i, '') || 'Files').replace(/[\\/:*?"<>|]+/g, '-').trim()}.zip`; /* e.g. CTRL-ROOM_Superman Stems.zip */ document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 120000);
      setBusy('');
    } catch (e) { setBusy(''); setErr(`${e.message} Try the files one at a time below.`); }
  };
  const total = t ? t.files.reduce((n, f) => n + (f.size || 0), 0) : 0;
  const days = t ? Math.max(0, Math.ceil((new Date(t.exp) - Date.now()) / 864e5)) : 0;
  return (
    <main className="bigdrop xfer">
      <div className="bdbox has">
        <div className="bdicon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v12M7 11l5 5 5-5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></svg></div>
        {!t && !err && !gone && <p className="bdsub">Loading…</p>}
        {gone && <>
          <h1 className="up">These files expired</h1>
          <p className="bdsub">{gone.title ? <><b>{gone.title}</b> · </> : null}{gone.files} file{gone.files > 1 ? 's' : ''} from <b>{gone.who}</b>, available until {new Date(gone.exp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}.</p>
          <p className="bdsub">Contact your engineer to get them sent again.</p>
          {gone.contact && <div className="dzbtns"><a className="btn primary" href={`mailto:${gone.contact}?subject=${encodeURIComponent(`Can you resend ${gone.title || 'the files'}?`)}&body=${encodeURIComponent(`Hey ${gone.who}, the link for ${gone.title || 'the files'} expired. Could you send it again?`)}`}>Contact {gone.who}</a></div>}
        </>}
        {err && !t && <><h1 className="up">Link unavailable</h1><p className="bdsub">{err}</p></>}
        {t && <>
          <h1 className="up">{t.files.length === 1 ? 'A file for you' : `${t.files.length} files for you`}</h1>
          <div className="xferfrom">
            {t.sender?.photo ? <img src={t.sender.photo} alt="" /> : <span className="xferav" aria-hidden="true">{String(t.who || '?').slice(0, 1).toUpperCase()}</span>}
            <span className="xfername"><b>{t.who}</b>{t.sender?.verified && <svg className="xferok" viewBox="0 0 24 24" aria-label="Verified"><path d="M12 2l2.4 2.1 3.2-.4.9 3.1 2.8 1.6-1.1 3 1.1 3-2.8 1.6-.9 3.1-3.2-.4L12 22l-2.4-2.1-3.2.4-.9-3.1L2.7 15.6l1.1-3-1.1-3 2.8-1.6.9-3.1 3.2.4z" fill="currentColor" /><path d="M8 12.5l2.6 2.5L16 9.5" fill="none" stroke="#0f0f10" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>}</span>
          </div>
          {t.title && <p className="xfertitle">{t.title}</p>}
          <p className="bdsub xfersize">{t.files.length} file{t.files.length === 1 ? '' : 's'} · {fmt(total)}</p>
          {t.message && <p className="xfernote">{t.message}</p>}
          <ul className="bdlist">{t.files.map((f, i) => (
            <li key={i}><em className="xferext">{ext(f.name)}</em><span>{f.name}</span><small>{fmt(f.size)}</small>
              <button type="button" aria-label={`Download ${f.name}`} title="Download" onClick={() => one(f)} disabled={!f.url}>↓</button></li>
          ))}</ul>
          <div className="dzbtns"><button type="button" className="btn primary" onClick={all} disabled={!!busy}>{busy || (t.files.length === 1 ? 'Download' : 'Download all')}</button></div>
          {err && <p className="ferr">{err}</p>}
          <p className="tosline">Available for {days} more day{days === 1 ? '' : 's'}.</p>
        </>}
      </div>
      <PoweredBy />
    </main>
  );
}
