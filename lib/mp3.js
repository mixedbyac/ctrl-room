import { Mp3Encoder } from '@breezystack/lamejs';

// MP3 copies of approved WAV mixes: 256 kbps, same sample rate (MP3 tops out at 48 kHz, so 88.2/96 kHz
// come down to 44.1/48 and 176.4/192 kHz to 44.1/48). Made once, kept next to the mixes at mp3/<version id>.mp3.
export const KBPS = 256;
export const isWav = (v) => /\.wave?$/i.test(String(v?.file_name || v?.storage_path || '')) || /^wav/i.test(String(v?.file_format || ''));
export const mp3Path = (v) => `mp3/${v.id}.mp3`;

export async function hasMp3(db, v) {
  const { data } = await db.storage.from('mixes').list('mp3', { search: `${v.id}.mp3`, limit: 1 });
  return !!(data || []).find((f) => f.name === `${v.id}.mp3`);
}

/** Makes the MP3 if it isn't there yet. Returns its storage path. */
export async function ensureMp3(db, v) {
  if (!isWav(v)) throw new Error('MP3s are made from WAV files only.');
  if (await hasMp3(db, v)) return mp3Path(v);
  const { data: blob, error } = await db.storage.from('mixes').download(v.storage_path);
  if (error || !blob) throw new Error('Couldn’t read the WAV.');
  const mp3 = wavToMp3(new Uint8Array(await blob.arrayBuffer()));
  const { error: up } = await db.storage.from('mixes').upload(mp3Path(v), mp3, { contentType: 'audio/mpeg', upsert: true });
  if (up) throw new Error(up.message || 'Couldn’t save the MP3.');
  return mp3Path(v);
}

/** WAV bytes → MP3 bytes (Buffer). Handles 16/24/32-bit PCM and 32/64-bit float, mono or stereo. */
export function wavToMp3(bytes) {
  const { rate, ch, data } = readWav(bytes);
  let [L, R] = data;
  let sr = rate;
  const f = sr > 48000 ? Math.round(sr / (sr % 11025 === 0 ? 44100 : 48000)) : 1;
  if (f > 1) { L = decimate(L, f); if (R) R = decimate(R, f); sr = Math.round(sr / f); }
  const toI16 = (x) => { const o = new Int16Array(x.length); for (let i = 0; i < x.length; i++) { const s = x[i] * 32767; o[i] = s > 32767 ? 32767 : s < -32768 ? -32768 : Math.round(s); } return o; };
  const l = toI16(L), r = R ? toI16(R) : null;
  const enc = new Mp3Encoder(r ? 2 : 1, sr, KBPS);
  const out = []; const B = 1152 * 32;
  for (let i = 0; i < l.length; i += B) {
    const b = r ? enc.encodeBuffer(l.subarray(i, i + B), r.subarray(i, i + B)) : enc.encodeBuffer(l.subarray(i, i + B));
    if (b.length) out.push(Buffer.from(b.buffer, b.byteOffset, b.length));
  }
  const end = enc.flush(); if (end.length) out.push(Buffer.from(end.buffer, end.byteOffset, end.length));
  void ch;
  return Buffer.concat(out);
}

// Reads a WAV into Float32 channels (first two channels).
export function readWav(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const tag = (o) => String.fromCharCode(u8[o], u8[o + 1], u8[o + 2], u8[o + 3]);
  if (!/^(RIFF|RF64)$/.test(tag(0)) || tag(8) !== 'WAVE') throw new Error('This isn’t a WAV file.');
  let fmt = null, dataOff = -1, dataLen = 0, o = 12;
  while (o + 8 <= u8.length) {
    const id = tag(o); let len = dv.getUint32(o + 4, true);
    if (id === 'fmt ') {
      let code = dv.getUint16(o + 8, true);
      if (code === 0xfffe && len >= 26) code = dv.getUint16(o + 32, true);
      fmt = { code, ch: dv.getUint16(o + 10, true), rate: dv.getUint32(o + 12, true), bits: dv.getUint16(o + 22, true), align: dv.getUint16(o + 20, true) };
    } else if (id === 'data') {
      dataOff = o + 8;
      if (len === 0xffffffff || dataOff + len > u8.length) len = u8.length - dataOff; // RF64 or a cut-short header
      dataLen = len; break;
    }
    o += 8 + len + (len & 1);
  }
  if (!fmt || dataOff < 0) throw new Error('Couldn’t read this WAV.');
  const { code, ch, rate, bits } = fmt; const align = fmt.align || (ch * bits) / 8; const bps = bits / 8;
  const n = Math.floor(dataLen / align); const use = Math.min(ch, 2);
  const chans = Array.from({ length: use }, () => new Float32Array(n));
  const float = code === 3;
  for (let i = 0; i < n; i++) {
    const base = dataOff + i * align;
    for (let c = 0; c < use; c++) {
      const p = base + c * bps; let s;
      if (float) s = bits === 64 ? dv.getFloat64(p, true) : dv.getFloat32(p, true);
      else if (bits === 16) s = dv.getInt16(p, true) / 32768;
      else if (bits === 24) { let x = u8[p] | (u8[p + 1] << 8) | (u8[p + 2] << 16); if (x & 0x800000) x |= ~0xffffff; s = x / 8388608; }
      else if (bits === 32) s = dv.getInt32(p, true) / 2147483648;
      else if (bits === 8) s = (u8[p] - 128) / 128;
      else throw new Error(`${bits}-bit WAVs aren’t supported.`);
      chans[c][i] = s;
    }
  }
  return { rate, ch, data: chans };
}

// Low-pass (windowed sinc) then keep every f-th sample.
function decimate(x, f) {
  const taps = 16 * f + 1, mid = (taps - 1) / 2, cut = 0.45 / f, h = new Float32Array(taps);
  let sum = 0;
  for (let k = 0; k < taps; k++) { const t = k - mid; const sinc = t === 0 ? 2 * cut : Math.sin(2 * Math.PI * cut * t) / (Math.PI * t); const w = 0.42 - 0.5 * Math.cos((2 * Math.PI * k) / (taps - 1)) + 0.08 * Math.cos((4 * Math.PI * k) / (taps - 1)); h[k] = sinc * w; sum += h[k]; }
  for (let k = 0; k < taps; k++) h[k] /= sum;
  const n = Math.floor(x.length / f), y = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const c = i * f; let acc = 0;
    for (let k = 0; k < taps; k++) { const j = c + k - mid; if (j >= 0 && j < x.length) acc += x[j] * h[k]; }
    y[i] = acc;
  }
  return y;
}
