import { deflateSync } from 'zlib';
import { artPixels } from '@/lib/artcore';

// The generated cover art (lib/art.js draws it on a canvas in the browser), redrawn pixel by pixel on the server
// as a PNG, so link previews show the same colours, shapes and grain as the app. Same seed, same random sequence, same layers.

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
