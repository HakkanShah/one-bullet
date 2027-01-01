// How hard each shot is, and how targets move. Difficulty is decided here, in one place.
const mix = (a, b, k) => a + (b - a) * k;

// How hard shot n is. The first shots teach; after that every step takes something away from the player.
export function rules(n) {
  const d = Math.min(1, (n < 60 ? n : [10, 26, 42][(n - 60) / 6 | 0] + n % 6 * 2.4) / 59), e = Math.pow(d, .75), s = n % 6; // the first shot of a world is a small rest
  return {
    k: Math.min(1, .08 + e * .9 + (s - 2) * .025), speed: 22 + 14 * e + s * .35,
    slow: mix(3.2, 1.7, e), refill: mix(.2, .05, e), bonus: mix(.6, .32, e), // seconds of slow time, how fast it returns, what a close call gives
    snap: mix(7, 2.6, Math.min(1, d * 1.6)), dot: mix(.965, .985, d), help: mix(16, 6, Math.min(1, d * 1.6)), pull: mix(2.2, .7, d), // how much the bullet helps with aim
    extra: n < 8 ? 0 : n < 30 || n > 59 && n < 72 ? 1 : 2, pace: mix(1.1, 3.1, e),
    act: n < 2 ? 'still' : n < 9 ? 'pace' : n % 2 ? 'dash' : 'pace',
    guard: n >= 13 && n % 2 === 1 || n >= 45,
  };
}
// Where a moving target stands at time t, between l and r. Returns [offset, speed, direction]. It depends only on t, so timing can be learned.
export function walk(act, t, l, r, v) {
  const w = r - l; if (w < .5) return [0, 0, 0];
  if (act === 'dash') { const S = [.5, 1, .2, .8, 0, .6], T = mix(1.5, .95, Math.min(1, v / 3)), i = Math.floor(t / T), f = t / T - i, a = S[i % 6], b = S[(i + 1) % 6], k = Math.min(1, f / .42), q = k * k * (3 - 2 * k); return [l + w * (a + (b - a) * q), k < 1 ? Math.abs(b - a) * w / (T * .42) : 0, Math.sign(b - a)]; }
  const A = w / v, P = .5, C = 2 * (A + P), u = (t + A * (-l / w)) % C; if (u < A) return [l + u * v, v, 1]; if (u < A + P) return [r, 0, 0]; if (u < 2 * A + P) return [r - (u - A - P) * v, v, -1]; return [l, 0, 0];
}

// Cover for the target: a guard who walks in front.
export function cover(w, T, R, L) {
  const { x, y, z } = T.base, [l, r] = T.span; if (r - l < 1) return;
  if (R.guard) { const o = { calm: true, pose: 'walk', move: t => { const a = walk('pace', t * 1.0 + 1.1, l, r, R.pace * .75 + .5); return [a[0], 0, 0, a[2] * 1.45, a[1]]; } }; w.person(x, y, z + 1.9, o); }
}
