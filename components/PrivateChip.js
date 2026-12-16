'use client';
import { useEffect, useRef, useState } from 'react';

/** A quiet lock on a private version. Hover (or a first tap) shows "Make live"; the next tap releases it. */
export default function PrivateChip({ label, onLive, className = '' }) {
  const [arm, setArm] = useState(false), [busy, setBusy] = useState(false);
  const t = useRef(null);
  useEffect(() => () => clearTimeout(t.current), []);
  const click = async (e) => {
    e.stopPropagation(); e.preventDefault();
    if (busy) return;
    const hover = typeof window !== 'undefined' && window.matchMedia?.('(hover: hover)').matches; // with a mouse, hovering already showed Make live
    if (!arm && !hover) { setArm(true); clearTimeout(t.current); t.current = setTimeout(() => setArm(false), 3500); return; }
    setBusy(true);
    try { await onLive(); } finally { setBusy(false); setArm(false); }
  };
  return (
    <button className={`pchip ${arm ? 'armed' : ''} ${className}`} onClick={click} onMouseLeave={() => setArm(false)}
      aria-label={arm ? `Make ${label || 'this version'} live` : `${label || 'This version'} is private. Tap to make it live`} title="Only you can hear this">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {arm ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 018 0v3" /></>}
      </svg>
      <span className="pchip-t">{busy ? 'Going live…' : arm ? 'Make live' : label ? `${label} private` : 'Private'}</span>
    </button>
  );
}
