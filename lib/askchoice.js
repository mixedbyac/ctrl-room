// A small question box with a few buttons, without React: askChoice({ title, body, choices: [{ k, label, primary }] }) resolves to the k picked.
// Used mid-upload, where no component is around to render a dialog. Esc or clicking outside picks the last choice.
export function askChoice({ title, body, choices }) {
  if (typeof document === 'undefined') return Promise.resolve(choices[0]?.k);
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'askc';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    const box = document.createElement('div');
    box.className = 'askc-box';
    const h = document.createElement('b'); h.textContent = title; box.appendChild(h);
    if (body) { const p = document.createElement('p'); p.textContent = body; box.appendChild(p); }
    const row = document.createElement('div'); row.className = 'askc-acts';
    const done = (k) => { document.removeEventListener('keydown', key); wrap.classList.add('out'); setTimeout(() => wrap.remove(), 160); resolve(k); };
    choices.forEach((c) => {
      const b = document.createElement('button');
      b.className = `btn small ${c.primary ? 'primary' : 'quiet'}`;
      b.textContent = c.label;
      b.onclick = () => done(c.k);
      row.appendChild(b);
    });
    box.appendChild(row);
    wrap.appendChild(box);
    wrap.onclick = (e) => { if (e.target === wrap) done(choices[choices.length - 1].k); };
    const key = (e) => { if (e.key === 'Escape') done(choices[choices.length - 1].k); };
    document.addEventListener('keydown', key);
    document.body.appendChild(wrap);
    setTimeout(() => row.querySelector('.primary')?.focus(), 30);
  });
}
