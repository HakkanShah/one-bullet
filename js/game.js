import * as THREE from '../vendor/three.module.min.js';
import { RECIPES, ANIMAL, recognise, layout, ext } from './recipes.js';
import { IDS, makeProp, info, mat } from './props.js';
import { AIS, IDLE, WRONG, POPS } from './opponents.js';
import { sfx, music, wake, sound } from './audio.js';

/* ---------- tuning ---------- */
const ROUNDS = 4, HAND = 6, MAX_PROPS = 9, NEAR = 3, FAR = 19, FLOOR = -4.4;
const COST = { wrong: 18, hint: 8, deal: 5, reread: 3 }, REFILL = 38, REGEN = .5, HIDE = .2;
const ROUNDS_FREE_OF_TIME = 2; // the first rounds ever played do not drain patience

const $ = i => document.getElementById(i), V = THREE.Vector3, rnd = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const NAMES = { eye: 'googly eye', cone: 'traffic cone', pan: 'frying pan', pizza: 'pizza slice', melon: 'watermelon', house: 'tiny house' }, nice = id => NAMES[id] || id;
const TOUGH = new Set(RECIPES.filter(r => r.slots.length > 2 || ['GIANT MONSTER', 'TURTLE', 'MERMAID', 'UFO ABDUCTION', 'HOT DOG'].includes(r.name)));
let data = { found: {}, best: 0, lvl: 0, rounds: 0 }; try { data = { ...data, ...JSON.parse(localStorage.getItem('outprompt1') || '{}') }; } catch { }
const store = () => { try { localStorage.setItem('outprompt1', JSON.stringify(data)); } catch { } };

/* ---------- stage ---------- */
const R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), K = Math.tan(Math.PI / 9), cam = new THREE.PerspectiveCamera(40, 1, .1, 120);
{ // soft studio reflections
  const s = new THREE.Scene(), p = (c, i, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color('#8d8794'); p('#ffffff', 5, -3, 7, 4, 6, 4); p('#fff1dc', 3, 7, 3, 3, 3, 6); p('#dfe8ff', 2, -8, 1, 0, 3, 8);
  const g = new THREE.PMREMGenerator(R); scene.environment = g.fromScene(s, .03).texture; g.dispose();
}
const sun = new THREE.DirectionalLight('#fff4e0', 2.1); sun.position.set(-6, 13, 5); sun.target.position.set(0, -2, -8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 5; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 15, bottom: -15, far: 50 }); scene.add(sun, sun.target, new THREE.HemisphereLight('#ffffff', '#b9a0b5', .55));
const floorM = new THREE.MeshStandardMaterial({ roughness: .95, envMapIntensity: .5 }), floor = new THREE.Mesh(new THREE.CircleGeometry(60, 48), floorM); floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.receiveShadow = true; scene.add(floor);
const flat = c => new THREE.MeshBasicMaterial({ color: c }), hillM = [flat('#fff'), flat('#fff')], clouds = [];
{
  const hill = (pts, m, z) => { const s = new THREE.Shape(); s.moveTo(-34, -8); s.lineTo(-34, pts[0]); const n = pts.length - 1; for (let i = 1; i <= n; i++) { const x0 = -34 + 68 * (i - 1) / n, x1 = -34 + 68 * i / n, mx = (x0 + x1) / 2; s.bezierCurveTo(mx, pts[i - 1], mx, pts[i], x1, pts[i]); } s.lineTo(34, -8); const o = new THREE.Mesh(new THREE.ShapeGeometry(s, 20), m); o.position.z = z; scene.add(o); };
  hill([1, 3, .5, 2.4, .2, 3.4, .8, 2.8, 1.4, 3.3, 0], hillM[1], -26); hill([-1, .4, -1.4, .9, -1.3, -.4, -1.6, .8, -1.2, 1, -1], hillM[0], -23);
  const cm = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .32 });
  for (const [x, y, s] of [[-5, 6.3, 1], [4.6, 4.9, .8], [12, 7, 1.2], [-13, 4.5, 1]]) { const g = new THREE.Group(); for (const [a, b, r] of [[-1.1, 0, .6], [-.3, .35, .85], [.6, .15, .7], [1.3, -.05, .5]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), cm); m.position.set(a, b, 0); g.add(m); } g.position.set(x, y, -28); g.scale.setScalar(s); g.userData.x = x; clouds.push(g); scene.add(g); }
}
const bot = new THREE.Group(), botM = new THREE.MeshStandardMaterial({ roughness: .3 }); // the AI's body, seen only in the reveal
{ const a = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; bot.add(o); return o; }; a(new THREE.SphereGeometry(.85, 32, 24), botM, 0, 0, .3).scale.set(1.15, .95, .9); a(new THREE.CylinderGeometry(.5, .56, .5, 32), mat('#241a2e'), 0, 0, -.45).rotation.x = Math.PI / 2; a(new THREE.SphereGeometry(.4, 24, 20), mat('#ffffff', .1), 0, 0, -.6); a(new THREE.SphereGeometry(.24, 24, 20), mat('#241a2e', .1), 0, 0, -.82); a(new THREE.CylinderGeometry(.11, .11, 3, 16), mat('#241a2e'), 0, -1.6, .3); a(new THREE.CylinderGeometry(.03, .03, .6), mat('#241a2e'), 0, 1.05, .3); a(new THREE.SphereGeometry(.12), mat('#ff3d5a'), 0, 1.4, .3); bot.visible = false; scene.add(bot); }
const themeNow = { sky: new THREE.Color('#ff8a65') }; scene.background = themeNow.sky; let themeTo = AIS[0];
const theme = a => { themeTo = a; botM.color.set(a.c); document.documentElement.style.setProperty('--ai', a.sky); };
let W = 1, H = 1; function size() { W = innerWidth; H = innerHeight; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();

/* ---------- props on stage ---------- */
let props = [], sel = null; const stickM = mat('#c98f52', .8), stickG = new THREE.CylinderGeometry(.045, .045, 1, 10);
const toPhoto = (sx, sy) => [(sx - W / 2) / (H / 2), (H / 2 - sy) / (H / 2)], toScreen = (x, y) => [W / 2 + x * H / 2, H / 2 - y * H / 2];
function add(id, x, y, o = {}) {
  const obj = makeProp(id), p = { id, x, y, d: 6.6 + Math.random() * 3, rot: 0, pop: 0, sq: 0, sv: 0, lean: 0, ph: Math.random() * 9, info: info(id), obj, ...o };
  if (p.pin === 'ghost') obj.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.lerp(new THREE.Color('#ffffff'), .62); } });
  p.stick = new THREE.Mesh(stickG, stickM); p.stick.visible = false; p.stick.castShadow = true; scene.add(obj, p.stick); props.push(p);
  if (props.filter(q => !q.pin).length > MAX_PROPS) { const q = props.find(q => !q.pin); toss(q); talk(`Context window full. I forgot the ${nice(q.id)}.`); } return p;
}
function toss(p) { if (p.gone) return; p.gone = .001; p.vx = (Math.random() - .5) * 1.4; if (sel === p) select(null); props = props.filter(q => q !== p); falling.push(p); } let falling = [];
const drop = p => { scene.remove(p.obj, p.stick); };
const clearStage = () => [...props].forEach(toss);
const appR = p => p.info.size / (K * p.d);
function seen(p) { // into the AI's own upright frame
  const t = S.tilt, c = Math.cos(t), s = Math.sin(t), q = 1 / (K * p.d); return { id: p.id, x: p.x * c + p.y * s, y: -p.x * s + p.y * c, r: appR(p), hw: p.info.hw * q, hh: p.info.hh * q, rot: p.rot - t, d: p.d, axis: p.info.axis, p };
}
const fromAI = (x, y) => { const c = Math.cos(S.tilt), s = Math.sin(S.tilt); return [x * c - y * s, x * s + y * c]; };
function covered(t) { // share of a prop hidden behind nearer ones
  const a = seen(t), o = props.filter(p => p !== t && p.d < t.d).map(seen); let n = 0, h = 0;
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const u = i / 3.4, v = j / 3.4; if (u * u + v * v > 1) continue; n++; const x = a.x + u * a.hw, y = a.y + v * a.hh; if (o.some(b => { const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = x - b.x, dy = y - b.y; return ((dx * c + dy * s) / b.hw) ** 2 + ((-dx * s + dy * c) / b.hh) ** 2 < .95; })) h++; }
  return h / n;
}

/* ---------- game state ---------- */
const S = { mode: 'menu', busy: true, ai: 0, round: 0, score: 0, pat: 100, combo: 0, tilt: 0, banned: new Set(), used: [], hand: [], target: null, twist: null, regen: false, ver: 0, idle: 0, forget: 0, popT: 0 };
const ai = () => AIS[S.ai % AIS.length];
const face = m => { $('face').innerHTML = ai().face(m); $('face').style.transform = `rotate(${-S.tilt}rad)`; };
const askText = () => S.target === 'HIDE' ? 'No animals in my photo.' : `Show me: ${S.target.name}` + (S.twist === 'huge' ? ', but HUGE' : S.twist === 'tiny' ? ', but tiny' : '');
function bubble(a, t) { $('ask').textContent = a; $('talk').textContent = t ?? ''; const b = $('bub'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
const talk = t => { $('talk').textContent = t; S.idle = 0; };
function hud() { $('pat').firstElementChild.style.width = clamp(S.pat, 0, 100) + '%'; $('pat').classList.toggle('low', S.pat < 28); $('score').textContent = S.score; $('pips').innerHTML = S.mode === 'run' ? Array.from({ length: ROUNDS }, (_, i) => `<i class="${i < S.round ? 'on' : ''}"></i>`).join('') : ''; $('bookn').textContent = `${Object.keys(data.found).length}/${RECIPES.length}`; }
function hurt(n) { if (S.mode !== 'run') return; S.pat -= n; hud(); }
function toast(t, sub, bad) { const e = document.createElement('div'); e.className = 'toast' + (bad ? ' bad' : ''); if (sub) { const s = document.createElement('small'); s.textContent = sub; e.append(s); } e.append(t); $('fx').append(e); setTimeout(() => e.remove(), 1500); }
function burst(x, y, n = 22) { for (let i = 0; i < n; i++) { const e = document.createElement('i'), a = Math.random() * 7, r = 60 + Math.random() * 150; e.className = 'bit'; e.style.cssText = `left:${x}px;top:${y}px;background:${rnd(['#ffcf24', '#ff3d5a', '#3d5afe', '#15b79e', '#fff'])};--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r + 60}px`; $('fx').append(e); setTimeout(() => e.remove(), 900); } }
const buzz = n => { try { navigator.vibrate?.(n); } catch { } };

/* props on offer */
const thumbs = {};
function shelf(ids) { S.hand = ids; $('shelf').className = S.mode === 'run' ? 'fit' : ''; $('shelf').innerHTML = ids.map((i, n) => `<button class="th new${S.banned.has(i) ? ' ban' : ''}" data-id="${i}" aria-label="${nice(i)}" style="animation-delay:${Math.min(n, 8) * .035}s"><img src="${thumbs[i]}" alt="" draggable="false"></button>`).join(''); $('shelf').scrollLeft = 0; }
const open = s => s.ids.filter(i => !S.banned.has(i));
function dealHand() {
  const must = new Set(), t = S.target;
  if (t === 'HIDE') shuffle(['melon', 'house', 'toilet', 'pan', 'bucket', 'balloon', 'pizza', 'donut']).slice(0, 4).forEach(i => must.add(i));
  else { t.slots.forEach((s, k) => { if (k !== S.given) must.add(rnd(open(s))); }); t.slots.forEach((s, k) => { const o = open(s).filter(i => !must.has(i)); if (o.length && must.size < HAND - 2 && k !== S.given) must.add(rnd(o)); }); }
  if (data.rounds === 0 && t.name === 'WIZARD') { must.clear(); must.add('cat'); must.add('cone'); }
  const fill = shuffle(IDS.filter(i => !must.has(i) && !(t === 'HIDE' && ANIMAL.includes(i)))); for (const i of fill) { if (must.size >= HAND) break; must.add(i); } shelf(shuffle([...must]));
}
function ghosts(ms) { // outline of one correct answer
  document.querySelectorAll('.ghost').forEach(e => e.remove()); if (!S.target || S.target === 'HIDE') return;
  const ids = S.target.slots.map((s, k) => k === S.given ? props.find(p => p.pin)?.id ?? s.ids[0] : s.ids.find(i => S.hand.includes(i) && !S.banned.has(i)) ?? open(s)[0]);
  layout(S.target, ids, info).forEach((q, k) => { if (k === S.given) return; const [x, y] = toScreen(...fromAI(q.x, q.y + (S.given == null ? .04 : 0))), r = q.r * H / 2, e = document.createElement('div'); e.className = 'ghost'; e.dataset.id = q.id; e.style.cssText = `left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px`; e.innerHTML = `<img src="${thumbs[q.id]}" alt="" style="width:100%;opacity:.75;transform:rotate(${-(q.rot + S.tilt)}rad)">`; $('fx').append(e); if (ms) setTimeout(() => e.remove(), ms); });
}

/* rounds */
function newRound() {
  clearStage(); document.querySelectorAll('.ghost').forEach(e => e.remove()); S.banned.clear(); S.regen = false; S.ver = 0; S.twist = null; S.given = null; S.tilt = 0; S.walk = null; const A = S.ai % AIS.length, first = data.rounds === 0;
  let pool = RECIPES.filter(r => !S.used.includes(r.name) && (A > 0 || !TOUGH.has(r))); if (!pool.length) { S.used = []; pool = RECIPES; } const fresh = pool.filter(r => !data.found[r.name]);
  S.target = first ? RECIPES[0] : rnd(fresh.length && Math.random() < .75 ? fresh : pool);
  if (!first && S.round > 0 && Math.random() < HIDE && A !== 3 && !S.hid) { S.target = 'HIDE'; S.hid = true; S.walk = add(rnd(['cat', 'duck', 'sheep']), 0, .05, { pin: 'walk', d: 11 }); }
  else {
    S.used.push(S.target.name); const plain = S.target.rels.every(r => r[1] !== 'any' && r[1] !== 'sky');
    if (A === 4) S.tilt = rnd([Math.PI, Math.PI / 4, -Math.PI / 4, Math.PI]);
    if (A === 3 && plain) { const r = S.target.rels[0], k = typeof r[2] === 'number' ? r[2] : 0, q = layout(S.target, S.target.slots.map(s => rnd(s.ids)), info)[k]; S.given = k; add(q.id, q.x, q.y + .04, { rot: q.rot, pin: 'ghost', d: q.d }); }
    else if (plain && A !== 4 && S.ai + S.round > 1 && Math.random() < .35) S.twist = rnd(['huge', 'tiny']);
  }
  face(''); ask(S.round ? rnd(['Next one.', 'Quickly, please.', 'I believe in you. Slightly.', 'This one is easy. For me.']) : ai().say); dealHand(); S.busy = false; S.t0 = performance.now(); S.hintAt = 15; hud();
  if (first) { talk('Drag the props up and line them up.'); ghosts(0); }
  if (S.target === 'HIDE') talk('Cover the animal. Nearer things hide further things.');
  if (S.tilt) talk('My head is crooked. Up is not up.');
}
function ask(t) { bubble(askText(), t); S.forget = ai().name === 'WIPE' ? 5 : 0; S.idle = 0; }
function startRun() { Object.assign(S, { mode: 'run', ai: data.lvl, score: 0, pat: 100, combo: 0, used: [], round: 0 }); intro(); }
function intro() {
  const A = ai(); S.busy = true; S.hid = false; S.round = 0; theme(A); clearStage(); show('hud', false); show('menu', false);
  modal(`<div id="intro"><div class="af">${A.face('happy')}</div><h2>${A.name}</h2><p>${A.quirk}</p><button class="big" id="go">Bring it on</button></div>`); $('go').onclick = () => { sfx.tap(); modal(); show('hud', true); music(true, A.root, 108 + S.ai * 4); newRound(); };
}
function startFree() { Object.assign(S, { mode: 'free', busy: false, target: null, tilt: 0, pat: 100, score: 0, twist: null, given: null }); S.banned.clear(); theme(AIS[1]); S.ai = 0; clearStage(); show('menu', false); show('hud', true); face('happy'); bubble('Show me anything.', `Find all ${RECIPES.length} things I can mistake.`); shelf(IDS); music(true, 104, 100); hud(); }
function toMenu() { Object.assign(S, { mode: 'menu', busy: true, tilt: 0, target: null }); modal(); music(false); show('hud', false); show('menu', true); document.body.classList.remove('away'); reveal = 0; theme(AIS[data.lvl % 5]); clearStage(); demoT = 0; $('pops').innerHTML = ''; $('best').textContent = data.best ? `Best score ${data.best}. Next up: ${AIS[data.lvl % 5].name}` : ''; }
function show(id, v) { $(id).hidden = !v; if (id === 'hud') { $('pat').style.visibility = S.mode === 'run' ? '' : 'hidden'; $('score').style.visibility = $('pat').style.visibility; $('deal').disabled = $('hint').disabled = S.mode === 'free'; } }
function modal(h, dim) { const m = $('modal'); m.hidden = !h; m.innerHTML = h || ''; m.className = 'sheet' + (dim ? ' dim' : ''); m.scrollTop = 0; }

/* what the AI sees right now */
let look = { goal: null, list: [], near: null }, hold = null, holdT = 0;
function analyse(dt) {
  const P = props.filter(p => p.pin !== 'walk' && p.pop > .5).map(seen), list = recognise(P, S.banned); look = { goal: null, near: null, list };
  if (S.mode === 'run' && S.target === 'HIDE' && S.walk) { const c = covered(S.walk); look.hide = c; if (c >= .84 && !props.some(p => p !== S.walk && ANIMAL.includes(p.id))) look.goal = { rec: { name: 'NO ANIMALS', line: 'Perfect. Not a single animal. I checked.' }, s: 1, parts: [seen(S.walk), ...props.filter(p => p !== S.walk && p.d < S.walk.d).map(seen)] }; }
  else if (S.mode === 'run' && S.target) { const m = list.find(m => m.rec === S.target); if (m) { if (m.ok && m.banned) look.ban = 1; else if (m.ok && twistOK(m)) look.goal = m; else look.near = m; } }
  const top = look.goal?.rec.hint ? look.goal : list.find(m => m.ok && !m.banned);
  if (top && S.mode !== 'menu') { if (hold === top.rec) { holdT += dt; if (holdT > .5 && !data.found[top.rec.name]) discover(top); } else { hold = top.rec; holdT = 0; } } else hold = null;
  const hot = !!look.goal || S.mode === 'free' && !!top; if (hot && !$('snap').classList.contains('hot')) { sfx.lock(); buzz(15); } $('snap').classList.toggle('hot', hot);
  let g = ''; if (S.mode === 'run') { if (look.goal) g = 'That is it. Take the photo!'; else if (look.ban) g = 'I know that trick now. Use something else.'; else if (look.near?.ok) g = S.twist === 'huge' ? 'Bigger! Pull the ring outward.' : 'Smaller! Push the ring inward.'; else if (look.near) g = `${S.target.name}? ${pc(look.near.s)}%. Getting warm.`; else if (look.hide > .1) g = `${Math.round(look.hide * 100)}% hidden`; } $('guess').textContent = g;
  document.querySelectorAll('.ghost').forEach(e => { const all = document.querySelectorAll(`.ghost[data-id="${e.dataset.id}"]`).length; e.style.visibility = look.goal || props.filter(p => p.id === e.dataset.id).length >= all ? 'hidden' : ''; });
  boxes(top);
}
const pc = s => Math.min(99, Math.round(45 + 54 * s));
const bounds = a => { const b = [9, 9, -9, -9]; for (const q of a) { const [x, y] = ext(q); b[0] = Math.min(b[0], q.x - x); b[1] = Math.min(b[1], q.y - y); b[2] = Math.max(b[2], q.x + x); b[3] = Math.max(b[3], q.y + y); } return b; };
function twistOK(m) { if (!S.twist) return true; const b = bounds(m.parts), h = Math.max(b[3] - b[1], b[2] - b[0]); return S.twist === 'huge' ? h > .82 : h < .34; }
const nodes = new Map();
function boxes(top) {
  const want = new Map(), use = new Set();
  const put = (k, parts, label, cls) => want.set(k, [bounds(parts), label, cls]);
  const main = look.goal || top; if (main && reveal < .01) { main.parts.forEach(q => use.add(q.p)); put('main', main.parts, `${main.rec.name} ${pc(main.s)}%`, look.goal ? 'goal' : 'hit'); }
  if (S.mode !== 'menu' && reveal < .01 && !S.busy) props.forEach(p => { if (use.has(p) || p.pop < .5) return; const c = covered(p); if (c > .84) return; p.key ??= Math.random(); put(p.key, [seen(p)], p.pin === 'ghost' ? `${nice(p.id)}, obviously real` : p.pin === 'walk' ? `animal ${Math.round(100 - c * 100)}%` : `${nice(p.id)} ${90 + (p.key * 10 | 0)}%`, S.banned.has(p.id) ? 'ban' : ''); });
  for (const [k, e] of nodes) if (!want.has(k)) { e.remove(); nodes.delete(k); }
  for (const [k, [b, label, cls]] of want) { let e = nodes.get(k); if (!e) { e = document.createElement('div'); e.append(document.createElement('span')); $('boxes').append(e); nodes.set(k, e); } const [x, y] = toScreen(...fromAI((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)), w = (b[2] - b[0]) * H / 2 + 14, h = (b[3] - b[1]) * H / 2 + 14; e.className = 'bx ' + cls; e.style.width = w + 'px'; e.style.height = h + 'px'; e.style.transform = `translate(${x - w / 2}px,${y - h / 2}px) rotate(${-S.tilt}rad)`; if (e.firstChild.textContent !== label) e.firstChild.textContent = label; }
}
function photo(parts, px = 220) { // square picture around the subject, straight from the canvas
  const ring = bot.visible; bot.visible = false; cam.position.set(0, 0, 0); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld(); R.render(scene, cam); bot.visible = ring;
  let cx = 0, cy = .05, s = .9; if (parts?.length) { const b = bounds(parts);[cx, cy] = fromAI((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); s = Math.max(.45, 1.22 * Math.max(b[2] - b[0], b[3] - b[1])); }
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), q = $('c').width / W, [x, y] = toScreen(cx, cy), z = s * H / 2; g.fillStyle = ai().sky; g.fillRect(0, 0, px, px); g.translate(px / 2, px / 2); g.rotate(S.tilt); const f = px / z; g.drawImage($('c'), -x * f, -y * f, $('c').width / q * f, $('c').height / q * f); return c.toDataURL('image/jpeg', .78);
}
function discover(m) { data.found[m.rec.name] = photo(m.parts); store(); S.score += 50; sfx.find(); const [x, y] = toScreen(...fromAI(m.parts[0].x, m.parts[0].y)); burst(x, y); hud(); if (!look.goal) toast(m.rec.name, 'New mistake discovered'); else talk('New entry for your album!'); }

/* shutter */
let reveal = 0, revTo = 0; const rev = { pos: new V(), at: new V() };
async function snapIt() {
  if (S.busy) return; const a = look; sfx.shutter(); buzz(30); $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on'); document.querySelectorAll('.ghost').forEach(e => e.remove());
  if (S.mode === 'free') { const t = a.list.find(m => m.ok); if (!t) return toast('No idea what that is', null, true); data.found[t.rec.name] = photo(t.parts); store(); return result(t, null); }
  if (!a.goal) { const t = a.list.find(m => m.ok && m.rec !== S.target); S.combo = 0; sfx.bad(); face('mad'); setTimeout(() => S.mode === 'run' && face(''), 1300); toast('REGENERATE, HUMAN.', t ? `That is a ${t.rec.name}` : rnd(WRONG), true); hurt(COST.wrong); return; }
  const secs = (performance.now() - S.t0) / 1000, pts = [['Photo', 100]]; if (secs < 20) pts.push(['Fast', Math.round((20 - secs) * 5)]); if (S.regen) pts.push(['Regenerated', 80]); if (S.combo) pts.push([`Streak x${S.combo + 1}`, S.combo * 25]);
  const extra = a.list.filter(m => m.ok && m.rec !== S.target && m.parts.length).slice(0, 2); extra.forEach(m => pts.push([`Also a ${m.rec.name}`, 40]));
  S.combo++; S.score += pts.reduce((n, p) => n + p[1], 0); S.pat = Math.min(100, S.pat + REFILL); data.rounds++; data.best = Math.max(data.best, S.score); store(); sfx.win(); face('happy'); result(a.goal, pts);
}
function result(m, pts) {
  S.busy = true; select(null); const img = photo(m.parts), P = m.parts.map(q => q.p); $('pops').innerHTML = ''; document.body.classList.add('away');
  const b = new THREE.Box3(); P.forEach(p => b.expandByPoint(new V(p.x * K * p.d, p.y * K * p.d, -p.d))); // fly out to the side and show the trick
  const span = b.getSize(new V()), half = Math.max(1.5, span.z * .42 + span.x * .25 + .9, span.y * .5 + .9); b.getCenter(rev.at); rev.at.y -= half * .12;
  rev.pos.copy(rev.at).addScaledVector(new V(-.78, .4, .48).normalize(), half / Math.min(K * cam.aspect, K * .34)); rev.grow = clamp(half / 2.6, 1, 2.2); P.forEach(p => p.show = true); revTo = 1;
  const what = m.rec.name === 'NO ANIMALS' ? `A ${nice(S.walk.id)} hiding behind ${P.length > 1 ? 'a ' + nice(P[1].id) : 'something'}.` : listing(P.map(p => p.id)) + ', on sticks.';
  setTimeout(() => {
    modal(`<div id="res"><div style="width:100%"><div class="cap">What it saw</div><div class="pol"><img alt="" src="${img}"><b>${m.rec.name}</b><small>${pc(m.s)}% sure</small></div></div><div style="width:100%"><div class="cap">What it really was</div><div class="foot"><h2>${m.rec.line}</h2><p>${what}</p>${pts ? `<div class="pts">${pts.map(p => `<span class="${p[0] === 'Photo' ? '' : 'n'}">${p[0]} +${p[1]}</span>`).join('')}</div>` : ''}<button class="big" id="go">${pts ? 'Next' : 'Keep playing'}</button></div></div></div>`);
    $('go').onclick = () => { sfx.tap(); modal(); revTo = 0; document.body.classList.remove('away'); props.forEach(p => p.show = false); if (pts) after(m); else S.busy = false; };
  }, 650);
}
const listing = ids => { const c = {}; ids.forEach(i => c[i] = (c[i] || 0) + 1); const a = Object.entries(c).map(([i, n]) => n > 1 ? `${n} ${nice(i)}s` : `${/^[aeiou]/.test(nice(i)) ? 'an' : 'a'} ${nice(i)}`), s = a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a.at(-1) : a[0]; return s[0].toUpperCase() + s.slice(1); };
function after(m) {
  const t = S.target;
  if (t !== 'HIDE' && !S.regen && data.rounds > 1 && Math.random() < REGEN) { // same request, but the AI has learned one prop
    const k = shuffle(m.parts.map((q, k) => k)).find(k => k !== S.given && t.slots.every((s, j) => j === S.given || s.ids.some(i => i !== m.parts[k].id)));
    if (k != null) { const id = m.parts[k].id; S.banned.add(id); S.regen = true; S.ver++; props.filter(p => p.id === id && !p.pin).forEach(toss); dealHand(); if (!S.hand.includes(id)) shelf([id, ...S.hand.slice(0, HAND - 1)].filter((v, i, a) => a.indexOf(v) === i)); ensure(); toast('REGENERATE!', `Update 1.${S.ver}: no more ${nice(id)}`); sfx.crash(); ask(`Again, without the ${nice(id)}.`); S.busy = false; S.t0 = performance.now(); S.hintAt = 15; hud(); return; }
  }
  S.round++; hud(); if (S.round >= ROUNDS) return beaten(); newRound();
}
function ensure() { S.target.slots.forEach((s, k) => { if (k === S.given || open(s).some(i => S.hand.includes(i))) return; const need = new Set(S.target.slots.flatMap(open)), j = S.hand.findIndex(i => !need.has(i) && !S.banned.has(i)); S.hand[j < 0 ? S.hand.length - 1 : j] = rnd(open(s)); shelf([...S.hand]); }); }
function beaten() {
  const A = ai(); S.busy = true; clearStage(); sfx.crash(); music(false); data.lvl = S.ai + 1; store(); $('pops').innerHTML = ''; const all = S.ai % AIS.length === AIS.length - 1;
  modal(`<div class="panel"><div style="width:150px;margin:auto;transform:rotate(14deg)">${A.face('mad')}</div><h2>${A.name} crashed</h2><p>${all ? 'You outprompted every AI. They are coming back faster.' : 'Your photos were too convincing.'}</p><p><b>Score ${S.score}</b></p><button class="big" id="go">Next: ${AIS[(S.ai + 1) % 5].name}</button><button class="alt" id="mn">Menu</button></div>`, true); burst(W / 2, H * .35, 50); S.ai++; S.pat = 100; $('go').onclick = intro; $('mn').onclick = toMenu;
}
function lose() {
  S.busy = true; music(false); sfx.bad(); select(null); $('pops').innerHTML = ''; data.best = Math.max(data.best, S.score); store();
  modal(`<div class="panel"><div style="width:130px;margin:auto">${ai().face('mad')}</div><h2>You were replaced</h2><p>${ai().name} ran out of patience and installed a more obedient human.</p><p><b>Score ${S.score}</b>, best ${data.best}</p><button class="big" id="go">Try again</button><button class="alt" id="mn">Menu</button></div>`, true); $('go').onclick = startRun; $('mn').onclick = toMenu;
}
function album(back) {
  const n = Object.keys(data.found).length, was = S.busy; S.busy = true;
  modal(`<div id="alb"><header><div><h2>Album</h2><p>${n} of ${RECIPES.length} mistakes found</p></div><button class="rnd" id="x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header><div id="grid">${RECIPES.map((r, i) => data.found[r.name] ? `<div class="pol" style="--r:${(i * 37 % 7) - 3}deg"><img alt="" src="${data.found[r.name]}"><b>${r.name}</b></div>` : `<div class="no"><b>?</b>${r.hint}</div>`).join('')}</div></div>`); $('x').onclick = () => { sfx.tap(); modal(); S.busy = was; back?.(); };
}
function pausePanel() {
  const was = S.busy; S.busy = true; modal(`<div class="panel"><h2>Paused</h2><button class="big" id="go">Keep playing</button><button class="alt" id="sn">Sound: ${sound.on ? 'on' : 'off'}</button><button class="alt" id="mn">Menu</button></div>`, true); $('go').onclick = () => { modal(); S.busy = was; }; $('sn').onclick = e => { sound.on = !sound.on; e.target.textContent = `Sound: ${sound.on ? 'on' : 'off'}`; }; $('mn').onclick = toMenu;
}
function popup() { const box = $('pops'); if (box.children.length > 2) return; const [t, b] = rnd(POPS), e = document.createElement('div'); e.className = 'pw'; e.innerHTML = `<b>${t}</b><button>${b}</button>`; e.style.left = Math.random() * Math.max(10, Math.min(W, 620) - 250) + 8 + 'px'; e.style.top = H * (.27 + Math.random() * .28) + 'px'; e.querySelector('button').onclick = () => { e.remove(); sfx.tap(); }; box.append(e); sfx.pick(700); }

/* ---------- touch: drag to move, ring or two fingers to scale and turn ---------- */
let drag = null; const pts = new Map();
function select(p) { sel = p; $('ring').hidden = !p; }
const dockTop = () => $('dock').getBoundingClientRect().top;
function place(p, x, y) { p.lean = clamp((x - p.x) * 9, -.5, .5); p.x = clamp(x, -W / H, W / H); p.y = Math.max(y, (FLOOR + .25) / (K * p.d)); }
function hitProp(sx, sy) { const [x, y] = toPhoto(sx, sy); return props.filter(p => p.pin !== 'ghost').map(p => { const c = Math.cos(p.rot), s = Math.sin(p.rot), q = 1 / (K * p.d), dx = x - p.x, dy = y - p.y, pad = 14 / (H / 2); return [((dx * c + dy * s) / (p.info.hw * q + pad)) ** 2 + ((-dx * s + dy * c) / (p.info.hh * q + pad)) ** 2, p]; }).filter(a => a[0] < 1).sort((a, b) => a[1].d - b[1].d)[0]?.[1]; }
const poke = p => { p.sv = 9; sfx.squeak(p.info.pitch); };
function scaleTo(p, f, a) { p.d = clamp(drag.d0 / f, NEAR, FAR); let r = drag.r0 + a; const n = Math.round(r / (Math.PI / 2)) * Math.PI / 2; p.rot = Math.abs(r - n) < .13 ? n : r; place(p, p.x, p.y); }
const two = () => { const [a, b] = [...pts.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]), Math.atan2(a[1] - b[1], b[0] - a[0])]; };
$('c').addEventListener('pointerdown', e => {
  wake(); if (S.busy) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2 && sel && !sel.pin) { const [l, a] = two(); drag = { how: 'two', p: sel, l, a, d0: sel.d, r0: sel.rot }; return; }
  const p = hitProp(e.clientX, e.clientY); if (!p) return select(null);
  if (p.pin === 'walk') { poke(p); return talk(rnd(['It will not hold still.', 'Do not touch the talent.'])); }
  const [x, y] = toPhoto(e.clientX, e.clientY); select(p); p.sv = -3; drag = { how: 'move', p, dx: p.x - x, dy: p.y - y, id: e.pointerId, sx: e.clientX, sy: e.clientY };
});
$('shelf').addEventListener('pointerdown', e => { wake(); const b = e.target.closest('.th'); if (!b || S.busy) return; drag = { how: 'shelf', id: e.pointerId, prop: b.dataset.id, sx: e.clientX, sy: e.clientY }; });
$('shelf').addEventListener('wheel', e => $('shelf').scrollLeft += e.deltaY + e.deltaX, { passive: true });
$('shelf').addEventListener('click', e => { const b = e.target.closest('.th'); if (!b || S.busy || b.dataset.dragged === '1') { if (b) b.dataset.dragged = ''; return; } if (S.banned.has(b.dataset.id)) return refuse(b.dataset.id); const p = add(b.dataset.id, (Math.random() - .5) * .35, .1 + Math.random() * .2); sfx.pick(p.info.pitch); select(p); });
const refuse = id => { sfx.bad(); talk(`I know the ${nice(id)} trick. Blocked.`); };
$('grip').addEventListener('pointerdown', e => { e.stopPropagation(); if (!sel || S.busy) return; $('grip').setPointerCapture(e.pointerId); const [x, y] = toScreen(sel.x, sel.y), dx = e.clientX - x, dy = y - e.clientY; drag = { how: 'grip', id: e.pointerId, p: sel, l: Math.hypot(dx, dy), a: Math.atan2(dy, dx), d0: sel.d, r0: sel.rot, x, y }; });
addEventListener('pointermove', e => {
  eyes(e.clientX, e.clientY); if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]); if (!drag || S.busy) return;
  if (drag.how === 'shelf' && e.pointerId === drag.id && drag.sy - e.clientY > 14) { document.querySelector(`.th[data-id="${drag.prop}"]`).dataset.dragged = '1'; if (S.banned.has(drag.prop)) { refuse(drag.prop); drag = null; return; } const [x, y] = toPhoto(e.clientX, e.clientY - 34), p = add(drag.prop, x, y); sfx.pick(p.info.pitch); select(p); drag = { how: 'move', p, dx: 0, dy: 68 / H, id: e.pointerId, sx: 0, sy: 0 }; }
  if (drag.how === 'move' && e.pointerId === drag.id) { const [x, y] = toPhoto(e.clientX, e.clientY); if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true; if (drag.moved) place(drag.p, x + drag.dx, y + drag.dy); }
  if (drag.how === 'grip' && e.pointerId === drag.id) { const dx = e.clientX - drag.x, dy = drag.y - e.clientY; scaleTo(drag.p, Math.max(.1, Math.hypot(dx, dy) / drag.l), Math.atan2(dy, dx) - drag.a); }
  if (drag.how === 'two' && pts.size === 2) { const [l, a] = two(); scaleTo(drag.p, l / drag.l, a - drag.a); }
});
function up(e) { pts.delete(e.pointerId); const d = drag; if (!d) return; drag = null; if (d.how !== 'move') return; if (!d.moved) return poke(d.p); d.p.sv = 5; if (e.type === 'pointerup' && e.clientY > dockTop() + 8) { toss(d.p); sfx.drop(); } else sfx.drop(); }
addEventListener('pointerup', up); addEventListener('pointercancel', up);
function eyes(x, y) { document.querySelectorAll('#face .pu').forEach(g => { const b = $('face').getBoundingClientRect(), a = Math.atan2(y - b.top - 38, x - b.left - 38) + S.tilt; g.setAttribute('transform', `translate(${Math.cos(a) * 5} ${Math.sin(a) * 5})`); }); }

$('snap').onclick = snapIt; $('play').onclick = () => { wake(); sfx.tap(); startRun(); }; $('free').onclick = () => { wake(); sfx.tap(); startFree(); }; $('book').onclick = () => { if (!S.busy) album(); }; $('book2').onclick = () => { show('menu', false); album(() => show('menu', true)); }; $('pause').onclick = () => { if (!S.busy) pausePanel(); };
$('clear').onclick = () => { if (S.busy) return; sfx.drop(); props.filter(p => !p.pin).forEach(toss); };
$('deal').onclick = () => { if (S.busy) return; sfx.pick(300); hurt(COST.deal); dealHand(); if (S.regen) ensure(); };
$('hint').onclick = () => { if (S.busy) return; hurt(COST.hint); sfx.tap(); talk(S.target === 'HIDE' ? 'Pull something big close to me, in front of the animal.' : S.target.hint + '.'); ghosts(3500); };
$('face').onclick = () => { if (S.busy) return; if (S.mode === 'run') { if (ai().name === 'WIPE' && !S.forget) hurt(COST.reread); ask(rnd(IDLE)); } sfx.squeak(260); };

/* ---------- main loop ---------- */
let last = performance.now(), tick = 0, demoT = 0, demoN = 0; const dir = new V(), at = new V(), home = new V(0, 0, -1), tmp = new THREE.Color();
const DEMO = ['WIZARD', 'HUMAN FACE', 'KING', 'ICE CREAM', 'SURFER', 'CYCLOPS', 'FLYING HOUSE', 'WITCH'], PICK = { WIZARD: ['cone', 'cat'], 'HUMAN FACE': ['eye', 'eye', 'banana'], KING: ['cat', 'toilet'], 'ICE CREAM': ['donut', 'cone'], SURFER: ['sheep', 'baguette'], CYCLOPS: ['eye', 'donut'], WITCH: ['cat', 'broom'] };
function demo() { const name = DEMO[demoN++ % DEMO.length], r = RECIPES.find(r => r.name === name); clearStage(); const ids = PICK[r.name]?.every((id, i) => r.slots[i].ids.includes(id)) ? PICK[r.name] : r.slots.map(s => s.ids[0]); layout(r, ids, info).forEach(q => add(q.id, q.x, q.y * 1 + .02, { rot: q.rot, d: info(q.id).size / (K * q.r), demo: 1 })); S.demo = r; sfx.pick(300); }
function pose(p, now, dt) {
  p.pop = Math.min(1, p.pop + dt * 5); p.sv += (-p.sq * 190 - p.sv * 11) * dt; p.sq += p.sv * dt; p.lean *= 1 - Math.min(1, dt * 9); const t = now / 1000 + p.ph, k = K * p.d;
  p.obj.position.set(p.x * k, p.y * k, -p.d); const o = p.pop, s = o < 1 ? 1 + 2.2 * (o - 1) ** 3 + 1.2 * (o - 1) ** 2 : 1; const z = s * (p.show ? 1 + ((rev.grow || 1) - 1) * reveal : 1); p.obj.scale.set(z * (1 + p.sq * .5), z * (1 - p.sq * .5), z); p.obj.rotation.set(.06 * Math.sin(t * 1.3), .16 * Math.sin(t * .9) + p.lean, p.rot - p.lean * .35 + (p.pin === 'walk' ? Math.sin(t * 9) * .07 : 0));
  const blink = (t * 1000) % 3700 < 130; p.obj.userData.eyes.forEach(e => { e.userData.pupil.visible = !blink || p.id === 'eye'; e.userData.pupil.rotation.set(Math.sin(t * .8) * .35, Math.sin(t * .55) * .5, 0); }); if (p.obj.userData.flame) p.obj.userData.flame.scale.set(1 + .08 * Math.sin(t * 13), 1 + .14 * Math.sin(t * 17), 1);
  p.stick.visible = reveal > .02 && !p.pin; if (p.stick.visible) { const h = p.obj.position.y - FLOOR; p.stick.position.set(p.obj.position.x, FLOOR + h / 2, p.obj.position.z); p.stick.scale.set(1, Math.max(.01, h), 1); }
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (S.walk && !S.busy) { const t = now / 1000; S.walk.x = Math.sin(t * .55) * Math.min(.34, W / H * .55); S.walk.y = .05 + Math.abs(Math.sin(t * 5)) * .02; }
  props.forEach(p => pose(p, now, dt)); falling = falling.filter(p => { p.gone += dt; p.y += (1.1 - p.gone * 5) * dt; p.x += p.vx * dt; p.rot += p.vx * 6 * dt; pose(p, now, dt); if (p.gone > .9) { drop(p); return false; } return true; });
  if (S.mode === 'menu') { demoT -= dt; if (demoT <= 0) { demoT = 2.6; demo(); } }
  if (S.mode === 'run' && !S.busy) {
    if (data.rounds >= ROUNDS_FREE_OF_TIME) { S.pat -= ai().drain * (1 + .15 * Math.floor(S.ai / 5)) * dt; $('pat').firstElementChild.style.width = clamp(S.pat, 0, 100) + '%'; $('pat').classList.toggle('low', S.pat < 28); }
    if (S.pat <= 0) lose(); S.idle += dt; if (S.idle > 9 && !S.forget) talk(rnd(IDLE));
    if (S.forget) { S.forget -= dt; if (S.forget <= 0) { S.forget = 0; bubble('Uh... what did I ask?', 'Tap my face. It costs patience.'); } }
    if (ai().name === 'SPAMMO') { S.popT -= dt; if (S.popT <= 0) { S.popT = 5 + Math.random() * 4; popup(); } }
    if (S.hintAt && (S.hintAt -= dt) <= 0) { S.hintAt = 0; if (S.target !== 'HIDE') talk('Hint: ' + S.target.hint + '.'); }
  }
  if ((tick += dt) > .1) { if (S.mode === 'menu') { look = { list: [], goal: null }; const P = props.filter(p => p.pop > .6).map(seen), m = S.demo && recognise(P).find(m => m.rec === S.demo); boxes(m?.ok ? m : null); } else if (!S.busy) analyse(tick); else boxes(null); tick = 0; }
  if (sel) { const [x, y] = toScreen(sel.x, sel.y), r = Math.max(52, appR(sel) * H / 2 * 1.16), e = $('ring'); e.style.width = e.style.height = 2 * r + 'px'; e.style.transform = `translate(${x - r}px,${y - r}px) rotate(${-sel.rot}rad)`; }
  reveal += (revTo - reveal) * Math.min(1, dt * 4.5); if (Math.abs(revTo - reveal) < .003) reveal = revTo; const q = reveal * reveal * (3 - 2 * reveal);
  cam.position.lerpVectors(dir.set(0, 0, 0), rev.pos, q); at.lerpVectors(home.set(0, 0, -8), rev.at, q); cam.lookAt(at); bot.visible = reveal > .25;
  const e = 1 - Math.exp(-dt * 5); themeNow.sky.lerp(tmp.set(themeTo.sky), e); hillM[0].color.lerp(tmp.set(themeTo.hill[0]), e); hillM[1].color.lerp(tmp.set(themeTo.hill[1]), e); floorM.color.lerp(tmp.set(themeTo.floor), e); clouds.forEach((c, i) => c.position.x = c.userData.x + Math.sin(now / 9000 + i) * 1.5);
  R.render(scene, cam);
}

/* ---------- start: photograph every prop for the shelf ---------- */
async function boot() {
  const px = 168, c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), tc = new THREE.PerspectiveCamera(26, 1, .1, 30), ts = new THREE.Scene(); ts.environment = scene.environment; const l = new THREE.DirectionalLight('#fff4e0', 2.1); l.position.set(-3, 5, 6); ts.add(l, new THREE.HemisphereLight('#ffffff', '#b9a0b5', .55)); R.setPixelRatio(1); R.setSize(px, px, false); R.setClearAlpha(0);
  for (const [i, id] of IDS.entries()) { const o = makeProp(id), f = info(id); o.rotation.set(.12, -.25, id === 'baguette' || id === 'broom' ? -.5 : 0); tc.position.z = Math.max(f.hw, f.hh) * 5.7; ts.add(o); R.render(ts, tc); ts.remove(o); g.clearRect(0, 0, px, px); g.drawImage($('c'), 0, 0); thumbs[id] = c.toDataURL('image/png'); $('lb').style.width = (i + 1) / IDS.length * 100 + '%'; $('lt').textContent = `Building the ${nice(id)}`; if (i % 3 === 2) await new Promise(r => setTimeout(r)); }
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); size(); $('load').remove(); window.OP = { S, data, get props() { return props; }, get look() { return look; }, add, toss, clearStage, layout, info, K, RECIPES, snapIt, newRound, startFree, lose, beaten, intro, theme }; toMenu(); last = performance.now(); requestAnimationFrame(frame);
}
boot();
