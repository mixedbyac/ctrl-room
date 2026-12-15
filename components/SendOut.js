'use client';
import { useRef, useState } from 'react';
import { api } from '@/lib/supabase';
import { uploadWithProgress, fmtSpeed, fmtLeft } from '@/lib/upload';
import { fmtBytes } from '@/lib/format';
import { useApp } from '@/components/AppShell';

const fmt = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${Math.round(b / 1e6)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);

/**
 * Send files out, two ways:
 *  - Anyone (like WeTransfer): upload, get a link to copy, and optionally email it to people. Link lasts 30 days.
 *  - A project's team: the artist's team gets an email with a download button for each file (14 days).
 */
export default function SendOut({ projectId = null, title = '' }) {
  const { projects = [] } = useApp() || {};
  const [mode, setMode] = useState(projectId ? 'team' : 'anyone');
  const [pid, setPid] = useState(projectId || '');
  const [files, setFiles] = useState([]);
  const [to, setTo] = useState('');
  const [name, setName] = useState('');
  const [days, setDays] = useState(14);
  const [more, setMore] = useState(false); // title, message and expiry stay tucked away unless you want them
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState('');
  const [pct, setPct] = useState(0);
  const [prog, setProg] = useState(null); // { i, n, name, sent, speed, left } while files go up
  const [msg, setMsg] = useState('');
  const [link, setLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [hot, setHot] = useState(false);
  const input = useRef(null), folder = useRef(null), stop = useRef(null);
  const locked = !!link; // a link was just made: the form greys out and stays as a record of what's in it
  const add = (list) => { if (link) return; setFiles((fs) => [...fs, ...Array.from(list || []).filter((f) => f.size > 0)].slice(0, 200)); };
  const total = files.reduce((n, f) => n + f.size, 0);
  // the title, unless you type one: the folder's name, or the file's name (no extension)
  const bare = (n) => String(n || '').replace(/\.[a-z0-9]{1,5}$/i, '');
  const autoTitle = !files.length ? '' : files[0].webkitRelativePath ? files[0].webkitRelativePath.split('/')[0] : files.length === 1 ? bare(files[0].name) : `${bare(files[0].name)} + ${files.length - 1} more`;

  // uploads every file with one shared progress bar (by bytes), speed and time left
  const upload = async (slots) => {
    let done = 0;
    for (let i = 0; i < slots.length; i++) {
      const f = files[i];
      const { error } = await uploadWithProgress({ path: slots[i].path, token: slots[i].token, file: f, signal: stop.current?.signal, onProgress: (e) => {
        setPct((done + e.sent) / total);
        setProg({ i: i + 1, n: slots.length, name: (f.name || '').split('/').pop(), sent: done + e.sent, speed: e.speed, left: e.left });
        setBusy('Uploading');
      } });
      if (error) throw error.canceled ? Object.assign(new Error('Canceled.'), { canceled: true }) : new Error(`${f.name}: ${error.message}`);
      done += f.size;
    }
  };

  const send = async () => {
    if (!files.length) return setMsg('Add at least one file.');
    if (mode === 'team' && !pid) return setMsg('Pick the project to send to.');
    const emails = to.split(/[\s,;]+/).map((e) => e.trim()).filter(Boolean);
    const bad = emails.find((e) => !/^\S+@\S+\.\S+$/.test(e));
    if (bad) return setMsg(`“${bad}” doesn’t look like an email.`);
    setMsg(''); setLink(''); setPct(0); setProg(null); setBusy('Getting ready…');
    stop.current = new AbortController();
    try {
      const meta = files.map((f) => ({ name: f.webkitRelativePath || f.name, size: f.size }));
      if (mode === 'anyone') {
        const { id, slots } = await api('/api/transfer', { step: 'start', files: meta });
        await upload(slots);
        setBusy(emails.length ? 'Emailing…' : 'Making your link…');
        const r = await api('/api/transfer', { step: 'done', id, to: emails, title: name.trim() || autoTitle, message, days, files: slots.map((s, i) => ({ path: s.path, name: meta[i].name, size: meta[i].size })) });
        setLink(r.url);
        try { window.dispatchEvent(new Event('ctrl-room:sent')); } catch {}
        try { await navigator.clipboard.writeText(r.url); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch {}
        const until = new Date(r.exp).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
        setMsg(`${emails.length ? (r.sent ? `Sent to ${r.sent} ${r.sent === 1 ? 'person' : 'people'}, and the link is copied.` : `The link is ready (copied), but the email didn’t go out${r.reason ? `: ${r.reason}` : ''}.`) : 'Link copied. Paste it anywhere.'} It works until ${until}.`);
      } else {
        const { slots } = await api('/api/sendout', { step: 'start', projectId: pid, files: meta });
        await upload(slots);
        setBusy('Emailing the artist…');
        const r = await api('/api/sendout', { step: 'done', projectId: pid, message, files: slots.map((s, i) => ({ path: s.path, name: files[i].name, size: files[i].size })) });
        setMsg(`Sent ${r.files} file${r.files > 1 ? 's' : ''} to ${r.sent} ${r.sent === 1 ? 'person' : 'people'}. You’ll get a confirmation too.`);
      }
      if (mode === 'team') { setFiles([]); setMessage(''); setTo(''); setName(''); }
    } catch (e) { setMsg(e.canceled ? 'Canceled. Nothing was sent.' : e.message); }
    setBusy(''); setPct(0); stop.current = null;
  };
  // stops an upload in the middle; with nothing uploading, clears the form
  const cancel = () => {
    if (busy && stop.current) { stop.current.abort(); return; }
    setFiles([]); setTo(''); setName(''); setMessage(''); setMsg(''); setLink(''); setDays(14);
  };

  return (
    <div className={`panel sendout ${hot ? 'hot' : ''}`} style={{ marginBottom: 24 }}
      onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setHot(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHot(false); }}
      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setHot(false); add(e.dataTransfer?.files); }}>
      <div className="sohead">
        <h3>Send files</h3>
        {!projectId && (
          <div className="seg3" role="radiogroup" aria-label="Send to">
            <button type="button" role="radio" aria-checked={mode === 'anyone'} onClick={() => setMode('anyone')}>Anyone · link</button>
            <button type="button" role="radio" aria-checked={mode === 'team'} onClick={() => setMode('team')}>An artist’s team</button>
          </div>
        )}
      </div>
      <p className="muted small" style={{ margin: 0 }}>{mode === 'anyone' ? 'Get a link to copy, or email it. You’ll hear when it’s downloaded.' : 'The artist’s team gets an email with a download for each file.'}</p>
      {mode === 'team' && !projectId && (
        <div className="fld"><label htmlFor="so-p">Project</label>
          <select id="so-p" value={pid} onChange={(e) => setPid(e.target.value)}>
            <option value="">Pick a project…</option>
            {projects.filter((p) => !p.archived).map((p) => <option key={p.id} value={p.id}>{p.artist ? `${p.artist} · ` : ''}{p.title}</option>)}
          </select></div>
      )}
      <fieldset className={`soform ${locked ? 'locked' : ''}`} disabled={locked || !!busy}>
      <button type="button" className="sendoutdrop" onClick={() => input.current?.click()} disabled={!!busy}>
        {files.length ? `${files.length} file${files.length > 1 ? 's' : ''} · ${fmt(total)} · tap to add more` : 'Drop files or a folder here, or tap to pick'}
      </button>
      {!busy && <button type="button" className="link small" style={{ justifySelf: 'start' }} onClick={() => folder.current?.click()}>Pick a folder instead</button>}
      {files.length > 0 && <ul className="sendoutlist">{files.map((f, i) => <li key={i}><span>{f.webkitRelativePath || f.name}</span><small>{fmt(f.size)}</small><button type="button" className="link small" onClick={() => setFiles((fs) => fs.filter((_, k) => k !== i))} disabled={!!busy}>Remove</button></li>)}</ul>}
      {mode === 'anyone' && <div className="fld"><label htmlFor="so-n">Title</label><input id="so-n" value={name} onChange={(e) => setName(e.target.value)} placeholder={autoTitle ? `${autoTitle} (from the file name)` : 'Name this send, e.g. Superman stems'} /></div>}
      {mode === 'anyone' && <div className="fld"><label htmlFor="so-to">Email to <span className="opt">optional</span></label><input id="so-to" type="email" multiple value={to} onChange={(e) => setTo(e.target.value)} placeholder="name@email.com, another@email.com" /></div>}
      <button type="button" className="link small somore" onClick={() => setMore(!more)} aria-expanded={more}>{more ? 'Fewer options' : `More options${mode === 'anyone' ? ` · expires in ${days === 7 ? '1 week' : days === 14 ? '2 weeks' : `${days} day${days > 1 ? 's' : ''}`}` : ''}`}</button>
      {more && <>
        {mode === 'anyone' && <>
          <div className="fld"><label>Link expires</label>
            <div className="seg3 sodays" role="radiogroup" aria-label="Link expires after">
              {[[1, '1 day'], [3, '3 days'], [7, '1 week'], [14, '2 weeks'], [30, '30 days'], [90, '90 days']].map(([d, l]) => (
                <button key={d} type="button" role="radio" aria-checked={days === d} onClick={() => setDays(d)}>{l}</button>
              ))}
            </div></div>
        </>}
        <div className="fld"><label htmlFor="so-m">Message <span className="opt">optional</span></label><textarea id="so-m" rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={title ? `Here are the stems for ${title}…` : 'Here are your files…'} /></div>
      </>}
      </fieldset>
      {busy && (() => {
        const up = busy === 'Uploading' && prog; const p = up ? Math.min(1, pct) : 1;
        return (
          <div className={`soup ${up ? '' : 'wait'}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={up ? Math.round(p * 100) : undefined} aria-label="Upload progress">
            <div className="souphead">
              <span className="soupct">{up ? Math.floor(p * 100) : ''}{up && <small>%</small>}{!up && <span className="soupwait">{busy}</span>}</span>
              {up && <span className="soupmeta">{[fmtSpeed(prog.speed), fmtLeft(prog.left)].filter(Boolean).join(' · ') || 'Starting…'}</span>}
            </div>
            <div className="soutrack"><i style={{ transform: `scaleX(${up ? Math.max(0.012, p) : 1})` }} /></div>
            {up && <div className="soupfoot"><span className="soupname">{prog.name}</span><span>{prog.n > 1 ? `${prog.i} of ${prog.n} · ` : ''}{fmtBytes(prog.sent)} of {fmtBytes(total)}</span></div>}
          </div>
        );
      })()}
      <div className="row-actions soacts">
        {locked ? <button className="btn primary" onClick={cancel}>New send</button>
          : <button className="btn primary" onClick={send} disabled={!!busy || !files.length}>{busy ? 'Sending…' : mode === 'anyone' ? (to.trim() ? 'Send' : 'Get a link') : 'Send to artist'}</button>}
        {!locked && (busy || files.length > 0 || to || message || name) && <button className="btn" onClick={cancel}>Cancel</button>}
      </div>
      {link && (
        <div className="share-link"><code>{link}</code>
          <button className={`btn copybtn ${copied ? 'done' : ''}`} onClick={async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2200); } catch {} }}>{copied ? '✓ Copied' : 'Copy'}</button>
          <a className="btn" href={link} target="_blank" rel="noreferrer">Open</a>
        </div>
      )}
      {msg && <p className="toast-inline">{msg}</p>}
      <input ref={input} type="file" multiple className="vh" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
      <input ref={folder} type="file" multiple webkitdirectory="" className="vh" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
    </div>
  );
}
