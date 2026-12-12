// Generated cover art, as plain RGB pixels, so the browser (lib/art.js, canvas) and the server (lib/artsvg.js, link previews)
// draw exactly the same picture from a seed. Same vibe everywhere (soft light, colour fields, a little grain),
// in several looks: glowing blobs, aurora bands, a horizon with a sun, a four-corner mesh, a light pastel wash, a diagonal split.

export function rng(seed) {
  let s = (Number(seed) >>> 0) || 1;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export function hslRgb(h, s, l) {
  h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => 255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))));
  return [f(0), f(8), f(4)];
}

export const STYLES = ['blobs', 'aurora', 'horizon', 'mesh', 'pastel', 'split'];

/** RGB pixels (Float32Array, size×size×3) for a seed. */
export function artPixels(seed, size) {
  const r = rng(seed);
  // the look and the colour scheme come from their own little sequence, so they don't disturb the rest
  const pick = rng((Number(seed) >>> 0) ^ 0x9e3779b9);
  pick(); const style = STYLES[Math.floor(pick() * STYLES.length)];
  const scheme = pick(); // < .4 complementary, < .75 analogous, else split-complementary

  const h = r() * 360;
  const comp = scheme < 0.4 ? h + 150 + r() * 60 : scheme < 0.75 ? h + 30 + r() * 40 : h + 120 + r() * 30;
  const side = scheme < 0.75 ? h + (r() < 0.5 ? -40 : 40) : h - 120 - r() * 30;
  const pal = [
    [h, 55 + r() * 20, 62 + r() * 12], [comp, 55 + r() * 25, 48 + r() * 12],
    [side, 45 + r() * 20, 38 + r() * 10], [h, 60, 78], [comp + 20, 40, 30],
  ];
  const rgb = pal.map(([a, b, c]) => hslRgb(a, b, c));
  const px = new Float32Array(size * size * 3);
  const fill = ([cr, cg, cb]) => { for (let i = 0; i < px.length; i += 3) { px[i] = cr; px[i + 1] = cg; px[i + 2] = cb; } };
  const mix = (o, c, a) => { px[o] += (c[0] - px[o]) * a; px[o + 1] += (c[1] - px[o + 1]) * a; px[o + 2] += (c[2] - px[o + 2]) * a; };
  const blob = (x, y, rad, c, k = 1) => {
    const x0 = Math.max(0, Math.floor(x - rad)), x1 = Math.min(size, Math.ceil(x + rad)), y0 = Math.max(0, Math.floor(y - rad)), y1 = Math.min(size, Math.ceil(y + rad));
    for (let j = y0; j < y1; j++) { const dy = j + 0.5 - y; for (let i = x0; i < x1; i++) { const dx = i + 0.5 - x, t = Math.sqrt(dx * dx + dy * dy) / rad; if (t >= 1) continue;
      const a = (t < 0.55 ? 0.95 - (0.5 * t) / 0.55 : 0.45 * (1 - (t - 0.55) / 0.45)) * k; mix((j * size + i) * 3, c, a); } }
  };

  if (style === 'blobs') {
    fill(hslRgb(h, 35, 16));
    for (let k = 0; k < 9; k++) { const x = r() * size, y = r() * size, rad = size * (0.35 + r() * 0.55); blob(x, y, rad, rgb[k % rgb.length]); }
  } else if (style === 'aurora') {
    fill(hslRgb(h + 200, 40, 10));
    for (let k = 0; k < 4; k++) {
      const c = rgb[k % 3], yc = size * (0.2 + r() * 0.6), amp = size * (0.08 + r() * 0.12), fr = (0.35 + r() * 0.8) * Math.PI * 2 / size, ph = r() * 6.28, w = size * (0.16 + r() * 0.16);
      for (let i = 0; i < size; i++) { const mid = yc + Math.sin(i * fr + ph) * amp; for (let j = 0; j < size; j++) { const d = Math.abs(j - mid) / w; if (d < 2.2) mix((j * size + i) * 3, c, 0.75 * Math.exp(-d * d * 1.1)); } }
    }
    for (let k = 0; k < 3; k++) blob(r() * size, r() * size, size * (0.3 + r() * 0.3), rgb[3 + (k % 2)], 0.35);
  } else if (style === 'horizon') {
    const top = hslRgb(side, 45, 14), bot = rgb[0];
    for (let j = 0; j < size; j++) { const t = Math.pow(j / size, 1.4); const c = [top[0] + (bot[0] - top[0]) * t, top[1] + (bot[1] - top[1]) * t, top[2] + (bot[2] - top[2]) * t]; for (let i = 0; i < size; i++) { const o = (j * size + i) * 3; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; } }
    blob(size * (0.3 + r() * 0.4), size * (0.55 + r() * 0.2), size * (0.28 + r() * 0.12), hslRgb(comp, 80, 70), 1);
    blob(size * r(), size * (0.75 + r() * 0.2), size * 0.7, rgb[2], 0.7);
    for (let k = 0; k < 3; k++) blob(r() * size, r() * size * 0.5, size * (0.2 + r() * 0.3), rgb[4], 0.3);
  } else if (style === 'mesh') {
    const cs = [rgb[0], rgb[1], rgb[2], rgb[3]].sort(() => r() - 0.5), sw = 0.08 + r() * 0.12, sp = r() * 6.28;
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      let u = i / size, v = j / size; const du = Math.sin(v * 6.28 + sp) * sw, dv = Math.cos(u * 6.28 + sp) * sw; u = Math.min(1, Math.max(0, u + du)); v = Math.min(1, Math.max(0, v + dv));
      const o = (j * size + i) * 3;
      for (let ch = 0; ch < 3; ch++) px[o + ch] = (cs[0][ch] * (1 - u) + cs[1][ch] * u) * (1 - v) + (cs[2][ch] * (1 - u) + cs[3][ch] * u) * v;
    }
    for (let k = 0; k < 3; k++) blob(r() * size, r() * size, size * (0.25 + r() * 0.3), rgb[4], 0.45);
  } else if (style === 'pastel') {
    fill(hslRgb(h, 35, 86));
    for (let k = 0; k < 7; k++) { const [ph, ps] = pal[k % 3]; blob(r() * size, r() * size, size * (0.3 + r() * 0.5), hslRgb(ph, ps + 10, 58 + r() * 14), 0.9); }
  } else { // split
    fill(hslRgb(h, 30, 12));
    const ang = r() * Math.PI, nx = Math.cos(ang), ny = Math.sin(ang), off = (r() - 0.5) * 0.3 * size, a1 = rgb[0], a2 = rgb[1];
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const d = ((i - size / 2) * nx + (j - size / 2) * ny - off) / (size * 0.18);
      const t = 1 / (1 + Math.exp(-d * 2.2));
      const o = (j * size + i) * 3;
      for (let ch = 0; ch < 3; ch++) px[o + ch] = a1[ch] * (1 - t) + a2[ch] * t;
    }
    for (let k = 0; k < 5; k++) blob(r() * size, r() * size, size * (0.2 + r() * 0.4), rgb[2 + (k % 3)], 0.55);
  }

  // the darker edge (lighter for the pastel look)
  const c = size / 2, r0 = size * 0.2, r1 = size * 0.8, vk = style === 'pastel' ? 0.12 : 0.28;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const d = Math.hypot(i + 0.5 - c, j + 0.5 - c), a = vk * Math.min(1, Math.max(0, (d - r0) / (r1 - r0))), o = (j * size + i) * 3;
    px[o] *= 1 - a; px[o + 1] *= 1 - a; px[o + 2] *= 1 - a;
  }
  // grain
  for (let o = 0; o < px.length; o += 3) { const n = (r() - 0.5) * 14; px[o] += n; px[o + 1] += n; px[o + 2] += n; }
  return px;
}
