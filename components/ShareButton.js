'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/supabase';

const ICON = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6" /></svg>;

/** Share a song or project as a listen-only link. The engineer can switch sharing on/off and reset the link. */
export default function ShareButton({ kind, id, eng, title, open: openProp, onOpenChange, hideButton = false }) {
  const [openState, setOpenState] = useState(!!openProp);
  const open = openProp ?? openState;
  const setOpen = (o) => { setOpenState(o); onOpenChange?.(o); };
  const [st, setSt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const box = useRef(null);
  const what = kind === 'song' ? 'song' : 'project';

  const call = async (body) => {
    setBusy(true); setMsg('');
    try { setSt(await api('/api/share', { kind, id, ...body })); } catch (e) { setMsg(e.message); }
    setBusy(false);
  };
  useEffect(() => { if (open && !st) call({}); }, [open]); // eslint-disable-line
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', off); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', esc); };
  }, [open]);

  const [copied, setCopied] = useState(false);
  const copy = async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(st.url); ok = true; } catch {
      // older browsers / blocked clipboard: copy from the box instead
      try { const el = box.current?.querySelector('.shlink input'); el?.focus(); el?.select(); ok = document.execCommand('copy'); } catch {}
    }
    if (ok) { setCopied(true); setMsg(''); try { navigator.vibrate?.(15); } catch {} setTimeout(() => setCopied(false), 2200); }
    else setMsg('Couldn’t copy. Press and hold the link to copy it.');
  };
  const native = async () => { try { await navigator.share({ title, url: st.url }); } catch {} };
  const canNative = typeof navigator !== 'undefined' && !!navigator.share;

  return (
    <span className="sharewrap" ref={box}>
      {!hideButton && <button className="gear shareicon" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Share this ${what}`} title="Share">{ICON}</button>}
      {open && (
        <div className="sharepop" role="dialog" aria-label={`Share this ${what}`}>
          <p className="shtitle">Share this {what}</p>
          {!st && !msg && <p className="muted small">Getting the link…</p>}
          {st?.allowed && (
            <div className="row-actions shmain">
              <button className={`btn primary copybtn ${copied ? 'done' : ''}`} onClick={copy} aria-live="polite" title={st.url}>{copied ? '✓ Copied' : 'Copy link'}</button>
              {canNative && <button className="btn" onClick={native}>Share…</button>}
            </div>
          )}
          {st && !st.allowed && !eng && <p className="muted small">Sharing is turned off for this {st.projectSharing ? what : 'project'}.</p>}
          {eng && st && !st.allowed && st.projectSharing !== false && <button className="btn primary" disabled={busy} onClick={() => call({ action: 'set', on: true })}>Turn on sharing</button>}
          {eng && st && kind === 'song' && !st.projectSharing && <p className="muted small">Sharing is off for the whole project. Turn it on from the project page.</p>}
          {eng && st && (
            <details className="shmore">
              <summary>Link settings</summary>
              <div className="shopts">
                {[
                  ['Sharing', st.sharing, () => call({ action: 'set', on: !st.sharing }), 'Anyone with the link can listen. No account needed.'],
                  ['Comments', !!st.comments, () => call({ action: 'comments', on: !st.comments }), 'People with the link can comment and react.'],
                  ['All versions', !!st.versions, () => call({ action: 'versions', on: !st.versions }), 'People can flip between every version and the demo.'],
                  ['Approve button', !!st.approve, () => call({ action: 'approve', on: !st.approve }), 'The artist’s team can approve right from the link.'],
                ].map(([label, on, fn, tip]) => (
                  <label className="shrow" key={label} title={tip}>
                    <b>{label}</b>
                    <button className="switch" role="switch" aria-checked={on} aria-label={label} disabled={busy} onClick={fn}><i /></button>
                  </label>
                ))}
                <div className="shrow">
                  <b>Downloads</b>
                  <div className="seg3" role="radiogroup" aria-label="Who can download from the link">
                    {[['off', 'Off'], ['team', 'Team'], ['anyone', 'Anyone']].map(([m, l]) => (
                      <button key={m} type="button" role="radio" aria-checked={(st.downloads || 'off') === m} disabled={busy} onClick={() => (st.downloads || 'off') !== m && call({ action: 'downloads', mode: m })}>{l}</button>
                    ))}
                  </div>
                </div>
                {st.allowed && <button className="shreset" disabled={busy} onClick={() => { if (confirm('Make a new link? The old one will stop working.')) call({ action: 'reset' }); }}>Reset link</button>}
              </div>
            </details>
          )}
          {msg && <p className="toast-inline">{msg}</p>}
        </div>
      )}
    </span>
  );
}
