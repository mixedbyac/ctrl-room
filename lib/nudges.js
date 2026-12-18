import { getConfig, setConfig } from '@/lib/server';
import { emailWaiting, engineerEmails, prefsFor, wantsEmail } from '@/lib/invite';
import { pushTo } from '@/lib/push';
import { isDemo } from '@/lib/format';
import { privateMap } from '@/lib/hidden';
import { isPlaylist } from '@/lib/playlist';

// "We're waiting on your notes" — run daily by the cron.
// A song gets a reminder when: it's waiting on the client (in review, not approved), your newest mix (live, not a demo)
// went out 3+ days ago and in the last 30 days, and nobody on the client side has left a note or message since.
// Then again every 3 days while it's still waiting, at most 4 times per mix. A new mix (or Make live) restarts the clock.
// Clients turn these off under Reminders in their notification settings (on by default).
const DAY = 864e5, EVERY = 3 * DAY, WINDOW = 30 * DAY, MAX = 4;

export async function runNudges(db, { dry = false } = {}) {
  const now = Date.now();
  const { data: projects } = await db.from('projects')
    .select('id, title, artist, client_email, archived, settings, songs(id, title, status, approved_version, versions(id, label, created_at), notes(created_at, from_client), updates(created_at, from_client, body))')
    .eq('archived', false);
  const state = JSON.parse((await getConfig('nudges')) || '{}'); // songId -> { mixAt, n, last }
  const engs = new Set(await engineerEmails(db));
  const out = { songs: 0, emails: 0 };

  for (const p of projects || []) {
    if (isPlaylist(p)) continue;
    const priv = privateMap(p);
    const due = [];
    for (const s of p.songs || []) {
      if (s.status !== 'review' || s.approved_version) continue;
      const mixes = (s.versions || []).filter((v) => !priv[v.id] && !isDemo(v)).sort((a, b) => a.created_at.localeCompare(b.created_at));
      const mix = mixes.at(-1); if (!mix) continue;
      // when it actually went out: the upload, or the "ready to listen" update (Make live posts that later)
      const ready = (s.updates || []).filter((u) => !u.from_client && /ready to listen/i.test(u.body || '')).map((u) => Date.parse(u.created_at));
      const mixAt = Math.max(Date.parse(mix.created_at), ...ready);
      if (now - mixAt < EVERY || now - mixAt > WINDOW) continue;
      const touched = [...(s.notes || []), ...(s.updates || [])].some((x) => x.from_client && Date.parse(x.created_at) > mixAt);
      if (touched) continue;
      let st = state[s.id];
      if (!st || st.mixAt !== mixAt) st = { mixAt, n: 0, last: 0 };
      if (st.n >= MAX || (st.last && now - st.last < EVERY - 2 * 36e5)) { state[s.id] = st; continue; } // (a little slack for the cron's timing)
      due.push({ s, st, label: mix.label || `v${mixes.length}`, days: Math.floor((now - mixAt) / DAY) });
    }
    if (!due.length) continue;

    const to = new Set();
    if (p.client_email) to.add(p.client_email.toLowerCase());
    if (p.artist) {
      const { data: ms } = await db.from('artist_members').select('email').ilike('artist', p.artist);
      (ms || []).forEach((m) => m.email && to.add(m.email.toLowerCase()));
    }
    const list = [...to].filter((e) => !engs.has(e));
    const prefs = await prefsFor(db, list).catch(() => ({}));
    const want = list.filter((e) => wantsEmail(prefs, e, 'reminders'));
    if (!want.length) continue;

    const songs = due.map(({ s, label, days }) => ({ id: s.id, title: s.title, label, days }));
    let sent = 0;
    if (!dry) {
      for (const e of want) { const r = await emailWaiting(db, { project: p, songs, to: e }).catch(() => ({})); if (r.sent) sent++; }
      await pushTo(want, { title: songs.length === 1 ? `${songs[0].title} is waiting on you` : `${songs.length} mixes are waiting on you`, body: 'Give it a listen and leave your notes.', url: songs.length === 1 ? `/s/${songs[0].id}` : `/p/${p.id}` }, { kind: 'reminders' }).catch(() => {});
    }
    if (sent || dry) for (const d of due) state[d.s.id] = { ...d.st, n: d.st.n + 1, last: now };
    out.songs += due.length; out.emails += sent;
  }
  // forget songs that no longer need tracking
  const live = new Set((projects || []).flatMap((p) => (p.songs || []).map((s) => s.id)));
  for (const k of Object.keys(state)) if (!live.has(k) || now - (state[k].mixAt || 0) > WINDOW + EVERY) delete state[k];
  if (!dry) await setConfig('nudges', JSON.stringify(state));
  return out;
}
