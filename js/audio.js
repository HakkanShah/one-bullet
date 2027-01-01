// All sound is synthesised. Nothing plays until the first tap.
let ac, out, timer, step = 0, next = 0; export const sound = { on: true };
export const sleep = on => { try { ac?.[on ? 'suspend' : 'resume'](); } catch { } };
export function wake() { try { if (!ac) { ac = new AudioContext(); out = ac.createGain(); out.connect(ac.destination); } ac.resume(); } catch { } }
function note(f, t0, len, type, v, to = f) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + len); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + .008); g.gain.exponentialRampToValueAtTime(.0001, t0 + len); o.connect(g).connect(out); o.start(t0); o.stop(t0 + len + .02); }
function hiss(t0, len, v, hp) { const n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'highpass'; f.frequency.value = hp; g.gain.value = v; s.buffer = b; s.connect(f).connect(g).connect(out); s.start(t0); }
const play = f => { if (ac && sound.on) try { f(ac.currentTime); } catch { } };
export const sfx = {
  squeak: p => play(t => { note(p, t, .09, 'sine', .22, p * 1.7); note(p * 1.5, t + .08, .1, 'sine', .16, p * .9); }),
  pick: p => play(t => note(p, t, .08, 'triangle', .2, p * 1.5)), drop: () => play(t => note(190, t, .09, 'triangle', .22, 90)),
  lock: () => play(t => { note(880, t, .07, 'square', .05); note(1320, t + .07, .12, 'square', .05); }),
  find: () => play(t => [523, 659, 784, 1047].forEach((f, i) => note(f, t + i * .06, .16, 'triangle', .16))),
  shutter: () => play(t => { hiss(t, .05, .5, 2500); hiss(t + .09, .07, .4, 1200); }),
  win: () => play(t => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => note(f, t + i * .075, .28, 'triangle', .17))),
  bad: () => play(t => { note(240, t, .18, 'sawtooth', .11, 150); note(170, t + .17, .34, 'sawtooth', .11, 70); }),
  crash: () => play(t => { for (let i = 0; i < 9; i++) note(900 - i * 90 + Math.random() * 200, t + i * .07, .1, 'square', .07, 80); hiss(t + .5, .6, .4, 300); }),
  dream: w => play(t => { const n = { sea: [330, 392, 494, 587], space: [220, 330, 440, 660], snow: [784, 988, 1175, 1568], night: [294, 349, 440, 587], fire: [196, 247, 294, 392], party: [523, 659, 784, 1047], sky: [392, 494, 587, 784] }[w] || [392, 494, 587, 784]; n.forEach((f, i) => { note(f, t + i * .13, .5, 'triangle', .13); note(f * 2, t + .6 + i * .09, .3, 'sine', .06); }); hiss(t, w === 'sea' || w === 'sky' ? 1.3 : .5, .1, w === 'fire' ? 300 : 1800); }),
  launch: () => play(t => { hiss(t, 1.3, .35, 200); note(90, t, 1.2, 'sawtooth', .08, 420); }),
  tap: () => play(t => note(620, t, .05, 'triangle', .12, 800)),
};
const BASS = [0, 0, 7, 0, 5, 5, 3, 7], LEAD = [12, null, 15, 12, null, 19, 17, null, 12, null, 15, 19, null, 17, 15, null];
export function music(on, root = 98, bpm = 112) {
  clearInterval(timer); if (!on || !ac) return; next = ac.currentTime + .05; step = 0; const q = 30 / bpm;
  timer = setInterval(() => { if (!sound.on || document.hidden) { next = ac.currentTime + .05; return; } while (next < ac.currentTime + .15) { const b = BASS[(step >> 2) % 8], l = LEAD[step % 16]; if (step % 2 === 0) note(root * 2 ** (b / 12), next, .16, 'triangle', .1); if (step % 4 === 2) hiss(next, .04, .05, 6000); if (l !== null && (step >> 4) % 4 > 1) note(root * 2 * 2 ** (l / 12), next, .1, 'sine', .035); step++; next += q; } }, 50);
}
