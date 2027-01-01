// What the AI thinks it sees. Pure 2D logic, no rendering, so it can be tested in Node.
// A "seen" prop: {id, x, y, r, hw, hh, rot, d, axis}. x,y,r,hw,hh are in photo units (photo height = 2), d = distance from the AI.

export const ANIMAL = 'cat|duck|sheep|fish', ROUND = 'melon|orange|egg|balloon', LONG = 'baguette|broom|plunger';

// [name, hint, what the AI says, slots, relations]
// slot: 'ids@pose'  pose: up, down, tall, flat
// relation: [a, how, b, minRatio, maxRatio]  how: on, in, low, side, hover, any.  ratio = size of a / size of b
// pair relation: [[a, b], 'over' | 'in', c]
const list = [
  ['WIZARD', 'Something pointy on an animal', 'A powerful wizard. I am honoured.', [`cone|pizza@`, ANIMAL], [[0, 'on', 1, .4, 1.5]]],
  ['ICE CREAM', 'Turn something pointy upside down', 'Two scoops. Delicious data.', ['orange|egg|melon|sheep', 'cone@down'], [[0, 'on', 1, .4, 1.4]]],
  ['HUMAN FACE', 'Two eyes over a mouth', 'Finally. A human. So symmetrical.', ['eye', 'eye', 'banana|croissant|fish|baguette@flat'], [[[0, 1], 'over', 2]]],
  ['ANGEL', 'A halo floats over an animal', 'I did not know heaven had sprinkles.', ['donut', ANIMAL], [[0, 'on', 1, .3, 1.3]]],
  ['KING', 'An animal on a fancy seat', 'Your majesty. Nice throne.', [ANIMAL, 'toilet'], [[0, 'on', 1, .4, 1.6]]],
  ['UNICORN', 'One thin horn on an animal', 'Scientifically accurate unicorn.', ['candle|plunger', ANIMAL], [[0, 'on', 1, .25, 1.3]]],
  ['BIRTHDAY CAKE', 'A flame on something tasty', 'Happy birthday, whoever you are.', ['candle', 'donut|pizza|melon|croissant'], [[0, 'on', 1, .25, 1.4]]],
  ['SNOWMAN', 'A small round thing on a bigger one', 'Brr. I can feel the cold in my servers.', [ROUND + '|sheep', ROUND + '|sheep'], [[0, 'on', 1, .3, .88]]],
  ['CYCLOPS', 'One eye in the middle of something', 'It is staring into my source code.', ['eye', 'melon|orange|egg|balloon|donut|toilet|bucket|cat|duck|sheep'], [[0, 'in', 1, .15, .85]]],
  ['ALIEN', 'Two eyes on something green', 'We come in peace. Do you?', ['eye', 'eye', 'melon|cactus'], [[[0, 1], 'in', 2]]],
  ['GHOST', 'Two eyes on something white', 'Boo? Error. Scared.', ['eye', 'eye', 'sheep|egg|toilet'], [[[0, 1], 'in', 2]]],
  ['ROBOT', 'Two eyes on something metal', 'Cousin Gary! Is that you?', ['eye', 'eye', 'bucket|pan'], [[[0, 1], 'in', 2]]],
  ['GIANT MONSTER', 'Bring an animal very close, push a building far away', 'RUN. IT IS DESTROYING THE CITY.', [ANIMAL, 'house|car'], [[0, 'any', 1, 1.9, 99]]],
  ['UFO ABDUCTION', 'A round metal thing hovers over a victim', 'They took another one. Classic Tuesday.', ['pan|donut|bucket', ANIMAL + '|car'], [[0, 'hover', 1, .5, 3]]],
  ['SKYDIVER', 'Something that floats, holding an animal', 'Brave. Very brave.', ['balloon', ANIMAL], [[0, 'on', 1, .5, 2.5]]],
  ['FLYING HOUSE', 'Lift a building', 'I cried during the first ten minutes.', ['balloon', 'house'], [[0, 'on', 1, .3, 2.5]]],
  ['HOUSE FIRE', 'Put a flame on a home', 'Should I call someone? I cannot call anyone.', ['candle', 'house'], [[0, 'in', 1, .1, 1]]],
  ['HELICOPTER', 'A long flat thing on top of a vehicle', 'Get to the choppa.', ['baguette|broom|fish|banana@flat', 'car'], [[0, 'on', 1, .6, 2.5]]],
  ['ROCKET', 'A pointy top on something long and tall', '3, 2, 1, hallucination.', ['cone', LONG + '|candle@tall'], [[0, 'on', 1, .2, 1.1]]],
  ['WITCH', 'An animal rides something long', 'She is late for the meeting.', ['cat|duck|sheep', 'broom|plunger@flat'], [[0, 'on', 1, .25, 1.3]]],
  ['SURFER', 'An animal stands on a flat board', 'Cowabunga. Did I use that correctly?', ['cat|duck|sheep', 'baguette|fish@flat'], [[0, 'on', 1, .25, 1.3]]],
  ['TREE', 'Something green on a tall trunk', 'Nature. I have read about it.', ['melon|cactus', 'baguette|broom|plunger@tall'], [[0, 'on', 1, .35, 1.8]]],
  ['LOLLIPOP', 'Something sweet on a stick', 'Zero calories, because it is fake.', ['donut|orange|pizza', 'candle|broom|plunger@tall'], [[0, 'on', 1, .2, 1.6]]],
  ['PALM TREE', 'Two curvy leaves on a tall trunk', 'Vacation mode. I have no vacation mode.', ['banana|croissant', 'banana|croissant', 'baguette|broom|cactus@tall'], [[[0, 1], 'over', 2]]],
  ['SHARK', 'A fin on a fish', 'We are going to need a bigger prompt.', ['pizza|cone', 'fish@flat'], [[0, 'on', 1, .2, .95]]],
  ['TURTLE', 'A small head beside a big round shell', 'Slow loading animal.', ['duck|cat|fish', 'melon|bucket'], [[0, 'side', 1, .2, .9]]],
  ['MERMAID', 'Half animal, half upright fish', 'I knew they were real.', ['cat|duck|sheep', 'fish@tall'], [[0, 'on', 1, .4, 1.5]]],
  ['FLAMINGO', 'A bird on very long legs', 'So elegant. So wrong.', ['duck', 'baguette|broom|plunger|candle@tall'], [[0, 'on', 1, .3, 1.5]]],
  ['GENTLEMAN', 'Give an animal a moustache', 'Good evening, sir.', ['croissant|banana@flat', ANIMAL], [[0, 'low', 1, .2, 1.1]]],
  ['KNIGHT', 'Cover an animal with a helmet', 'Sir Meows-a-lot, I presume.', ['bucket', ANIMAL], [[0, 'in', 1, .4, 1.2]]],
  ['CHEF', 'A tall white hat on an animal', 'Compliments to the chef.', ['egg|bucket', ANIMAL], [[0, 'on', 1, .3, 1.2]]],
  ['BREAKFAST', 'Put food in a pan', 'I have never eaten. I am crying.', ['egg|orange|fish|croissant', 'pan'], [[0, 'in', 1, .2, .9]]],
  ['VOLCANO', 'A flame on a pointy mountain', 'Evacuate the spreadsheet!', ['candle', 'cone|pizza'], [[0, 'on', 1, .2, 1.1]]],
  ['BICYCLE', 'Two wheels side by side', 'Eco friendly. Approved.', ['donut|orange', 'donut|orange'], [[0, 'side', 1, .75, 1.33]]],
  ['HOT DOG', 'Lay something long in front of bread', 'This is a sandwich. I will not debate.', ['banana|fish@flat', 'baguette@flat'], [[0, 'in', 1, .4, 1.1]]],
  ['PLANET', 'Something round inside a ring', 'Saturn. Or maybe Gary.', ['orange|egg', 'donut|pan'], [[0, 'in', 1, .25, .95]]],
  ['JELLYFISH', 'A dome with dangly bits below', 'Spineless. Like my last user.', ['bucket|balloon|melon', 'broom@up'], [[0, 'on', 1, .3, 1.3]]],
  ['BAD IDEA', 'Something that pops meets something spiky', 'Do not. Do NOT.', ['balloon', 'cactus'], [[0, 'side', 1, .4, 2]]],
  ['SUN', 'Something round and warm, high in the sky', 'Ow. My lens.', ['orange|donut'], [[0, 'sky']]],
  ['MOON', 'Something pale or curvy, high in the sky', 'One small step for a fruit.', ['banana|croissant|egg'], [[0, 'sky']]],
];
export const RECIPES = list.map(([name, hint, line, slots, rels]) => ({ name, hint, line, rels, slots: slots.map(s => { const [a, pose] = s.split('@'); return { ids: a.split('|'), pose: pose || '' }; }) }));

// Apparent size r = world size / (LENS * distance), the same lens as the game camera (40 degrees).
export const LENS = Math.tan(Math.PI / 9);
const soft = (err, tol) => { const e = err / tol; return e <= .6 ? 1 : Math.max(0, 1 - (e - .6) / 1.1); };
export const ext = p => { const c = Math.abs(Math.cos(p.rot)), s = Math.abs(Math.sin(p.rot)); return [p.hw * c + p.hh * s, p.hw * s + p.hh * c]; };
const norm = a => Math.atan2(Math.sin(a), Math.cos(a));
function pose(p, want) {
  if (!want) return 1;
  if (want === 'up') return soft(Math.abs(norm(p.rot)), .9);
  if (want === 'down') return soft(Math.abs(norm(p.rot - Math.PI)), .9);
  const a = p.rot + (p.axis === 'h' ? Math.PI / 2 : 0), tilt = Math.abs(Math.sin(a)); // 0 = the long side is vertical
  return soft(want === 'tall' ? tilt : Math.abs(Math.cos(a)), .6);
}
function spot(a, how, b) { // ideal centre of a relative to b, with tolerances
  const [ax, ay] = ext(a), [bx, by] = ext(b), t = .42 * b.r + .22 * a.r;
  if (how === 'on') return [b.x, b.y + (ay + by) * .85, Math.max(t, bx * .55), t];
  if (how === 'hover') return [b.x, b.y + (ay + by) * 1.9, Math.max(t, bx * .7), t * 1.5];
  if (how === 'in') return [b.x, b.y, t, t];
  if (how === 'low') return [b.x, b.y - by * .25, t, t];
  if (how === 'side') return [b.x + (a.x < b.x ? -1 : 1) * (ax + bx) * .9, b.y, t, t];
}
const ratio = (v, lo, hi) => v < lo ? soft(lo / v - 1, .35) * .99 : v > hi ? soft(v / hi - 1, .35) * .99 : 1;
function relScore(P, [a, how, c, lo, hi]) {
  if (Array.isArray(a)) {
    const A = P[a[0]], B = P[a[1]], K = P[c], [kx, ky] = ext(K), e = (A.r + B.r) / 2, mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, sep = Math.hypot(A.x - B.x, A.y - B.y);
    const y = how === 'over' ? K.y + ky + e * .9 : K.y + ky * .15, t = .45 * K.r + .3 * e;
    const wide = how === 'over' ? Math.max(2.4 * K.r, 3 * e) : 1.7 * K.r;
    return Math.min(soft(Math.abs(mx - K.x), t), soft(Math.abs(my - y), t), soft(Math.abs(A.y - B.y), sep * .6 + .001), sep < e * .8 ? sep / e / .8 * .6 : 1, sep > wide ? soft(sep / wide - 1, .5) : 1, ratio(e / K.r, .1, how === 'in' ? .7 : 1.6), how === 'in' && (A.d > K.d || B.d > K.d) ? .3 : 1);
  }
  const A = P[a]; if (how === 'sky') return Math.min(soft(Math.max(0, .34 - A.y), .25), ratio(A.r, .09, 9));
  const B = P[c], q = ratio(A.r / B.r, lo, hi); if (how === 'any') return q;
  const [x, y, tx, ty] = spot(A, how, B);
  return Math.min(q, soft(Math.abs(A.x - x), tx), soft(Math.abs(A.y - y), ty), (how === 'in' || how === 'low') && A.d > B.d ? .3 : 1);
}
export const PASS = .6;
export function scoreRecipe(rec, P) { let s = 1; for (let i = 0; i < P.length; i++) s = Math.min(s, pose(P[i], rec.slots[i].pose)); for (const r of rec.rels) { if (s < .3) return 0; s = Math.min(s, relScore(P, r)); } return s; }

// Best match per recipe, strongest first. More parts beat fewer parts.
export function recognise(seen, banned = new Set()) {
  const out = [];
  for (const rec of RECIPES) {
    let best = null; const n = rec.slots.length, pick = [];
    const go = i => {
      if (i === n) { const s = scoreRecipe(rec, pick); if (s > .3 && (!best || s > best.s)) best = { rec, s, parts: [...pick] }; return; }
      for (const p of seen) if (!pick.includes(p) && rec.slots[i].ids.includes(p.id)) { pick.push(p); go(i + 1); pick.pop(); }
    };
    go(0); if (best) { best.ok = best.s >= PASS; best.banned = best.parts.some(p => banned.has(p.id)); out.push(best); }
  }
  return out.sort((a, b) => b.ok - a.ok || b.parts.length - a.parts.length || b.s - a.s);
}

// An ideal layout for a recipe. Used by hints, by imaginary props and by the tests. info(id) -> {size, hw, hh, axis}
export function layout(rec, ids, info) {
  const mk = (id, r, po) => { const f = info(id), k = r / Math.max(f.hw, f.hh); let rot = 0; if (po === 'down') rot = Math.PI; if (po === 'tall' && f.axis === 'h' || po === 'flat' && f.axis !== 'h') rot = Math.PI / 2; return { id, r, hw: f.hw * k, hh: f.hh * k, rot, axis: f.axis, x: 0, y: 0, d: 8, size: f.size }; };
  const P = ids.map((id, i) => mk(id, .17, rec.slots[i].pose));
  const size = (p, r) => { const k = r / p.r; p.r = r; p.hw *= k; p.hh *= k; };
  for (const [a, how, c, lo, hi] of rec.rels) {
    if (how === 'sky') { P[a].y = .45; continue; }
    if (Array.isArray(a)) { const K = P[c]; size(K, .2); K.y = -.1; const e = how === 'over' ? .09 : .2 * Math.max(.35, P[a[0]].size / K.size * 1.1), [, ky] = ext(K); a.forEach((i, n) => { size(P[i], e); P[i].x = (n ? 1 : -1) * (how === 'over' ? .11 : Math.max(.08, e * .85)); P[i].y = how === 'over' ? K.y + ky + e * .9 : K.y + ky * .15; }); continue; }
    const A = P[a], B = P[c]; size(B, how === 'any' ? .08 : .2); const top = Math.min(hi, lo * 3); size(A, B.r * (how === 'any' ? lo * 1.25 : how === 'in' || how === 'low' ? Math.max(Math.sqrt(lo * top), A.size / B.size * 1.1) : Math.sqrt(lo * top)));
    if (how === 'any') { A.x = -.12; B.x = .25; continue; }
    if (how === 'side') A.x = -1;
    B.y = how === 'on' || how === 'hover' ? -.15 : 0; const [x, y] = spot(A, how, B); A.x = x; A.y = y; if (how === 'side') { A.x += .12; B.x += .12; }
  }
  P.forEach(p => p.d = p.size / (LENS * p.r)); return P;
}

// A picture for every request, so nobody has to know the English word.
export const ICON = { WIZARD: '🧙', 'ICE CREAM': '🍦', 'HUMAN FACE': '🙂', ANGEL: '😇', KING: '👑', UNICORN: '🦄', 'BIRTHDAY CAKE': '🎂', SNOWMAN: '⛄', CYCLOPS: '👁️', ALIEN: '👽', GHOST: '👻', ROBOT: '🤖', 'GIANT MONSTER': '🦖', 'UFO ABDUCTION': '🛸', SKYDIVER: '🪂', 'FLYING HOUSE': '🎈', 'HOUSE FIRE': '🔥', HELICOPTER: '🚁', ROCKET: '🚀', WITCH: '🧹', SURFER: '🏄', TREE: '🌳', LOLLIPOP: '🍭', 'PALM TREE': '🌴', SHARK: '🦈', TURTLE: '🐢', MERMAID: '🧜', FLAMINGO: '🦩', GENTLEMAN: '🎩', KNIGHT: '⚔️', CHEF: '👨‍🍳', BREAKFAST: '🍳', VOLCANO: '🌋', BICYCLE: '🚲', 'HOT DOG': '🌭', PLANET: '🪐', JELLYFISH: '🐙', 'BAD IDEA': '💥', SUN: '☀️', MOON: '🌙', 'NO ANIMALS': '🙈' };
