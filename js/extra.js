// Hazards that fit any world, and how targets move. Difficulty is decided here, in one place.
import { THREE, V, surf } from './world.js';
const mix = (a, b, k) => a + (b - a) * k, sin = Math.sin;

// How hard shot n is. The first shots teach; after that every step takes something away from the player.
export function rules(n) {
  const d = n / 59, e = Math.pow(d, .75), s = n % 6; // the first shot of a world is a small rest
  return {
    k: Math.min(1, .08 + e * .9 + (s - 2) * .025), speed: 22 + 14 * e + s * .35,
    slow: mix(3.2, 1.7, e), refill: mix(.2, .05, e), bonus: mix(.6, .32, e), // seconds of slow time, how fast it returns, what a close call gives
    snap: mix(7, 2.6, Math.min(1, d * 1.6)), dot: mix(.965, .985, d), help: mix(16, 6, Math.min(1, d * 1.6)), pull: mix(2.2, .7, d), // how much the bullet helps with aim
    extra: n < 8 ? 0 : n < 30 ? 1 : 2, pace: mix(1.1, 3.1, e),
    act: n < 2 ? 'still' : n < 9 ? 'pace' : n % 3 === 0 ? 'dash' : n % 3 === 1 ? 'pace' : 'lift',
    guard: n >= 13 && n % 2 === 1 || n >= 45, shield: n >= 22 && n % 2 === 0 || n >= 50,
  };
}
// Where a moving target stands at time t, between l and r. Returns [offset, speed, direction]. It depends only on t, so timing can be learned.
export function walk(act, t, l, r, v) {
  const w = r - l; if (w < .5) return [0, 0, 0];
  if (act === 'dash') { const S = [.5, 1, .2, .8, 0, .6], T = mix(1.5, .95, Math.min(1, v / 3)), i = Math.floor(t / T), f = t / T - i, a = S[i % 6], b = S[(i + 1) % 6], k = Math.min(1, f / .42), q = k * k * (3 - 2 * k); return [l + w * (a + (b - a) * q), k < 1 ? Math.abs(b - a) * w / (T * .42) : 0, Math.sign(b - a)]; }
  const A = w / v, P = .5, C = 2 * (A + P), u = (t + A * (-l / w)) % C; if (u < A) return [l + u * v, v, 1]; if (u < A + P) return [r, 0, 0]; if (u < 2 * A + P) return [r - (u - A - P) * v, v, -1]; return [l, 0, 0];
}

const rotor = () => new THREE.MeshBasicMaterial({ color: '#9fb4c4', transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide });
function drone(w, z, f, s = 1) { // a patrol drone: body, four arms, blurred rotors, red eye
  const g = new THREE.Group(), body = surf('paint', '#33383f', { rough: .4, metal: .6 }), dark = w.mat('#121418', .4, .7), disc = w.rot ??= rotor(), eye = w.eye ??= w.lamp('#ff2a1c', 9), B = (x, y, q) => new THREE.BoxGeometry(x * s, y * s, q * s);
  w.part(g, new THREE.SphereGeometry(.34 * s, 20, 12).scale(1, .5, 1.25), body); w.part(g, B(.3, .1, .5), dark, 0, .15 * s); for (const a of [-1, 1]) for (const b of [-1, 1]) { w.part(g, B(.62, .05, .09), dark, a * .38 * s, .03 * s, b * .34 * s, 0, a * b * -.75); w.part(g, new THREE.CylinderGeometry(.05 * s, .07 * s, .16 * s, 12), body, a * .62 * s, .1 * s, b * .58 * s); w.part(g, new THREE.CylinderGeometry(.4 * s, .4 * s, .012, 24), disc, a * .62 * s, .19 * s, b * .58 * s).castShadow = false; } w.part(g, new THREE.SphereGeometry(.1 * s, 14, 10), eye, 0, -.03 * s, .4 * s); w.part(g, B(.05, .22, .05), dark, .18 * s, -.2 * s); w.part(g, B(.05, .22, .05), dark, -.18 * s, -.2 * s);
  w.rig(z, g, [[0, .04 * s, 0, .36 * s, .2 * s, .42 * s], [0, .1 * s, 0, .98 * s, .1 * s, .94 * s]], f, { hum: true }); const h = w.glow(0, 0, z + .4, 1.5 * s, '#ff3020', .5); w.mover(z, t => { const a = f(t); h.position.set(a[0], a[1], z + .5); });
}
export const EXTRA = {
  drones(w, z, k, r) { const cy = (w.lo + w.hi) / 2, n = k > .6 ? 4 : 3, H = Math.min(3.2, (w.hi - w.lo) / 2 - 1.2), sp = mix(1, 2.1, k); for (let i = 0; i < n; i++) { const a = r(0, 6), X = mix(2.6, 4.2, r()), s = i % 2 ? 1 : -1, by = cy + (i / (n - 1) - .5) * H * 1.5; drone(w, z - 4 - i * 4.5, t => [sin(t * sp * s + a) * X, by + sin(t * sp * 1.7 + a) * .7, 0, sin(t * sp * s + a + 1.57) * -.3 * s], 1.25); } return 8 + n * 4.5; },
  hunter(w, z, k, r) { // gets in the way: it follows the bullet, but not all the way to the side
    const cy = (w.lo + w.hi) / 2, n = k > .7 ? 2 : 1, q = mix(.5, .72, k), c = (v, m) => Math.max(-m, Math.min(m, v)); for (let i = 0; i < n; i++) drone(w, z - 6 - i * 10, t => [c(w.ball.x * q, 2.2) + sin(t * 2 + i) * .3, cy + c((w.ball.y - cy) * q, 1.6) + sin(t * 3 + i) * .12, 0, c(-w.ball.x * .1, .3)], 1.9); return 10 + n * 10; },
  plates(w, z, k, r) { // a slit between two steel plates that never stops moving
    const W = w.hw * 2, H = w.hi - w.lo, cy = (w.hi + w.lo) / 2, g = mix(4.2, 2.5, k), n = k > .5 ? 2 : 1, st = surf('metal', '#59616a', { rough: .38, metal: .85 }), ye = surf('paint', '#d0a024', { rough: .5, metal: .3 }), red = w.lamp('#ff3a22', 6); for (let i = 0; i < n; i++) { const sp = mix(.9, 1.6, k) * (i ? -1 : 1), a = r(0, 6), f = s => t => [sin(t * sp + a) * (w.hw - g / 2 - .6) + s * (g / 2 + W / 2), cy, 0]; for (const s of [-1, 1]) { const q = w.slab(st, z - 5 - i * 9, W, H + 1, .5, f(s)); w.part(q, new THREE.BoxGeometry(.5, H + 1, .56), ye, -s * (W / 2 - .25)); w.part(q, new THREE.BoxGeometry(.07, H, .6), red, -s * (W / 2 + .02)); for (let y = -H / 2 + 1; y < H / 2; y += 2) w.part(q, new THREE.BoxGeometry(W - 1.4, .12, .66), st, 0, y); } } return 6 + n * 9; },
};
// Cover for the target: a guard who walks in front, and a steel shield on a rail.
export function cover(w, T, R, L) {
  const { x, y, z } = T.base, [l, r] = T.span; if (r - l < 1) return;
  if (R.guard) { const o = { calm: true, pose: 'walk', move: t => { const a = walk('pace', t * 1.0 + 1.1, l, r, R.pace * .75 + .5); return [a[0], 0, 0, a[2] * 1.45, a[1]]; } }; w.person(x, y, z + 1.9, o); }
  if (R.shield) { const H = 2.5, W = 1.25, st = surf('metal', '#4d545c', { rough: .35, metal: .9 }), sp = mix(1.1, 1.9, L.k), m = (l + r) / 2, A = Math.max(.9, (r - l) / 2), q = w.slab(st, z + 3.2, W, H, .09, t => [x + m + sin(t * sp) * A, y + H / 2 + .05, 0]); w.part(q, new THREE.BoxGeometry(W * .62, .34, .12), w.mat('#0b1418', .08, .6), 0, .72); w.part(q, new THREE.BoxGeometry(W + .1, .08, .14), w.lamp('#ff3a22', 4), 0, -H / 2 + .1); }
}
