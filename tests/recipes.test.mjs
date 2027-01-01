// Every recipe must be solvable with every allowed prop, and must be the AI's top guess for most of them.
import { RECIPES, recognise, layout } from '../js/recipes.js';
import { info } from '../js/props.js';
let bad = 0, total = 0; const stolen = {};
for (const r of RECIPES) {
  const combos = r.slots.reduce((a, s) => a.flatMap(c => s.ids.map(i => [...c, i])), [[]]);
  for (const ids of combos) { total++; const m = recognise(layout(r, ids, info)), me = m.find(x => x.rec === r); if (!me?.ok) { bad++; console.log('UNSOLVED', r.name, ids.join('+'), me?.s); } else if (m[0].rec !== r) (stolen[r.name] ??= []).push(ids.join('+') + ' reads ' + m[0].rec.name); }
}
console.log(`${RECIPES.length} recipes, ${total} combinations, ${bad} unsolved`);
for (const k in stolen) console.log('also matches:', k, stolen[k].length, stolen[k][0]);
process.exit(bad ? 1 : 0);
