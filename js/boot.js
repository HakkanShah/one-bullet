// The opening: out of the barrel, and the bullet cuts the name in two. Runs before the game loads. Only transforms and opacity move, so it stays smooth while the phone is busy.
window.boot = { t: performance.now(), ac: null };
(() => {
  const $ = id => document.getElementById(id), c = $('cover'), R = Math.random;
  for (let i = 0; i < 22; i++) { const e = document.createElement('i'), a = (i % 2 ? -1 : 1) * (.25 + R() * 1.1) - .24, d = 12 + R() * 34; e.style.cssText = `left:${8 + i * 4}%;top:${71 - i * 1.95}%;--x:${Math.cos(a) * d}vmin;--y:${Math.sin(a) * d}vmin;--r:${a}rad;animation-delay:${1.5 + i * .011}s`; $('bits').append(e); }
  let on = true; try { on = JSON.parse(localStorage.onebullet2 || '{}').sound !== false; } catch { }
  const A = window.AudioContext || window.webkitAudioContext; try { if (A) boot.ac = new A({ latencyHint: 'interactive' }); } catch { }
  const sounds = gone => { // starts late without losing step with the picture
    const ac = boot.ac, t0 = ac.currentTime + .02 - gone, n = ac.sampleRate, out = ac.createGain(), sq = ac.createDynamicsCompressor(); out.gain.value = .85; out.connect(sq).connect(ac.destination); const noise = ac.createBuffer(1, n * 2, n), d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
    const env = (g, P) => { g.gain.setValueAtTime(.0001, Math.max(ac.currentTime, t0 + P[0][0])); for (const [t, v] of P) if (t >= gone) g.gain.exponentialRampToValueAtTime(Math.max(v, .0001), t0 + t); };
    const hiss = (P, F, type = 'bandpass') => { if (P[0][0] < gone) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = .8; f.frequency.setValueAtTime(F[0][1], t0 + F[0][0]); for (const [t, v] of F.slice(1)) f.frequency.exponentialRampToValueAtTime(v, t0 + t); env(g, P); s.connect(f).connect(g).connect(out); s.start(t0 + P[0][0]); s.stop(t0 + P[P.length - 1][0] + .05); };
    const low = (t, a, b, len, v) => { if (t < gone) return; const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(a, t0 + t); o.frequency.exponentialRampToValueAtTime(b, t0 + t + len * .5); env(g, [[t, .001], [t + .008, v], [t + len, .0001]]); o.connect(g).connect(out); o.start(t0 + t); o.stop(t0 + t + len + .05); };
    hiss([[.03, .001], [.55, .5], [.62, .0001]], [[.03, 180], [.6, 2600]]); // down the barrel
    hiss([[.62, .001], [.626, 1], [.72, .25], [1.4, .0001]], [[.62, 7000], [1.3, 260]], 'lowpass'); low(.62, 170, 36, 1, 1.1); // the shot
    hiss([[1.12, .001], [1.58, .75], [2.1, .0001]], [[1.12, 420], [1.58, 3800], [2.1, 300]]); // it flies past
    hiss([[1.55, .001], [1.555, .8], [1.66, .0001]], [[1.55, 9000], [1.66, 2400]], 'highpass'); low(1.56, 110, 30, 1.3, .95); // the cut
  };
  const go = () => requestAnimationFrame(() => requestAnimationFrame(() => { boot.t = performance.now(); c.classList.add('go'); const ac = boot.ac; if (ac && on) { let done = false; const f = () => { const gone = (performance.now() - boot.t) / 1000; if (!done && ac.state === 'running' && gone < .9) { done = true; try { sounds(gone); } catch { } } }; f(); ac.onstatechange = f; if (!done) ac.resume().catch(() => { }); } setTimeout(() => import('./main.js').catch(e => { console.error(e); $('tip').textContent = 'This phone could not start the 3D picture. Update Chrome and Android System WebView in the Play Store, then open the game again.'; c.classList.add('stuck'); }), 60); }));
  Promise.race([Promise.all([document.fonts.load('800 italic 40px Barlow', 'ONEBULT'), $('slug').firstElementChild.decode(), (() => { const i = new Image(); i.src = 'assets/barrel.webp'; return i.decode(); })()]).catch(() => { }), new Promise(r => setTimeout(r, 500))]).then(go);
})();
