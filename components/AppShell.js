'use client';
import { isPlaylist } from '@/lib/playlist';
import { setViewerEng } from '@/lib/hidden';
import { startViewportFix } from '@/lib/viewportfix';
import { useLive } from '@/lib/live';
import { SITE_URL } from '@/lib/site';
import { createContext, useCallback, useContext, useEffect, useRef, useState , useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { selectWithVersions } from '@/lib/embed';
import { byRecent } from '@/lib/recent';
import { supabase } from '@/lib/supabase';
import Cover from '@/components/Cover';
import { PlayerProvider } from '@/components/Player';
import { installNativeBridge, isMacApp, takePending } from '@/lib/native';
import MfaGate, { claimDevice } from '@/components/MfaGate';
import PoweredBy from '@/components/PoweredBy';
import TabBar from '@/components/TabBar';
import ProjectMenu from '@/components/ProjectMenu';
import ProjectFolders from '@/components/ProjectFolders';
import Bell from '@/components/Bell';
import SideMe from '@/components/SideMe';
import GlobalDrop from '@/components/GlobalDrop';
import NewProjectWindow from '@/components/NewProjectWindow';
import EnterAnimation, { LogoLoader } from '@/components/EnterAnimation';
import VerifyBanner from '@/components/VerifyBanner';
import UpdateWatcher, { getSeen } from '@/components/UpdateWatcher';
import { forRole } from '@/lib/changelog';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const PUBLIC = ['/login', '/signup', '/welcome', '/portal', '/l', '/t', '/protect', '/about', '/get'];
// domains that show only the Portal (sendfileshere.com)
export const PORTAL_HOSTS = (process.env.NEXT_PUBLIC_PORTAL_DOMAINS || 'sendfileshere.com,www.sendfileshere.com').split(',').map((h) => h.trim().toLowerCase());
export const MAIN_SITE = SITE_URL;

export default function AppShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState(undefined); // undefined = still checking
  useEffect(() => startViewportFix(), []); // keep the tabs and player pinned to the real bottom on iPhone
  const [eng, setEng] = useState(false);
  const [allProjects, setProjects] = useState([]);
  const projects = useMemo(() => (eng ? allProjects : allProjects.filter((p) => !isPlaylist(p))), [allProjects, eng]); // playlists are yours alone
  const [portalHost, setPortalHost] = useState(false);
  useEffect(() => setPortalHost(PORTAL_HOSTS.includes(window.location.hostname.toLowerCase())), []);
  const isPublic = portalHost || PUBLIC.some((p) => pathname === p || pathname.startsWith(p + '/'));

  useEffect(() => {
    const sb = supabase();
    const keep = (s) => { if (s?.refresh_token) fetch('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s.access_token}` }, body: JSON.stringify({ refresh_token: s.refresh_token }) }).catch(() => {}); };
    sb.auth.getSession().then(async ({ data }) => {
      if (data.session) { setSession(data.session); keep(data.session); return; }
      // the browser forgot the sign-in (iPhone Safari clears it after a week away): use the backup
      try {
        const r = await fetch('/api/session', { cache: 'no-store' }).then((x) => x.json());
        if (r.session) { const { data: d } = await sb.auth.setSession(r.session); if (d?.session) return setSession(d.session); }
      } catch {}
      setSession(null);
    });
    const { data: sub } = sb.auth.onAuthStateChange((e, s) => { setSession(s || null); if (e === 'SIGNED_IN' || e === 'TOKEN_REFRESHED') keep(s); });
    return () => sub.subscription.unsubscribe();
  }, []);

  const [loaded, setLoaded] = useState(false); // first project list is in
  const [pmenu, setPmenu] = useState(null); // right-click menu on a sidebar project
  const [showArchived, setShowArchived] = useState(false);
  const reloadProjects = useCallback(async () => {
    // most recently worked on first: the newest version, note or update (or the last time you opened it)
    const { data } = await selectWithVersions((V) => supabase().from('projects').select(`*, songs(id, ${V}(created_at), notes(created_at), updates(created_at))`).order('created_at', { ascending: false }));
    setProjects(byRecent(data || []));
    setLoaded(true);
  }, []);

  // two-step verification: accounts with it on must enter the code before anything loads
  const [needMfa, setNeedMfa] = useState(null); // null = still checking
  const [mfaTick, setMfaTick] = useState(0);
  const mfaUser = useRef(null);
  useEffect(() => {
    if (!session) { setNeedMfa(false); mfaUser.current = null; return; }
    if (mfaUser.current !== session.user.id) { mfaUser.current = session.user.id; setNeedMfa(null); } // a token refresh doesn't re-check visibly
    supabase().auth.mfa.getAuthenticatorAssuranceLevel().then(async ({ data }) => { const need = !!data && data.nextLevel === 'aal2' && data.currentLevel !== 'aal2'; setNeedMfa(need && !(await claimDevice())); }).catch(() => setNeedMfa(false));
  }, [session, mfaTick]);

  const [adminArtists, setAdminArtists] = useState([]);
  useEffect(() => {
    if (!session || needMfa !== false) { setAdminArtists([]); return; }
    supabase().from('artist_members').select('artist, role').then(({ data }) => setAdminArtists((data || []).filter((m) => /^(admin|artist)$/i.test(m.role || '')).map((m) => m.artist.toLowerCase())));
  }, [session, needMfa]);
  useEffect(() => {
    if (!session || needMfa !== false) { setEng(false); setProjects([]); return; }
    supabase().rpc('is_engineer').then(({ data }) => { setViewerEng(!!data); setEng(!!data); });
    reloadProjects();
  }, [session, needMfa, reloadProjects]);
  useLive(() => { if (session && !needMfa) reloadProjects(); }, { every: 45000 });

  useEffect(() => {
    if (session === null && !isPublic) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [session, isPublic, pathname, router]);

  const [unseen, setUnseen] = useState(false);
  useEffect(() => {
    const check = () => { const l = forRole(eng); setUnseen(!!l[0] && getSeen() !== null && getSeen() !== l[0].id); };
    check();
    window.addEventListener('ctrl-room:seen', check);
    return () => window.removeEventListener('ctrl-room:seen', check);
  }, [eng]);

  const [inMacApp, setInMacApp] = useState(false);
  useEffect(() => setInMacApp(isMacApp()), []);
  // Mac app: files dropped on the Dock icon go to the Home upload box
  useEffect(() => {
    if (!eng) return;
    // files dropped on the Mac app's Dock icon or window open the delivery window
    return installNativeBridge((files) => {
      // the New project window is up: the files are for it
      if (document.body.classList.contains('np-open')) { takePending(); window.dispatchEvent(new CustomEvent('ctrl-room:new-project', { detail: { drop: { files, folders: [] } } })); return; }
      window.dispatchEvent(new CustomEvent('ctrl-room:upload'));
    });
  }, [eng, pathname, router]);

  const signOut = async () => { await fetch('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clear: true }) }).catch(() => {}); await supabase().auth.signOut(); router.replace('/login'); };
  const canEditArtist = (artist) => eng || adminArtists.includes(String(artist || '').toLowerCase());
  // little number on Portal: sends still waiting in the inbox (not downloaded, not archived)
  const [portalCount, setPortalCount] = useState(0);
  const countPortal = useCallback(() => {
    if (!session || !eng) return;
    supabase().from('uploads').select('id', { count: 'exact', head: true }).eq('archived', false).is('downloaded_at', null)
      .then(({ count }) => setPortalCount(count || 0), () => {});
  }, [session, eng]);
  useEffect(() => { countPortal(); }, [countPortal, pathname]);
  useLive(countPortal, { every: 45000 });
  // a little number on each project in the sidebar: the client's open notes on it
  const [noteCounts, setNoteCounts] = useState({});
  const countNotes = useCallback(() => {
    if (!session || !eng) return;
    // the client's open notes on each song's current version (sending a new version starts it fresh)
    (async () => {
      const sb = supabase();
      const { data } = await sb.from('notes').select('song_id, version_id, songs(project_id, active_version)').eq('from_client', true).eq('resolved', false).is('parent_id', null).limit(5000);
      const ids = [...new Set((data || []).map((n) => n.song_id))];
      const cur = {}, at = {};
      if (ids.length) {
        const { data: vs } = await sb.from('versions').select('id, song_id, label, created_at').in('song_id', ids).limit(10000);
        (vs || []).forEach((v) => { if (!/^demo\b/i.test(v.label || '') && v.created_at > (at[v.song_id] || '')) { at[v.song_id] = v.created_at; cur[v.song_id] = v.id; } });
      }
      const m = {};
      (data || []).forEach((n) => { const id = n.songs?.project_id; const v = n.songs?.active_version || cur[n.song_id]; if (id && (!v || n.version_id === v)) m[id] = (m[id] || 0) + 1; });
      setNoteCounts(m);
    })().catch(() => {});
  }, [session, eng]);
  useEffect(() => { countNotes(); }, [countNotes, pathname]);
  useLive(countNotes, { every: 45000 });
  const value = { session, email: session?.user?.email || '', eng, projects, reloadProjects, signOut, canEditArtist };

  if (session && needMfa && !(portalHost || pathname.startsWith('/l/') || pathname.startsWith('/t/'))) {
    return <Ctx.Provider value={value}><MfaGate onDone={() => setMfaTick((t) => t + 1)} onSignOut={signOut} /></Ctx.Provider>;
  }
  if (portalHost && session !== undefined) return <Ctx.Provider value={value}><div className="portalhost">{children}<PoweredBy /></div></Ctx.Provider>;
  if (pathname === '/about' || pathname === '/login' || pathname === '/signup' || pathname === '/welcome' || pathname === '/protect' || pathname === '/portal/prep' || pathname === '/get' || pathname.startsWith('/l/') || pathname.startsWith('/t/')) return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
  if (session === undefined || (session === null && !isPublic) || (session && needMfa === null && !isPublic)) {
    return <LogoLoader />;
  }

  const live = projects.filter((p) => !p.archived);
  return (
    <Ctx.Provider value={value}>
      <PlayerProvider eng={eng}>
      <div className="frame">
        <aside className="side">
          <Link href="/" className="word"><img className="logo" src="/logo.png" alt="" /><span className="wtxt">CTRL ROOM</span></Link>
          {session && (
            <div style={{ display: 'grid', gap: 2 }}>
              <Link className="navitem" href="/" aria-current={pathname === '/'}>
                <span className="navicon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 11l8-7 8 7v8a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1z" /></svg></span>Home
              </Link>
              {eng && (
                <Link className="navitem" href="/insights" aria-current={pathname.startsWith('/insights')}>
                  <span className="navicon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg></span>Insights
                </Link>
              )}
              {eng && (
                <Link className="navitem" href="/calendar" aria-current={pathname.startsWith('/calendar')}>
                  <span className="navicon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg></span>Calendar
                </Link>
              )}
              {(eng || projects.length > 0) && (
                <Link className="navitem" href="/artists" aria-current={pathname.startsWith('/artists') || pathname.startsWith('/people')}>
                  <span className="navicon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg></span>{eng ? 'Artists' : 'Artist page'}
                </Link>
              )}

              <Link className="navitem" href={eng ? '/portal/inbox' : '/portal'} aria-current={pathname.startsWith('/portal')}>
                <span className="navicon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 13h4l1.5 3h5L16 13h4M5 6h14l1 7v5a1 1 0 01-1 1H5a1 1 0 01-1-1v-5z" /></svg></span>Portal
                {eng && portalCount > 0 && <span className="navcount" aria-label={`${portalCount} new`}>{portalCount}</span>}
              </Link>
            </div>
          )}
          {eng ? (
            <ProjectFolders projects={live} noteCounts={noteCounts} pathname={pathname} onProjectMenu={setPmenu} reloadProjects={reloadProjects} router={router} />
          ) : live.length > 0 && (
            <div>
              <p className="navlabel">Projects</p>
              <div style={{ display: 'grid', gap: 2 }}>
                {live.map((p) => (
                  <Link key={p.id} className="navitem" href={`/p/${p.id}`} aria-current={pathname.startsWith(`/p/${p.id}`)}>
                    <Cover seed={p.seed} path={p.cover_path} size={64} />{p.title}
                  </Link>
                ))}
              </div>
            </div>
          )}
          <ProjectMenu menu={pmenu} onClose={() => setPmenu(null)} onChanged={reloadProjects} router={router} />
          <div className="sidefoot">
            {session ? (
              <>
                <SideMe session={session} eng={eng} signOut={signOut} unseen={unseen} macLink={eng && !inMacApp} />
              </>
            ) : (
              <Link className="btn small" href="/login">Sign in</Link>
            )}
          </div>
        </aside>
        <div className={`app ${session && !eng ? 'client' : ''}`}>
          {session && !eng && session.user?.app_metadata?.needs_verify && (
            <div className="page" style={{ paddingBottom: 0 }}><VerifyBanner email={session.user.email} onDone={() => { reloadProjects(); setMfaTick((t) => t + 1); }} /></div>
          )}
          {children}
          <PoweredBy />
        </div>
        <EnterAnimation active={!!session && !needMfa} ready={loaded} />
        {session && <UpdateWatcher eng={eng} />}
        {session && eng && <GlobalDrop eng={eng} onDone={reloadProjects} />}
        {session && eng && <NewProjectWindow />}
        {session && <TabBar eng={eng} portalCount={portalCount} projects={projects} meta={session.user.user_metadata || {}} verified={!session.user.app_metadata?.needs_verify} email={session.user.email} signOut={signOut} unseen={unseen} />}
      </div>
      </PlayerProvider>
    </Ctx.Provider>
  );
}

/** Top bar with breadcrumbs; shows the logo and quick links on phones. */
export function TopBar({ crumbs = [], right = null }) {
  const { eng, session } = useApp();
  return (
    <div className="bar">
      {(() => {
        // phones: a simple Back to wherever you came from (the last linked crumb), else the logo
        const back = [...crumbs].slice(0, -1).reverse().find((c) => c.href);
        return back
          ? <Link className="barback" href={back.href} aria-label={`Back to ${back.label}`}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg><span>{back.label}</span></Link>
          : null;
      })()}
      <Link href="/" className="barlogowrap"><img className="barlogo" src="/logo.png" alt="CTRL ROOM" /></Link>
      <div className="crumbs">
        {crumbs.map((c, i) => (
          <span key={i} style={{ display: 'contents' }}>
            {i > 0 && <span>/</span>}
            {c.href ? <Link href={c.href}>{c.label}</Link> : <b>{c.label}</b>}
          </span>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {session && eng && <Link className="barportal" href="/artists">Artists</Link>}
        {session && <Link className="barportal" href={eng ? '/portal/inbox' : '/portal'}>Portal</Link>}
        {right}
        {session && <Bell />}
      </div>
    </div>
  );
}
