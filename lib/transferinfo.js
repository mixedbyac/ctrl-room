import { admin, getConfig } from '@/lib/server';

// What a send-to-anyone link's preview needs: title, who sent it (name + photo), how many files, how big, when it expires.
export async function transferInfo(id) {
  if (!/^[a-z0-9]{6,20}$/.test(String(id || ''))) return null;
  let t = null;
  try { t = JSON.parse((await getConfig(`transfer:${id}`)) || 'null'); } catch {}
  if (!t) return null;
  let who = t.who || 'Your engineer', photo = null;
  try {
    const { data: eps } = await admin().from('engineer_profiles').select('*');
    const e = (eps || []).find((x) => String(x.email || '').toLowerCase() === String(t.from || '').toLowerCase()) || (eps || []).find((x) => x.is_main);
    if (e) { who = e.display_name || e.full_name || who; photo = e.photo_url || null; }
  } catch {}
  const files = (t.files || []).length;
  const bytes = (t.files || []).reduce((n, f) => n + (f.size || 0), 0);
  const first = String(t.files?.[0]?.name || '').split('/').pop().replace(/\.[a-z0-9]{1,5}$/i, '');
  const title = t.title || first || 'Files';
  const expired = !!t.exp && new Date(t.exp) < new Date();
  // fingerprint for the preview address: changes when the title, sender photo or expiry changes
  const ver = Math.abs([...`${title}|${who}|${photo}|${expired}`].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)).toString(36);
  return { title, who, photo, files, bytes, exp: t.exp, expired, ver };
}

export const sizeText = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${Math.round(b / 1e6)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
