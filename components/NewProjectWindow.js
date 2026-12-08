'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { supabase, api } from '@/lib/supabase';
import { useApp } from '@/components/AppShell';
import { TitleInput, ArtistPicker, useArtists } from '@/components/TitleCase';
import { filesFromDrop, hasFiles } from '@/lib/dropfiles';
import { sortDrop, oneDemo, typeFor } from '@/lib/newproject';
import { describeFiles, isAudio } from '@/lib/detect';
import { parseMixName } from '@/lib/filename';
import { uploadDemo } from '@/lib/demo';
import { deliverFile } from '@/lib/deliver';
import { sendOneFile } from '@/lib/portalupload';
import { fmtSpeed } from '@/lib/upload';
import { fmtBytes } from '@/lib/format';

const blankForm = () => ({ title: '', artist: '', type: 'Single', client_email: '', phone: '', release: '', due: '' });
const ROLES = [['demo', 'Demo'], ['mix', 'Mix'], ['files', 'File']];
const size = (items) => items.reduce((n, i) => n + i.file.size, 0);

/** A folder picked with the folder button comes in as flat files with paths: turn it back into { files, folders }. */
function fromPicker(list) {
  const files = [], byTop = new Map();
  for (const f of Array.from(list || [])) {
    if (f.size === 0 || f.name.startsWith('.')) continue;
    const parts = (f.webkitRelativePath || '').split('/');
    if (parts.length > 1) { if (!byTop.has(parts[0])) byTop.set(parts[0], []); byTop.get(parts[0]).push(f); } else files.push(f);
  }
  return { files, folders: [...byTop].map(([name, fs]) => ({ name, files: fs })) };
}

/**
 * Engineer: the New project window. Drop files first (mixes, a demo MP3, a folder of stems from anywhere),
 * it sorts them into songs and guesses the project and artist, then you name it and go.
 * Open it with: window.dispatchEvent(new CustomEvent('ctrl-room:new-project', { detail: { drop } }))
 */
export default function NewProjectWindow() {
  const { reloadProjects, session } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const knownArtists = useArtists();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false); // still working, tucked into the corner
  const [songs, setSongs] = useState([]);
  const [f, setF] = useState(blankForm);
  const touched = useRef({});
  const [more, setMore] = useState(false);
  const [skip, setSkip] = useState(false); // "just name it": no files
  const [hot, setHot] = useState(false);
  const [err, setErr] = useState('');
  const [work, setWork] = useState(null); // { projectId, title, jobs: [], done }
  const [expanded, setExpanded] = useState({});
  const fileIn = useRef(null), folderIn = useRef(null), depth = useRef(0);
  const working = work && !work.done;

  // a guess only fills a field you haven't typed in yet
  const guess = useCallback((out, list) => {
    setF((x) => {
      const n = { ...x };
      if (!touched.current.artist && out.artist) n.artist = out.artist;
      if (!touched.current.type) n.type = typeFor(list.length);
      if (!touched.current.title) n.title = out.title || (list.length === 1 && list[0].title !== 'Untitled' ? list[0].title : '');
      return n;
    });
  }, []);

  const take = useCallback((drop) => {
    setErr('');
    setSongs((cur) => {
      const out = sortDrop(drop, { knownArtists, artist: touched.current.artist ? f.artist : '', songs: cur });
      setTimeout(() => guess(out, out.songs), 0);
      return out.songs;
    });
  }, [knownArtists, f.artist, guess]);

  const show = useCallback((drop) => {
    if (working) { setHidden(false); return; }
    if (!open || work?.done) { setSongs([]); setF(blankForm()); touched.current = {}; setMore(false); setSkip(false); setErr(''); setWork(null); setExpanded({}); }
    setOpen(true); setHidden(false);
    if (drop && ((drop.files || []).length || (drop.folders || []).length)) setTimeout(() => take(drop), 0);
  }, [open, working, work, take]);

  useEffect(() => {
    const on = (e) => show(e.detail?.drop || null);
    window.addEventListener('ctrl-room:new-project', on);
    return () => window.removeEventListener('ctrl-room:new-project', on);
  }, [show]);
  // old links: /?new=1
  useEffect(() => {
    if (/[?&]new=1/.test(window.location.search)) { show(null); window.history.replaceState(null, '', pathname || '/'); }
  }, [pathname]); // eslint-disable-line

  // the rest of the app stops catching drops while this is up
  useEffect(() => {
    const on = open && !hidden;
    document.body.classList.toggle('np-open', on);
    return () => document.body.classList.remove('np-open');
  }, [open, hidden]);
  const close = () => { if (working) { setHidden(true); return; } setOpen(false); setHot(false); };
  useEffect(() => {
    if (!open || hidden) return;
    const k = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }); // eslint-disable-line

  const onDrop = async (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault(); e.stopPropagation();
    depth.current = 0; setHot(false);
    if (working) return;
    const got = await filesFromDrop(e.dataTransfer);
    if (got.files.length || got.folders.length) { setSkip(false); take(got); }
  };
  const dragIn = (e) => { if (!hasFiles(e) || working) return; e.preventDefault(); depth.current++; setHot(true); };
  const dragOut = () => { if (--depth.current <= 0) { depth.current = 0; setHot(false); } };

  const setSong = (k, fn) => setSongs((ss) => ss.map((s) => (s.k === k ? fn({ ...s, items: s.items.map((i) => ({ ...i })) }) : s)));
  const setRole = (sk, ik, role) => setSong(sk, (s) => {
    s.items.forEach((i) => { if (i.k === ik) i.role = role; else if (role === 'demo' && i.role === 'demo') i.role = 'other'; });
    const hasFiles = s.items.some((i) => i.role === 'files');
    s.items.forEach((i) => { if (i.role === 'other') i.role = hasFiles ? 'files' : 'mix'; });
    oneDemo(s);
    return s;
  });
  const removeItem = (sk, ik) => setSongs((ss) => ss.map((s) => (s.k === sk ? { ...s, items: s.items.filter((i) => i.k !== ik) } : s)).filter((s) => s.items.length));
  const removeSong = (sk) => setSongs((ss) => { const n = ss.filter((s) => s.k !== sk); if (!touched.current.type) setF((x) => ({ ...x, type: typeFor(n.length) })); return n; });
  const setField = (k) => (v) => { touched.current[k] = true; setF((x) => ({ ...x, [k]: typeof v === 'object' && v?.target ? v.target.value : v })); };

  const autoTitle = songs.length === 1 ? songs[0].title : songs.length > 1 ? `${f.artist.trim() || 'New'} – ${songs.length} songs` : '';

  // ---------- making it ----------
  const failed = useRef(false);
  const setJob = (id, patch) => { if (patch.state === 'error') failed.current = true; setWork((w) => (w ? { ...w, jobs: w.jobs.map((j) => (j.id === id ? { ...j, ...patch } : j)) } : w)); };
  const create = async (e) => {
    e?.preventDefault();
    const title = (f.title.trim() || autoTitle).trim();
    if (!title) return setErr('Give the project a name.');
    if (!f.artist.trim()) return setErr('Add the artist.');
    if (songs.some((s) => !s.title.trim())) return setErr('Every song needs a name.');
    setErr('');
    const sb = supabase();
    const plan = songs.map((s) => {
      const demo = s.items.find((i) => i.role === 'demo');
      const files = s.items.filter((i) => i.role === 'files');
      const mixes = s.items.filter((i) => i.role === 'mix').sort((a, b) => a.file.name.localeCompare(b.file.name, undefined, { numeric: true }));
      return { s, demo, mixes, files: files.length && demo && !files.some((x) => x.file === demo.file) ? [...files, demo] : files };
    });
    const jobs = plan.flatMap(({ s, demo, mixes, files }) => [
      ...(files.length ? [{ id: `f-${s.k}`, label: `${s.title} · ${files.length} file${files.length > 1 ? 's' : ''} to Dropbox`, state: 'waiting', status: 'Waiting…' }] : []),
      ...(demo ? [{ id: `d-${s.k}`, label: `${s.title} · demo`, state: 'waiting', status: 'Waiting…' }] : []),
      ...mixes.map((m) => ({ id: `m-${m.k}`, label: `${s.title} · ${m.file.name}`, state: 'waiting', status: 'Waiting…' })),
    ]);
    failed.current = false;
    setWork({ projectId: null, title, jobs, done: false });

    // 1. the project and its songs
    const { data: proj, error } = await sb.from('projects').insert({
      title, artist: f.artist.trim(), type: f.type, client_email: f.client_email.trim().toLowerCase() || null,
      phone: f.phone.trim() || null, release: f.release || null, seed: Math.floor(Math.random() * 1e9), ...(f.due ? { settings: { due: f.due } } : {}),
    }).select('*').single();
    if (error) { setWork(null); return setErr(error.message); }
    setWork((w) => ({ ...w, projectId: proj.id }));
    const made = {};
    for (const [i, { s }] of plan.entries()) {
      const { data, error: sErr } = await sb.from('songs').insert({ project_id: proj.id, title: s.title.trim(), position: i, seed: Math.floor(Math.random() * 1e9) }).select('*').single();
      if (sErr) { setErr(sErr.message); continue; }
      made[s.k] = data;
    }
    reloadProjects();

    // 2. client files to Dropbox, the same way a Portal send lands
    const withFiles = plan.filter((x) => x.files.length && made[x.s.k]);
    if (withFiles.length) {
      try {
        const md = session?.user?.user_metadata || {};
        const r = await api('/api/portal', {
          selfSend: true, projectId: proj.id, name: md.name || 'CTRL ROOM', email: session?.user?.email || '', artist: f.artist.trim(),
          songs: withFiles.map((x) => ({ title: made[x.s.k].title })),
        });
        const results = [];
        for (const [i, x] of withFiles.entries()) {
          const songId = r.songs[i].songId, id = `f-${x.s.k}`, total = size(x.files);
          const loaded = new Map();
          setJob(id, { state: 'working', status: 'Starting…' });
          try {
            let ti = 0;
            const t0 = performance.now();
            const report = () => { const sent = [...loaded.values()].reduce((a, b) => a + b, 0); const sp = sent / Math.max(0.5, (performance.now() - t0) / 1000); setJob(id, { pct: sent / total, status: `Uploading ${Math.round((sent / total) * 100)}% · ${fmtSpeed(sp)}` }); };
            await Promise.all(Array.from({ length: Math.min(3, x.files.length) }, async () => {
              while (ti < x.files.length) { const file = x.files[ti++].file; await sendOneFile({ uploadId: r.uploadId, songId, file, onProgress: (n) => { loaded.set(file, n); report(); } }); loaded.set(file, file.size); report(); }
            }));
            results.push({ songId, files: x.files.length, bytes: total });
            setJob(id, { state: 'done', status: `${x.files.length} file${x.files.length > 1 ? 's' : ''} · ${fmtBytes(total)}` });
          } catch (ex) { results.push({ songId, files: [...loaded.keys()].length, bytes: [...loaded.values()].reduce((a, b) => a + b, 0) }); setJob(id, { state: 'error', status: ex.message }); }
        }
        await api('/api/portal/done', { uploadId: r.uploadId, results, selfSend: true, noReceipt: true }).catch(() => {});
      } catch (ex) { withFiles.forEach((x) => setJob(`f-${x.s.k}`, { state: 'error', status: /dropbox/i.test(ex.message) ? ex.message : `Couldn’t start the Dropbox send: ${ex.message}` })); }
    }

    // 3. demos, then 4. mixes (a few songs at once, each song's mixes in order)
    await Promise.all(plan.filter((x) => x.demo && made[x.s.k]).map(async ({ s, demo }) => {
      const id = `d-${s.k}`;
      setJob(id, { state: 'working', status: 'Starting…' });
      try {
        await uploadDemo({ songId: made[s.k].id, file: demo.file, onStatus: (m) => setJob(id, { status: m }), onProgress: (pr) => setJob(id, { pct: pr.pct, status: pr.pct < 1 ? `Uploading ${Math.round(pr.pct * 100)}% · ${fmtSpeed(pr.speed)}` : 'Saving…' }) });
        setJob(id, { state: 'done', status: 'Demo added' });
      } catch (ex) { setJob(id, { state: 'error', status: ex.message }); }
    }));
    const lanes = plan.filter((x) => x.mixes.length && made[x.s.k]);
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(3, lanes.length) }, async () => {
      while (next < lanes.length) {
        const { s, mixes } = lanes[next++];
        let song = made[s.k];
        for (const m of mixes) {
          const id = `m-${m.k}`;
          setJob(id, { state: 'working', status: 'Starting…' });
          try {
            const { data: vs } = await sb.from('versions').select('id,label,created_at').eq('song_id', song.id).order('created_at');
            const res = await deliverFile({ song, versions: vs || [], file: m.file, project: proj, text: false, onStatus: (st) => setJob(id, { status: st }), onProgress: (pr) => setJob(id, { pct: pr.pct, status: pr.pct < 1 ? `Uploading ${Math.round(pr.pct * 100)}% · ${fmtSpeed(pr.speed)}` : 'Saving…' }) });
            if (res.song) song = res.song;
            setJob(id, { state: 'done', status: res.skipped ? 'Skipped' : `Added as ${res.label}` });
          } catch (ex) { setJob(id, { state: 'error', status: ex.message }); }
        }
      }
    }));

    await reloadProjects();
    window.dispatchEvent(new Event('ctrl-room:folders'));
    const bad = failed.current;
    setWork((w) => ({ ...w, done: true, bad }));
    if (!bad && !hiddenRef.current) setTimeout(() => { setOpen(false); router.push(`/p/${proj.id}`); }, 350);
  };
  const hiddenRef = useRef(false); hiddenRef.current = hidden;

  if (!open) return null;
  const doneN = work ? work.jobs.filter((j) => j.state === 'done' || j.state === 'error').length : 0;

  // tucked away while it finishes
  if (hidden) {
    return (
      <button className={`nppill ${work?.done ? (work.bad ? 'bad' : 'ok') : ''}`} onClick={() => { if (work?.done && !work.bad) { setOpen(false); router.push(`/p/${work.projectId}`); } else setHidden(false); }}>
        {work?.done ? (work.bad ? `${work.title}: some files didn’t go in ›` : `✓ ${work.title} is ready · Open ›`) : <>Setting up {work?.title} · {doneN}/{work?.jobs.length || 0}<span className="nppillbar"><i style={{ width: `${work?.jobs.length ? (doneN / work.jobs.length) * 100 : 0}%` }} /></span></>}
      </button>
    );
  }

  const hasSongs = songs.length > 0;
  return (
    <div className={`gmodal npmodal ${hot ? 'hot' : ''}`} role="dialog" aria-modal="true" aria-label="New project"
      onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}
      onDragEnter={dragIn} onDragOver={(e) => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = working ? 'none' : 'copy'; } }} onDragLeave={dragOut} onDrop={onDrop}>
      <div className="gmodalbox npbox">
        <div className="gmodalhead"><h3>{work ? (work.done ? (work.bad ? 'Almost there' : 'Done') : `Setting up ${work.title}`) : 'New project'}</h3>
          <button className="btn small quiet" onClick={close}>{working ? 'Keep working' : 'Close'}</button></div>

        {work ? (
          <>
            <p className="muted small" style={{ margin: '0 0 8px' }}>{work.done ? (work.bad ? 'The project is made. Anything that didn’t go in is marked below; add it from the project’s + menu.' : 'Opening the project…') : `${doneN} of ${work.jobs.length} done. You can keep working: this keeps going in the corner.`}</p>
            <ul className="act addlist">
              {work.jobs.map((j) => (
                <li key={j.id} className={`addrow ${j.state}`}>
                  <span className="addname">{j.label}</span>
                  <span className="addstat">{j.state === 'done' ? `✓ ${j.status}` : j.status}</span>
                  {(j.state === 'working' || j.state === 'waiting') && <span className="upbar" aria-hidden="true"><i style={{ width: `${Math.round((j.pct || 0) * 100)}%` }} /></span>}
                </li>
              ))}
            </ul>
            {!work.jobs.length && !work.done && <p className="muted small">Making the project…</p>}
            {work.done && <div className="row-actions"><button className="btn primary" onClick={() => { setOpen(false); router.push(`/p/${work.projectId}`); }}>Open the project</button></div>}
          </>
        ) : (
          <>
            {!hasSongs && !skip ? (
              <div className={`npdrop ${hot ? 'hot' : ''}`} onClick={() => fileIn.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileIn.current?.click(); } }}>
                <div className="npdrop-rec"><span /></div>
                <b className="up">Drop it in</b>
                <span>Mixes, a demo MP3, a folder of stems, a zip from WeTransfer. I’ll sort it into songs and name the project from the files.</span>
                <span className="dzbtns" onClick={(e) => e.stopPropagation()}>
                  <button type="button" className="btn small" onClick={() => fileIn.current?.click()}>Choose files</button>
                  <button type="button" className="btn small" onClick={() => folderIn.current?.click()}>Choose a folder</button>
                </span>
              </div>
            ) : (
              <>
                {hasSongs && (
                  <>
                    <div className="npsongs">
                      {songs.map((s) => <SongBox key={s.k} s={s} open={!!expanded[s.k]} onToggle={() => setExpanded((x) => ({ ...x, [s.k]: !x[s.k] }))}
                        onTitle={(t) => { setSong(s.k, (x) => ({ ...x, title: t })); if (songs.length === 1 && !touched.current.title) setF((x) => ({ ...x, title: t })); }}
                        onRole={(ik, r) => setRole(s.k, ik, r)} onRemoveItem={(ik) => removeItem(s.k, ik)} onRemove={() => removeSong(s.k)} artist={f.artist} />)}
                    </div>
                    <p className="nplegend"><b>Demo</b> the before everyone compares to · <b>Mix</b> a version for the client (v1, v2…) · <b>File</b> stems, sessions and zips, saved to Dropbox</p>
                  </>
                )}
                <div className={`npadd ${hot ? 'hot' : ''}`}>
                  <span>{hasSongs ? 'Drop more anywhere here, or' : 'No files yet. Drop some here, or'}</span>
                  <button type="button" className="link small" onClick={() => fileIn.current?.click()}>add files</button>
                  <button type="button" className="link small" onClick={() => folderIn.current?.click()}>add a folder</button>
                </div>
              </>
            )}

            {(hasSongs || skip) && (
              <form className="npform" onSubmit={create}>
                <div className="two">
                  <div className="fld"><label htmlFor="np-t">Project title</label><TitleInput id="np-t" value={f.title} placeholder={autoTitle || 'Project title'} onChange={setField('title')} autoFocus={!f.title} /></div>
                  <div className="fld"><label htmlFor="np-a">Artist</label><ArtistPicker id="np-a" value={f.artist} onChange={setField('artist')} /></div>
                  <div className="fld"><label htmlFor="np-ty">Type</label><select id="np-ty" value={f.type} onChange={setField('type')}><option>Single</option><option>EP</option><option>Album</option><option>Mixtape</option></select></div>
                  <div className="fld"><label htmlFor="np-d">Final deadline <span className="opt">optional</span></label><input id="np-d" type="date" value={f.due} onChange={setField('due')} /></div>
                </div>
                {more ? (
                  <div className="two" style={{ marginTop: 12 }}>
                    <div className="fld"><label htmlFor="np-e">Client email <span className="opt">they sign in with this</span></label><input id="np-e" type="email" value={f.client_email} onChange={setField('client_email')} /></div>
                    <div className="fld"><label htmlFor="np-p">Client phone <span className="opt">for texts</span></label><input id="np-p" type="tel" value={f.phone} onChange={setField('phone')} /></div>
                    <div className="fld"><label htmlFor="np-r">Release date <span className="opt">optional</span></label><input id="np-r" type="date" value={f.release} onChange={setField('release')} /></div>
                  </div>
                ) : <button type="button" className="link small npmore" onClick={() => setMore(true)}>+ Client email, phone and release date</button>}
                {err && <p className="ferr">{err}</p>}
                <div className="row-actions npgo">
                  <button className="btn primary">{hasSongs ? `Create project · ${songs.length} song${songs.length > 1 ? 's' : ''}` : 'Create project'}</button>
                  {!hasSongs && <button type="button" className="btn quiet" onClick={() => setSkip(false)}>Back</button>}
                </div>
              </form>
            )}
            {!hasSongs && !skip && <p className="npskip"><button type="button" className="link small" onClick={() => setSkip(true)}>No files yet? Just name it ›</button></p>}
            {err && !hasSongs && !skip && <p className="ferr">{err}</p>}
          </>
        )}
        <input ref={fileIn} className="vh" type="file" multiple onChange={(e) => { const l = fromPicker(e.target.files); e.target.value = ''; if (l.files.length || l.folders.length) { setSkip(false); take(l); } }} />
        <input ref={folderIn} className="vh" type="file" multiple webkitdirectory="" directory="" onChange={(e) => { const l = fromPicker(e.target.files); e.target.value = ''; if (l.files.length || l.folders.length) { setSkip(false); take(l); } }} />
      </div>
    </div>
  );
}

/** One song in the window: its name, and what each of its files will become. */
function SongBox({ s, open, onToggle, onTitle, onRole, onRemoveItem, onRemove, artist }) {
  const demo = s.items.filter((i) => i.role === 'demo');
  const mixes = s.items.filter((i) => i.role === 'mix');
  const files = s.items.filter((i) => i.role === 'files');
  const lead = [...demo, ...mixes];
  const many = files.length > 3;
  const sum = [demo.length ? 'demo' : '', mixes.length ? `${mixes.length} mix${mixes.length > 1 ? 'es' : ''}` : '', files.length ? `${files.length} file${files.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
  const Item = ({ i }) => {
    const p = i.role === 'mix' ? parseMixName(i.file.name, { artist }) : null;
    return (
      <li className={`npitem r-${i.role}`}>
        <span className="npname" title={i.file.webkitRelativePath || i.file.name}>{i.file.name}<small>{i.kind !== 'File' && i.kind !== 'Audio' ? `${i.kind} · ` : ''}{fmtBytes(i.file.size)}{p?.label ? ` · as ${p.label}` : ''}</small></span>
        {isAudio(i.file.name)
          ? <span className="npseg" role="radiogroup" aria-label={`What ${i.file.name} is`}>{ROLES.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={i.role === k} className={i.role === k ? 'on' : ''} onClick={() => onRole(i.k, k)}>{l}</button>)}</span>
          : <span className="npseg static"><span className="on">File</span></span>}
        <button type="button" className="npx" onClick={() => onRemoveItem(i.k)} aria-label={`Leave out ${i.file.name}`}>×</button>
      </li>
    );
  };
  return (
    <div className="npsong">
      <div className="npsonghead">
        <input className="npsongtitle" value={s.title} onChange={(e) => onTitle(e.target.value)} placeholder="Song name" aria-label="Song name" />
        <span className="npsum">{sum} · {fmtBytes(size(s.items))}</span>
        <button type="button" className="npx" onClick={onRemove} aria-label={`Leave out ${s.title || 'this song'}`}>×</button>
      </div>
      <ul className="npitems">
        {lead.map((i) => <Item key={i.k} i={i} />)}
        {many && !open ? (
          <li className="npitem npfold"><button type="button" className="link small" onClick={onToggle}>{files.length} files · {describeFiles(files.map((x) => x.file))} ›</button></li>
        ) : files.map((i) => <Item key={i.k} i={i} />)}
        {many && open && <li className="npitem npfold"><button type="button" className="link small" onClick={onToggle}>Hide files</button></li>}
      </ul>
    </div>
  );
}
