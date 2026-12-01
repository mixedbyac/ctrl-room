import { deflateSync } from 'zlib';

// The generated cover art (lib/art.js draws it on a canvas in the browser), redrawn pixel by pixel on the server
// as a PNG, so link previews show the same colours, shapes and grain as the app. Same seed, same random sequence, same layers.

function rng(seed) {
  let s = (Number(seed) >>> 0) || 1;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function hslRgb(h, s, l) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => 255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))));
  return [f(0), f(8), f(4)];
}

/** The cover for a seed as RGB pixels (size×size×3, floats). */
function artPixels(seed, size) {
  const r = rng(seed);
  const h = r() * 360, comp = h + 150 + r() * 60, side = h + (r() < 0.5 ? -40 : 40);
  const pal = [
    [h, 55 + r() * 20, 62 + r() * 12], [comp, 55 + r() * 25, 48 + r() * 12],
    [side, 45 + r() * 20, 38 + r() * 10], [h, 60, 78], [comp + 20, 40, 30],
  ];
  const px = new Float32Array(size * size * 3);
  const [br, bg, bb] = hslRgb(h, 35, 16);
  for (let i = 0; i < px.length; i += 3) { px[i] = br; px[i + 1] = bg; px[i + 2] = bb; }
  for (let k = 0; k < 9; k++) {
    const x = r() * size, y = r() * size, rad = size * (0.35 + r() * 0.55), [ph, ps, pl] = pal[k % pal.length];
    const [cr, cg, cb] = hslRgb(ph, ps, pl);
    for (let j = 0; j < size; j++) {
      const dy = j + 0.5 - y;
      for (let i = 0; i < size; i++) {
        const dx = i + 0.5 - x, t = Math.sqrt(dx * dx + dy * dy) / rad;
        if (t >= 1) continue;
        const a = t < 0.55 ? 0.95 - (0.5 * t) / 0.55 : 0.45 * (1 - (t - 0.55) / 0.45);
        const o = (j * size + i) * 3;
        px[o] += (cr - px[o]) * a; px[o + 1] += (cg - px[o + 1]) * a; px[o + 2] += (cb - px[o + 2]) * a;
      }
    }
  }
  // the darker edge
  const c = size / 2, r0 = size * 0.2, r1 = size * 0.8;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const d = Math.hypot(i + 0.5 - c, j + 0.5 - c), a = 0.28 * Math.min(1, Math.max(0, (d - r0) / (r1 - r0)));
    const o = (j * size + i) * 3;
    px[o] *= 1 - a; px[o + 1] *= 1 - a; px[o + 2] *= 1 - a;
  }
  // grain
  for (let o = 0; o < px.length; o += 3) { const n = (r() - 0.5) * 14; px[o] += n; px[o + 1] += n; px[o + 2] += n; }
  return px;
}

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0); out.write(type, 4, 'ascii'); data.copy(out, 8);
  out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

/** The cover for a seed as a PNG. */
export function artPng(seed, size = 600) {
  const px = artPixels(seed, size);
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let j = 0, p = 0; j < size; j++) {
    raw[p++] = 0;
    for (let i = 0; i < size * 3; i++) raw[p++] = Math.max(0, Math.min(255, Math.round(px[j * size * 3 + i])));
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}

const memo = new Map();
export const artDataUri = (seed, size = 600) => {
  const key = `${seed}:${size}`;
  if (!memo.has(key)) { if (memo.size > 200) memo.clear(); memo.set(key, `data:image/png;base64,${artPng(seed, size).toString('base64')}`); }
  return memo.get(key);
};
