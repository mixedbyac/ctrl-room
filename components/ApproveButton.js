'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase, api } from '@/lib/supabase';
import { pingPush } from '@/lib/pushclient';
import { warmMp3 } from '@/lib/mp3client';

const CHECK = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;

/**
 * The big, clear “Approve” button (player and share links). Asks once to be sure, then marks the mix final
 * and tells the engineer. On a share link, someone who isn't signed in is asked to sign in as the artist's team.
 * A small tip points it out the first time someone sees it.
 */
export default function ApproveButton({ songId, versionId, label, title, approved = false, signInHref = null, onDone, tipKey = 'cr_tip_approve', eng = false, rosterOnly = false }) {
  // team approvals: everyone on the artist's team approves for themselves; it's final once they all have
  const [st, setSt] = useState(null); // { by:[{email,name}], team, need, have, mine }
  const refresh = async () => {
    try {
      const { data } = await supabase().auth.getSession(); if (!data.session) return setSt(null);
      const r = await fetch(`/api/approvals?song=${songId}&v=${versionId}`, { headers: { Authorization: `Bearer ${data.session.access_token}` } });
      if (r.ok) setSt(await r.json());
    } catch {}
  };
  useEffect(() => { setSt(null); refresh(); }, [songId, versionId]); // eslint-disable-line
  const act = async (action, email) => {
    setBusy(true); setErr('');
    try {
      const j = await api('/api/approvals', { songId, versionId, action, email });
      setSt(j); setDone(!!j.approved);
      if (j.final) { pingPush({ kind: 'approve', songId }); warmMp3(songId); }
      setAsk(null); onDone?.();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const [ask, setAsk] = useState(null); // null | 'confirm' | 'signin'
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(approved);
  const [tip, setTip] = useState(false);
  useEffect(() => { setDone(approved); }, [approved, versionId]);
  useEffect(() => { try { if (!approved && !localStorage.getItem(tipKey)) setTip(true); } catch {} }, []); // eslint-disable-line
  const hideTip = () => { setTip(false); try { localStorage.setItem(tipKey, '1'); } catch {} };
  const open = async () => {
    hideTip(); setErr('');
    if (signInHref) { const { data } = await supabase().auth.getSession(); if (!data.session) return setAsk('signin'); }
    setAsk('confirm');
  };
  const approve = async () => {
    if (!eng) return act('approve'); // you approve for yourself (final once the whole team has)
    setBusy(true); setErr('');
    const { error } = await supabase().rpc('approve_version', { p_song: songId, p_version: versionId });
    setBusy(false);
    if (error) return setErr(/not allowed/i.test(error.message) ? 'Only the artist’s team can approve. Sign in with the email your engineer has for you.' : error.message);
    pingPush({ kind: 'approve', songId });
    warmMp3(songId);
    setDone(true); setAsk(null); onDone?.();
  };
  const team = st && st.need > 1 ? st : null;
  // who has approved, under the button (and for you, the engineer: take anyone's off with ×)
  const roster = team && (
    <span className="apvteam" aria-label={`${team.have} of ${team.need} approved`}>
      <span className="apvcount">{team.have} of {team.need} approved</span>
      {team.team.map((e) => { const a = team.by.find((x) => x.email === e); const nm = a?.name || e.split('@')[0];
        return <span key={e} className={`apvwho ${a ? 'yes' : ''}`} title={a ? `${nm} approved` : `Waiting on ${nm}`}>{a ? CHECK : <i />}{nm}
          {eng && a && <button type="button" aria-label={`Remove ${nm}’s approval`} onClick={() => act('remove', e)} disabled={busy}>×</button>}</span>; })}
    </span>
  );
  if (rosterOnly) return roster || null; // just who has approved (the engineer's song page)
  if (!eng && st?.mine) return (
    <span className="apvwrap col">
      <span className="apvbtn done mine">{CHECK}<span>{done ? 'Approved' : 'You approved'}</span></span>
      <button type="button" className="apvundo" onClick={() => act('unapprove')} disabled={busy}>{busy ? 'Taking it back…' : 'Take back my approval'}</button>
      {roster}{err && <span className="ferr small">{err}</span>}
    </span>
  );
  if (done) return (
    <span className="apvwrap col">
      <span className="apvbtn done" aria-label={`${label || 'This mix'} is approved`}>{CHECK}<span>Approved</span></span>
      {!eng && st && <button type="button" className="apvundo" onClick={() => act('unapprove')} disabled={busy}>Take back the approval</button>}
      {roster}
    </span>
  );
  return (
    <span className="apvwrap">
      {tip && <span className="apvtip" role="status" onClick={hideTip}>Happy with it? Approve it here<button aria-label="Got it" onClick={hideTip}>×</button></span>}
      <button type="button" className="apvbtn" onClick={open}>{CHECK}<span>Approve</span></button>
      {roster}
      {ask && typeof document !== 'undefined' && createPortal(
        <div className="qsheet" role="dialog" aria-modal="true" aria-label="Approve this mix" onClick={() => setAsk(null)}>
          <div className="qcard apvcard" onClick={(e) => e.stopPropagation()}>
            <span className="apvicon">{CHECK}</span>
            {ask === 'signin' ? <>
              <b>Sign in to approve</b>
              <p>Approving tells your engineer this mix is final. Sign in with the email your engineer has for you, and you’ll come right back here.</p>
              <a className="qok" href={signInHref}>Sign in</a>
              <button type="button" className="qno" onClick={() => setAsk(null)}>Not now</button>
            </> : <>
              <b>Approve {label || 'this mix'}{title ? ` of ${title}` : ''}?</b>
              <p>{!eng && team ? `It’s final once everyone on the team approves (${team.have} of ${team.need} so far). You can take yours back any time.` : 'This tells your engineer it’s final. You can still leave notes, and you can take it back if you change your mind.'}</p>
              {err && <p className="ferr" style={{ margin: 0 }}>{err}</p>}
              <button type="button" className="qok apvok" disabled={busy} onClick={approve}>{busy ? 'Approving…' : 'Approve'}</button>
              <button type="button" className="qno" onClick={() => setAsk(null)}>Not yet</button>
            </>}
          </div>
        </div>, document.body)}
    </span>
  );
}
