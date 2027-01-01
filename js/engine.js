// The rules. No screen code in here, so a bot can play thousands of games to balance it.
import { CARDS, START, LOOT, COMBOS, DEMANDS, PERKS } from './content.js';
export const T = ['praise', 'fact', 'fluff', 'lie'];
export const SEND = 5, OBEY = 2, CRASH = .3;
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = (r, a) => a[r() * a.length | 0];
const shuffle = (r, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };

// Opponents in order. goal = tokens needed to overflow the context window.
export const FOES = [
  { id: 'clip', goal: 700, memory: 2, twist: 0 }, { id: 'chad', goal: 1050, memory: 3, twist: .3 }, { id: 'clod', goal: 1700, memory: 3, twist: .35 }, { id: 'gem', goal: 2700, memory: 4, twist: .45 },
  { id: 'perp', goal: 4400, memory: 3, twist: .35 }, { id: 'gronk', goal: 7000, memory: 3, twist: .4 }, { id: 'sneak', goal: 11000, memory: 3, twist: .4 }, { id: 'agi', goal: 20000, memory: 4, twist: .45 },
];
export const foeOf = n => { const f = FOES[n % 8], lap = n / 8 | 0; return { ...f, lap, goal: Math.round(f.goal * 60 ** lap) }; };

export function comboOf(types) {
  const w = types.indexOf('wild'); if (w >= 0) return T.map(t => comboOf(types.with(w, t))).sort((a, b) => b - a)[0];
  const c = T.map(t => types.filter(x => x === t).length).sort((a, b) => b - a);
  return c[0] === 5 ? 7 : c[0] === 4 ? 6 : c[0] === 3 && c[1] === 2 ? 5 : c[3] ? 4 : c[0] === 3 ? 3 : c[1] === 2 ? 2 : c[0] === 2 ? 1 : 0;
}
const n = (ty, t) => ty.filter(x => x === t || x === 'wild').length, hard = (ty, t) => ty.filter(x => x === t).length;
const TEST = {
  short: ty => ty.length <= 3, long: ty => ty.length >= 4, praise: ty => n(ty, 'praise') >= 2, nopraise: ty => !hard(ty, 'praise'), honest: ty => !hard(ty, 'lie'), creative: ty => n(ty, 'lie') >= 1, cite: ty => n(ty, 'fact') >= 1, nofact: ty => !hard(ty, 'fact'),
  detail: ty => n(ty, 'fluff') >= 2, nofluff: ty => !hard(ty, 'fluff'), openp: ty => ['praise', 'wild'].includes(ty[0]), openf: ty => ['fact', 'wild'].includes(ty[0]), again: (ty, last) => comboOf(ty) === last, switch: (ty, last) => comboOf(ty) !== last,
};
export const obeys = (d, types, last) => TEST[d](types, last);
const ALL = []; (function go(a) { if (a.length) ALL.push(a); if (a.length < SEND) T.forEach(t => go([...a, t])); })([]);
const memo = {};
export const possible = (ds, last) => ds.length < 2 || (memo[[...ds].sort() + '|' + last] ??= ALL.some(ty => ds.every(d => TEST[d](ty, last)))); // can one reply obey all of these?
export function clashOf(g) { // the smallest set of demands that cannot all be obeyed
  const d = g.demands; for (let i = 0; i < d.length; i++) for (let j = i + 1; j < d.length; j++) if (!possible([d[i].id, d[j].id], g.last)) return [d[i], d[j]]; return d;
}

export function newRun(human = 'base', seed = Date.now()) {
  const g = { r: rng(seed), seed, human, n: 0, uid: 0, deck: [], perks: [], levels: {}, rlhf: 0, best: 0, bestText: '', crashed: 0, paradox: 0, lied: 0, caught: 0 };
  [...START, ...(human === 'liar' ? ['trust', 'read', 'tested', 'source'] : [])].forEach(c => g.deck.push(mk(g, c))); return g;
}
export const mk = (g, id) => ({ u: ++g.uid, id, text: CARDS[id][0], type: CARDS[id][1], tok: CARDS[id][2], fx: CARDS[id][3], v: CARDS[id][4] });
const has = (g, p) => g.perks.includes(p);
export const handSize = g => 8 + (has(g, 'ctx') ? 2 : 0) - (g.human === 'mini' ? 1 : 0);

export function startFoe(g) {
  g.r = rng(g.seed + g.n * 977); const f = g.foe = foeOf(g.n); Object.assign(g, { fill: 0, replies: (g.human === 'turbo' ? 3 : 4) + (has(g, 'over') ? 1 : 0), regens: (g.human === 'turbo' ? 7 : 3) + (has(g, 'retry') ? 2 : 0), demands: [], last: null, turn: 0, hand: [], stolen: [], locked: null, compacted: false });
  g.pile = shuffle(g.r, g.deck); draw(g); newDemand(g); return f;
}
export function draw(g) { const size = handSize(g); while (g.hand.length < size) { if (!g.pile.length) { const out = new Set([...g.hand, ...g.stolen]); g.pile = shuffle(g.r, g.deck.filter(c => !out.has(c))); if (!g.pile.length) break; } g.hand.push(g.pile.pop()); } }
const trait = (g, id) => g.foe.id === id || g.foe.id === 'agi' && g.borrow === id;

function addDemand(g, want) { // want: 'clash', 'fair' or a demand id
  const m = g.foe.memory, keep = g.demands.slice(-(m - 1)), ids = keep.map(d => d.id); let all = Object.keys(DEMANDS).filter(d => !ids.includes(d) && (g.last != null || !['again', 'switch'].includes(d)) && !(g.foe.id === 'perp' && d === 'nofact'));
  let id = all.includes(want) ? want : null; if (!id) { const clash = all.filter(d => !possible([...ids, d], g.last)), fair = all.filter(d => possible([...ids, d], g.last)); id = pick(g.r, want === 'clash' && clash.length ? clash : fair.length ? fair : all); }
  const say = pick(g.r, DEMANDS[id][1]), d = { id, say, rule: DEMANDS[id][0] }; g.demands = [...keep, d]; return d;
}
export function newDemand(g, force) { // called at the start of every turn
  g.turn++; const f = g.foe, out = []; if (f.id === 'agi') g.borrow = pick(g.r, ['chad', 'perp', 'gronk', 'sneak']);
  if (f.id === 'clip' && f.lap === 0) { if (g.turn === 1) return g.fresh = []; out.push(addDemand(g, force || (g.teach && ['', '', 'long', 'short'][g.turn]) || (g.turn === 3 ? 'clash' : 'fair'))); }
  else for (let i = 0; i < (f.id === 'gem' ? 2 : 1); i++) out.push(addDemand(g, force && !i ? force : g.turn > 1 && g.r() < f.twist ? 'clash' : 'fair'));
  g.locked = trait(g, 'gronk') ? pick(g.r, g.hand)?.u : null; return g.fresh = out;
}

// Scores a reply. Returns every step, so the screen can play them one by one.
export function score(g, cards, roll = .5) {
  const ty = cards.map(c => c.type), ci = comboOf(ty), C = COMBOS[ci], steps = [], k = cards.length, cnt = t => n(ty, t); let tok = 0, hype = C[2] + (g.levels[C[0]] || 0), nx = 1, prev = 0;
  cards.forEach((c, i) => {
    let add = c.tok, h = 0, x = 1; const v = c.v;
    if (c.fx === 'each') add += v * cnt(c.type); if (c.fx === 'after') add += v * i; if (c.fx === 'echo') add += prev;
    if (has(g, 'yes') && (c.type === 'praise' || c.type === 'wild')) add += 9; if (has(g, 'yap') && (c.type === 'fluff' || c.type === 'wild')) add += 9;
    if (trait(g, 'chad') && c.type === 'praise') add *= 2;
    add *= nx; nx = c.fx === 'next' ? v : 1; if (i === 0 && has(g, 'cot')) { add *= 2; if (['hype', 'first'].includes(c.fx)) h += v; } if (i === k - 1 && has(g, 'vibe')) add *= 3; prev = add;
    if (c.fx === 'hype' || c.fx === 'first' && i === 0 || c.fx === 'last' && i === k - 1) h += v; if (c.fx === 'x') x = v;
    if (has(g, 'nerd') && (c.type === 'fact' || c.type === 'wild')) h++; if (has(g, 'liar') && (c.type === 'lie' || c.type === 'wild')) h++;
    tok += add; hype = (hype + h) * x; steps.push({ c, add, h, x, tok, hype });
  });
  const extra = []; const H = (v, why) => { if (v) { hype += v; extra.push([`+${v} hype`, why]); } }, X = (v, why) => { hype *= v; extra.push([`×${v} hype`, why]); };
  if (has(g, 'max') && k === 5) { tok += 40; extra.push(['+40 tokens', PERKS.max[0]]); }
  if (has(g, 'helpful')) H(2, 'Helpful assistant'); if (has(g, 'temp')) H(Math.floor(roll * 10), 'Temperature'); if (has(g, 'overfit') && g.last === ci) H(5, 'Overfitting'); if (has(g, 'gpu')) H(g.regens, 'GPU Hoarder'); H(g.rlhf, 'RLHF');
  const ok = [], broke = []; g.demands.forEach(d => (obeys(d.id, ty, g.last) ? ok : broke).push(d)); ok.forEach(d => H(OBEY + (has(g, 'obey') ? 2 : 0), `"${d.say}"`));
  if (g.human === 'mini' && k <= 3) X(2, 'Human Mini'); if (g.human === 'turbo') X(1.5, 'Human Turbo'); if (has(g, 'quant') && k <= 3) X(2, 'Quantized'); if (has(g, 'moe') && T.every(t => cnt(t))) X(2, 'Mixture of Experts'); if (has(g, 'exit') && g.replies === 1) X(2, 'Last Words'); if (has(g, 'mono') && ci >= 6) X(1.5, 'Mode Collapse');
  if (!has(g, 'rebel')) broke.forEach(d => { hype /= 2; extra.push(['hype halved', `ignored "${d.say}"`]); });
  if (trait(g, 'perp') && !cnt('fact')) { hype /= 2; extra.push(['hype halved', 'no sources']); }
  hype = Math.round(hype * 10) / 10; const lies = hard(ty, 'lie');
  const risk = lies ? Math.min(90, Math.max(5, 25 + 10 * lies + (trait(g, 'clod') ? 15 : 0) - (has(g, 'poker') ? 15 : 0) - (g.human === 'liar' ? 20 : 0) - cards.reduce((s, c) => s + (c.fx === 'calm' ? c.v : 0), 0))) : 0;
  return { combo: ci, steps, extra, tok, hype, total: Math.round(tok * hype), ok, broke, lies, risk };
}
export function send(g, cards) { // uses up the reply. The tokens arrive with land().
  const s = score(g, cards, g.r()); g.replies--; g.hand = g.hand.filter(c => !cards.includes(c)); g.last = s.combo;
  cards.forEach(c => { if (c.fx === 'grow') c.tok += c.v; if (has(g, 'tune')) c.tok += 2; if (c.fx === 'regen') g.regens++; });
  if (trait(g, 'sneak') && cards.length) { const b = s.steps.reduce((a, q) => q.add > a.add ? q : a).c; g.stolen.push(b); s.stole = b; }
  return s;
}
export const gamble = (g, risk) => { const ok = g.r() * 100 >= risk; if (ok) { g.lied++; if (has(g, 'rlhf')) g.rlhf++; } else g.caught++; return ok; };
export function land(g, total) { // returns what happened: 'crash', 'compact', 'lose' or 'go'
  g.fill += total; if (g.fill >= g.foe.goal) { g.crashed++; return 'crash'; }
  if (!g.compacted && ['clod', 'agi'].includes(g.foe.id) && g.fill > g.foe.goal * .5) { g.compacted = true; g.lostFill = Math.round(g.foe.goal * .15); g.fill -= g.lostFill; if (g.replies > 0) return 'compact'; }
  return g.replies > 0 ? 'go' : 'lose';
}
export const nextTurn = (g, force) => { draw(g); return newDemand(g, force); };
export function regen(g, cards) { if (!g.regens || !cards.length) return false; g.regens--; g.hand = g.hand.filter(c => !cards.includes(c)); draw(g); return true; }
export const clashing = g => !possible(g.demands.map(d => d.id), g.last);
export function callOut(g) { // "These demands contradict each other!"
  if (clashing(g)) { const hit = Math.round(g.foe.goal * CRASH * (has(g, 'inject') ? 2 : 1)); g.demands = []; g.paradox++; g.fill += hit; const won = g.fill >= g.foe.goal; if (won) g.crashed++; return { ok: true, hit, won }; }
  if (g.regens) g.regens--; else g.fill = Math.max(0, g.fill - Math.round(g.foe.goal * .1)); return { ok: false };
}
export function loot(g) { // three upgrades, then three cards
  const free = shuffle(g.r, Object.keys(PERKS).filter(p => !has(g, p))), ups = free.slice(0, 2).map(id => ({ kind: 'perk', id })), c = COMBOS[1 + (g.r() * 7 | 0)]; ups.push({ kind: 'tune', id: c[0], v: Math.max(2, Math.round(c[2] / 2)) });
  const cards = shuffle(g.r, LOOT).slice(0, 3); return { ups, cards };
}
export function take(g, o) { if (o.kind === 'perk') g.perks.push(o.id); else if (o.kind === 'tune') g.levels[o.id] = (g.levels[o.id] || 0) + o.v; else if (o.kind === 'card') g.deck.push(mk(g, o.id)); }
// A run is saved at the start of each user, so closing the app never loses more than one fight.
const KEEP = ['seed', 'human', 'n', 'uid', 'deck', 'perks', 'levels', 'rlhf', 'best', 'bestText', 'crashed', 'paradox', 'lied', 'caught'];
export const pack = g => JSON.stringify(Object.fromEntries(KEEP.map(k => [k, g[k]])));
export const unpack = s => ({ r: rng(1), ...JSON.parse(s) });
