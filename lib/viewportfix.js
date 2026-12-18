'use client';
// iPhone fix: after the keyboard closes, iOS sometimes leaves the "layout" screen short by the keyboard's height,
// so things pinned to the bottom (tabs, mini player) float mid-screen until a reload. We measure the real visible
// screen and push them back down (--vvfix), and give iOS a nudge to recompute when a text box loses focus.
export function startViewportFix() {
  if (typeof window === 'undefined' || !window.visualViewport) return () => {};
  const vv = window.visualViewport, root = document.documentElement;
  let raf = 0;
  const apply = () => {
    raf = 0;
    const gap = Math.round(vv.height + vv.offsetTop - window.innerHeight); // > 0 only when iOS got it wrong
    root.style.setProperty('--vvfix', `${gap > 1 ? gap : 0}px`);
  };
  const soon = () => { if (!raf) raf = requestAnimationFrame(apply); };
  const blur = (e) => {
    if (!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') && !e.target?.isContentEditable) return;
    setTimeout(() => { window.scrollTo(window.scrollX, window.scrollY); apply(); }, 60);
    setTimeout(apply, 400);
  };
  vv.addEventListener('resize', soon); vv.addEventListener('scroll', soon); window.addEventListener('resize', soon);
  window.addEventListener('orientationchange', soon); document.addEventListener('focusout', blur, true);
  document.addEventListener('visibilitychange', soon);
  apply();
  return () => { vv.removeEventListener('resize', soon); vv.removeEventListener('scroll', soon); window.removeEventListener('resize', soon); window.removeEventListener('orientationchange', soon); document.removeEventListener('focusout', blur, true); document.removeEventListener('visibilitychange', soon); };
}
