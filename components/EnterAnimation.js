'use client';
import { useEffect, useState } from 'react';

const KEY = 'ctrl-room:enter';
export const markEntering = () => { try { sessionStorage.setItem(KEY, '1'); } catch {} };
if (typeof window !== 'undefined' && /access_token=|type=magiclink/.test(window.location.hash)) markEntering();

/** The logo, dimmed, with light sweeping across it until things load (pure CSS, so it moves even before the app's code has started). done=true fills it and fades out. */
export function LogoLoader({ done = false, onGone }) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => { setGone(true); onGone?.(); }, 650);
    return () => clearTimeout(t);
  }, [done]); // eslint-disable-line
  if (gone) return null;
  return (
    <div className={`lload ${done ? 'out' : ''}`} role="progressbar" aria-label="Loading CTRL ROOM">
      <div className="lload-logo">
        <img src="/logo.png" alt="" className="lload-dim" />
        <img src="/logo.png" alt="" className="lload-fill" />
      </div>
      <span className="lload-bar" aria-hidden="true"><i /></span>
    </div>
  );
}

/** After signing in: the loader stays up until the first data is in. */
export default function EnterAnimation({ active, ready }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!active) return;
    let go = false;
    try { go = sessionStorage.getItem(KEY) === '1'; sessionStorage.removeItem(KEY); } catch {}
    if (go) setShow(true);
  }, [active]);
  if (!show) return null;
  return <LogoLoader done={ready} onGone={() => setShow(false)} />;
}
