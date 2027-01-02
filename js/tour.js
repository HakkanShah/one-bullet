// The opening look at a shot: from the target's face back through the whole course, along the free way between the hazards, through the open barrel. Then the bullet is loaded.
import { V } from './world.js';
const STEP = 2, NX = 11, NY = 8, mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), on = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
// The widest way through the course: a grid of points in each slice, and the cheapest chain of them from the barrel to the target.
function way(w, from, to) {
  const n = Math.max(3, Math.ceil((from.z - to.z) / STEP)), hx = (w.side ?? w.hw) - .7, lo = w.bot + .7, hi = w.top - .7, X = i => -hx + 2 * hx * i / (NX - 1), Y = j => lo + (hi - lo) * j / (NY - 1), q = V(), rows = []; let cost = null;
  for (let k = 0; k <= n; k++) { const z = mix(from.z, to.z, k / n), L = w.near(z).filter(c => !c.gone && z > c.z0 - .6 && z < c.z1 + .6 && c.kind !== 'target' && c.kind !== 'soft' && c.kind !== 'laser'), N = new Float32Array(NX * NY), B = new Int16Array(NX * NY);
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { q.set(X(i), Y(j), z); let d = 2.2; for (const c of L) { const e = c.d(q); if (e < d) d = e; } const here = (d < .35 ? 60 : (2.2 - d) * 1.6) + (k === 0 ? Math.hypot(q.x - from.x, q.y - from.y) * 9 : k === n ? Math.hypot(q.x - to.x, q.y - to.y) * 5 : 0); let best = 1e9, b = 0;
      if (!cost) best = 0; else for (let a = Math.max(0, i - 2); a <= Math.min(NX - 1, i + 2); a++) for (let c = Math.max(0, j - 2); c <= Math.min(NY - 1, j + 2); c++) { const v = cost[a * NY + c] + ((a - i) ** 2 + (c - j) ** 2) * .9; if (v < best) { best = v; b = a * NY + c; } } N[i * NY + j] = best + here; B[i * NY + j] = b; }
    rows.push(B); cost = N; }
  let at = cost.indexOf(Math.min(...cost)); const P = []; for (let k = n; k >= 0; k--) { P.push(V(X(at / NY | 0), Y(at % NY), mix(from.z, to.z, k / n))); at = rows[k][at]; }
  for (let s = 0; s < 3; s++) for (let i = 1; i < P.length - 1; i++) { P[i].x = (P[i - 1].x + P[i].x * 2 + P[i + 1].x) / 4; P[i].y = (P[i - 1].y + P[i].y * 2 + P[i + 1].y) / 4; } return P; // from the target to the barrel
}
const LOOK = .4, BORE = .4, LOAD = .34, END = .88;
export function tour(w) { const T = w.targets[w.targets.length - 1].pos(V()), s = V(w.start.x, w.start.y, w.start.z - 5), P = way(w, s, V(T.x, T.y + .5, T.z + 4)); P[P.length - 1].copy(s); const far = 1 + Math.min(.6, P.length * STEP / 300); return { P, go: LOOK, bore: LOOK + far, load: LOOK + far + BORE, time: LOOK + far + BORE + LOAD }; }
const pt = (P, u, o) => { const x = Math.max(0, Math.min(P.length - 1.001, u)), i = x | 0, k = x - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], f = n => .5 * (2 * b[n] + (c[n] - a[n]) * k + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * k * k + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * k * k * k); return o.set(f('x'), f('y'), f('z')); };
const A = V(), C = V();
// Where the camera is at time t. seatC and seatL: the camera beside the barrel and what it looks at. Returns [how far back it has come, how far the bullet is loaded: -1 before, then 0 to 1].
export function ride(R, t, w, cp, look, seatC, seatL) {
  const T = w.targets[w.targets.length - 1], n = R.P.length - 1, k = on(t, R.go, R.bore), u = mix(k, ease(k), .5) * n, s = Math.min(1, t / R.go); T.pos(A); A.y += .42 * T.s; if (!R.a || t < .02) R.a = A.clone(); else A.copy(R.a.lerp(A, .2)); // the body, not the head: a nod must not move the camera

  if (t < R.bore) { cp.set(A.x + Math.sin(s * .5 - .45) * 1.5, A.y + .06 + s * .12, A.z + 2.5 + s * .5); pt(R.P, u, C); cp.lerp(C, ease(on(k, 0, .1))); look.copy(A); pt(R.P, u - 9, C); look.lerp(C, ease(on(u, 7, 20)) * .8); look.lerp(C.set(w.start.x, w.start.y, w.start.z - 30), ease(on(k, .8, 1))); return [k, -1]; } // the face first, then away
  const b = on(t, R.bore, R.load), q = on(t, R.load, R.time); cp.set(w.start.x, w.start.y, mix(w.start.z - 5, w.start.z + END, 1 - (1 - b) ** 2)); look.set(w.start.x, w.start.y, w.start.z - 30);
  if (t >= R.load) { const e = ease(q); look.z = w.start.z - 30 * (1 - e) ** 4; cp.lerp(seatC, e); look.lerp(seatL, e); } return [1, t < R.load ? -1 : q];
}
