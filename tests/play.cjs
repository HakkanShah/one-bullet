// Plays the real page in a browser. usage: node tests/play.cjs <case> [screenshot folder]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), what = process.argv[2], out = process.argv[3] || '/tmp';
const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'text/plain' }); r.end(d); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), wide = what === 'wide';
  const p = await b.newPage({ viewport: wide ? { width: 1100, height: 720 } : { width: 390, height: 800 } }); let errs = 0;
  p.on('pageerror', e => { errs++; console.log('ERR', e.stack.slice(0, 400)); });
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.OP, null, { timeout: 30000 });
  const shot = n => p.screenshot({ path: `${out}/${what}-${n}.png` }), W = ms => p.waitForTimeout(ms);
  const solve = () => p.evaluate(() => { const { S, props, layout, info, K, add } = OP; props.filter(q => !q.pin).forEach(OP.toss); if (S.target === 'HIDE') { add('house', 0, .05, { d: 3 }); add('melon', -.2, .05, { d: 3 }); add('melon', .2, .05, { d: 3 }); add('toilet', .33, .05, { d: 3.2 }); add('toilet', -.33, .05, { d: 3.2 }); return 'HIDE'; } const t = S.target, pin = props.find(q => q.pin), ids = t.slots.map((s, k) => k === S.given ? pin.id : s.ids.find(i => !S.banned.has(i))), c = Math.cos(S.tilt), s = Math.sin(S.tilt), f = S.twist === 'huge' ? 2 : S.twist === 'tiny' ? .42 : 1; layout(t, ids, info).forEach((q, k) => { if (k !== S.given) add(q.id, (q.x * c - q.y * s) * f, (q.x * s + q.y * c) * f, { rot: q.rot + S.tilt, d: info(q.id).size / (K * q.r * f) }); }); return t.name + ' ' + (S.twist || '') + [...S.banned] + (S.given != null ? ' imaginary ' + pin.id : ''); });
  if (what === 'menu' || wide) { await W(1200); await shot(1); await W(2600); await shot(2); if (wide) { await p.click('#play', { force: true }); await W(500); await p.click('#go', { force: true }); await W(900); await solve(); await W(1200); await shot(3); } }
  if (what === 'hand') { // real pointer input through the tutorial round
    await p.click('#play', { force: true }); await W(700); await shot(1); await p.click('#go', { force: true }); await W(900); await shot(2);
    const drag = async (id, to) => { const a = await p.locator(`.th[data-id=${id}]`).boundingBox(); await p.mouse.move(a.x + 30, a.y + 30); await p.mouse.down(); await p.mouse.move(a.x + 30, a.y - 20, { steps: 4 }); await p.mouse.move(to[0], to[1] + 34, { steps: 8 }); await p.mouse.up(); await W(500); };
    await drag('cat', [195, 440]); await drag('cone', [195, 330]); await shot(3); const g = await p.locator('#grip').boundingBox(); const before = await p.evaluate(() => OP.props.at(-1).d); await p.mouse.move(g.x + 23, g.y + 23); await p.mouse.down(); await p.mouse.move(g.x + 5, g.y + 5, { steps: 5 }); await p.mouse.up(); await W(500); console.log('ring moves it further:', await p.evaluate(() => OP.props.at(-1).d) > before, '| goal:', await p.evaluate(() => !!OP.look.goal)); await shot(4);
    await p.click('#snap', { force: true }); await W(2600); await shot(5); console.log('result:', await p.textContent('#res .pol b')); await p.click('#go', { force: true }); await W(900); console.log('next:', await p.textContent('#ask')); await p.click('#snap', { force: true }); await W(400); await shot(6);
  }
  if (what.startsWith('ai')) { // solve a whole opponent
    const n = +what[2]; await p.evaluate(n => { OP.data.lvl = n; OP.data.rounds = 5; }, n); await p.click('#play', { force: true }); await W(400); if (n) await shot(0); await p.click('#go', { force: true }); let guard = 0;
    while (guard++ < 12) { await W(900); if (await p.locator('.panel').count()) break; const t = await solve(); await W(n === 2 ? 1300 : 900); let ok = await p.evaluate(() => !!OP.look.goal); if (!ok) { await W(1200); ok = await p.evaluate(() => !!OP.look.goal); } console.log(ok ? 'ok  ' : 'MISS', t); if (!ok) errs++; if (guard < 4) await shot(guard); await p.evaluate(() => OP.snapIt()); await W(1900); if (guard < 3) await shot('r' + guard); if (await p.locator('#go').count()) await p.click('#go', { force: true }); else break; }
    await W(300); console.log('end:', await p.locator('.panel h2').textContent().catch(() => 'none')); await shot('end');
  }
  if (what === 'free') { await p.click('#free', { force: true }); await W(600); await p.evaluate(() => { OP.add('cat', 0, 0); OP.add('bucket', 0, .33); OP.add('eye', .1, -.3); }); await W(1500); await shot(1); await p.click('#snap', { force: true }); await W(1800); await p.click('#go', { force: true }); await W(800); await p.click('#book', { force: true }); await W(400); await shot(2); await p.click('#x', { force: true }); await p.evaluate(() => OP.lose()); await W(300); await shot(3); }
  console.log(what, errs ? `${errs} PROBLEMS` : 'clean'); await b.close(); srv.close(); process.exit(errs ? 1 : 0);
})();
