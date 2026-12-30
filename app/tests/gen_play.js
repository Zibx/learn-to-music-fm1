// node gen_play.js [n]: a script that plays every page to play right; with n of 0..3, every fourth song from n without a
// fault, waiting and in time
const { COURSE, SONGS, parse, tenTimes } = require('../../course/lessons.js');
const o = ['wait 300', 'turn K2 1', 'wait 50']; // Full: every page, the rounds up to ten times
const part = process.argv[2], pages = part ? [] : COURSE.flatMap(c => c.lessons.flatMap(l => l.steps));
const run = (g, wait) => {
  const ms = 60000 / g.bpm, ev = parse(g.notes).filter(e => e.notes.length);
  o.push('tap REC');
  let now = 80; /* what "tap REC" takes; a key takes 2 ms */
  ev.forEach(e => {
    const d = Math.round((g.meter + e.t) * ms - now); if (d > 0) { o.push(`wait ${d}`); now += d; }
    e.notes.forEach(n => o.push(`key ${n - 53} down`)); o.push('wait 40'); now += 40 + 4 * e.notes.length;
    e.notes.forEach(n => o.push(`key ${n - 53} up`));
  });
  o.push(`wait ${Math.round((parse(g.notes).reduce((n, e) => n + e.d, 0) - ev.at(-1).t + 3) * ms)}`, 'expect over 1', 'expect score 100');
};
pages.forEach((s, i) => {
  if (i) o.push('tap OCT+', 'wait 20');
  if (s.kind === 'fall') run({ notes: s.vary ? tenTimes(s.sound) : s.sound, bpm: s.bpm || 100, meter: s.meter || 4 }, 1);
  if (s.kind !== 'play') return;
  parse(s.sound).filter(e => e.notes.length).forEach(e => {
    if (s.any) e.notes = e.notes.map(n => n + 12 <= 79 ? n + 12 : n - 12);   // the other octave counts too
    e.notes.forEach(n => o.push(`key ${n - 53} down`)); o.push('wait 25');
    e.notes.forEach(n => o.push(`key ${n - 53} up`)); o.push('wait 15');
  });
  o.push('expect msg 2');
});
if (part) o.push('tap SEQ', 'wait 20', 'tap SEL', 'wait 50');
SONGS.forEach((g, si) => {
  if (!part) return;
  if (si) o.push('turn ALGO 1', 'wait 20');
  if (si % 4 != part) return;
  o.push(`# ${g.title}`);
  for (const wait of [1, 0]) { run(g, wait); o.push('tap EDIT', 'wait 20'); }
});
console.log(o.join('\n'));
