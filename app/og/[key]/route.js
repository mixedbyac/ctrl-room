import { shareInfo, requestInfo } from '@/lib/sharemeta';
import { admin, getConfig } from '@/lib/server';
import { SITE_URL } from '@/lib/site';
import { artDataUri } from '@/lib/artsvg';
import { transferInfo, sizeText } from '@/lib/transferinfo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 20;

const LONG = 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000';
// a preview address carries ?v=<fingerprint of cover + name>: a new cover or name means a new address, so the old picture can stay cached.
// Without it (old links), keep it short so changes show up within minutes.
const SHORT = 'public, max-age=300, s-maxage=600, stale-while-revalidate=3600';
const cacheFor = (req) => (new URL(req.url).searchParams.get('v') ? LONG : SHORT);
const hue = (seed) => Math.abs(Number(seed) || 7) % 360;

async function grab(url, ms, headers) {
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(ms) });
  const type = r.headers.get('content-type') || '';
  if (!r.ok || !/^image\//.test(type)) throw new Error('no image');
  const buf = await r.arrayBuffer();
  if (buf.byteLength < 2000) throw new Error('too small');
  return { buf, type };
}

// The picture link previews show (iMessage, Instagram, WhatsApp, Slack…): the cover art as a 1200px JPEG, quickly.
// Lives outside /api so Vercel's CDN can cache it (iMessage gives up on slow images and shows a tiny icon instead).
export async function GET(req, { params }) {
  const key = String(params.key || '').replace(/\.(jpe?g|png)$/i, '');
  const CACHE = cacheFor(req);
  // brand cards: the app itself, the Portal, and a project's file-request link
  if (key === 'brand' || key === 'portal' || key.startsWith('req_')) return card(key, req);
  if (key.startsWith('xfer_')) return xferCard(key.slice(5), req);
  const info = await shareInfo(key, { light: !0 }).catch(() => null);
  if (info?.coverPath && info.cover) {
    const tries = [];
    // Vercel shrinks it to 1200px (JPEG, since we ask for one)
    tries.push(grab(`${SITE_URL}/_next/image?url=${encodeURIComponent(info.cover)}&w=1200&q=80`, 7000, { Accept: 'image/jpeg' }));
    // Supabase image resizing, if the plan has it
    tries.push((async () => {
      const { data } = await admin().storage.from('mixes').createSignedUrl(info.coverPath, 3600, { transform: { width: 1200, height: 1200, resize: 'cover', quality: 80, format: 'origin' } });
      if (!data?.signedUrl) throw new Error('no transform');
      return grab(data.signedUrl, 7000, { Accept: 'image/jpeg' });
    })());
    let got = await Promise.any(tries).catch(() => null);
    if (!got) got = await grab(info.cover, 8000).catch(() => null); // the original, as a last resort
    if (got) return new Response(got.buf, { headers: { 'Content-Type': got.type, 'Content-Length': String(got.buf.byteLength), 'Cache-Control': CACHE } });
  }
  // no uploaded cover: the same generated art the app shows, with the name in the app's font
  const { ImageResponse } = await import('next/og');
  const fontList = (await Promise.all([[800, 'Geist'], [500, 'Geist']].map(async ([w, name]) => ({ name, weight: w, style: 'normal', data: await geist(w) })).map((p) => p.catch(() => null)))).filter(Boolean);
  const title = String(info?.title || 'Listen');
  const Z = 2 / 3; // drawn at 800px: the grain makes big PNGs, and iMessage gives up on slow pictures
  const W = 800;
  const size = Math.round((title.length > 22 ? 96 : title.length > 14 ? 118 : 140) * Z);
  const res = new ImageResponse(
    (
      <div style={{ width: W, height: W, display: 'flex', position: 'relative', color: '#fff', fontFamily: fontList.length ? 'Geist' : 'sans-serif', background: '#111' }}>
        <img src={artDataUri(info?.seed ?? 7, 600)} width={W} height={W} style={{ position: 'absolute', left: 0, top: 0 }} />
        <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: W, display: 'flex', backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)' }} />
        <div style={{ position: 'absolute', left: 60, top: 60, display: 'flex', alignItems: 'center', gap: 11 }}>
          <img src={`${new URL(req.url).origin}/logo.png`} width={38} height={38} />
          <div style={{ display: 'flex', fontSize: 18, fontWeight: 500, letterSpacing: 3.5, opacity: 0.85 }}>CTRL ROOM</div>
        </div>
        <div style={{ position: 'absolute', left: 60, right: 60, bottom: 60, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {info?.artist && <div style={{ display: 'flex', fontSize: 27, fontWeight: 500, letterSpacing: 1.5, opacity: 0.85, textTransform: 'uppercase' }}>{info.artist}</div>}
          <div style={{ display: 'flex', fontSize: size, fontWeight: 800, lineHeight: 0.95, letterSpacing: -2, textTransform: 'uppercase' }}>{title}</div>
        </div>
      </div>
    ),
    { width: W, height: W, fonts: fontList, headers: { 'Cache-Control': CACHE } },
  );
  // ?check=1: how big the picture came out and whether the font loaded, for checking the render from tools that can't read images
  if (new URL(req.url).searchParams.get('check')) return Response.json({ bytes: (await res.arrayBuffer()).byteLength, fonts: fontList.length }, { headers: { 'Cache-Control': 'no-store' } });
  return res;
}

// the preview renderer can't read hsl() inside a gradient: hand it plain hex colours
function hex(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0');
  return `#${f(0)}${f(8)}${f(4)}`;
}

// the app's font (Geist), fetched once per server instance as TTF (the preview renderer can't read woff2)
const fonts = {};
async function geist(weight) {
  if (!fonts[weight]) fonts[weight] = (async () => {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Geist:wght@${weight}`, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 6.1)' }, signal: AbortSignal.timeout(4000) })).text();
    const url = /src:\s*url\((https:[^)]+)\)\s*format\('(?:truetype|opentype|woff)'\)/.exec(css)?.[1];
    if (!url) throw new Error('no font');
    return (await fetch(url, { signal: AbortSignal.timeout(4000) })).arrayBuffer();
  })().catch((e) => { delete fonts[weight]; throw e; });
  return fonts[weight];
}

// 1200×630 cards: logo, a big line, and (for a request link) the project's cover
async function card(key, req) {
  const CACHE = cacheFor(req);
  const { ImageResponse } = await import('next/og');
  const origin = new URL(req.url).origin;
  const logo = `${origin}/logo.png`;
  let info = null;
  if (key.startsWith('req_')) info = await requestInfo(decodeURIComponent(key.slice(4))).catch(() => null);
  let cover = null;
  if (info?.cover) {
    const got = await grab(`${SITE_URL}/_next/image?url=${encodeURIComponent(info.cover)}&w=640&q=80`, 6000, { Accept: 'image/jpeg' }).catch(() => grab(info.cover, 6000).catch(() => null));
    if (got) cover = `data:${got.type};base64,${Buffer.from(got.buf).toString('base64')}`;
  }
  const h = hue(info?.seed);
  // behind the brand and Portal cards: a wall of the covers from the engineer's playlist (same as the sign-in page)
  let wall = [];
  if (!key.startsWith('req_')) {
    try {
      const list = (JSON.parse((await getConfig('login_covers')) || 'null')?.covers || []).slice(0, 24);
      wall = (await Promise.all(list.map((c) => grab(String(c.img).replace(/\d+x\d+bb/, '220x220bb'), 3500).then((g) => `data:${g.type};base64,${Buffer.from(g.buf).toString('base64')}`, () => null)))).filter(Boolean).slice(0, 18);
    } catch {}
  }
  const kicker = key === 'brand' ? 'CTRL ROOM' : key === 'portal' ? 'SEND FILES HERE' : 'FILE REQUEST';
  const big = key === 'brand' ? 'Listen, leave notes, approve.' : key === 'portal' ? 'Send your files.' : `Send files for ${info?.title || 'your project'}`;
  const sub = key === 'brand' ? 'Mixes from your engineer, in one place.' : key === 'portal' ? 'Up to 5 GB. No account needed.' : `${info?.artist ? `${info.artist} · ` : ''}Up to 5 GB. No account needed.`;
  const fontList = (await Promise.all([[800, 'Geist'], [500, 'Geist']].map(async ([w, name]) => ({ name, weight: w, style: 'normal', data: await geist(w) })).map((p) => p.catch(() => null)))).filter(Boolean);
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: 'flex', alignItems: 'center', padding: 80, gap: 64, background: '#0B0B0C', color: '#fff', fontFamily: fontList.length ? 'Geist' : 'sans-serif', position: 'relative' }}>
        {wall.length > 0 && (
          <div style={{ position: 'absolute', left: -40, top: -50, width: 1300, height: 760, display: 'flex', flexWrap: 'wrap', gap: 14, transform: 'rotate(-6deg)' }}>
            {Array.from({ length: 24 }, (_, i) => wall[i % wall.length]).map((src, i) => <img key={i} src={src} width={200} height={200} style={{ borderRadius: 14, opacity: 0.7 }} />)}
          </div>
        )}
        {wall.length > 0 && <div style={{ position: 'absolute', left: 0, top: 0, width: 1200, height: 630, display: 'flex', backgroundImage: 'linear-gradient(90deg, rgba(11,11,12,0.97) 0%, rgba(11,11,12,0.9) 48%, rgba(11,11,12,0.45) 100%)' }} />}
        {key.startsWith('req_') && (
          <div style={{ width: 400, height: 400, borderRadius: 28, overflow: 'hidden', display: 'flex', flexShrink: 0,
            background: `linear-gradient(135deg, ${hex(h, 70, 55)}, ${hex((h + 70) % 360, 65, 32)} 60%, ${hex((h + 150) % 360, 60, 14)})` }}>
            {cover && <img src={cover} width={400} height={400} style={{ objectFit: 'cover' }} />}
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <img src={logo} width={64} height={64} />
            <div style={{ display: 'flex', fontSize: 24, fontWeight: 500, letterSpacing: 5, color: '#9a9aa2' }}>{kicker}</div>
          </div>
          <div style={{ display: 'flex', fontSize: big.length > 26 ? 64 : 80, fontWeight: 800, lineHeight: 0.98, letterSpacing: -2.5, textTransform: 'uppercase' }}>{big}</div>
          <div style={{ display: 'flex', fontSize: 28, fontWeight: 500, color: '#9a9aa2' }}>{sub}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: fontList, headers: { 'Cache-Control': CACHE } },
  );
}

// a send-to-anyone link: the sender's photo, the send's title, and what's in it
async function xferCard(id, req) {
  const CACHE = cacheFor(req);
  const { ImageResponse } = await import('next/og');
  const origin = new URL(req.url).origin;
  const info = await transferInfo(id).catch(() => null);
  let photo = null;
  if (info?.photo) {
    const got = await grab(`${SITE_URL}/_next/image?url=${encodeURIComponent(info.photo)}&w=640&q=80`, 6000, { Accept: 'image/jpeg' }).catch(() => grab(info.photo, 6000).catch(() => null));
    if (got) photo = `data:${got.type};base64,${Buffer.from(got.buf).toString('base64')}`;
  }
  const fontList = (await Promise.all([[800, 'Geist'], [500, 'Geist']].map(async ([w, name]) => ({ name, weight: w, style: 'normal', data: await geist(w) })).map((p) => p.catch(() => null)))).filter(Boolean);
  const who = String(info?.who || 'Your engineer');
  const title = String(info?.title || 'Files for you');
  const n = info?.files || 0;
  const until = info?.exp ? new Date(info.exp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' }) : '';
  const sub = info?.expired ? 'These files have expired' : `${n} file${n === 1 ? '' : 's'} · ${sizeText(info?.bytes || 0)}${until ? ` · until ${until}` : ''}`;
  const big = title.length > 34 ? 60 : title.length > 22 ? 72 : 88;
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: 'flex', alignItems: 'center', padding: '0 90px', gap: 70, background: '#0B0B0C', color: '#fff', fontFamily: fontList.length ? 'Geist' : 'sans-serif', position: 'relative' }}>
        <div style={{ position: 'absolute', left: -160, top: -120, width: 760, height: 760, display: 'flex', borderRadius: 760, backgroundImage: 'radial-gradient(circle, rgba(245,200,80,0.28) 0%, rgba(245,200,80,0.08) 45%, rgba(11,11,12,0) 70%)' }} />
        <div style={{ position: 'absolute', right: -200, bottom: -260, width: 700, height: 700, display: 'flex', borderRadius: 700, backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.07) 0%, rgba(11,11,12,0) 70%)' }} />
        <div style={{ width: 340, height: 340, borderRadius: 340, display: 'flex', flexShrink: 0, padding: 8, backgroundImage: 'linear-gradient(135deg, #ffe39a, #f0b93a 50%, #8a6420)', boxShadow: '0 30px 80px rgba(0,0,0,0.6)' }}>
          <div style={{ width: 324, height: 324, borderRadius: 324, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#1b1b1e', border: '6px solid #0B0B0C' }}>
            {photo ? <img src={photo} width={312} height={312} style={{ objectFit: 'cover' }} /> : <div style={{ display: 'flex', fontSize: 150, fontWeight: 800 }}>{who.slice(0, 1).toUpperCase()}</div>}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <img src={`${origin}/logo.png`} width={44} height={44} />
            <div style={{ display: 'flex', fontSize: 22, fontWeight: 500, letterSpacing: 5, color: '#f5d06a', textTransform: 'uppercase' }}>{`Files from ${who}`}</div>
          </div>
          <div style={{ display: 'flex', fontSize: big, fontWeight: 800, lineHeight: 0.98, letterSpacing: -2.5, textTransform: 'uppercase' }}>{title}</div>
          <div style={{ display: 'flex', fontSize: 28, fontWeight: 500, color: '#9a9aa2' }}>{sub}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: fontList, headers: { 'Cache-Control': CACHE } },
  );
}
