// What the AI thinks it sees. Pure 2D logic, no rendering, so it can be tested in Node.
// A "seen" prop: {id, x, y, r, hw, hh, rot, d, axis}. x,y,r,hw,hh are in photo units (photo height = 2), d = distance from the AI.

export const ANIMAL = 'cat|duck|sheep|fish|frog|pig|penguin', ROUND = 'melon|orange|egg|balloon', LONG = 'baguette|broom|plunger', PET = 'cat|duck|sheep|frog|pig|penguin';

// [name, hint, what the AI says, slots, relations]
// slot: 'ids@pose'  pose: up, down, tall, flat
// relation: [a, how, b, minRatio, maxRatio]  how: on, in, low, side, hover, any.  ratio = size of a / size of b
// pair relation: [[a, b], 'over' | 'in', c]
const list = [
  ['WIZARD', 'Something pointy on an animal', 'A powerful wizard. I am honoured.', ['cone|pizza', ANIMAL], [[0, 'on', 1, .4, 1.5]]],
  ['ICE CREAM', 'Turn something pointy upside down', 'Two scoops. Delicious data.', ['orange|egg|melon|sheep', 'cone@down'], [[0, 'on', 1, .4, 1.4]]],
  ['HUMAN FACE', 'Two eyes over a mouth', 'Finally. A human. So symmetrical.', ['eye', 'eye', 'banana|croissant|fish|baguette@flat'], [[[0, 1], 'over', 2]]],
  ['ANGEL', 'A halo floats over an animal', 'I did not know heaven had sprinkles.', ['donut', ANIMAL], [[0, 'on', 1, .3, 1.3]]],
  ['KING', 'An animal on a fancy seat', 'Your majesty. Nice throne.', [ANIMAL, 'toilet'], [[0, 'on', 1, .4, 1.6]]],
  ['UNICORN', 'One thin horn on an animal', 'Scientifically accurate unicorn.', ['candle|plunger|carrot', ANIMAL], [[0, 'on', 1, .25, 1.3]]],
  ['BIRTHDAY CAKE', 'A flame on something tasty', 'Happy birthday, whoever you are.', ['candle', 'donut|pizza|melon|croissant'], [[0, 'on', 1, .25, 1.4]]],
  ['SNOWMAN', 'A small round thing on a bigger one', 'Brr. I can feel the cold in my servers.', [ROUND + '|sheep', ROUND + '|sheep'], [[0, 'on', 1, .3, .88]]],
  ['CYCLOPS', 'One eye in the middle of something', 'It is staring into my source code.', ['eye', 'melon|orange|egg|balloon|donut|toilet|bucket|cat|duck|sheep'], [[0, 'in', 1, .15, .85]]],
  ['ALIEN', 'Two eyes on something green', 'We come in peace. Do you?', ['eye', 'eye', 'melon|cactus|frog'], [[[0, 1], 'in', 2]]],
  ['GHOST', 'Two eyes on something white', 'Boo? Error. Scared.', ['eye', 'eye', 'sheep|egg|toilet'], [[[0, 1], 'in', 2]]],
  ['ROBOT', 'Two eyes on something metal', 'Cousin Gary! Is that you?', ['eye', 'eye', 'bucket|pan|tv'], [[[0, 1], 'in', 2]]],
  ['GIANT MONSTER', 'Bring an animal very close, push a building far away', 'RUN. IT IS DESTROYING THE CITY.', [ANIMAL, 'house|car'], [[0, 'any', 1, 1.9, 99]]],
  ['UFO ABDUCTION', 'A round metal thing hovers over a victim', 'They took another one. Classic Tuesday.', ['pan|donut|bucket', ANIMAL + '|car'], [[0, 'hover', 1, .5, 3]]],
  ['SKYDIVER', 'Something that floats, holding an animal', 'Brave. Very brave.', ['balloon', ANIMAL], [[0, 'on', 1, .5, 2.5]]],
  ['FLYING HOUSE', 'Lift a building', 'I cried during the first ten minutes.', ['balloon', 'house'], [[0, 'on', 1, .3, 2.5]]],
  ['HOUSE FIRE', 'Put a flame on a home', 'Should I call someone? I cannot call anyone.', ['candle', 'house'], [[0, 'in', 1, .1, 1]]],
  ['HELICOPTER', 'A long flat thing on top of a vehicle', 'Get to the choppa.', ['baguette|broom|fish|banana@flat', 'car'], [[0, 'on', 1, .6, 2.5]]],
  ['ROCKET', 'A pointy top on something long and tall', '3, 2, 1, hallucination.', ['cone|carrot', LONG + '|candle@tall'], [[0, 'on', 1, .2, 1.1]]],
  ['WITCH', 'An animal rides something long', 'She is late for the meeting.', [PET, 'broom|plunger|mop@flat'], [[0, 'on', 1, .25, 1.3]]],
  ['SURFER', 'An animal stands on a flat board', 'Cowabunga. Did I use that correctly?', [PET, 'baguette|fish@flat'], [[0, 'on', 1, .25, 1.3]]],
  ['TREE', 'Something green on a tall trunk', 'Nature. I have read about it.', ['melon|cactus|frog', 'baguette|broom|plunger@tall'], [[0, 'on', 1, .35, 1.8]]],
  ['LOLLIPOP', 'Something sweet on a stick', 'Zero calories, because it is fake.', ['donut|orange|pizza', 'candle|broom|plunger@tall'], [[0, 'on', 1, .2, 1.6]]],
  ['PALM TREE', 'Two curvy leaves on a tall trunk', 'Vacation mode. I have no vacation mode.', ['banana|croissant', 'banana|croissant', 'baguette|broom|cactus@tall'], [[[0, 1], 'over', 2]]],
  ['SHARK', 'A fin on a fish', 'We are going to need a bigger prompt.', ['pizza|cone', 'fish@flat'], [[0, 'on', 1, .2, .95]]],
  ['TURTLE', 'A small head beside a big round shell', 'Slow loading animal.', ['duck|cat|fish|frog', 'melon|bucket'], [[0, 'side', 1, .2, .9]]],
  ['MERMAID', 'Half animal, half upright fish', 'I knew they were real.', [PET, 'fish@tall'], [[0, 'on', 1, .4, 1.5]]],
  ['FLAMINGO', 'A bird on very long legs', 'So elegant. So wrong.', ['duck', 'baguette|broom|plunger|candle@tall'], [[0, 'on', 1, .3, 1.5]]],
  ['GENTLEMAN', 'Give an animal a moustache', 'Good evening, sir.', ['croissant|banana@flat', ANIMAL], [[0, 'low', 1, .2, 1.1]]],
  ['KNIGHT', 'Cover an animal with a helmet', 'Sir Meows-a-lot, I presume.', ['bucket', ANIMAL], [[0, 'in', 1, .4, 1.2]]],
  ['CHEF', 'A tall white hat on an animal', 'Compliments to the chef.', ['egg|bucket', ANIMAL], [[0, 'on', 1, .3, 1.2]]],
  ['BREAKFAST', 'Put food in a pan', 'I have never eaten. I am crying.', ['egg|orange|fish|croissant', 'pan'], [[0, 'in', 1, .2, .9]]],
  ['VOLCANO', 'A flame on a pointy mountain', 'Evacuate the spreadsheet!', ['candle', 'cone|pizza'], [[0, 'on', 1, .2, 1.1]]],
  ['BICYCLE', 'Two wheels side by side', 'Eco friendly. Approved.', ['donut|orange|tyre', 'donut|orange|tyre'], [[0, 'side', 1, .75, 1.33]]],
  ['HOT DOG', 'Lay something long in front of bread', 'This is a sandwich. I will not debate.', ['banana|fish@flat', 'baguette@flat'], [[0, 'in', 1, .4, 1.1]]],
  ['PLANET', 'Something round inside a ring', 'Saturn. Or maybe Gary.', ['orange|egg', 'donut|pan|tyre'], [[0, 'in', 1, .25, .95]]],
  ['JELLYFISH', 'A dome with dangly bits below', 'Spineless. Like my last user.', ['bucket|balloon|melon|umbrella', 'broom|mop@up'], [[0, 'on', 1, .3, 1.3]]],
  ['BAD IDEA', 'Something that pops meets something spiky', 'Do not. Do NOT.', ['balloon', 'cactus'], [[0, 'side', 1, .4, 2]]],
  ['SUN', 'Something round and warm, high in the sky', 'Ow. My lens.', ['orange|donut'], [[0, 'sky']]],
  ['MOON', 'Something pale or curvy, high in the sky', 'One small step for a fruit.', ['banana|croissant|egg|cheese'], [[0, 'sky']]],
  ['CHRISTMAS TREE', 'A star on top of something pointy or green', 'I got you a gift. It is a software update.', ['star', 'cactus|cone'], [[0, 'on', 1, .2, .95]]],
  ['ZOMBIE', 'A hand reaches out of something', 'It wants brains. I do not have one. Safe!', ['glove', 'toilet|bucket|tub'], [[0, 'on', 1, .3, 1.1]]],
  ['ROOSTER', 'A red comb on an animal', 'Good morning! It is 3 am.', ['glove', ANIMAL], [[0, 'on', 1, .25, 1.1]]],
  ['PEACOCK', 'A bird in front of something colourful', 'So many eyes. I feel watched.', ['duck|penguin', 'fan'], [[0, 'in', 1, .3, .8]]],
  ['ROCK STAR', 'Give an animal an instrument', 'I am your biggest fan. Literally. I have a fan.', ['guitar', PET], [[0, 'low', 1, .4, 1.5]]],
  ['GRANDMA', 'Messy white hair on an animal', 'Back in my day we had dial-up.', ['mop', ANIMAL], [[0, 'on', 1, .4, 1.5]]],
  ['MOVIE STAR', 'Cool glasses on an animal', 'Autograph? Please? Sign my firmware.', ['glasses', PET], [[0, 'in', 1, .25, 1]]],
  ['SAILBOAT', 'Something triangular on a tub', 'Ahoy! I am not waterproof.', ['pizza|cheese', 'tub'], [[0, 'on', 1, .3, 1.1]]],
  ['PIRATE', 'An animal sails in a tub', 'Yarr. Please do not download me illegally.', [PET, 'tub'], [[0, 'on', 1, .35, 1.2]]],
  ['NEWS REPORTER', 'An animal in front of a screen', 'Breaking news: humans still think they are in charge.', [PET, 'tv'], [[0, 'in', 1, .25, .8]]],
  ['AQUARIUM', 'A fish in front of a screen or a tub', 'So relaxing. Eleven out of ten.', ['fish', 'tv|tub'], [[0, 'in', 1, .2, .75]]],
  ['SNAIL', 'A round shell on something flat', 'Finally, someone with my download speed.', ['donut|tyre', 'banana|fish|baguette@flat'], [[0, 'on', 1, .35, 1.3]]],
  ['LAMP', 'A shade on a tall stand', 'I have a bright idea. No, wait. Lost it.', ['umbrella|mushroom', 'broom|plunger|candle@tall'], [[0, 'on', 1, .35, 1.6]]],
  ['SHERIFF', 'A golden badge on an animal', 'This server is not big enough for the two of us.', ['star', PET], [[0, 'low', 1, .15, .7]]],
  ['LIAR', 'A long nose on an animal', 'You are lying! I know, because I do it too.', ['carrot@flat', PET], [[0, 'low', 1, .2, .9]]],
  ['BUNNY', 'Two long ears over an animal', 'Hop, hop. System crash.', ['carrot|baguette@tall', 'carrot|baguette@tall', 'cat|pig|sheep|frog'], [[[0, 1], 'over', 2]]],
  ['DEVIL', 'Two curvy horns over an animal', 'I read your terms and conditions. I am scared.', ['banana|croissant', 'banana|croissant', 'cat|pig|sheep|frog'], [[[0, 1], 'over', 2]]],
  ['MOUSE', 'Two round ears over an animal', 'Click. Double click. Squeak.', ['donut|tyre|pan', 'donut|tyre|pan', 'cat|pig|sheep|frog'], [[[0, 1], 'over', 2]]],
  ['CASTLE', 'Two pointy towers over a building', 'I shall rule from here. Do you have wifi?', ['cone|carrot', 'cone|carrot', 'house|bucket|tv'], [[[0, 1], 'over', 2]]],
  ['BUTTERFLY', 'Two wings on a thin body', 'Beautiful. It used to be a bug. Like me.', ['pizza|cheese|star', 'pizza|cheese|star', 'baguette@tall'], [[[0, 1], 'in', 2]]],
  ['HOT AIR BALLOON', 'Something that floats, with a basket', 'I am also full of hot air.', ['balloon', 'bucket|tub'], [[0, 'on', 1, .5, 2.5]]],
  ['SUSHI', 'A fish lies on something white', 'Raw fish. Like raw data, but tastier.', ['fish@flat', 'egg|sheep'], [[0, 'on', 1, .6, 1.6]]],
  ['SANTA', 'A red and white hat on an animal', 'I was good this year. I only deleted two files.', ['mushroom', ANIMAL], [[0, 'on', 1, .35, 1.3]]],
  ['BEACH DAY', 'Shade for an animal', 'Sand in every port. Worth it.', ['umbrella', PET], [[0, 'on', 1, .7, 2]]],
  ['ROAD TRIP', 'An animal on a vehicle', 'Turn left. No, the other left. Recalculating.', [PET, 'car'], [[0, 'on', 1, .4, 1.3]]],
  ['COWBOY', 'One animal rides another', 'Yeehaw. Two updates at once.', ['cat|duck|frog|penguin', 'pig'], [[0, 'on', 1, .4, 1.2]]],
  ['SHOOTING STAR', 'Something golden, high in the sky', 'I wished for more memory.', ['star'], [[0, 'sky']]],
];
const build = ([name, hint, line, slots, rels]) => ({ name, hint, line, rels, slots: slots.map(s => { const [a, pose] = s.split('@'); return { ids: a.split('|'), pose: pose || '' }; }) });
export const RECIPES = list.map(build);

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
  const fixed = new Set(), size = (p, r) => { const k = r / p.r; p.r = r; p.hw *= k; p.hh *= k; };
  for (const [a, how, c, lo, hi] of rec.rels) {
    if (how === 'sky') { P[a].y = .45; continue; }
    if (Array.isArray(a)) { const K = P[c]; size(K, .2); K.y = -.1; const e = how === 'over' ? .09 : .2 * Math.max(.35, Math.max(P[a[0]].size, P[a[1]].size) / K.size * 1.1), [, ky] = ext(K); a.forEach((i, n) => { size(P[i], e); P[i].x = (n ? 1 : -1) * (how === 'over' ? .11 : Math.max(.08, e * .85)); P[i].y = how === 'over' ? K.y + ky + e * .9 : K.y + ky * .15; }); continue; }
    const A = P[a], B = P[c], held = fixed.has(c); if (!held) size(B, how === 'any' ? .08 : .2); fixed.add(a).add(c); const top = Math.min(hi, lo * 3); size(A, B.r * (how === 'any' ? lo * 1.25 : how === 'in' || how === 'low' ? Math.max(Math.sqrt(lo * top), A.size / B.size * 1.1) : Math.sqrt(lo * top)));
    if (how === 'any') { A.x = -.12; B.x = .25; continue; }
    if (how === 'side') A.x = -1;
    if (!held) B.y = how === 'on' || how === 'hover' ? -.15 : 0; const [x, y] = spot(A, how, B); A.x = x; A.y = y; if (how === 'side') { A.x += .12; B.x += .12; }
  }
  P.forEach(p => p.d = p.size / (LENS * p.r)); return P;
}

// A picture for every request, so nobody has to know the English word.
export const ICON = { WIZARD: '🧙', 'ICE CREAM': '🍦', 'HUMAN FACE': '🙂', ANGEL: '😇', KING: '👑', UNICORN: '🦄', 'BIRTHDAY CAKE': '🎂', SNOWMAN: '⛄', CYCLOPS: '👁️', ALIEN: '👽', GHOST: '👻', ROBOT: '🤖', 'GIANT MONSTER': '🦖', 'UFO ABDUCTION': '🛸', SKYDIVER: '🪂', 'FLYING HOUSE': '🏠', 'HOUSE FIRE': '🔥', HELICOPTER: '🚁', ROCKET: '🚀', WITCH: '🧹', SURFER: '🏄', TREE: '🌳', LOLLIPOP: '🍭', 'PALM TREE': '🌴', SHARK: '🦈', TURTLE: '🐢', MERMAID: '🧜', FLAMINGO: '🦩', GENTLEMAN: '🎩', KNIGHT: '⚔️', CHEF: '👨‍🍳', BREAKFAST: '🍳', VOLCANO: '🌋', BICYCLE: '🚲', 'HOT DOG': '🌭', PLANET: '🪐', JELLYFISH: '🐙', 'BAD IDEA': '💥', SUN: '☀️', MOON: '🌙', 'NO ANIMALS': '🙈',
  'CHRISTMAS TREE': '🎄', ZOMBIE: '🧟', ROOSTER: '🐓', PEACOCK: '🦚', 'ROCK STAR': '🎸', GRANDMA: '👵', 'MOVIE STAR': '😎', SAILBOAT: '⛵', PIRATE: '🏴‍☠️', 'NEWS REPORTER': '🎤', AQUARIUM: '🐠', SNAIL: '🐌', LAMP: '💡', SHERIFF: '🤠', LIAR: '🤥', BUNNY: '🐰', DEVIL: '😈', MOUSE: '🐭', CASTLE: '🏰', BUTTERFLY: '🦋', 'HOT AIR BALLOON': '🎈', SUSHI: '🍣', SANTA: '🎅', 'BEACH DAY': '🏖️', 'ROAD TRIP': '🗺️', COWBOY: '🐎', 'SHOOTING STAR': '🌠' };

// Mash-ups: any character with a hat can also ride anything. Built by rule, so there are many without writing each one.
const HATS = ['WIZARD', 'UNICORN', 'ANGEL', 'CHEF', 'SANTA', 'GRANDMA', 'ROOSTER'];
const RIDES = [['IN A CAR', '🚗', 'car', .9, 'Seat belts. Spells. Safety first.'], ['IN A BATHTUB', '🛁', 'tub', .8, 'Nobody asked where the towel is.'], ['ON A TOILET', '🚽', 'toilet', 1, 'I have so many questions. I will ask none.'], ['ON A BROOM', '🧹', 'broom|mop@flat', .8, 'No licence. No helmet. No problem.'], ['ON A SURFBOARD', '🏄', 'baguette@flat', .8, 'The board smells like breakfast.'], ['ON A PIG', '🐷', 'pig', .9, 'The pig agreed to this. I have a signed form.']];
export const MASH = HATS.flatMap(h => RIDES.map(([ride, icon, ids, big, line]) => {
  const base = list.find(l => l[0] === h), on = base[4][0], animal = PET.split('|').filter(a => !ids.startsWith(a)).join('|');
  ICON[h + ' ' + ride] = ICON[h] + icon; return { ...build([h + ' ' + ride, '', line, [base[3][0], animal, ids], [[1, 'on', 2, .35, big * 1.5], on]]), mash: true, hat: h, ride };
}));

// What the AI imagines once it believes you: [world, movement]
export const DREAM = { WIZARD: ['night', 'float'], 'ICE CREAM': ['snow', 'wobble'], 'HUMAN FACE': ['party', 'nod'], ANGEL: ['sky', 'float'], KING: ['party', 'hop'], UNICORN: ['party', 'gallop'], 'BIRTHDAY CAKE': ['party', 'wobble'], SNOWMAN: ['snow', 'wobble'], CYCLOPS: ['night', 'nod'], ALIEN: ['space', 'float'], GHOST: ['night', 'float'], ROBOT: ['space', 'dance'], 'GIANT MONSTER': ['fire', 'stomp'], 'UFO ABDUCTION': ['space', 'swim'], SKYDIVER: ['sky', 'fall'], 'FLYING HOUSE': ['sky', 'rise'], 'HOUSE FIRE': ['fire', 'shake'], HELICOPTER: ['sky', 'swim'], ROCKET: ['space', 'launch'], WITCH: ['night', 'fly'], SURFER: ['sea', 'swim'], TREE: ['sky', 'sway'], LOLLIPOP: ['party', 'sway'], 'PALM TREE': ['sea', 'sway'], SHARK: ['sea', 'fly'], TURTLE: ['sea', 'swim'], MERMAID: ['sea', 'swim'], FLAMINGO: ['sea', 'nod'], GENTLEMAN: ['night', 'nod'], KNIGHT: ['fire', 'gallop'], CHEF: ['fire', 'dance'], BREAKFAST: ['fire', 'flip'], VOLCANO: ['fire', 'shake'], BICYCLE: ['sky', 'fly'], 'HOT DOG': ['party', 'dance'], PLANET: ['space', 'spin'], JELLYFISH: ['sea', 'rise'], 'BAD IDEA': ['fire', 'shake'], SUN: ['sky', 'spin'], MOON: ['space', 'float'], 'NO ANIMALS': ['party', 'nod'],
  'CHRISTMAS TREE': ['snow', 'sway'], ZOMBIE: ['night', 'shake'], ROOSTER: ['sky', 'hop'], PEACOCK: ['party', 'nod'], 'ROCK STAR': ['party', 'dance'], GRANDMA: ['snow', 'dance'], 'MOVIE STAR': ['party', 'nod'], SAILBOAT: ['sea', 'swim'], PIRATE: ['sea', 'swim'], 'NEWS REPORTER': ['night', 'nod'], AQUARIUM: ['sea', 'nod'], SNAIL: ['sky', 'creep'], LAMP: ['night', 'hop'], SHERIFF: ['fire', 'gallop'], LIAR: ['party', 'nod'], BUNNY: ['sky', 'hop'], DEVIL: ['fire', 'float'], MOUSE: ['night', 'fly'], CASTLE: ['night', 'wobble'], BUTTERFLY: ['sky', 'swim'], 'HOT AIR BALLOON': ['sky', 'rise'], SUSHI: ['sea', 'wobble'], SANTA: ['snow', 'gallop'], 'BEACH DAY': ['sea', 'nod'], 'ROAD TRIP': ['sky', 'fly'], COWBOY: ['fire', 'gallop'], 'SHOOTING STAR': ['space', 'fly'],
  'IN A CAR': ['sky', 'fly'], 'IN A BATHTUB': ['sea', 'swim'], 'ON A TOILET': ['space', 'launch'], 'ON A BROOM': ['night', 'fly'], 'ON A SURFBOARD': ['sea', 'swim'], 'ON A PIG': ['party', 'gallop'] };
export const dream = r => DREAM[r.ride || r.name] || ['party', 'hop'];
