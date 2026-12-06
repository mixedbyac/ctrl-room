'use client';
import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppShell';

const KEY = 'ctrl-room:getapp-hidden';

/**
 * For listeners on a share link who haven't made an account: a quiet card that says signing up is the better way
 * (get told when a new mix lands, keep notes in one place) and how to put CTRL ROOM on their phone's home screen.
 * Hidden once dismissed, once signed in, or when already opened from the home screen.
 */
export default function GetTheApp({ next }) {
  const { session } = useApp();
  const [show, setShow] = useState(false);
  const [os, setOs] = useState('other');
  const [steps, setSteps] = useState(false);
  useEffect(() => {
    if (session !== null) return; // signed in (or not known yet)
    let hidden = false; try { hidden = Number(localStorage.getItem(KEY) || 0) > Date.now(); } catch {}
    const installed = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone;
    if (hidden || installed) return;
    const ua = navigator.userAgent || '';
    setOs(/iPhone|iPad|iPod/.test(ua) ? 'ios' : /Android/.test(ua) ? 'android' : 'other');
    const t = setTimeout(() => setShow(true), 2500); // after they've had a moment with the music
    return () => clearTimeout(t);
  }, [session]);
  if (!show) return null;
  const hide = () => { setShow(false); try { localStorage.setItem(KEY, String(Date.now() + 14 * 864e5)); } catch {} };
  const href = `/signup?next=${encodeURIComponent(next || '/')}`;
  return (
    <aside className="getapp" role="complementary" aria-label="Get CTRL ROOM">
      <button className="getapp-x" onClick={hide} aria-label="Not now">×</button>
      <img src="/icon-192.png" alt="" className="getapp-icon" />
      <div className="getapp-body">
        <b>It’s better with an account</b>
        <span>Get a heads-up when a new mix lands, and keep every note and version in one place. Free, no password.</span>
        <div className="getapp-acts">
          <a className="btn small primary" href={href}>Sign up</a>
          {os !== 'other' && <button className="btn small quiet" onClick={() => setSteps(!steps)} aria-expanded={steps}>Add to home screen</button>}
        </div>
        {steps && (os === 'ios' ? (
          <ol className="getapp-steps">
            <li>Tap <b>Share</b> <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1" /></svg> at the bottom of Safari.</li>
            <li>Scroll down and tap <b>Add to Home Screen</b>.</li>
            <li>Tap <b>Add</b>. CTRL ROOM opens like an app from now on.</li>
          </ol>
        ) : (
          <ol className="getapp-steps">
            <li>Tap the <b>⋮</b> menu in Chrome.</li>
            <li>Tap <b>Add to Home screen</b> (or <b>Install app</b>).</li>
            <li>Tap <b>Add</b>. CTRL ROOM opens like an app from now on.</li>
          </ol>
        ))}
      </div>
    </aside>
  );
}
