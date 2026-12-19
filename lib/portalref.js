// A send's "song" that's really a reference/demo/rough of another song (e.g. "Talkin'" + "Reference MP3"):
// it isn't its own song. Its files go in a Reference folder under that song, and an audio file becomes the song's demo.
const REF = /\b(ref(erence)?s?|demo|rough(s| mix)?|bounce|mp3|guide|scratch|example|inspo)\b/i;

/** For each entry title: the index of the song it's a reference for, or -1 if it's a song of its own. */
export function refTargets(titles) {
  const t = titles.map((x) => String(x || '').trim());
  const isRef = t.map((x) => REF.test(x));
  const real = t.map((_, i) => i).filter((i) => !isRef[i]);
  return t.map((x, i) => {
    if (!isRef[i] || !real.length) return -1;
    // "Talkin ref" → Talkin'; otherwise, with just one real song, that one
    const low = x.toLowerCase().replace(/[^a-z0-9 ]/g, '');
    const named = real.find((j) => { const s = t[j].toLowerCase().replace(/[^a-z0-9 ]/g, '').trim(); return s && low.includes(s); });
    if (named !== undefined) return named;
    return real.length === 1 ? real[0] : -1;
  });
}

/** The id used for a reference entry in a send (unique per entry), and the song it belongs to. */
export const refKey = (songId, i) => `${songId}:ref${i}`;
export const realSongId = (id) => String(id || '').split(':')[0];
