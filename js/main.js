import * as E from './engine.js';
import { CARDS, TYPES, FX, COMBOS, PERKS, HUMANS, USERS } from './content.js';
import { stage } from './heads.js';
import { sfx, wake, sleep, music, sound } from './sound.js';

const $ = id => document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, fast ? ms * .35 : ms)), fmt = n => Math.round(n).toLocaleString('en-US');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, oneOf = a => a[Math.random() * a.length | 0];
let save = { total: 0, best: 0, wins: 0, human: 'base', sound: true, taught: 0, run: null, far: 0 }, g = null, sel = [], busy = false, fast = false, st = null;
try { Object.assign(save, JSON.parse(localStorage.outprompt2 || '{}')); } catch { }
const keep = () => { try { localStorage.outprompt2 = JSON.stringify(save); } catch { } };
try { st = stage($('stage')); } catch { st = { set() { }, punch() { }, crash() { }, look: [0, 0] }; } // still playable without WebGL
const unlocked = h => save.total >= h.need, user = () => USERS[g.foe.id];

// ---------- pieces ----------
const cardHTML = (c, cls = '', extra = '') => `<button class="c ${c.type} ${cls}" data-u="${c.u ?? ''}"><span>${c.text}</span>${c.fx ? `<small>${FX[c.fx](c.v, c.type === 'wild' ? 'card' : TYPES[c.type])}</small>` : ''}<u>${c.type === 'wild' ? 'Any type' : TYPES[c.type]}<b>${c.tok}</b></u>${extra}</button>`;
const show = id => { $('home').hidden = id !== 'home'; $('game').hidden = id !== 'game'; fit(); };
function fit() { const s = $('stage'); if (!$('game').hidden) { const t = $('table').getBoundingClientRect().top; s.style.height = Math.max(170, t + 4) + 'px'; } else s.style.height = '100%'; }
new ResizeObserver(fit).observe($('table')); addEventListener('resize', fit);
function paint(c) { document.documentElement.style.setProperty('--ground', c[0]); document.documentElement.style.setProperty('--shade', c[2]); }
function speak(t) { const s = $('say'); s.textContent = t; s.style.visibility = ''; clearTimeout(speak.t); if (innerHeight < 740) speak.t = setTimeout(() => s.style.visibility = 'hidden', 2200); if (!calm) s.animate([{ transform: 'scale(.7)', opacity: 0 }, { transform: 'scale(1.04)', opacity: 1, offset: .7 }, { transform: 'none' }], 220); st.talk = Math.min(1.6, .5 + t.length * .025); sfx.talk({ clip: 420, chad: 150, clod: 230, gem: 380, perp: 290, gronk: 110, sneak: 200, agi: 80 }[g.foe.id]); }
function mood(m, ms = 1100) { st.mood = m; clearTimeout(mood.t); mood.t = setTimeout(() => { if (st.mood === m) st.mood = 'idle'; }, ms); }
function shake() { if (calm) return; const a = $('game'); a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake'); }
const buzz = p => { try { navigator.vibrate?.(p); } catch { } };
function sheet(html, { dim = true, on = {} } = {}) { const s = $('sheet'), c = $('card'); s.hidden = false; s.className = dim ? 'dim' : ''; c.innerHTML = html; c.scrollTop = 0; if (!calm) c.animate([{ transform: 'translateY(60%)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,1.2,.4,1)' }); c.onclick = e => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) { sfx.tap(); on[b.dataset.do]?.(b.dataset.v); } }; }
const shut = () => { $('sheet').hidden = true; };

// ---------- home ----------
function home() {
  music(false); shut(); show('home'); const id = save.run ? USERS[E.foeOf(JSON.parse(save.run).n).id] && E.foeOf(JSON.parse(save.run).n).id : oneOf(['clod', 'chad', 'sneak', 'perp']); paint(USERS[id].c); st.set(id, USERS[id].c, 1); st.lift = .15;
  const h = HUMANS.find(x => x.id === save.human);
  $('who').innerHTML = save.total < 3 ? '' : HUMANS.map(x => unlocked(x) ? `<button data-h="${x.id}" class="${x.id === save.human ? 'on' : ''}">${x.name}</button>` : `<button class="lock" disabled>Crash ${x.need} AIs</button>`).join('') + `<p><b>${h.sub}</b> ${h.rule}</p>`;
  $('play').textContent = save.run ? 'Continue' : 'Play'; $('snd').textContent = save.sound ? 'Sound on' : 'Sound off'; sound.on = save.sound;
}
$('who').onclick = e => { const b = e.target.closest('[data-h]'); if (!b) return; if (save.run && b.dataset.h !== save.human) return confirmNew(b.dataset.h); save.human = b.dataset.h; keep(); wake(); sfx.tap(); home(); };
const confirmNew = h => sheet(`<h2>Start a new run?</h2><p>Your current run will be lost.</p><button class="big" data-do="yes">Start new run</button><button class="opt" data-do="no">Keep my run</button>`, { on: { yes: () => { save.human = h; save.run = null; keep(); shut(); home(); }, no: shut } });
$('play').onclick = () => { wake(); sfx.tap(); if (save.run) try { g = E.unpack(save.run); return fight(); } catch { save.run = null; } newRun(); };
$('snd').onclick = () => { save.sound = !save.sound; keep(); wake(); home(); sfx.tap(); };
$('how').onclick = () => { wake(); sfx.tap(); guide(); };
const comboTable = () => `<div class="combos">${COMBOS.slice().reverse().map(c => `<div><span><b>${c[1]}</b> ${c[3]}</span><b>${c[2] + (g?.levels[c[0]] || 0)} hype</b></div>`).join('')}</div>`;
const guide = () => sheet(`<h2>How to beat an AI</h2><ol class="steps"><li>Tap up to 5 cards to write a reply. Your score is <b>tokens × hype</b>.</li><li>Matching card types make a combo, and combos give hype.</li><li>Fill the AI's context window before your replies run out, and it crashes.</li><li>Obey a demand: +2 hype. Ignore one: hype is halved.</li><li>Are two demands impossible together? Call the contradiction for 30% damage.</li><li>A reply with a Lie can be doubled, but you might get caught and score 0.</li></ol><h2>Combos</h2>${comboTable()}<button class="big" data-do="x">Got it</button>`, { on: { x: shut } });
function newRun() { g = E.newRun(save.human, Date.now() % 1e9); fight(); }

// ---------- a fight ----------
function fight() {
  if (!save.taught && g.n === 0) g.teach = true; save.run = E.pack(g); save.far = Math.max(save.far, g.n); keep(); shut(); busy = false; fast = false; sel = [];
  E.startFoe(g); const u = user(); paint(u.c); st.set(g.foe.id, u.c); st.lift = -.42; show('game'); if (window.outprompt) outprompt.fights = (outprompt.fights || 0) + 1; $('name').textContent = u.name + (g.foe.lap ? ' ' + (g.foe.lap + 1) + '.0' : ''); $('was').textContent = u.twist;
  speak(oneOf(u.ask)); music(true, [55, 49, 52, 58, 55, 46, 52, 41][g.n % 8]); render(true);
}
function bar() { const p = Math.min(1, g.fill / g.foe.goal); $('bar').firstElementChild.style.transform = `scaleX(${p})`; $('ctx').innerHTML = `<b>Context window</b><b>${fmt(g.fill)} / ${fmt(g.foe.goal)}</b>`; st.heat = sound.heat = p; }
function render(deal) {
  const size = E.handSize(g), cols = Math.max(4, Math.ceil(size / 2)), order = { praise: 0, fact: 1, fluff: 2, lie: 3, wild: 4 }; $('hand').style.setProperty('--cols', cols); $('hand').classList.toggle('five', cols > 4);
  g.hand.sort((a, b) => order[a.type] - order[b.type] || b.tok - a.tok); $('hand').innerHTML = g.hand.map(c => cardHTML(c, c.u === g.locked ? 'locked' : '')).join('');
  if (deal && !calm) [...$('hand').children].forEach((n, i) => { n.animate([{ transform: 'translateY(160px) rotate(8deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: i * 35, fill: 'backwards', easing: 'cubic-bezier(.2,1.2,.4,1)' }); sfx.deal(i); });
  drawDemands(); bar(); pick();
}
const ruleOf = d => d.id === 'again' ? `${COMBOS[g.last][1]} again` : d.id === 'switch' ? `not ${COMBOS[g.last][1]}` : d.rule;
function drawDemands() {
  $('demands').innerHTML = g.demands.map(d => `<div class="dem" data-d="${d.id}"><q>${d.say}</q><span>${ruleOf(d)}</span><i></i></div>`).join('') + (g.demands.length > 1 ? `<button id="call">That's a contradiction!</button>` : ''); const c = $('call'); if (c) c.onclick = call;
  const t = g.teach && g.foe.id === 'clip' ? { 1: 'Tap cards to write a reply, then Send. Cards of the same colour make stronger combos.', 2: 'It made a demand. Obey it for +2 hype. Ignore it and your hype is halved.', 3: 'Longer AND shorter? Nobody can do both. Call the contradiction!' }[g.turn] : !save.seenClash && E.clashing(g) ? 'Look closely. Two of these demands cannot both be obeyed. Call it out!' : g.n === 1 && !save.taughtLie ? 'Black cards are Lies. Big tokens, and you can double the score if it believes you.' : ''; $('hint').hidden = !t; $('hint').textContent = t || ''; $('left').textContent = `${g.replies} ${g.replies === 1 ? 'reply' : 'replies'}`;
}
function pick() { // refresh everything that depends on the selected cards
  const cs = sel.map(u => g.hand.find(c => c.u === u)).filter(Boolean); [...$('hand').children].forEach(n => { const i = sel.indexOf(+n.dataset.u); n.classList.toggle('on', i >= 0); n.querySelector('.n')?.remove(); if (i >= 0) n.insertAdjacentHTML('beforeend', `<span class="n">${i + 1}</span>`); });
  const s = cs.length ? E.score(g, cs, 0) : null; $('combo').textContent = s ? COMBOS[s.combo][1] : 'Write a reply'; $('math').innerHTML = s ? `<em>${fmt(s.tok)}</em>×<em class="h">${s.hype}${g.perks.includes('temp') ? '+?' : ''}</em>` : `<small>tokens × hype</small>`;
  document.querySelectorAll('.dem').forEach(n => { const ok = s && s.ok.some(d => d.id === n.dataset.d); n.className = 'dem' + (s ? ok ? ' ok' : ' no' : ''); n.querySelector('i').textContent = s ? ok ? '✓' : '✗' : ''; });
  $('send').disabled = busy || !cs.length; $('regen').disabled = busy || !cs.length || !g.regens; $('regen').textContent = `Regenerate (${g.regens})`; if ($('call')) $('call').disabled = busy; return cs;
}
$('hand').onclick = e => { const b = e.target.closest('.c'); if (!b || busy) return; const u = +b.dataset.u, i = sel.indexOf(u); if (u === g.locked) { sfx.bad(); return speak('That one is mine. Blocked.'); } if (i >= 0) sel.splice(i, 1); else if (sel.length < E.SEND) sel.push(u); else return sfx.bad(); sfx.card(i < 0); pick(); };
$('regen').onclick = () => { if (busy) return; const cs = pick(); if (!E.regen(g, cs)) return; sel = []; render(); $('hand').animate?.([{ opacity: .2 }, { opacity: 1 }], 200); cs.forEach((_, i) => sfx.deal(i)); };
$('send').onclick = () => { const cs = pick(); if (!busy && cs.length) reply(cs); };
$('game').addEventListener('pointerdown', () => { if (busy) fast = true; }); // tap to hurry the scoring

function pop(text, x, y, color = '#fff') { const n = document.createElement('div'); n.className = 'pop'; n.textContent = text; n.style.cssText = `left:${x}px;top:${y}px;color:${color}`; $('fx').append(n); const w = n.offsetWidth, max = $('fx').clientWidth - w; n.style.left = Math.max(0, Math.min(max, x - w / 2)) + 'px'; n.animate([{ transform: 'translateY(14px) scale(.5)' }, { transform: 'translateY(-6px) scale(1.15)', offset: .25 }, { transform: 'translateY(-16px) scale(1)', opacity: 1, offset: .75 }, { transform: 'translateY(-30px)', opacity: 0 }], 850).onfinish = () => n.remove(); }
async function slam(text, sub, color, ms = 650) { const n = document.createElement('div'); n.className = 'slam'; n.style.color = color || ''; n.append(text); if (sub) { const s = document.createElement('small'); s.textContent = sub; n.append(s); } $('fx').append(n); const room = $('fx').clientWidth; if (n.offsetWidth > room) n.style.fontSize = parseFloat(getComputedStyle(n).fontSize) * room / n.offsetWidth * .95 + 'px'; n.animate([{ transform: 'translate(-50%,-50%) rotate(-14deg) scale(2.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) rotate(-5deg) scale(.94)', opacity: 1 }, { transform: 'translate(-50%,-50%) rotate(-5deg)' }], 190); shake(); await wait(ms); n.animate([{ opacity: 1 }, { opacity: 0 }], 160).onfinish = () => n.remove(); }

async function reply(cs) {
  busy = true; fast = false; const rects = cs.map(c => document.querySelector(`.c[data-u="${c.u}"]`).getBoundingClientRect()), html = cs.map(c => cardHTML(c)), fx = $('fx').getBoundingClientRect(), root = $('app').getBoundingClientRect(); const s = E.send(g, cs), w = Math.min(88, (root.width > 540 ? 540 : root.width) / cs.length - 8);
  sel = []; $('send').disabled = $('regen').disabled = true; if ($('call')) $('call').disabled = true; $('hint').hidden = true;
  const y = fx.bottom - 112, x0 = fx.left + fx.width / 2 - (cs.length * (w + 6) - 6) / 2, fly = cs.map((c, i) => { document.querySelector(`.c[data-u="${c.u}"]`).style.visibility = 'hidden'; const n = document.createElement('div'); n.className = 'fly'; n.innerHTML = html[i]; n.style.cssText = `left:${x0 + i * (w + 6)}px;top:${y}px;width:${w}px`; document.body.append(n); const r = rects[i]; n.animate([{ transform: `translate(${r.left - x0 - i * (w + 6)}px,${r.top - y}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,1.1,.4,1)' }); return n; });
  st.look = [0, .5]; mood('idle'); await wait(300); const math = (t, h) => $('math').innerHTML = `<em>${fmt(t)}</em>×<em class="h">${Math.round(h * 10) / 10}</em>`; $('combo').textContent = COMBOS[s.combo][1]; math(0, COMBOS[s.combo][2] + (g.levels[COMBOS[s.combo][0]] || 0)); let i = 0, k = 0;
  for (const q of s.steps) { const n = fly[i]; n.animate([{ transform: 'none' }, { transform: 'translateY(-14px) rotate(-4deg) scale(1.1)' }, { transform: 'none' }], 200); const px = x0 - fx.left + i * (w + 6) + w / 2, py = fx.height - 150; pop(`+${fmt(q.add)}`, px, py); sfx.token(i); if (q.h || q.x !== 1) { await wait(110); pop(q.x !== 1 ? `hype ×${q.x}` : `+${q.h} hype`, px, py - 26, '#ff8d78'); sfx.hype(k++); } math(q.tok, q.hype); i++; await wait(190); }
  let tk = s.steps.at(-1).tok, hy = s.steps.at(-1).hype; for (const [a, why] of s.extra) { const neg = a.includes('halved'); pop(`${a}`, fx.width / 2, Math.max(20, fx.height - 205), neg ? '#c9c2d2' : '#ffc72e'); $('combo').textContent = why; neg ? sfx.bad() : sfx.hype(k++); await wait(330); } math(s.tok, s.hype);
  const part = s.total / g.foe.goal, big = part > .35; let total = s.total; sfx.slam(big); buzz(big ? [30, 30, 60] : 25); st.eat = 1; st.punch(big ? 5 : 2.5); if (big) mood('shock', 1400);
  const head = root.top + $('stage').clientHeight * .5; fly.forEach((n, j) => { n.animate([{ transform: 'none' }, { transform: `translate(${root.left + root.width / 2 - x0 - j * (w + 6) - w / 2}px,${head - y - 50}px) rotate(${(j - 2) * 30}deg) scale(.1)`, opacity: .6 }], { duration: 260, delay: j * 30, easing: 'ease-in', fill: 'both' }).onfinish = () => n.remove(); setTimeout(() => n.remove(), 900); });
  if (total > g.best) { g.best = total; g.bestText = cs.map(c => c.text).join(' '); } await slam(fmt(total), COMBOS[s.combo][1]); st.look = [0, 0];
  if (s.lies && g.fill + total < g.foe.goal) total = await gamble(s, total);
  if (s.stole) { await slam('Stolen', `"${s.stole.text}"`, '#fff', 500); }
  after(E.land(g, total), part);
}
function gamble(s, total) { // push your luck on a lie
  save.taughtLie = 1; keep(); let risk = s.risk; return new Promise(done => { const ask = () => { mood('smug', 9e5); const win = g.fill + total * 2 >= g.foe.goal; sheet(`<h2>It believes you.</h2><p>Your lie is worth <b>${fmt(total)} tokens</b>. Push it further?${win ? ' <b>Doubling crashes the AI.</b>' : ''}</p><button class="opt hot" data-do="go">Double it to ${fmt(total * 2)}<span>${risk}% chance it catches you and you get 0</span></button><button class="opt" data-do="no">Keep ${fmt(total)}</button>`, { dim: false, on: { no: () => { shut(); st.mood = 'idle'; done(total); }, go: async () => { shut(); speak('Wait. Is that true?'); mood('smug', 9e5); for (let i = 0; i < 9; i++) { sfx.tick(i); await new Promise(r => setTimeout(r, 70 + i * 14)); } if (E.gamble(g, risk)) { total *= 2; risk = Math.min(90, risk + 15); speak(user().fooled); mood('idle'); sfx.good(); st.punch(3); await slam(fmt(total), 'It bought it', '#8df0a8'); if (g.fill + total >= g.foe.goal) return done(total); ask(); } else { speak(user().caught); mood('mad', 1600); sfx.bad(); buzz(120); await slam('Caught', '0 tokens', '#c9c2d2', 800); done(0); } } } }); }; ask(); });
}
async function call() {
  if (busy) return; busy = true; sel = []; pick(); const pair = E.clashOf(g).map(d => d.id), r = E.callOut(g); $('hint').hidden = true;
  if (r.ok) { document.querySelectorAll('.dem').forEach(n => pair.includes(n.dataset.d) && n.classList.add('clash')); sfx.clash(); buzz([40, 30, 90]); mood('shock', 1800); speak(user().clash); st.punch(7); await slam('Paradox', `+${fmt(r.hit)} tokens`, '#ff6a4f', 1000); g.teach = false; save.taught = save.seenClash = 1; keep(); bar(); if (r.won) return crash(); busy = false; render(); }
  else { sfx.bad(); mood('smug', 1500); speak('No it is not. You can do all of that.'); await slam('Nope', '−1 regenerate', '#c9c2d2', 600); busy = false; render(); }
}
async function after(r, part) {
  bar(); await wait(320); if (r === 'crash') return crash(); if (r === 'lose') return lose(); const u = user();
  if (r === 'compact') { speak('One second. Compacting my context…'); sfx.clash(); await slam('Compacted', `−${fmt(g.lostFill)} tokens`, '#fff', 800); bar(); } else { speak(oneOf(part > .3 ? u.high : u.low)); if (part <= .15) mood('smug'); await wait(650); }
  E.nextTurn(g); if (g.foe.id === 'agi') $('was').textContent = 'This turn: ' + USERS[g.borrow].twist; if (g.fresh.length) { sfx.demand(); speak(g.fresh.at(-1).say); mood('mad', 700); } busy = false; render(true);
}
async function crash() {
  busy = true; fast = false; bar(); music(false); save.total++; save.run = null; keep(); speak(user().dead); mood('shock', 9e5); await wait(900); st.crash(); sfx.crash(); buzz([60, 40, 60, 40, 160]); await slam('Crashed', 'Context window full', '#ffc72e', 1500); save.taught = 1; g.teach = false;
  const fresh = HUMANS.find(h => h.need === save.total), lastOne = g.n % 8 === 7; if (lastOne) { save.wins++; keep(); } const off = E.loot(g), path = `<div class="path">${E.FOES.map((_, i) => `<i class="${i <= g.n % 8 ? 'on' : ''}"></i>`).join('')}</div>`, nx = USERS[E.foeOf(g.n + 1).id];
  const go = () => { g.n++; fight(); };
  const cards = () => sheet(`${path}<h2>Add one card to your deck</h2><div class="trio">${off.cards.map((id, i) => cardHTML(E.mk({ uid: 0 }, id)).replace('<button', `<button data-do="t" data-v="${i}"`)).join('')}</div><button class="opt" data-do="s">Skip</button><p><b>Next: ${nx.name}.</b> ${nx.twist}</p>`, { on: { t: i => { E.take(g, { kind: 'card', id: off.cards[i] }); go(); }, s: go } });
  const ups = () => sheet(`${path}<h2>Edit your system prompt</h2>${fresh ? `<p><b>${fresh.name} unlocked</b> on the home screen.</p>` : ''}${off.ups.map((o, i) => { const c = COMBOS.find(c => c[0] === o.id); return `<button class="opt" data-do="t" data-v="${i}">${o.kind === 'perk' ? `${PERKS[o.id][0]}<span>${PERKS[o.id][1]}</span>` : `Fine-tune: ${c[1]}<span>This combo gets +${o.v} hype for good</span>`}</button>`; }).join('')}`, { on: { t: i => { E.take(g, off.ups[i]); cards(); } } });
  lastOne ? end(true, ups) : ups();
}
async function lose() { busy = true; music(false); speak(user().win); mood('smug', 9e5); sfx.bad(); save.run = null; await slam('Replaced', 'You ran out of replies', '#fff', 1100); end(false); }
function end(won, on) {
  const rec = g.best > save.best; save.best = Math.max(save.best, g.best); keep(); const gap = 1 - g.fill / g.foe.goal, near = !won && gap < .2 ? ` Only ${fmt(g.foe.goal - g.fill)} tokens short.` : '';
  sheet(`<h2>${won ? 'You outprompted A.G.I.' : `${user().name} replaced you.`}</h2><p>${won ? 'Humanity has its job back. Nobody knows what the job was.' : `“${user().win}”${near}`}</p><div class="stats"><div><b>${g.crashed}</b>AIs crashed</div><div><b>${fmt(g.best)}</b>Best reply${rec ? ', new record' : ''}</div><div><b>${g.paradox}</b>Paradoxes called</div><div><b>${g.lied} / ${g.lied + g.caught}</b>Lies doubled</div></div>${g.bestText ? `<p><b>Your best reply:</b> “${g.bestText}”</p>` : ''}${won ? '<button class="big" data-do="on">Keep going, harder</button>' : '<button class="big" data-do="again">Play again</button>'}<button class="opt" data-do="home">Home</button>`, { on: { on, again: () => { shut(); newRun(); }, home } });
}
$('menu').onclick = () => { if (busy) return; sfx.tap(); sheet(`<h2>Your run</h2><p><b>User ${g.n + 1}:</b> ${user().name}. ${user().twist}</p>${g.perks.length ? `<div class="combos">${g.perks.map(p => `<div><b>${PERKS[p][0]}</b><span>${PERKS[p][1]}</span></div>`).join('')}</div>` : '<p>No system prompts yet. Crash an AI to get one.</p>'}<button class="big" data-do="x">Back to the chat</button><h2>Combos</h2>${comboTable()}<h2>Deck, ${g.deck.length} cards</h2><div class="deck">${g.deck.map(c => cardHTML(c)).join('')}</div><button class="opt" data-do="snd">Sound: ${save.sound ? 'on' : 'off'}</button><button class="opt" data-do="home">Save and quit<span>You restart this user when you come back</span></button>`, { on: { x: shut, snd: () => { sound.on = save.sound = !save.sound; keep(); shut(); $('menu').click(); }, home } }); };
addEventListener('pointermove', e => { if (!busy) st.look = [(e.clientX / innerWidth - .5) * 1.2, (e.clientY / innerHeight - .4)]; });
document.addEventListener('visibilitychange', () => sleep(document.hidden));
window.outprompt = { get g() { return g; }, get busy() { return busy; }, E };
home();
