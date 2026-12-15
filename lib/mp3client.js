'use client';
import { supabase, api } from '@/lib/supabase';

/** Right after an approval: have the server make the 256 kbps MP3 now, so it's ready when anyone downloads. */
export async function warmMp3(songId) {
  try {
    const { data } = await supabase().auth.getSession();
    const token = data?.session?.access_token; if (!token) return;
    fetch('/api/mp3', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ songId, warm: true }) }).catch(() => {});
  } catch {}
}

/** Download a WAV mix as MP3 (made on the spot the first time). */
export async function downloadMp3(versionId) {
  const { url, name } = await api('/api/mp3', { versionId });
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
}

export const isWavFile = (v) => /\.wave?$/i.test(String(v?.file_name || v?.storage_path || '')) || /^wav/i.test(String(v?.file_format || ''));
