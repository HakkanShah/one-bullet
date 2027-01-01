// Bots of different skill play many runs. usage: node sim.mjs [runs]
import * as E from '../js/engine.js'; import { CARDS, PERKS } from '../js/content.js';
const N = +process.argv[2] || 60, ONLY = process.argv[3]?.split(',');
const subsets = h => { const o = []; const n = h.length; for (let m = 1; m < 1 << n; m++) { let c = 0; for (let i = 0; i < n; i++) c += m >> i & 1; if (c <= 5) o.push(h.filter((_, i) => m >> i & 1)); } return o; };
const order = a => { const w = c => c.fx === 'first' ? -3 : c.fx === 'next' ? -1 : c.fx === 'echo' ? 2 : c.fx === 'after' ? 2 : c.fx === 'last' ? 4 : c.fx === 'x' ? 3 : 0; return [...a].sort((x, y) => w(x) - w(y) || y.tok * (w(x) ? 1 : 1) - x.tok); };
const openers = a => { const b = order(a), o = [b]; for (const t of ['praise', 'fact']) { const i = b.findIndex(c => c.type === t); if (i > 0) o.push([b[i], ...b.slice(0, i), ...b.slice(i + 1)]); } return o; };
const bestOf = (g, h) => { let b = null; for (const s of subsets(h)) for (const q of openers(s)) { const r = E.score(g, q); if (!b || r.total > b.r.total) b = { q, r }; } return b; };
function play(skill, seed, human, stat) {
  const g = E.newRun(human, seed), r = E.rng(seed + 99);
  for (; g.n < 8; g.n++) {
    E.startFoe(g); let st = 'go'; const S = stat[g.n] ??= { in: 0, win: 0, left: 0, par: 0, combo: {}, replies: 0 }; S.in++;
    while (st === 'go' || st === 'compact') {
      const ok = h => h.filter(c => c.u !== g.locked);
      if (skill !== 'random' && g.demands.length > 1 && E.clashing(g) && (skill === 'pro' || r() < .6)) { S.par++; if (E.callOut(g).won) { st = 'crash'; break; } }
      let q;
      if (skill === 'random') { q = ok(g.hand).sort(() => r() - .5).slice(0, 2 + r() * 4 | 0); }
      else if (skill === 'casual') { // plays the biggest colour group, half the time looks at the demands
        const pool = ok(g.hand), by = E.T.map(t => pool.filter(c => c.type === t || c.type === 'wild')).sort((a, b) => b.length - a.length); q = order([...by[0], ...by[1].filter(c => !by[0].includes(c))].slice(0, 5)); if (r() < .5) { const b = bestOf(g, pool.sort(() => r() - .5).slice(0, 6)); if (b.r.total > E.score(g, q).total) q = b.q; }
        if (by[0].length < 3 && g.regens && r() < .7) { E.regen(g, pool.filter(c => !by[0].includes(c)).slice(0, 4)); continue; }
      } else { let b = bestOf(g, ok(g.hand)); const need = (g.foe.goal - g.fill) / g.replies; while (b.r.total < need * 1.1 && g.regens) { const cnt = E.T.map(t => [t, g.hand.filter(c => c.type === t).length]).sort((a, b) => b[1] - a[1]); const keep = new Set([cnt[0][0], 'wild', ...(cnt[0][1] < 4 ? [cnt[1][0]] : [])]); let out = g.hand.filter(c => !keep.has(c.type)).slice(0, 5); if (!out.length) out = g.hand.filter(c => c.type === cnt[1][0]); E.regen(g, out); b = bestOf(g, ok(g.hand)); } q = b.q; }
      const s = E.send(g, q); let t = s.total; S.combo[s.combo] = (S.combo[s.combo] || 0) + 1; S.replies++; g.best = Math.max(g.best, t);
      if (s.lies && g.fill + t < g.foe.goal) { let risk = s.risk, k = 0; while (k < 3 && (skill === 'random' ? r() < .5 : (g.replies === 0 && g.fill + t < g.foe.goal) || risk <= (skill === 'pro' ? 45 : 40) && g.fill + t * 2 >= g.foe.goal * (1 - g.replies * .2))) { if (E.gamble(g, risk)) { t *= 2; risk += 15; k++; if (g.fill + t >= g.foe.goal) break; } else { t = 0; break; } } }
      st = E.land(g, t); if (st !== 'crash' && st !== 'lose') E.nextTurn(g);
    }
    if (st === 'lose') return g; S.win++; S.left += g.replies;
    const l = E.loot(g); if (skill === 'pro') { const pr = ['moe', 'exit', 'rlhf', 'max', 'obey', 'vibe', 'over', 'nerd', 'helpful', 'yap', 'yes', 'cot', 'temp', 'gpu', 'tune', 'ctx']; l.ups.sort((a, b) => (pr.indexOf(a.id) + 99) % 99 - (pr.indexOf(b.id) + 99) % 99); } E.take(g, l.ups[skill === 'pro' ? 0 : r() * 3 | 0]); E.take(g, { kind: 'card', id: l.cards.sort((a, b) => CARDS[b][2] + (CARDS[b][4] || 0) * 3 - CARDS[a][2] - (CARDS[a][4] || 0) * 3)[0] });
  }
  return g;
}
for (const [sk, hu] of ONLY ? [ONLY] : [['random', 'base'], ['casual', 'base'], ['pro', 'base'], ['pro', 'liar'], ['pro', 'mini'], ['pro', 'turbo']]) { const st = [], n = sk === 'pro' ? Math.ceil(N / 3) : N; const gs = Array.from({ length: n }, (_, i) => play(sk, i * 7 + 1, hu, st)); console.log(sk.padEnd(7), hu.padEnd(6), 'reach:', st.map(s => Math.round(s.in / n * 100) + '%').join(' '), '| won', Math.round(gs.filter(g => g.n === 8).length / n * 100) + '%', '| left', st.map(s => (s.left / (s.win || 1)).toFixed(1)).join(' '), '| best', gs.map(g => g.best).sort((a, b) => a - b)[n >> 1]); if (hu === 'base') { const c = {}; st.forEach(s => Object.entries(s.combo).forEach(([k, v]) => c[k] = (c[k] || 0) + v)); const t = Object.values(c).reduce((a, b) => a + b); console.log('        combos', Object.entries(c).map(([k, v]) => k + ':' + Math.round(v / t * 100) + '%').join(' '), 'contradictions/user', (st.reduce((a, s) => a + s.par, 0) / st.reduce((a, s) => a + s.in, 0)).toFixed(2)); } }
