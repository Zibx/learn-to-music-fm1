// Fun, the default: only its pages come up, in order; a round is made of at least six keys, starts, and is made anew
const { COURSE } = require('../../course/lessons.js');
const o = ['wait 300', 'expect full 0'];
let first = true;
COURSE.forEach((c, ci) => c.lessons.forEach((l, li) => l.steps.forEach((s, si) => {
  if (s.drill) return;
  if (!first) o.push('tap OCT+');
  first = false;
  o.push('wait 40', `expect chapter ${ci}`, `expect lesson ${li}`, `expect page ${si}`);
  if (!s.vary) return;
  o.push('expect lines <4', `shot f${ci}_${li}_${si}.png`);
  if (s.any) o.push('expect lit 0', 'wait 1600', 'expect lit >0');
  else o.push('expect keys >5', 'tap REC', 'wait 30', 'expect running 1');
})));
console.log(o.join('\n'));
