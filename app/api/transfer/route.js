import { admin, engineerFrom, json, fail, getConfig, setConfig } from '@/lib/server';
import { emailTransfer, alertEngineers } from '@/lib/invite';
import { SITE_URL } from '@/lib/site';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Send files to anyone, WeTransfer-style: you upload, they get a link (and an email if you add one).
// Engineer:  { step: 'start', files: [{ name, size }] } → { id, slots }
//            { step: 'done', id, files: [{ path, name, size }], to: [emails], title?, message? } → { url, sent }
// Anyone:    GET ?id=… → the files with download links;  { step: 'got', id } → counts a download (tells you the first time)
const DAYS = 30; // default; the sender can pick 1, 3, 7, 14, 30 or 90 days
const CHOICES = [1, 3, 7, 14, 30, 90];
const safe = (s) => String(s || 'file').replace(/[^\w.\- ()]+/g, '_').slice(0, 140);
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
const read = async (id) => { if (!/^[a-z0-9]{6,20}$/.test(String(id || ''))) return null; try { return JSON.parse((await getConfig(`transfer:${id}`)) || 'null'); } catch { return null; } };

export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const db = admin();
  if (b.step === 'got') {
    const t = await read(b.id);
    if (!t) return json({ ok: true });
    t.downloads = (t.downloads || 0) + 1;
    await setConfig(`transfer:${b.id}`, JSON.stringify(t));
    if (t.downloads === 1) await alertEngineers(db, { kind: 'downloaded', subject: `Downloaded: ${t.title || `${t.files.length} file${t.files.length > 1 ? 's' : ''}`}`, text: `${t.to?.length ? t.to.join(', ') : 'Someone with the link'} downloaded what you sent${t.title ? ` (${t.title})` : ''}.`, link: `/t/${b.id}`, linkLabel: 'Open the transfer' }).catch(() => {});
    return json({ ok: true });
  }
  const { user, why } = await engineerFrom(req);
  if (!user) return fail(why, 403);
  const list = (Array.isArray(b.files) ? b.files : []).slice(0, 200);
  if (!list.length) return fail('Add at least one file.');
  if (b.step === 'start') {
    const id = rid(), slots = [];
    for (const [i, f] of list.entries()) {
      const path = `transfers/${id}/${i}-${safe(f.name)}`;
      const { data, error } = await db.storage.from('mixes').createSignedUploadUrl(path);
      if (error) return fail(error.message, 500);
      slots.push({ path, token: data.token, name: f.name });
    }
    return json({ id, slots });
  }
  if (b.step === 'done') {
    if (!/^[a-z0-9]{6,20}$/.test(String(b.id || ''))) return fail('Unknown send.');
    const files = list.filter((f) => String(f.path || '').startsWith(`transfers/${b.id}/`)).map((f) => ({ path: f.path, name: String(f.name || 'file').slice(0, 200), size: Number(f.size) || 0 }));
    if (!files.length) return fail('The files didn’t finish uploading. Try again.');
    const to = [...new Set((Array.isArray(b.to) ? b.to : []).map((e) => String(e).trim().toLowerCase()).filter((e) => /^\S+@\S+\.\S+$/.test(e)))].slice(0, 20);
    const who = user.user_metadata?.display_name || user.user_metadata?.name || 'Your engineer';
    const days = CHOICES.includes(Number(b.days)) ? Number(b.days) : DAYS;
    const t = { files, to, who, from: user.email, title: String(b.title || '').slice(0, 120), message: String(b.message || '').slice(0, 2000), at: new Date().toISOString(), exp: new Date(Date.now() + days * 864e5).toISOString(), downloads: 0 };
    await setConfig(`transfer:${b.id}`, JSON.stringify(t));
    const url = `${SITE_URL}/t/${b.id}`;
    const r = to.length ? await emailTransfer({ to, who, from: user.email, title: t.title, message: t.message, files, url, days }) : { sent: 0 };
    return json({ url, sent: r.sent, reason: r.reason || '', exp: t.exp });
  }
  return fail('Unknown step.');
}

export async function GET(req) {
  const id = new URL(req.url).searchParams.get('id');
  const t = await read(id);
  if (!t) return fail('This link isn’t valid.', 404);
  if (new Date(t.exp) < new Date()) return fail('This link has expired. Ask for the files again.', 410);
  const db = admin();
  const files = [];
  for (const f of t.files) {
    const { data } = await db.storage.from('mixes').createSignedUrl(f.path, 86400, { download: f.name });
    files.push({ name: f.name, size: f.size, url: data?.signedUrl || null });
  }
  return json({ who: t.who, title: t.title, message: t.message, at: t.at, exp: t.exp, files });
}
