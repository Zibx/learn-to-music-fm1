// node gen_tour.js [language 0..3]: writes the simulator script that opens every page, checks where it is and that its text fits, and shoots it; a question is answered
const { COURSE } = require('../../course/lessons.js');
const out = ['wait 300', 'turn K2 1', 'wait 50', 'expect full 1']; // Full: every page
const lang = +process.argv[2] || 0;
if (lang) out.push('tap ENV', 'wait 20', `turn PRESET ${lang}`, 'wait 20', `expect lang ${lang}`, 'shot set.png', 'tap OCT-', 'wait 50');
let first = true;
COURSE.forEach((c, ci) => c.lessons.forEach((l, li) => l.steps.forEach((s, si) => {
  if (!first) out.push('tap OCT+');
  first = false;
  const figs = s.pool && JSON.stringify(s.pool).includes('staff:');
  out.push('wait 60', `expect chapter ${ci}`, `expect lesson ${li}`, `expect page ${si}`);
  if (s.kind === 'ear') out.push('tap PLAY', 'wait 100', 'expect running 1', 'expect lit 0', 'expect said 0', 'tap SEL', 'expect said 1', 'wait 100', 'expect running 1', 'expect lit >0');
  out.push(`expect lines <${figs ? 3 : s.kind === 'ear' || s.kind === 'fall' ? 4 : 5}`, `shot p${ci}_${li}_${si}.png`);
})));
console.log(out.join('\n'));
