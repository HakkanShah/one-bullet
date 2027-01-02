// Endless: one bullet that never stops. It goes through every target and on into the next world, faster each time.
// Here are the courses, the points and the goals. The flight itself is in main.js.
import { WORLDS } from './stages.js';
import { rng } from './world.js';
import { COURSES } from './courses.js';
const mix = (a, b, k) => a + (b - a) * k, pick = L => L[Math.random() * L.length | 0];

// A course is a world, a step of difficulty (0 to 3) and a seed. Seeds come from tests/courses.cjs, which flew every one of them.
export const STEPS = 4;
export function course(world, step, seed, n = step * 2) {
  const W = WORLDS[world], r = rng(seed * 131 + world * 17 + step), k = [.12, .32, .55, .78][step], all = Object.keys(W.mods).filter(m => m !== 'gate'), m = [], e = Math.min(1, n / 9);
  for (let i = all.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [all[i], all[j]] = [all[j], all[i]]; }
  for (let i = 0; i < 5; i++) m.push(all[i % all.length], ...(i < 4 ? ['T'] : []));
  if ((W.room || world > 9) && W.mods.gate) m.splice(2, 0, 'gate');
  return { n: 500 + world * 10 + step, world, shot: step, W, name: W.name, mods: m, k, seed, step, endless: true, speed: mix(25, 40, e) * (W.drag || 1), R: { k, speed: 30, slow: mix(3, 2.2, e), refill: .16, bonus: .5, snap: 0, dot: 1, help: 18, pull: 2.4, extra: 0, pace: mix(.9, 1.9, e), act: n < 2 ? 'still' : 'pace', guard: false, reach: .5 } };
}
// The worlds of one run: a new one each time, all thirteen before any comes back.
export function route() { let bag = [], was = -1; return n => { if (!bag.length) bag = WORLDS.map((_, i) => i); const ok = bag.filter(i => i !== was && (n || [0, 1, 4, 6, 10, 11, 12].includes(i))), w = was = pick(ok); bag.splice(bag.indexOf(w), 1); const s = Math.min(STEPS - 1, n >> 1); return course(w, s, pick(COURSES[w][s]), n); }; }

export const POINTS = { body: 100, head: 200, eye: 300, close: 25, skim: 25, broke: 10, world: 250 }, TOP = 10;
// Goals: three at a time, in this order. Each one gives a mark, the same marks that open worlds and bullets. 'run' goals count inside one run.
export const GOALS = [
  ['Hit 4 targets in one run', 'hits', 4, 1], ['Make 10 close calls', 'close', 10], ['Reach world 2', 'world', 2, 1], ['Hit 3 in a row', 'row', 3, 1], ['Get 5 headshots', 'heads', 5], ['Score 2,500 in one run', 'pts', 2500, 1],
  ['Break 30 things', 'broke', 30], ['Reach world 3', 'world', 3, 1], ['Hit 6 in a row', 'row', 6, 1], ['Hit 40 targets', 'hits', 40], ['Get 3 headshots in one run', 'heads', 3, 1], ['Score 8,000 in one run', 'pts', 8000, 1],
  ['Fly 3 km', 'far', 3000], ['Reach world 4', 'world', 4, 1], ['Make 15 close calls in one run', 'close', 15, 1], ['Hit 10 in a row', 'row', 10, 1], ['Get a bullseye', 'eyes', 1], ['Score 15,000 in one run', 'pts', 15000, 1],
  ['Hit 100 targets', 'hits', 100], ['Reach world 5', 'world', 5, 1], ['Get 6 headshots in one run', 'heads', 6, 1], ['Hit 15 in a row', 'row', 15, 1], ['Break 150 things', 'broke', 150], ['Score 30,000 in one run', 'pts', 30000, 1],
  ['Fly 1.5 km in one run', 'far', 1500, 1], ['Reach world 7', 'world', 7, 1], ['Get 50 headshots', 'heads', 50], ['Hit 20 in a row', 'row', 20, 1], ['Get 10 bullseyes', 'eyes', 10], ['Score 60,000 in one run', 'pts', 60000, 1],
];
// g: { at: the next goal to hand out, now: [[goal, count], ...], best, worlds, runs }
export const fresh = () => ({ at: 3, now: [[0, 0], [1, 0], [2, 0]], best: 0, runs: 0 });
export const count = (g, run, [i, c]) => { const [, k, , one] = GOALS[i]; return one ? run?.[k] || 0 : c + (run?.[k] || 0); };
export const reached = (g, run) => g.now.filter(a => count(g, run, a) >= GOALS[a[0]][2]).map(a => a[0]);
// After a run: keep what was counted, and hand out new goals for the ones reached. Returns the finished ones.
export function settle(g, run) {
  const done = []; g.now = g.now.flatMap(a => { const c = count(g, run, a), [, , n, one] = GOALS[a[0]]; if (c >= n) { done.push(a[0]); return g.at < GOALS.length ? [[g.at++, 0]] : []; } return [[a[0], one ? 0 : c]]; }); return done;
}
