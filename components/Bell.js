'use client';
import { isMacApp, macNotify, macBadge } from '@/lib/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useApp } from '@/components/AppShell';
import { prefOf } from '@/lib/notify';
import { ago, mmss } from '@/lib/format';
import { useNames, nameFor } from '@/components/Names';

/** The bell: what's happened lately (listens, notes, approvals, new mixes…), filtered by your notification settings. */
// plain text from a bell line (for Mac banners)
const plain = (n) => n == null || typeof n === 'boolean' ? '' : typeof n === 'string' || typeof n === 'number' ? String(n) : Array.isArray(n) ? n.map(plain).join('') : plain(n.props?.children);
const banner = { ids: new Set(), primed: false };

export default function Bell() {
  const { session, eng } = useApp();
  const [items, setItems] = useState([]);
  const loadedOnce = useRef(false);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(() => session?.user?.user_metadata?.notif_seen || '');
  const box = useRef(null);
  const notify = session?.user?.user_metadata?.notify || {};
  const me = (session?.user?.email || '').toLowerCase();
  const names = useNames(!!eng);
  const load = useCallback(async () => {
    if (!session) return;
    const sb = supabase(), since = new Date(Date.now() - 21 * 86400000).toISOString(), out = [];
    const song = 'songs(id,title,project_id,projects(title,artist))';
    if (eng) {
      const [pl, no, up, sends] = await Promise.all([
        prefOf(notify, 'plays', 'app') ? sb.from('plays').select(`id, updated_at, started_at, listener_email, device, source, listened, duration, song_id, ${song}, versions(label)`).gte('started_at', since).order('started_at', { ascending: false }).limit(25) : { data: [] },
        prefOf(notify, 'notes', 'app') ? sb.from('notes').select(`id, created_at, body, t, author_name, from_client, song_id, ${song}`).eq('from_client', true).gte('created_at', since).order('created_at', { ascending: false }).limit(25) : { data: [] },
        prefOf(notify, 'approvals', 'app') || prefOf(notify, 'downloads', 'app') ? sb.from('updates').select(`id, created_at, body, song_id, ${song}`).eq('from_client', true).gte('created_at', since).order('created_at', { ascending: false }).limit(25) : { data: [] },
        prefOf(notify, 'uploads', 'app') ? sb.from('uploads').select('id, created_at, name, artist, project_id, downloaded_at').gte('created_at', since).order('created_at', { ascending: false }).limit(15) : { data: [] },
      ]);
      (pl.data || []).filter((x) => (x.listener_email || '').toLowerCase() !== me).forEach((x) => { const who = x.listener_email ? nameFor(names, x.listener_email) : 'Someone'; out.push({ id: `p${x.id}`, g: `p|${who}|${x.song_id}`, at: x.started_at, icon: '▶', line: (n) => <><b>{who}</b> played <b>{x.songs?.title}</b>{n > 1 ? ` ${n}×` : ''}</>, href: `/s/${x.song_id}` }); });
      (no.data || []).forEach((x) => { const who = (x.author_name || 'Client').split(' ')[0]; out.push({ id: `n${x.id}`, g: `n|${who}|${x.song_id}`, at: x.created_at, icon: '✎', line: (n) => <><b>{who}</b> left {n > 1 ? `${n} notes` : 'a note'} on <b>{x.songs?.title}</b></>, href: `/s/${x.song_id}#notes` }); });
      (up.data || []).filter((x) => /downloaded/i.test(x.body) && prefOf(notify, 'downloads', 'app')).forEach((x) => out.push({ id: `d${x.id}`, g: `d|${x.song_id}`, at: x.created_at, icon: '↓', line: () => <><b>{x.songs?.title}</b> downloaded</>, href: `/s/${x.song_id}` }));
      (up.data || []).filter((x) => /approv|change/i.test(x.body) && !/downloaded/i.test(x.body) && prefOf(notify, 'approvals', 'app')).forEach((x) => out.push({ id: `u${x.id}`, at: x.created_at, icon: /approv/i.test(x.body) ? '✓' : '↺', line: () => <><b>{x.songs?.title}</b> {/approv/i.test(x.body) ? 'approved' : 'needs changes'}</>, href: `/s/${x.song_id}` }));
      // a send you've downloaded, or seen in the Portal inbox, isn't new anymore
      let seenUps = new Set(); try { seenUps = new Set(JSON.parse(localStorage.getItem('ctrl-uploads-seen') || '[]')); } catch {}
      (sends.data || []).forEach((x) => out.push({ id: `s${x.id}`, at: x.created_at, read: !!x.downloaded_at || seenUps.has(x.id), icon: '↑', line: () => <><b>{x.name}</b> sent files{x.artist ? ` for ${x.artist}` : ''}</>, href: '/portal/inbox' }));
    } else {
      const [up, no] = await Promise.all([
        prefOf(notify, 'mixes', 'app') ? sb.from('updates').select(`id, created_at, body, song_id, ${song}`).eq('from_client', false).gte('created_at', since).order('created_at', { ascending: false }).limit(30) : { data: [] },
        prefOf(notify, 'notes', 'app') ? sb.from('notes').select(`id, created_at, body, t, author_name, song_id, ${song}`).eq('from_client', false).gte('created_at', since).order('created_at', { ascending: false }).limit(25) : { data: [] },
      ]);
      (up.data || []).forEach((x) => out.push({ id: `u${x.id}`, at: x.created_at, icon: /ready/i.test(x.body) ? '♪' : '•', line: () => /ready to listen/i.test(x.body) ? <>New mix of <b>{x.songs?.title}</b> is ready</> : <><b>{x.songs?.title}</b>: {x.body}</>, href: `/s/${x.song_id}` }));
      (no.data || []).forEach((x) => out.push({ id: `n${x.id}`, g: `n|eng|${x.song_id}`, at: x.created_at, icon: '✎', line: (n) => <><b>Your engineer</b> {n > 1 ? `left ${n} notes` : 'left a note'} on <b>{x.songs?.title}</b></>, href: `/s/${x.song_id}#notes` }));
    }
    loadedOnce.current = true;
    // one line per thing: the same person doing the same thing on the same song within a few hours reads as one ("Kristian left 5 notes on Superman")
    const rows = [];
    for (const x of out.filter((y) => y.at).sort((a, b) => b.at.localeCompare(a.at))) {
      const hit = x.g && rows.find((r) => r.g === x.g && new Date(r.from).getTime() - new Date(x.at).getTime() < 6 * 3600e3);
      if (hit) { hit.n++; hit.from = x.at; if (!x.read) hit.read = false; continue; }
      rows.push({ ...x, n: 1, from: x.at });
    }
    setItems(rows.map((r) => ({ ...r, text: r.line(r.n) })).slice(0, 30));
  }, [session, eng, names]); // eslint-disable-line
  useEffect(() => { load(); const t = setInterval(load, 60000); window.addEventListener('ctrl-room:bell-refresh', load); return () => { clearInterval(t); window.removeEventListener('ctrl-room:bell-refresh', load); }; }, [load]);
  // Mac app: a banner for anything new since the app opened, and the unread count on the Dock icon
  useEffect(() => {
    if (!isMacApp() || !session) return;
    if (!banner.primed) { items.forEach((x) => banner.ids.add(x.id)); if (items.length || loadedOnce.current) banner.primed = true; return; }
    items.filter((x) => !banner.ids.has(x.id)).slice(0, 3).forEach((x) => { banner.ids.add(x.id); macNotify({ id: x.id, title: plain(x.text), body: plain(x.sub), url: x.href }); });
    macBadge(items.filter((x) => !x.read && (!seen || x.at > seen)).length);
  }, [items, seen]); // eslint-disable-line
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', off);
    return () => document.removeEventListener('pointerdown', off);
  }, [open]);
  if (!session) return null;
  const unread = items.filter((x) => !x.read && (!seen || x.at > seen)).length;
  const toggle = () => {
    const next = !open; setOpen(next);
    if (next && items.length) { const at = items[0].at; setSeen(at); supabase().auth.updateUser({ data: { notif_seen: at } }).catch(() => {}); }
  };
  return (
    <span className="bell" ref={box}>
      <button className={`bellbtn ${open ? 'on' : ''}`} onClick={toggle} aria-label={unread ? `${unread} new notifications` : 'Notifications'} aria-expanded={open}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 1112 0c0 5 2 6.5 2 6.5H4S6 14 6 9z" /><path d="M10 19a2 2 0 004 0" /></svg>
        {unread > 0 && <i>{unread > 9 ? '9+' : unread}</i>}
      </button>
      {open && (
        <div className="bellpop" role="dialog" aria-label="Notifications">
          <div className="bellhead"><b>Notifications</b><Link href="/settings?tab=notifications" onClick={() => setOpen(false)}>Settings</Link></div>
          <div className="belllist">
            {items.length ? items.map((x) => (
              <Link key={x.id} href={x.href} className={`bellitem ${seen && x.at <= seen ? '' : 'new'}`} onClick={() => setOpen(false)}>
                <span className="bellico">{x.icon}</span>
                <span className="belltxt">{x.text}</span><small className="bellwhen">{ago(x.at)}</small>
              </Link>
            )) : <p className="bellempty">Nothing new. You’ll see listens, notes and updates here.</p>}
          </div>
        </div>
      )}
    </span>
  );
}
