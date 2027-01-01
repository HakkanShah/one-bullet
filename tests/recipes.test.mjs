// Every recipe must be solvable with every allowed prop, and must be the AI's top guess for most of them.
import { RECIPES, MASH, ICON, DREAM, scoreRecipe, PASS, recognise, layout } from '../js/recipes.js';
import { info, IDS } from '../js/props.js';
let bad = 0, total = 0; const stolen = {};
for (const r of [...RECIPES, ...MASH]) {
  if (!ICON[r.name] || !DREAM[r.ride || r.name] || !r.slots.every(s => s.ids.every(i => IDS.includes(i)))) { bad++; console.log('INCOMPLETE', r.name); }
  const combos = r.slots.reduce((a, s) => a.flatMap(c => s.ids.map(i => [...c, i])), [[]]);
  for (const ids of combos) { total++; if (r.mash) { const s = scoreRecipe(r, layout(r, ids, info)); if (s < PASS) { bad++; console.log('UNSOLVED', r.name, ids.join('+'), s); } continue; } const m = recognise(layout(r, ids, info)), me = m.find(x => x.rec === r); if (!me?.ok) { bad++; console.log('UNSOLVED', r.name, ids.join('+'), me?.s); } else if (m[0].rec !== r) (stolen[r.name] ??= []).push(ids.join('+') + ' reads ' + m[0].rec.name); }
}
console.log(`${IDS.length} props, ${RECIPES.length} recipes, ${MASH.length} mash-ups, ${total} combinations, ${bad} unsolved`);
for (const k in stolen) console.log('also matches:', k, stolen[k].length, stolen[k][0]);
process.exit(bad ? 1 : 0);
