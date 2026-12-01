// The generated cover art (lib/art.js draws it on a canvas in the browser), redrawn as an SVG on the server,
// so link previews show the same colours and shapes as the app. Same seed, same random sequence, same layers.

function rng(seed) {
  let s = (Number(seed) >>> 0) || 1;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const norm = (h) => ((h % 360) + 360) % 360;
const hsl = (h, s, l) => `hsl(${norm(h).toFixed(1)},${s.toFixed(1)}%,${l.toFixed(1)}%)`;

/** The cover for a seed as an SVG string, size×size. */
export function artSvg(seed, size = 1200) {
  const r = rng(seed);
  const h = r() * 360, comp = h + 150 + r() * 60, side = h + (r() < 0.5 ? -40 : 40);
  const pal = [
    [h, 55 + r() * 20, 62 + r() * 12], [comp, 55 + r() * 25, 48 + r() * 12],
    [side, 45 + r() * 20, 38 + r() * 10], [h, 60, 78], [comp + 20, 40, 30],
  ];
  let defs = '', layers = '';
  for (let k = 0; k < 9; k++) {
    const x = r() * size, y = r() * size, rad = size * (0.35 + r() * 0.55), [ph, ps, pl] = pal[k % pal.length];
    const c = hsl(ph, ps, pl);
    defs += `<radialGradient id="g${k}" gradientUnits="userSpaceOnUse" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad.toFixed(1)}">`
      + `<stop offset="0" stop-color="${c}" stop-opacity=".95"/><stop offset=".55" stop-color="${c}" stop-opacity=".45"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
    layers += `<rect width="${size}" height="${size}" fill="url(#g${k})"/>`;
  }
  const half = size / 2;
  defs += `<radialGradient id="vg" gradientUnits="userSpaceOnUse" cx="${half}" cy="${half}" fx="${half}" fy="${half}" fr="${size * 0.2}" r="${size * 0.8}"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs>${defs}</defs>`
    + `<rect width="${size}" height="${size}" fill="${hsl(h, 35, 16)}"/>${layers}<rect width="${size}" height="${size}" fill="url(#vg)"/></svg>`;
}

export const artDataUri = (seed, size) => `data:image/svg+xml;base64,${Buffer.from(artSvg(seed, size)).toString('base64')}`;
