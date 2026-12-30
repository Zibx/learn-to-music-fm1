// node check.js: every note parses, everything the learner must play is on the FM-1's keys, songs fill their bars.
const assert = require('assert'), { COURSE, SONGS, parse, chordNotes, FUN_FALL, FUN_FIND } = require('./lessons.js'), { LANG } = require('./lang.js');
const onKeys = (seq, where) => parse(seq).forEach(e => e.notes.forEach(n => assert(n >= 53 && n <= 79, `${where}: ${e.names} is off the keyboard`)));
const kinds = {}; let lessons = 0;
COURSE.forEach((c, ci) => c.lessons.forEach((l, li) => { lessons++; l.steps.forEach((s, si) => {
  const at = `${ci + 1}.${li + 1} page ${si + 1}`;
  kinds[s.kind] = (kinds[s.kind] || 0) + 1;
  assert(!/[!•·]/.test(s.text), at + ': banned character');
  if (s.sound) parse(s.sound);
  if (s.answer) parse(s.answer);
  if (s.vary) { onKeys(s.from, at); if (!s.any) assert(new Set(parse(s.from).flatMap(e => e.notes)).size >= 6 && s.from.split(' ').length <= 32, at + ': a new pattern needs six keys'); }
  if (s.any) assert(s.kind === 'play' && parse(s.sound).every(e => e.notes.length < 2), at + ': any octave is for single notes to play');
  if (/play|echo|tap/.test(s.kind)) onKeys(s.sound, at);
  if (s.kind === 'free') onKeys(s.keys, at);
  if (s.fig && /^(keys|staff):/.test(s.fig)) onKeys(s.fig.split(':')[1].replace(/^\d[#b] /, ''), at);
  if (s.pool) { const v = Object.entries(s.pool); assert(v.length > 1 && v.length < 5, at + ': 2 to 4 answers'); v.forEach(([, q]) => parse(q.replace(/^staff:(\d[#b] )?/, ''))); }
}); }));
SONGS.forEach(s => {
  onKeys(s.notes, s.title);
  assert(parse(s.notes).length <= 160, s.title + ': too many notes for the FM-1');
  const ev = parse(s.notes), beats = Math.round(ev.at(-1).t + ev.at(-1).d), ch = s.chords.split(' ');
  assert(ev.length + 3 * ch.length <= 400, s.title);
  assert.strictEqual(beats % s.meter, 0, `${s.title}: ${beats} beats do not fill bars of ${s.meter}`);
  assert.strictEqual(ch.length * s.per, beats, `${s.title}: ${ch.length * s.per} beats of chords, ${beats} of tune`);
  let t = 0; ev.forEach(e => { const b = Math.floor(e.t / s.meter + 1e-6); assert(e.t + e.d <= (b + 1) * s.meter + 1e-6, `${s.title}: a note crosses bar ${b + 1}`); });
  ch.filter(c => c !== '-').forEach(chordNotes);
});
// every text has its Spanish, Portuguese and Russian
const texts = [FUN_FALL, FUN_FIND, ...COURSE.flatMap(c => [c.title, ...c.lessons.flatMap(l => [l.title, ...Object.entries(l.words).flat(), ...l.steps.flatMap(s => [s.text, ...Object.keys(s.pool || {})])])])];
const missing = [...new Set(texts)].filter(t => !(LANG[t]?.length === 3 && LANG[t].every(Boolean))); assert(!missing.length, 'no translation: ' + missing.join(' | '));
Object.values(LANG).flat().forEach(t => assert(!/[!•·]/.test(t), 'banned character: ' + t));
console.log(`${COURSE.length} chapters, ${lessons} lessons, ${Object.values(kinds).reduce((a, b) => a + b)} pages`, kinds, `${SONGS.length} songs: ok`);
