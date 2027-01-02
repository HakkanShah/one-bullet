// Recorded sounds and music, mixed live. Every file is made by tools/sound.py so it starts on its first loud sample.
// Nothing plays before the first touch on a web page. Sound can fail on some phones, so no call from here may ever throw into the game.
import { LOOPS } from './loops.js';
export const snd = { on: true, fx: 1, mus: .7, voice: 1, ok: false, busy: false };
const bank = {}, asked = {}, playing = new Set(), LEAD = .06, R = Math.random;
let ac, out, lp, fxA, fxB, voc, musF, duck, musG, windG, windF, ambG, buzzG, rate = 1, dead = false, next = null, tuneI = 0, track = null, amb = null, want = 'menu', lat = 0;
const safe = f => (...a) => { if (dead) return; try { return f(...a); } catch (e) { dead = true; snd.ok = snd.busy = false; console.warn('Sound is off: ' + e.message); try { ac?.close(); } catch { } ac = null; } };
const get = k => asked[k] ??= fetch(`assets/s-${k}.mp3`).then(r => { if (!r.ok) throw new Error(k); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => { if (!LOOPS[k]) { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .008) i++; b.skip = i < d.length ? i / b.sampleRate : 0; } return bank[k] = b; }).catch(() => { delete asked[k]; }); // skip: silence some phones add in front when they unpack a file
const to = (p, v, tc = .05) => { if (Math.abs((p.want ?? 1e9) - v) < Math.abs(v) * .015 + 1e-4) return; p.want = v; p.cancelScheduledValues(ac.currentTime); p.setTargetAtTime(v, ac.currentTime, tc); };
const gain = (v, dst) => { const g = ac.createGain(); g.gain.value = v; g.connect(dst); return g; };
const FILES = 'tick go pick open close shot load slow whip whip2 whip3 glassBig glass glass2 cloth pop wood ping ping2 crack crack2 fail back rise hit win star alarm mine train launch case clank thick snow person v-headshot v-bullseye v-down v-both v-left v-wrong v-new v-double bolt v-fire v-beast v-flawless v-stage'.split(' ');
const AMB = ['city', 'factory', 'snow', 'gala', 'rain', 'desert', 'factory', 'deep', 'clock', 'snow', 'road', 'orbit', 'temple'], LOUD = [1, .8, .9, 1, 1, 1, .4, 1, 1, .9, 1, .9, 1], SONG = { 10: 6, 11: 7, 12: 5 }, tune = i => SONG[i] ?? i; // the newest stages borrow music

function loop(k, dst, v) { const s = ac.createBufferSource(), g = gain(0, dst); s.buffer = bank[k]; s.loop = true; s.loopStart = LEAD; s.loopEnd = LEAD + LOOPS[k]; s.connect(g); s.start(0, LEAD); g.gain.setTargetAtTime(v, ac.currentTime, .25); return { k, s, g, stop(t = .25) { g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, t); s.stop(ac.currentTime + t * 6); s.onended = () => g.disconnect(); } }; }
function song(k) { // change the music; only the menu and the present world stay in memory
  want = k; if (!ac || track?.k === 'm-' + k) return; get('m-' + k).then(safe(() => { if (!ac || want !== k || track?.k === 'm-' + k || !bank['m-' + k]) return; track?.stop(); track = loop('m-' + k, musF, 1); for (const n in bank) if (/^m-\d/.test(n) && n !== 'm-' + k && n !== 'm-' + tune(tuneI)) { delete bank[n]; delete asked[n]; } })); }
function around(i) { const k = 'a-' + AMB[i]; if (amb?.k === k) return to(amb.g.gain, LOUD[i], .3); get(k).then(safe(() => { if (!ac || next !== i || !bank[k] || amb?.k === k) return; amb?.stop(.4); amb = loop(k, ambG, LOUD[i]); })); }
const play = (k, v = 1, r = 1, o = {}) => { if (!ac || !snd.on || !bank[k]) return; const s = ac.createBufferSource(), g = ac.createGain(), base = r * (o.flat ? 1 : .97 + R() * .06); s.buffer = bank[k]; s.playbackRate.value = o.flat ? base : base * (.55 + .45 * rate); g.gain.value = v; if (!o.flat) { s.base = base; playing.add(s); } s.onended = () => { playing.delete(s); g.disconnect(); }; let n = s.connect(g); if (o.pan !== undefined && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); n = n.connect(p); } n.connect(o.say ? voc : o.clean ? fxB : fxA); s.start(ac.currentTime + Math.max(0, o.at || 0), bank[k].skip || 0); };
const levels = () => { const o = snd.on ? 1 : 0; for (const [g, v] of [[fxA, snd.fx], [fxB, snd.fx], [voc, snd.voice * 1.25], [musG, snd.mus]]) to(g.gain, v * o, .04); };
const dip = (v, len) => { const t = ac.currentTime, g = duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, .03); g.setTargetAtTime(1, t + len, .3); }; // music steps back for a moment

export const wake = safe(quiet => {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) { dead = true; return; } ac = window.boot?.ac || new A({ latencyHint: 'interactive' }); snd.busy = true;
    const c = ac.createDynamicsCompressor(); c.threshold.value = -7; c.ratio.value = 4; c.attack.value = .012; c.release.value = .2; /* slow enough to let the crack of a shot through */ out = ac.createGain(); out.connect(c).connect(ac.destination);
    lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 19000; lp.connect(out); fxA = gain(1, lp); fxB = gain(1, out); voc = gain(1, out); musG = gain(0, out); duck = gain(1, musG); musF = ac.createBiquadFilter(); musF.type = 'lowpass'; musF.frequency.value = 19000; musF.connect(duck);
    windG = gain(0, fxA); windF = ac.createBiquadFilter(); windF.type = 'lowpass'; windF.frequency.value = 900; windF.connect(windG); ambG = gain(.8, fxA); buzzG = gain(0, fxA); levels(); song(want); if (next !== null) around(next);
    (async () => { for (const k of FILES) await get(k); await get('wind'); await get('humdrone'); safe(() => { if (!ac) return; if (bank.wind) snd.wind = loop('wind', windF, 1); if (bank.humdrone) loop('humdrone', buzzG, 1); })(); snd.busy = false; snd.ok = !dead && !!bank.shot; })();
  }
  if (!quiet && ac.state !== 'running') ac.resume()?.catch?.(() => { });
});
export const place = safe((W, i, hold) => { next = i; if (!hold) tuneI = i; if (!ac) return; around(i); get('m-' + tune(tuneI)); }); // hold: the music goes on into the next world
export const mute = safe(() => { if (ac) levels(); });
export const hush = h => { try { ac?.[h ? 'suspend' : 'resume'](); } catch { } };
// How loud and how bright the music is in each part of the game.
const MIX = { home: [.85, 19000], intro: [.6, 1500], ready: [.5, 900], fly: [.8, 19000], kill: [.1, 300], boom: [.3, 700], warp: [.5, 900], replay: [.6, 5000], fail: [.3, 350], rewind: [.4, 700], done: [.6, 19000] };
export const air = safe((state, slow, near, heat = 0, water = false, buzz = 0) => { // called every frame, so sound and picture never drift apart
  if (!ac) return; const fly = state === 'fly', soft = fly && slow < .6, m = MIX[state] || MIX.ready; lat = ac.outputLatency || ac.baseLatency || .02; song(state === 'home' || next === null ? 'menu' : tune(tuneI));
  to(musF.frequency, soft ? 620 : m[1], soft ? .05 : .09); if (track) { to(track.g.gain, soft ? .6 : m[0] + (fly ? heat * .2 : 0), .08); to(track.s.playbackRate, soft ? .8 : 1, .06); }
  to(windG.gain, fly ? .12 + slow * .3 + near * .7 : state === 'kill' ? .12 : 0, .05); to(windF.frequency, (water ? 300 : 500) + 1800 * slow + near * 3000, .06); if (snd.wind) to(snd.wind.s.playbackRate, .5 + slow * .6, .07); to(ambG.gain, state === 'home' ? .4 : soft || state === 'kill' ? .25 : .8, .12); to(buzzG.gain, buzz * .6, .05);
  to(lp.frequency, water ? (soft ? 700 : 2400) : soft || state === 'kill' ? 2600 : 19000, .05); const r = fly || state === 'kill' ? Math.min(1, slow) : 1; if (Math.abs(r - rate) > .015) { rate = r; for (const s of playing) s.playbackRate.setTargetAtTime(s.base * (.55 + .45 * r), ac.currentTime, .03); }
});
const last = {}, any = (...L) => { let k; do k = L[R() * L.length | 0]; while (L.length > 1 && k === last[L[0]]); return last[L[0]] = k; }, UI = { clean: true, flat: true };
const S = {
  shot: () => { play('shot', 1, 1, UI); play('launch', .5, 1, { ...UI, at: .06 }); play('case', .5, 1, { ...UI, at: .5 }); dip(.25, .25); }, glass: big => play(big ? 'glassBig' : any('glass', 'glass2'), big ? 1 : .7, 1, { clean: true }), soft: k => play(k, .9), wood: () => play('wood', 1),
  pass: (n, pan = 0) => play(any('whip', 'whip2', 'whip3'), .9, 1 + Math.min(n, 6) * .05, { pan }), ping: () => play(any('ping', 'ping2'), .85, 1, { clean: true }), slow: () => play('slow', .6, 1, UI), rewind: () => play('back', .7, 1, UI),
  swoosh: () => play('whip3', .6, .6), rise: at => play('rise', .8, 1, { ...UI, at }), impact: left => { play('hit', 1.1, 1, { ...UI, at: left - lat }); dip(.1, .9); }, lead: () => lat,
  crash: (why, mat) => { const k = why === 'person' ? 'person' : mat === 'metal' ? 'clank' : mat === 'wood' ? 'wood' : mat === 'snow' ? 'snow' : mat === 'glass' ? 'thick' : any('crack', 'crack2'); play(k, 1, 1, UI); dip(.2, .5); if (why === 'laser') play('alarm', .7, 1, UI); else if (why === 'mine') play('mine', 1, 1, UI); if (why !== 'wall') play('fail', .35, 1, { ...UI, at: .3 }); }, train: pan => play('train', .8, 1, { pan }),
  miss: () => { play('whip3', .9, .55, UI); play('fail', .85, 1.25, { ...UI, at: .05 }); dip(.3, .35); },
  bolt: () => play('bolt', .8, 1, UI),
  lock: () => play('load', .55, 1.5, UI),
  tick: () => play('tick', .8, 1, UI), load: () => play('load', .7, 1, UI), pick: () => play('pick', .8, 1, UI), open: () => play('open', .9, 1, UI), close: () => play('close', .9, 1, UI), go: () => play('go', .9, 1, UI), win: () => play('win', .8, 1, UI), star: n => play('star', .8, [1, 1.122, 1.335][n] || 1, UI),
  say: (k, at = 0) => { play('v-' + k, 1, 1, { say: true, flat: true, at }); dip(.35, at + 1); },
};
export const sfx = Object.fromEntries(Object.entries(S).map(([k, f]) => [k, safe((...a) => ac ? f(...a) : 0)]));
