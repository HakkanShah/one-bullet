import * as THREE from '../vendor/three.module.min.js';
import { RECIPES, MASH, ICON, dream, recognise, layout, ext } from './recipes.js';
import { IDS, makeProp, info, mat } from './props.js';
import { AIS, WRONG, POPS, TRICKS, WORLDS } from './opponents.js';
import { sfx, music, wake, sleep, sound } from './audio.js';

/* ---------- tuning ---------- */
const ROUNDS = 4, LIVES = 3, MAX_PROPS = 9, NEAR = 1.6, FAR = 19, FLOOR = -4.4, REGEN = .4, HIDE = .25, MIX = .35;
const FIRST = ['WIZARD', 'KING', 'ICE CREAM', 'CYCLOPS'];           // the first opponent teaches, always in this order
const handSize = n => n === 0 ? 2 : n === 1 ? 3 : n < 8 ? 4 : n < 16 ? 5 : 6; // n = rounds won in total
const BIG = ['house', 'melon', 'toilet', 'car', 'balloon', 'tv'], SMALL = ['banana', 'eye', 'candle', 'egg', 'croissant', 'orange', 'carrot', 'star', 'glasses'], WALKERS = ['cat', 'duck', 'sheep', 'pig', 'penguin', 'frog'];

const $ = i => document.getElementById(i), V = THREE.Vector3, rnd = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wait = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const NAMES = { eye: 'googly eye', cone: 'traffic cone', pan: 'frying pan', pizza: 'pizza slice', melon: 'watermelon', house: 'tiny house', tub: 'bathtub', tv: 'TV', glove: 'rubber glove', star: 'golden star', fan: 'fancy fan', glasses: 'pair of shades' }, nice = id => NAMES[id] || id, SHORT = { eye: 'eye', melon: 'melon', tub: 'bathtub', glasses: 'shades', baguette: 'bread' }, short = id => SHORT[id] || id, a_ = w => `${/^[aeiou]/.test(w) && !w.startsWith('u') ? 'an' : 'a'} ${w}`;
const TOUGH = new Set(RECIPES.filter(r => r.slots.length > 2 || ['GIANT MONSTER', 'TURTLE', 'MERMAID', 'UFO ABDUCTION', 'HOT DOG', 'BAD IDEA'].includes(r.name)));
let data = { found: {}, lvl: 0, rounds: 0, stars: 0, v: 3 }; try { const d = JSON.parse(localStorage.getItem('outprompt1') || '{}'); data = { ...data, ...d, ...(d.v === 3 ? {} : { lvl: 0, rounds: 0, stars: 0, v: 3 }) }; } catch { }
const store = () => { try { localStorage.setItem('outprompt1', JSON.stringify(data)); } catch { } };

/* ---------- stage ---------- */
const R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true }); let dpr = Math.min(devicePixelRatio, 2); R.setPixelRatio(dpr); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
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
const FX = 70, fxM = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .9 }), FX), fxO = new THREE.Object3D(); fxM.frustumCulled = false; fxM.visible = false; scene.add(fxM); let fxKind = '', fxAmt = 0;
const fxP = Array.from({ length: FX }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: 5 + Math.random() * 15, v: .5 + Math.random(), a: Math.random() * 9 }));
const FXC = { bubble: ['#ffffff', '#c9f3ff'], star: ['#ffffff', '#ffe9a3', '#c5d2ff'], snow: ['#ffffff'], spark: ['#ffd24a', '#ff9a2e', '#fff1b8'], confetti: ['#ffd23f', '#3d5afe', '#15b79e', '#ffffff', '#ff3d5a'], cloud: ['#ffffff', '#fff3b0'] }, FXS = { bubble: .016, star: .009, snow: .014, spark: .01, confetti: .018, cloud: .005 }, FXV = { bubble: .5, star: 0, snow: -.35, spark: .8, confetti: -.7, cloud: -.05 };
function weather(kind) { if (kind) { fxKind = kind; const c = new THREE.Color(); fxP.forEach((p, i) => fxM.setColorAt(i, c.set(rnd(FXC[kind])))); fxM.instanceColor.needsUpdate = true; } }
function drift(now, dt) { // the weather of the world the AI believes in
  fxAmt += ((S.dream ? 1 : 0) - fxAmt) * Math.min(1, dt * 7); fxM.visible = fxAmt > .02; if (!fxM.visible) return; const t = now / 1000;
  fxP.forEach((p, i) => { p.y += FXV[fxKind] * p.v * dt; if (p.y > 1.1) p.y = -1.1; if (p.y < -1.1) p.y = 1.1; const k = K * p.z, s = FXS[fxKind] * k * fxAmt * (.6 + p.v * .7) * (fxKind === 'star' ? .7 + .5 * Math.sin(t * 4 + p.a) : 1); fxO.position.set((p.x * (W / H + .1) + Math.sin(t * 1.3 + p.a) * .03) * k, p.y * k, -p.z); fxO.rotation.set(0, 0, 0); if (fxKind === 'confetti') fxO.rotation.set(t * 3 * p.v, t * 2, p.a); fxO.scale.set(s, fxKind === 'confetti' ? s * .6 : s, s); fxO.updateMatrix(); fxM.setMatrixAt(i, fxO.matrix); }); fxM.instanceMatrix.needsUpdate = true;
}
// How the thing it believes in moves. t runs in seconds. Returns x, y, turn and scale.
const sn = Math.sin, MOVES = { float: t => [sn(t * 2) * .04, .05 + sn(t * 3.2) * .05, sn(t * 2) * .08], wobble: t => [0, 0, sn(t * 9) * .1, 1 + sn(t * 9) * .05], nod: t => [0, Math.abs(sn(t * 4)) * .05, sn(t * 4) * .1], hop: t => [sn(t * 3) * .1, Math.abs(sn(t * 6)) * .16, sn(t * 3) * -.1], gallop: t => [sn(t * 2.2) * .22, Math.abs(sn(t * 9)) * .08, sn(t * 9) * .1], dance: t => [sn(t * 7) * .07, Math.abs(sn(t * 7)) * .07, sn(t * 7) * .22], stomp: t => [sn(t * 30) * .008, Math.abs(sn(t * 5)) * .07, sn(t * 5) * .05, 1 + Math.min(.35, t * .2)], shake: t => [sn(t * 42) * .014, sn(t * 35) * .01, sn(t * 20) * .05, 1 + Math.min(.15, t * .1)], swim: t => [sn(t * 2.4) * .17, sn(t * 4.8) * .05, Math.cos(t * 2.4) * .14], fly: t => { const w = W / H + .55, u = (t * .95 * w + w) % (2 * w) - w; return [-u, .06 + sn(t * 5) * .04, sn(t * 5) * .07]; }, creep: t => [t * -.06, 0, sn(t * 6) * .03], rise: t => [sn(t * 2.5) * .05, t * .17, sn(t * 2.5) * .07], fall: t => [sn(t * 2.5) * .12, .2 - t * .16, Math.cos(t * 2.5) * .16], launch: t => t < .6 ? [sn(t * 60) * .012, 0, 0] : [sn(t * 50) * .006, 1.5 * (t - .6) ** 2, 0], spin: t => [0, .04, t * 2.6], sway: t => [0, 0, sn(t * 3) * .1], flip: t => { const u = t % 1; return [0, .34 * 4 * u * (1 - u), u * Math.PI * 2]; } };
const themeNow = { sky: new THREE.Color('#ff8a65') }; scene.background = themeNow.sky; let themeTo = AIS[0];
const theme = a => { themeTo = a; botM.color.set(a.c); if (a.name) document.documentElement.style.setProperty('--ai', a.sky); };
let W = 1, H = 1; function size() { W = innerWidth; H = innerHeight; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();

/* ---------- props on stage ---------- */
let props = [], falling = [], sel = null; const stickM = mat('#c98f52', .8), stickG = new THREE.CylinderGeometry(.045, .045, 1, 10);
const toPhoto = (sx, sy) => [(sx - W / 2) / (H / 2), (H / 2 - sy) / (H / 2)], toScreen = (x, y) => [W / 2 + x * H / 2, H / 2 - y * H / 2];
function add(id, x, y, o = {}) {
  const obj = makeProp(id), p = { id, x, y, d: 6.6 + Math.random() * 3, rot: 0, pop: 0, sq: 0, sv: 0, lean: 0, ph: Math.random() * 9, info: info(id), obj, ...o };
  if (p.pin === 'ghost') obj.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.lerp(new THREE.Color('#ffffff'), .62); } });
  p.stick = new THREE.Mesh(stickG, stickM); p.stick.visible = false; p.stick.castShadow = true; scene.add(obj, p.stick); props.push(p);
  if (S.mode === 'free' && props.length > MAX_PROPS) toss(props[0]); return p;
}
function toss(p) { if (p.gone) return; p.gone = .001; p.to = null; p.vx = (Math.random() - .5) * 1.4; if (sel === p) select(null); props = props.filter(q => q !== p); falling.push(p); }
const drop = p => scene.remove(p.obj, p.stick), clearStage = () => [...props].forEach(toss), appR = p => p.info.size / (K * p.d);
function seen(p) { // into the AI's own upright frame
  const t = S.tilt, c = Math.cos(t), s = Math.sin(t), q = 1 / (K * p.d); return { id: p.id, x: p.x * c + p.y * s, y: -p.x * s + p.y * c, r: appR(p), hw: p.info.hw * q, hh: p.info.hh * q, rot: p.rot - t, d: p.d, axis: p.info.axis, p };
}
const fromAI = (x, y) => { const c = Math.cos(S.tilt), s = Math.sin(S.tilt); return [x * c - y * s, x * s + y * c]; };

/* ---------- small helpers for the screen ---------- */
const S = { mode: 'menu', busy: true, ai: 0, round: 0, lives: LIVES, miss: 0, tilt: 0, banned: new Set(), used: [], hand: [], target: null, regen: false, idle: 0, forget: 0, popT: 0, placed: [], plan: [], tricks: new Set(), dream: null, moveT: 0 };
const ai = () => AIS[S.ai % AIS.length], has = t => S.tricks.has(t), face = m => { $('face').innerHTML = ai().face(m); $('face').style.transform = `rotate(${-S.tilt}rad)`; };
function bubble(small, big, icon = '') { $('talk').textContent = small; $('ask').textContent = big; $('icon').textContent = icon; $('icon').classList.toggle('duo', big.length > 16); const b = $('bub'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
const coach = t => $('coach').textContent = t;
const HEART = '<path d="M12 21C5 15.500 2.500 12 2.500 8.200A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.200C21.500 12 19 15.500 12 21z"/>', STAR = '<path d="M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7L12 17.700l-6.300 3.400 1.300-7L1.800 9.200l7.100-.9z"/>';
function hud(hit) { const run = S.mode === 'run'; $('lives').innerHTML = run ? Array.from({ length: LIVES }, (_, i) => `<svg viewBox="0 0 24 24" class="${i < S.lives ? '' : 'off'}${hit && i === S.lives ? ' hit' : ''}">${HEART}</svg>`).join('') : ''; $('pips').innerHTML = run ? Array.from({ length: ROUNDS }, (_, i) => `<i class="${i < S.round ? 'on' : i === S.round ? 'now' : ''}"></i>`).join('') : ''; }
function toast(t, sub, bad) { const e = document.createElement('div'); e.className = 'toast' + (bad ? ' bad' : ''); if (sub) { const s = document.createElement('small'); s.textContent = sub; e.append(s); } e.append(t); $('fx').append(e); setTimeout(() => e.remove(), 1500); }
function burst(x, y, n = 22) { for (let i = 0; i < n; i++) { const e = document.createElement('i'), a = Math.random() * 7, r = 60 + Math.random() * 150; e.className = 'bit'; e.style.cssText = `left:${x}px;top:${y}px;background:${rnd(['#ffcf24', '#ff3d5a', '#3d5afe', '#15b79e', '#fff'])};--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r + 60}px`; $('fx').append(e); setTimeout(() => e.remove(), 900); } }
const buzz = n => { try { navigator.vibrate?.(n); } catch { } };
const show = (id, v) => $(id).toggleAttribute('hidden', !v);
function modal(h, dim) { const m = $('modal'); m.hidden = !h; m.innerHTML = h || ''; m.className = 'sheet' + (dim ? ' dim' : ''); m.scrollTop = 0; }

/* ---------- the shelf ---------- */
const thumbs = {};
function shelf(ids) { S.hand = ids; $('shelf').className = S.mode === 'run' ? 'fit' : ''; $('shelf').innerHTML = ids.map((i, n) => `<button class="th new${S.banned.has(i) ? ' ban' : ''}" data-id="${i}" style="animation-delay:${Math.min(n, 8) * .05}s"><img src="${thumbs[i]}" alt="" draggable="false"><span>${short(i)}</span></button>`).join(''); $('shelf').scrollLeft = 0; }
const open = s => s.ids.filter(i => !S.banned.has(i));
function deal(n) { // the right things, plus things that do not fit anywhere
  const t = S.target; let must;
  if (t === 'HIDE') return shelf(shuffle([...shuffle(BIG).slice(0, 2), ...shuffle(SMALL).slice(0, 2)]));
  S.want = t.slots.map((s, k) => k === S.given ? props.find(p => p.pin).id : null);
  t.slots.forEach((s, k) => { if (k !== S.given) { const o = open(s), other = o.filter(i => !S.want.includes(i) || i === 'eye'); S.want[k] = data.rounds === 0 ? ['cone', 'cat'][k] : rnd(other.length ? other : o); } });
  must = S.want.filter((w, k) => k !== S.given); const bad = shuffle(IDS.filter(i => !S.banned.has(i) && !t.slots.some(s => s.ids.includes(i))));
  const ids = shuffle([...must, ...bad.slice(0, Math.max(1, n - must.length) * (n > 2))]); if (S.regen) ids.push([...S.banned][0]); shelf(ids);
}

/* ---------- where things go ---------- */
function plan() { // ideal photo for what is placed so far, scaled to the free part of the screen
  const t = S.target, ids = t.slots.map((s, k) => S.placed[k]?.id ?? S.want[k]), L = layout(t, ids, info), b = bounds(L), sky = t.rels[0][1] === 'sky';
  const w = b[2] - b[0], h = b[3] - b[1], [fw, fh] = Math.abs(Math.sin(S.tilt)) > .3 ? [Math.hypot(w, h), Math.hypot(w, h)] : [w, h], f = Math.min(1.75, W / H * 1.62 / fw, .86 / fh), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
  S.plan = L.map(q => { const [x, y] = fromAI((q.x - cx) * f, sky ? .36 : (q.y - cy) * f), r = q.r * (sky ? 1.1 : f); const g = r / q.r; return { id: q.id, x, y: y - (sky ? 0 : .03), r, hw: q.hw * g, hh: q.hh * g, rot: q.rot + S.tilt, d: q.size / (K * r) }; });
  S.placed.forEach((p, k) => { if (p) p.to = S.plan[k]; }); spots();
}
function spots() {
  document.querySelectorAll('.spot').forEach(e => { if (S.busy || !S.target || S.target === 'HIDE' || S.placed[e.dataset.k]) e.remove(); }); if (S.busy || !S.target || S.target === 'HIDE') return;
  S.plan.forEach((q, k) => { if (S.placed[k]) return; let e = document.querySelector(`.spot[data-k="${k}"]`); if (!e) { e = document.createElement('div'); e.className = 'spot'; e.dataset.k = k; e.innerHTML = data.rounds === 0 ? `<img src="${thumbs[q.id]}" alt="">` : '<b>?</b>'; $('fx').append(e); } const [x, y] = toScreen(q.x, q.y), r = q.r * H / 2, w = Math.max(28, q.hw * H / 2 + 7), h = Math.max(28, q.hh * H / 2 + 7); e.style.cssText = `left:${x - w}px;top:${y - h}px;width:${2 * w}px;height:${2 * h}px;rotate:${-q.rot}rad;z-index:${100 - Math.round(r / 4)}`; if (data.rounds) e.firstChild.style.rotate = q.rot + 'rad'; e.classList.toggle('top', S.plan.some((o, j) => j !== k && !S.placed[j] && Math.hypot(o.x - q.x, o.y - q.y) < q.r * .45 && (o.r < q.r || o.r === q.r && j < k))); });
}
const free = () => S.target.slots.map((s, k) => k).filter(k => !S.placed[k]);
function slotFor(id, x, y) { return free().filter(k => S.target.slots[k].ids.includes(id)).sort((a, b) => Math.hypot(S.plan[a].x - x, S.plan[a].y - y) - Math.hypot(S.plan[b].x - x, S.plan[b].y - y))[0]; }
function put(p, th) { // a prop was let go on the stage
  S.idle = 0; if (S.busy) return toss(p);
  if (S.target === 'HIDE') { if (!BIG.includes(p.id)) return nope(p, th, `The ${nice(p.id)} is too small to hide it.`); th.classList.add('used'); const w = S.walk; S.still = true; p.to = { x: w.x, y: w.y - .02, d: p.info.size / (K * .42), rot: 0 }; S.placed = [p]; return finish(); }
  if (S.banned.has(p.id)) return nope(p, th, `No ${nice(p.id)} this time!`, true);
  const k = slotFor(p.id, p.x, p.y); if (k == null) return nope(p, th, `${a_(nice(p.id))[0].toUpperCase() + a_(nice(p.id)).slice(1)}? Nope.`);
  th.classList.add('used'); S.placed[k] = p; p.slot = k; p.sv = 8; sfx.squeak(p.info.pitch); buzz(15); plan(); const q = S.plan[k]; burst(...toScreen(q.x, q.y), 9);
  if (!free().length) return finish(); guide();
}
function nope(p, th, why, soft) { toss(p); th.classList.remove('used'); th.classList.add('no'); if (soft) { coach(why); return sfx.bad(); } th.disabled = true; S.miss++; S.lives--; hud(true); sfx.bad(); buzz(60); face('mad'); setTimeout(() => !S.busy && face(''), 1100); toast(why, rnd(WRONG), true); if (S.lives <= 0) { S.busy = true; spots(); setTimeout(lose, 1300); } }
function guide() { // one sentence that says what to do now
  const n = S.target === 'HIDE' ? 1 : free().length;
  if (S.target === 'HIDE') coach(`Drop something BIG on the ${nice(S.walk.id)}!`);
  else if (data.rounds === 0) coach(`Drag the ${S.placed.some(Boolean) ? short(S.want[free()[0]]) : 'cat'} into its place`);
  else if (S.placed.some(p => p && !p.pin)) coach(n === 1 ? 'One more!' : `${n} more!`);
  else coach(S.given != null && !S.regen ? `It imagined one thing. Add ${n === 1 ? 'the other' : n + ' more'}.` : S.regen ? `Again, but no ${nice([...S.banned][0])}!` : n === 1 ? `Which one looks like the ${S.target.name.toLowerCase()}?` : `Which ${n} make ${a_(S.target.name.toLowerCase())}?`);
}

/* ---------- rounds ---------- */
function newRound() {
  clearStage(); Object.assign(S, { regen: false, given: null, tilt: 0, walk: null, still: false, placed: [], miss: 0, plan: [] }); S.banned.clear(); const learn = S.ai === 0; let pool = RECIPES.filter(r => !S.used.includes(r.name) && (S.ai > 1 || !TOUGH.has(r)) && !(learn ? 0 : FIRST.includes(r.name) && Math.random() < .8)); if (!pool.length) { S.used = []; pool = RECIPES; } const fresh = pool.filter(r => !data.found[r.name]);
  S.target = learn ? RECIPES.find(r => r.name === FIRST[S.round]) : rnd(fresh.length && Math.random() < .85 ? fresh : pool);
  if (!learn && (S.round === ROUNDS - 1 || Math.random() < MIX * (S.ai > 1))) { const m = MASH.filter(r => !S.used.includes(r.name)), n = m.filter(r => !data.found[r.name]); S.target = rnd(n.length ? n : m); } // the last request is always a mash-up
  if (!learn && S.round > 0 && S.round < ROUNDS - 1 && !has('imagine') && !S.hid && Math.random() < HIDE) { S.target = 'HIDE'; S.hid = true; S.walk = add(rnd(WALKERS), 0, 0, { pin: 'walk', d: 8 }); }
  else {
    S.used.push(S.target.name); if (has('tilt')) S.tilt = rnd([Math.PI, Math.PI / 4, -Math.PI / 4]);
    if (has('imagine') && S.target.slots.length > 1) { const r = S.target.rels[0], k = r[2]; S.given = k; S.placed[k] = add(rnd(S.target.slots[k].ids), 0, 0, { pin: 'ghost' }); }
  }
  if (window.OP?.forced) { clearStage(); S.target = OP.forced; S.given = null; S.placed = []; S.tilt = 0; S.walk = null; OP.forced = null; revTo = reveal = 0; }
  begin();
}
function begin() { S.busy = false; deal(handSize(data.rounds)); if (S.target !== 'HIDE') plan(); if (S.given != null) Object.assign(S.placed[S.given], { x: S.placed[S.given].to.x, y: S.placed[S.given].to.y, d: S.placed[S.given].to.d, rot: S.placed[S.given].to.rot }); face(''); ask(); guide(); hud(); S.idle = 0; S.popT = 4; S.moveT = 4; }
function ask() { const h = S.target === 'HIDE'; bubble(h ? 'I want' : S.regen ? 'Again! Show me' : S.tilt ? 'Head is crooked! Show' : 'Show me', h ? 'NO ANIMALS' : S.target.name, h ? ICON['NO ANIMALS'] : ICON[S.target.name]); S.forget = has('forget') ? 5 : 0; }
async function finish() { // everything is in place: scan, photo, reveal
  S.busy = true; spots(); coach('It is looking...'); show('hand', false); await wait(480); const b = document.createElement('div'); b.id = 'beam'; $('fx').append(b); sfx.lock(); await wait(680); b.remove();
  const hide = S.target === 'HIDE', P = (hide ? [S.walk, S.placed[0]] : S.placed).map(seen), rec = hide ? { name: 'NO ANIMALS', line: 'Perfect. I see no animals at all.' } : S.target; S.goal = { rec, s: 1, parts: P }; boxes(S.goal); sfx.find(); await wait(620);
  boxes(null); const [world, move] = dream(rec), A = ai(), b4 = bounds(P), [cx, cy] = fromAI((b4[0] + b4[2]) / 2, (b4[1] + b4[3]) / 2); // it believes you, so its whole world changes
  document.body.classList.add('away', 'dreaming'); toast(rec.name + '!', 'It believes you!'); theme(WORLDS[world]); weather(WORLDS[world].fx); S.dream = { move, t: 0, cx, cy, set: new Set(P.map(q => q.p)) }; move === 'launch' ? sfx.launch() : sfx.dream(world); buzz(20);
  await wait(650); const fresh = !hide && !data.found[rec.name], img = photo(P, 220); S.dream.go = true; await wait(2100); S.dream = null; theme(A); document.body.classList.remove('dreaming'); sfx.shutter(); buzz(30); $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on'); if (!hide) data.found[rec.name] = img;
  const stars = Math.max(1, 3 - S.miss); data.stars += stars; data.rounds++; store(); face('happy'); sfx.win(); result(img, stars, fresh);
}
let reveal = 0, revTo = 0; const rev = { pos: new V(), at: new V(), grow: 1 };
function result(img, stars, fresh) {
  const m = S.goal, P = m.parts.map(q => q.p), b = new THREE.Box3(); $('pops').innerHTML = ''; document.body.classList.add('away'); P.forEach(p => { p.show = true; b.expandByPoint(new V(p.x * K * p.d, p.y * K * p.d, -p.d)); }); // fly out to the side and show the trick
  const span = b.getSize(new V()), half = Math.max(1.5, span.z * .42 + span.x * .25 + .9, span.y * .5 + .9); b.getCenter(rev.at); rev.at.y -= half * .12;
  rev.pos.copy(rev.at).addScaledVector(new V(-.78, .4, .48).normalize(), half / Math.min(K * cam.aspect, K * .34)); rev.grow = clamp(half / 2.6, 1, 2.2); revTo = 1;
  const what = S.target === 'HIDE' ? `The ${nice(S.walk.id)} was behind the ${nice(P[1].id)}!` : `It was just ${listing(P.map(p => p.id))}!`;
  setTimeout(() => {
    modal(`<div id="res"><div style="width:100%"><div class="cap">The robot saw</div><div class="pol"><img alt="" src="${img}"><b>${m.rec.name}</b></div></div><div class="foot"><div class="stars">${[0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < stars ? 'on' : ''}" style="animation-delay:${i * .16}s">${STAR}</svg>`).join('')}</div><h2>${what}</h2><p>"${m.rec.line}"</p>${fresh ? '<span class="newtag">New photo in your album</span>' : ''}<button class="big" id="go">Next</button></div></div>`);
    $('go').onclick = () => { sfx.tap(); modal(); revTo = 0; document.body.classList.remove('away'); props.forEach(p => p.show = false); after(); };
  }, 700);
}
const listing = ids => { const c = {}; ids.forEach(i => c[i] = (c[i] || 0) + 1); const a = Object.entries(c).map(([i, n]) => n > 1 ? `${n} ${nice(i)}s` : `${/^[aeiou]/.test(nice(i)) ? 'an' : 'a'} ${nice(i)}`); return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a.at(-1) : a[0]; };
function after() {
  const t = S.target;
  if (t !== 'HIDE' && !S.regen && S.ai > 0 && Math.random() < REGEN) { // same request, but one thing is not allowed any more
    const k = shuffle(t.slots.map((s, k) => k)).find(k => k !== S.given && t.slots.every((s, j) => j === S.given || s.ids.filter(i => i !== S.placed[k].id).length > 0));
    if (k != null) { const id = S.placed[k].id, keep = S.given != null ? S.placed[S.given] : null; S.banned.add(id); S.regen = true; S.miss = 0; props.filter(p => p !== keep).forEach(toss); S.placed = []; if (keep) S.placed[S.given] = keep; toast('REGENERATE!', `Now without the ${nice(id)}`); sfx.crash(); return begin(); }
  }
  S.round++; hud(); if (S.round >= ROUNDS) return beaten(); newRound();
}

/* ---------- screens ---------- */
function startRun() { boxes(null); Object.assign(S, { mode: 'run', ai: data.lvl, used: [] }); show('menu', false); clearStage(); data.rounds === 0 ? story(0) : intro(); }
function story(i) {
  const A = AIS[0], pic = [`<div class="af">${A.face('mad')}</div>`, `<div class="af" style="width:150px">${A.face('happy')}</div><div class="sayit">Show me a wizard!<em>🧙</em></div>`, `<img src="${thumbs.cat}" alt="cat"><b>+</b><img src="${thumbs.cone}" alt="traffic cone"><b>=</b><em>🧙</em>`][i], txt = ['Robots took over the world.', 'Now they give YOU the orders.', 'But they have bad eyes. Trick them!'][i];
  S.busy = true; show('hud', false); modal(`<div id="story" style="--bg:${['#3a3550', '#e8503a', '#3d5afe'][i]}"><div class="pic">${pic}</div><h2>${txt}</h2><button class="big" id="go">${i < 2 ? 'Next' : "Let's go!"}</button></div>`); $('go').onclick = () => { sfx.tap(); i < 2 ? story(i + 1) : enter(); };
}
function setTricks() { const A = ai(), lap = Math.floor(S.ai / AIS.length), keys = Object.keys(TRICKS).filter(k => k !== A.trick && !(A.trick === 'grey' && k === 'dark') && !(A.trick === 'dark' && k === 'grey')); S.extra = lap ? keys[(S.ai * 5 + lap) % keys.length] : null; S.tricks = new Set([A.trick, S.extra].filter(Boolean)); looks(); }
const looks = () => { const on = S.mode === 'run'; document.body.classList.toggle('grey', on && has('grey')); document.body.classList.toggle('dark', on && has('dark')); };
function intro() { const A = ai(); setTricks(); S.busy = true; theme(A); clearStage(); show('hud', false); show('menu', false); modal(`<div id="intro"><div class="af">${A.face('happy')}</div><h2>${A.name}</h2><p>${A.quirk}</p>${S.extra ? `<p class="also">${TRICKS[S.extra]}</p>` : ''}<button class="big" id="go">Trick it!</button></div>`); $('go').onclick = () => { sfx.tap(); enter(); }; }
function enter() { const A = ai(); setTricks(); S.hid = false; S.round = 0; S.lives = LIVES; theme(A); modal(); show('hud', true); music(true, A.root, 108 + S.ai * 4); newRound(); }
function startFree() { boxes(null); S.tricks = new Set(); Object.assign(S, { mode: 'free', busy: false, target: null, tilt: 0, given: null, placed: [], ai: 0 }); S.banned.clear(); theme(AIS[1]); clearStage(); show('menu', false); show('hud', true); face('happy'); bubble('Build anything!', `${RECIPES.filter(r => data.found[r.name]).length} of ${RECIPES.length} found`, '📷'); coach('Drag things up and mix them!'); shelf(IDS); music(true, 104, 100); hud(); looks(); }
function toMenu() { Object.assign(S, { mode: 'menu', busy: true, tilt: 0, target: null, placed: [], dream: null }); looks(); spots(); modal(); music(false); show('hand', false); show('hud', false); show('menu', true); document.body.classList.remove('away', 'dreaming'); reveal = revTo = 0; theme(AIS[data.lvl % AIS.length]); clearStage(); demoT = 0; $('pops').innerHTML = ''; const n = data.lvl % AIS.length; $('map').innerHTML = data.lvl ? AIS.map((a, i) => `<i class="${i < n ? 'done' : i === n ? 'now' : ''}">${a.face(i < n ? 'mad' : '')}</i>`).join('') : ''; show('more', data.rounds > 2); $('play').textContent = data.lvl ? `Play: ${AIS[n].name}` : 'Play'; }
function beaten() {
  const A = ai(), all = S.ai % AIS.length === AIS.length - 1; S.busy = true; clearStage(); sfx.crash(); music(false); data.lvl = S.ai + 1; store(); $('pops').innerHTML = '';
  modal(`<div class="panel"><div style="width:150px;margin:auto;transform:rotate(14deg)">${A.face('mad')}</div><h2>You beat ${A.name}!</h2><p>${all ? 'You tricked every robot! They come back with new tricks.' : `${AIS.length - 1 - S.ai % AIS.length} more robots to trick.`}</p><p><b>${data.stars} stars</b></p><button class="big" id="go">Next robot</button><button class="alt" id="mn">Menu</button></div>`, true); burst(W / 2, H * .35, 50); S.ai++; $('go').onclick = intro; $('mn').onclick = toMenu;
}
function lose() { S.busy = true; music(false); $('pops').innerHTML = ''; modal(`<div class="panel"><div style="width:130px;margin:auto">${ai().face('happy')}</div><h2>It caught you!</h2><p>${ai().name} wins this time.</p><button class="big" id="go">Try again</button><button class="alt" id="mn">Menu</button></div>`, true); $('go').onclick = () => { S.used = []; clearStage(); enter(); }; $('mn').onclick = toMenu; }
const TOTAL = RECIPES.length + MASH.length, found = () => Object.keys(data.found).length;
function album(back) {
  modal(`<div id="alb"><header><div><h2>Album</h2><p>${found()} of ${TOTAL} tricks found</p></div><button class="rnd" id="x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header><div id="grid">${[...RECIPES.filter(r => data.found[r.name]), ...MASH.filter(r => data.found[r.name]), ...RECIPES.filter(r => !data.found[r.name])].map((r, i) => data.found[r.name] ? `<div class="pol" style="--r:${(i * 37 % 7) - 3}deg"><img alt="" src="${data.found[r.name]}"><b>${r.name}</b></div>` : `<div class="no"><b>?</b>${r.hint}</div>`).join('')}</div></div>`); $('x').onclick = () => { sfx.tap(); modal(); back(); };
}
function pausePanel() { const was = S.busy; S.busy = true; show('hand', false); modal(`<div class="panel"><h2>Paused</h2><button class="big" id="go">Keep playing</button><button class="alt" id="sn">Sound: ${sound.on ? 'on' : 'off'}</button><button class="alt" id="mn">Menu</button></div>`, true); $('go').onclick = () => { modal(); S.busy = was; }; $('sn').onclick = e => { sound.on = !sound.on; e.target.textContent = `Sound: ${sound.on ? 'on' : 'off'}`; }; $('mn').onclick = toMenu; }
function popup() { const box = $('pops'); if (box.children.length > 1) return; const [t, b] = rnd(POPS), e = document.createElement('div'); e.className = 'pw'; e.innerHTML = `<b>${t}</b><button>${b}</button>`; e.style.left = Math.random() * Math.max(10, Math.min(W, 620) - 250) + 8 + 'px'; e.style.top = H * (.27 + Math.random() * .28) + 'px'; e.querySelector('button').onclick = () => { e.remove(); sfx.tap(); }; box.append(e); sfx.pick(700); }

/* ---------- free play: the AI guesses on its own ---------- */
let hold = null, holdT = 0;
function analyse(dt) {
  const top = recognise(props.filter(p => p.pop > .5).map(seen)).find(m => m.ok); boxes(top); if (!top) return hold = null;
  if (hold !== top.rec) { hold = top.rec; holdT = 0; } else if ((holdT += dt) > .5 && !data.found[top.rec.name]) { data.found[top.rec.name] = photo(top.parts, 220); store(); sfx.find(); burst(...toScreen(...fromAI(top.parts[0].x, top.parts[0].y))); toast(top.rec.name, 'New photo in your album'); bubble('Build anything!', `${RECIPES.filter(r => data.found[r.name]).length} of ${RECIPES.length} found`, '📷'); }
}
const pc = s => Math.min(99, Math.round(45 + 54 * s));
const bounds = a => { const b = [9, 9, -9, -9]; for (const q of a) { const [x, y] = ext(q); b[0] = Math.min(b[0], q.x - x); b[1] = Math.min(b[1], q.y - y); b[2] = Math.max(b[2], q.x + x); b[3] = Math.max(b[3], q.y + y); } return b; };
const nodes = new Map();
function boxes(top) {
  const want = new Map(), use = new Set();
  const put = (k, parts, label, cls) => want.set(k, [bounds(parts), label, cls]);
  const main = top; if (main && reveal < .01) { main.parts.forEach(q => use.add(q.p)); put('main', main.parts, `${main.rec.name} ${pc(main.s)}%`, S.mode === 'run' ? 'goal' : 'hit'); }
  for (const [k, e] of nodes) if (!want.has(k)) { e.remove(); nodes.delete(k); }
  for (const [k, [b, label, cls]] of want) { let e = nodes.get(k); if (!e) { e = document.createElement('div'); e.append(document.createElement('span')); $('boxes').append(e); nodes.set(k, e); } const [x, y] = toScreen(...fromAI((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)), w = (b[2] - b[0]) * H / 2 + 14, h = (b[3] - b[1]) * H / 2 + 14; e.className = 'bx ' + cls; e.style.width = w + 'px'; e.style.height = h + 'px'; e.style.transform = `translate(${x - w / 2}px,${y - h / 2}px) rotate(${-S.tilt}rad)`; if (e.firstChild.textContent !== label) e.firstChild.textContent = label; }
}
function photo(parts, px = 220) { // square picture around the subject, straight from the canvas
  const ring = bot.visible; bot.visible = false; cam.position.set(0, 0, 0); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld(); R.render(scene, cam); bot.visible = ring;
  let cx = 0, cy = .05, s = .9; if (parts?.length) { const b = bounds(parts);[cx, cy] = fromAI((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); s = Math.max(.45, 1.22 * Math.max(b[2] - b[0], b[3] - b[1])); }
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), q = $('c').width / W, [x0, y] = toScreen(cx, cy), z = Math.min(W, s * H / 2), x = clamp(x0, z / 2, W - z / 2); g.fillStyle = themeTo.sky; g.fillRect(0, 0, px, px); g.translate(px / 2, px / 2); g.rotate(S.tilt); const f = px / z; g.drawImage($('c'), -x * f, -y * f, $('c').width / q * f, $('c').height / q * f); return c.toDataURL('image/jpeg', .78);
}
/* ---------- touch ---------- */
let drag = null; const pts = new Map();
function select(p) { sel = S.mode === 'free' ? p : null; $('ring').hidden = !sel; }
const dockTop = () => $('dock').getBoundingClientRect().top;
function place(p, x, y) { p.lean = clamp((x - p.x) * 9, -.5, .5); p.x = clamp(x, -W / H, W / H); p.y = Math.max(y, (FLOOR + .25) / (K * p.d)); }
function hitProp(sx, sy) { const [x, y] = toPhoto(sx, sy); return props.map(p => { const c = Math.cos(p.rot), s = Math.sin(p.rot), q = 1 / (K * p.d), dx = x - p.x, dy = y - p.y, pad = 14 / (H / 2); return [((dx * c + dy * s) / (p.info.hw * q + pad)) ** 2 + ((-dx * s + dy * c) / (p.info.hh * q + pad)) ** 2, p]; }).filter(a => a[0] < 1).sort((a, b) => a[1].d - b[1].d)[0]?.[1]; }
const poke = p => { p.sv = 9; sfx.squeak(p.info.pitch); };
function scaleTo(p, f, a) { p.d = clamp(drag.d0 / f, NEAR, FAR); const r = drag.r0 + a, n = Math.round(r / (Math.PI / 2)) * Math.PI / 2; p.rot = Math.abs(r - n) < .13 ? n : r; place(p, p.x, p.y); }
const two = () => { const [a, b] = [...pts.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]), Math.atan2(a[1] - b[1], b[0] - a[0])]; };
$('c').addEventListener('pointerdown', e => {
  wake(); if (S.busy) return; pts.set(e.pointerId, [e.clientX, e.clientY]); const p = hitProp(e.clientX, e.clientY); if (S.mode === 'run') { if (p) poke(p); return; }
  if (pts.size === 2 && sel) { const [l, a] = two(); drag = { how: 'two', p: sel, l, a, d0: sel.d, r0: sel.rot }; return; }
  if (!p) return select(null); const [x, y] = toPhoto(e.clientX, e.clientY); select(p); p.sv = -3; drag = { how: 'move', p, dx: p.x - x, dy: p.y - y, id: e.pointerId, sx: e.clientX, sy: e.clientY };
});
$('shelf').addEventListener('pointerdown', e => { wake(); const th = e.target.closest('.th'); if (!th || th.disabled || S.busy || drag) return; drag = { how: 'shelf', id: e.pointerId, th, sx: e.clientX, sy: e.clientY }; });
$('shelf').addEventListener('wheel', e => $('shelf').scrollLeft += e.deltaY + e.deltaX, { passive: true });
function tap(th) { // a tap works like a drag
  const id = th.dataset.id, b = th.getBoundingClientRect(), [x, y] = toPhoto(b.left + b.width / 2, b.top), p = add(id, S.mode === 'free' ? (Math.random() - .5) * .35 : x, S.mode === 'free' ? Math.random() * .2 : y); sfx.pick(p.info.pitch); if (S.mode === 'run') put(p, th); else select(p);
}
$('shelf').addEventListener('click', e => { const th = e.target.closest('.th'); if (th && e.detail === 0 && !S.busy && !th.disabled) tap(th); }); // keyboard
$('grip').addEventListener('pointerdown', e => { e.stopPropagation(); if (!sel || S.busy) return; $('grip').setPointerCapture(e.pointerId); const [x, y] = toScreen(sel.x, sel.y), dx = e.clientX - x, dy = y - e.clientY; drag = { how: 'grip', id: e.pointerId, p: sel, l: Math.hypot(dx, dy), a: Math.atan2(dy, dx), d0: sel.d, r0: sel.rot, x, y }; });
addEventListener('pointermove', e => {
  eyes(e.clientX, e.clientY); if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]); if (!drag) return;
  if (drag.how === 'shelf' && e.pointerId === drag.id && (S.mode === 'run' ? Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8 : drag.sy - e.clientY > 14)) { const th = drag.th, [x, y] = toPhoto(e.clientX, e.clientY - 34), p = add(th.dataset.id, x, y, S.mode === 'run' ? { d: info(th.dataset.id).size / (K * .17) } : {}); if (S.mode === 'run') th.classList.add('used'); sfx.pick(p.info.pitch); select(p); drag = { how: 'move', p, th, dx: 0, dy: 68 / H, id: e.pointerId, moved: true }; }
  if (drag.how === 'move' && e.pointerId === drag.id) { const [x, y] = toPhoto(e.clientX, e.clientY); if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true; if (drag.moved) place(drag.p, x + drag.dx, y + drag.dy); document.querySelectorAll('.spot').forEach(s => { const q = S.plan[s.dataset.k]; s.classList.toggle('over', Math.hypot(q.x - drag.p.x, q.y - drag.p.y) < Math.max(.14, q.r)); }); }
  if (drag.how === 'grip' && e.pointerId === drag.id) { const dx = e.clientX - drag.x, dy = drag.y - e.clientY; scaleTo(drag.p, Math.max(.1, Math.hypot(dx, dy) / drag.l), Math.atan2(dy, dx) - drag.a); }
  if (drag.how === 'two' && pts.size === 2) { const [l, a] = two(); scaleTo(drag.p, l / drag.l, a - drag.a); }
});
function up(e) {
  pts.delete(e.pointerId); const d = drag; if (!d || d.id != null && d.id !== e.pointerId) return; drag = null; document.querySelectorAll('.spot.over').forEach(s => s.classList.remove('over'));
  if (d.how === 'shelf') { if (e.type === 'pointerup') tap(d.th); return; } if (d.how !== 'move') return;
  if (S.mode === 'run') { if (e.type !== 'pointerup' || e.clientY > dockTop() + 12 || S.busy) { toss(d.p); d.th.classList.remove('used'); return; } return put(d.p, d.th); }
  if (!d.moved) return poke(d.p); d.p.sv = 5; sfx.drop(); if (e.type === 'pointerup' && e.clientY > dockTop() + 8) toss(d.p);
}
addEventListener('pointerup', up); addEventListener('pointercancel', up);
function eyes(x, y) { document.querySelectorAll('#face .pu').forEach(g => { const b = $('face').getBoundingClientRect(), a = Math.atan2(y - b.top - 38, x - b.left - 38) + S.tilt; g.setAttribute('transform', `translate(${Math.cos(a) * 5} ${Math.sin(a) * 5})`); }); }
$('play').onclick = () => { wake(); sfx.tap(); startRun(); }; $('free').onclick = () => { wake(); sfx.tap(); startFree(); }; $('book').onclick = () => { show('menu', false); album(() => show('menu', true)); }; $('pause').onclick = () => { if (!S.busy || S.mode === 'free') pausePanel(); };
$('face').onclick = () => { sfx.squeak(260); if (!S.busy && S.mode === 'run') { ask(); guide(); } };
addEventListener('resize', () => { if (S.mode === 'run' && !S.busy && S.target !== 'HIDE') plan(); });

// The Android back button. Returns false when the app itself should close.
window.onBack = () => {
  const b = ['x', 'mn'].map($).find(Boolean); if (b) { b.click(); return true; } if (S.mode === 'menu') return false; if ($('go')) { if (['story', 'intro'].some($)) toMenu(); return true; } if (!S.busy || S.mode === 'free') pausePanel(); return true;
};
document.addEventListener('visibilitychange', () => { sleep(document.hidden); last = performance.now(); if (document.hidden && S.mode !== 'menu' && !S.busy) pausePanel(); });

/* ---------- main loop ---------- */
let last = performance.now(), slow = .016, slowT = 0, tick = 0, demoT = 0, demoN = 0; const at = new V(), zero = new V(), home = new V(0, 0, -8), tmp = new THREE.Color();
const DEMO = ['WIZARD', 'HUMAN FACE', 'KING', 'ICE CREAM', 'SURFER', 'CYCLOPS', 'FLYING HOUSE', 'WITCH'], PICK = { WIZARD: ['cone', 'cat'], 'HUMAN FACE': ['eye', 'eye', 'banana'], KING: ['cat', 'toilet'], 'ICE CREAM': ['donut', 'cone'], SURFER: ['sheep', 'baguette'], CYCLOPS: ['eye', 'donut'], WITCH: ['cat', 'broom'] };
function demo() { const name = DEMO[demoN++ % DEMO.length], r = RECIPES.find(r => r.name === name); clearStage(); const ids = PICK[r.name]?.every((id, i) => r.slots[i].ids.includes(id)) ? PICK[r.name] : r.slots.map(s => s.ids[0]); layout(r, ids, info).forEach(q => add(q.id, q.x, q.y * 1 + .02, { rot: q.rot, d: info(q.id).size / (K * q.r), demo: 1 })); S.demo = r; sfx.pick(300); }
function pose(p, now, dt) {
  p.pop = Math.min(1, p.pop + dt * 5); p.sv += (-p.sq * 190 - p.sv * 11) * dt; p.sq += p.sv * dt; p.lean *= 1 - Math.min(1, dt * 9); const t = now / 1000 + p.ph, k = K * p.d;
  p.obj.position.set(p.x * k, p.y * k, -p.d); if (S.dream?.set.has(p)) { const D = S.dream, [dx, dy, r = 0, m = 1] = D.go ? MOVES[D.move](D.t) : [0, 0], c = Math.cos(r), s = Math.sin(r), x = (p.x - D.cx) * m, y = (p.y - D.cy) * m, [ux, uy] = fromAI(dx, dy); p.obj.position.set((D.cx + x * c - y * s + ux) * k, (D.cy + x * s + y * c + uy) * k, -p.d); p.dr = r; p.ds = m; } else { p.dr = 0; p.ds = 1; }
  const o = p.pop, s = o < 1 ? 1 + 2.2 * (o - 1) ** 3 + 1.2 * (o - 1) ** 2 : 1; const z = s * p.ds * (p.show ? 1 + ((rev.grow || 1) - 1) * reveal : 1); p.obj.scale.set(z * (1 + p.sq * .5), z * (1 - p.sq * .5), z); p.obj.rotation.set(.06 * Math.sin(t * 1.3), .16 * Math.sin(t * .9) + p.lean, p.rot + p.dr - p.lean * .35 + (p.pin === 'walk' ? Math.sin(t * 9) * .07 : 0));
  const blink = (t * 1000) % 3700 < 130; p.obj.userData.eyes.forEach(e => { e.userData.pupil.visible = !blink || p.id === 'eye'; e.userData.pupil.rotation.set(Math.sin(t * .8) * .35, Math.sin(t * .55) * .5, 0); }); if (p.obj.userData.flame) p.obj.userData.flame.scale.set(1 + .08 * Math.sin(t * 13), 1 + .14 * Math.sin(t * 17), 1);
  p.stick.visible = reveal > .02 && !p.pin; if (p.stick.visible) { const h = p.obj.position.y - FLOOR; p.stick.position.set(p.obj.position.x, FLOOR + h / 2, p.obj.position.z); p.stick.scale.set(1, Math.max(.01, h), 1); }
}
function helper(now) { // shows the first drag, later nudges the right thing
  const first = S.mode === 'run' && !S.busy && data.rounds === 0 && S.target && !(drag && drag.how === 'move'); show('hand', first); if (!first) return;
  const k = S.placed[1] ? 0 : 1, th = document.querySelector(`.th[data-id="${S.want[k]}"]:not(.used)`); if (!th) return show('hand', false); const b = th.getBoundingClientRect(), [x1, y1] = toScreen(S.plan[k].x, S.plan[k].y), t = clamp(((now / 1000) % 1.9 - .3) / 1, 0, 1), e = t * t * (3 - 2 * t), x0 = b.left + b.width / 2, y0 = b.top + b.height / 2; $('hand').style.transform = `translate(${x0 + (x1 - x0) * e - 20}px,${y0 + (y1 - y0) * e - 4}px)`;
}
function swap() { // two things on the shelf trade places
  const a = shuffle([...document.querySelectorAll('.th:not(.used)')]).slice(0, 2); if (a.length < 2) return; const all = [...$('shelf').children], x = all.map(e => e.offsetLeft), [p, q] = a, mark = document.createComment(''); p.replaceWith(mark); q.replaceWith(p); mark.replaceWith(q);
  for (const e of a) { const d = x[all.indexOf(e)] - e.offsetLeft; e.classList.remove('new'); e.animate([{ transform: `translateX(${d}px)` }, { transform: `translate(${d / 2}px,-26px) rotate(8deg)` }, { transform: 'none' }], { duration: 420, easing: 'ease-in-out' }); } sfx.pick(420);
}
function nudge() { const ok = [...document.querySelectorAll('.th:not(.used):not(.ban):not(:disabled)')].find(t => S.target === 'HIDE' ? BIG.includes(t.dataset.id) : slotFor(t.dataset.id, 0, 0) != null); if (!ok) return; ok.classList.remove('new', 'tipped'); void ok.offsetWidth; ok.classList.add('tipped'); sfx.pick(500); }
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (S.walk && !S.still) { const t = now / 1000; S.walk.x = Math.sin(t * .6) * Math.min(.34, W / H * .5); S.walk.y = Math.abs(Math.sin(t * 5)) * .02; }
  const ease = 1 - Math.exp(-dt * 11); props.forEach(p => { if (p.to) for (const k of ['x', 'y', 'd', 'rot']) p[k] += (p.to[k] - p[k]) * ease; pose(p, now, dt); });
  falling = falling.filter(p => { p.gone += dt; p.y += (1.1 - p.gone * 5) * dt; p.x += p.vx * dt; p.rot += p.vx * 6 * dt; pose(p, now, dt); if (p.gone > .9) { drop(p); return false; } return true; });
  if (S.mode === 'menu') { demoT -= dt; if (demoT <= 0) { demoT = 2.6; demo(); } }
  if (S.mode === 'run' && !S.busy) {
    if (!drag) S.idle += dt; if (S.idle > 7 && data.rounds) { S.idle = 1; nudge(); }
    if (S.forget && (S.forget -= dt) <= 0) { S.forget = 0; bubble('Uh...', 'What did I ask?', '❓'); coach('It forgot! Tap its face to ask again.'); }
    if (has('popups') && (S.popT -= dt) <= 0) { S.popT = 6 + Math.random() * 4; popup(); }
    if (has('shuffle') && !drag && (S.moveT -= dt) <= 0) { S.moveT = 4; swap(); }
  }
  if (S.dream?.go) S.dream.t += dt; drift(now, dt); slow = slow * .97 + dt * .03; if ((slowT += dt) > 2.5) { slowT = 0; if (slow > .025 && dpr > .9) { dpr = Math.max(.9, dpr * .8); R.setPixelRatio(dpr); size(); } } // keep weak phones smooth
  helper(now);
  if ((tick += dt) > .1) { if (S.mode === 'menu') { const m = S.demo && recognise(props.filter(p => p.pop > .6).map(seen)).find(m => m.rec === S.demo); boxes(m?.ok && !$('menu').hidden ? m : null); } else if (S.mode === 'free' && !S.busy) analyse(tick); tick = 0; }
  if (sel) { const [x, y] = toScreen(sel.x, sel.y), r = Math.max(52, appR(sel) * H / 2 * 1.16), e = $('ring'); e.style.width = e.style.height = 2 * r + 'px'; e.style.transform = `translate(${x - r}px,${y - r}px) rotate(${-sel.rot}rad)`; }
  reveal += (revTo - reveal) * Math.min(1, dt * 4.5); if (Math.abs(revTo - reveal) < .003) reveal = revTo; const q = reveal * reveal * (3 - 2 * reveal);
  cam.position.lerpVectors(zero, rev.pos, q); at.lerpVectors(home, rev.at, q); cam.lookAt(at); bot.visible = reveal > .25;
  const e = 1 - Math.exp(-dt * 7); themeNow.sky.lerp(tmp.set(themeTo.sky), e); hillM[0].color.lerp(tmp.set(themeTo.hill[0]), e); hillM[1].color.lerp(tmp.set(themeTo.hill[1]), e); floorM.color.lerp(tmp.set(themeTo.floor), e); clouds.forEach((c, i) => c.position.x = c.userData.x + Math.sin(now / 9000 + i) * 1.5);
  R.render(scene, cam);
}

/* ---------- start: photograph every prop for the shelf ---------- */
async function boot() {
  const px = 168, c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), tc = new THREE.PerspectiveCamera(26, 1, .1, 30), ts = new THREE.Scene(); ts.environment = scene.environment; const l = new THREE.DirectionalLight('#fff4e0', 2.1); l.position.set(-3, 5, 6); ts.add(l, new THREE.HemisphereLight('#ffffff', '#b9a0b5', .55)); R.setPixelRatio(1); R.setSize(px, px, false); R.setClearAlpha(0);
  for (const [i, id] of IDS.entries()) { const o = makeProp(id), f = info(id); o.rotation.set(.12, -.25, id === 'baguette' || id === 'broom' ? -.5 : 0); tc.position.z = Math.max(f.hw, f.hh) * 5.7; ts.add(o); R.render(ts, tc); ts.remove(o); g.clearRect(0, 0, px, px); g.drawImage($('c'), 0, 0); thumbs[id] = c.toDataURL('image/png'); $('lb').style.width = (i + 1) / IDS.length * 100 + '%'; $('lt').textContent = `Building the ${nice(id)}`; if (i % 3 === 2) await new Promise(r => setTimeout(r)); }
  R.setPixelRatio(dpr); size(); $('load').remove(); window.OP = { S, data, get props() { return props; }, add, toss, startFree, slotFor, toMenu, BIG, RECIPES, MASH, newRound }; toMenu(); last = performance.now(); requestAnimationFrame(frame);
}
boot();
