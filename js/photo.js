// The picture that Share sends: the 3D scene in full sharpness with the result on top, and without the buttons.
const data = async u => { const b = await (await fetch(u)).blob(); return new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); };
let css; const styles = () => css ??= (async () => { let s = await (await fetch('style.css')).text(); for (const [all, u] of [...s.matchAll(/url\((vendor\/[^)]+)\)/g)]) s = s.replace(all, `url(${await data(u)})`); return s; })();
const load = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('the text could not be drawn')); i.src = u; });
export async function photo(v) {
  const W = innerWidth, H = innerHeight, k = Math.min(3, 1080 / Math.min(W, H)), c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const x = c.getContext('2d');
  const end = document.getElementById('end').cloneNode(true); end.lastElementChild.remove(); const name = document.createElement('div'); name.className = 'stamp'; name.textContent = 'One bullet';
  const s = `${await styles()}\n*{animation:none!important;transition:none!important}html,body{width:${W}px;height:${H}px;background:none!important}.stamp{position:absolute;left:22px;top:30px;font:italic 800 34px/1 Barlow;color:#fff;text-shadow:0 2px 10px #0009}`;
  const X = new XMLSerializer(), esc = s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${c.height}" viewBox="0 0 ${W} ${H}"><foreignObject width="${W}" height="${H}"><body xmlns="http://www.w3.org/1999/xhtml" class="${document.body.className}"><style>${esc}</style>${X.serializeToString(end)}${X.serializeToString(name)}</body></foreignObject></svg>`;
  const over = await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)); await over.decode?.().catch(() => { });
  try { v.render(k); x.drawImage(v.canvas, 0, 0, c.width, c.height); } finally { v.done(); }
  x.drawImage(over, 0, 0, c.width, c.height); return new Promise((ok, no) => { try { c.toBlob(b => b ? ok(b) : no(new Error('empty')), 'image/jpeg', .9); } catch (e) { no(e); } });
}
export async function send(b) {
  if (window.Phone?.picture) return window.Phone.picture((await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); })).split(',')[1]);
  const f = new File([b], 'one-bullet.jpg', { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [f] })) try { return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); // no share sheet here: save it
}
