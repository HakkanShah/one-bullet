// New versions, in the Android app only. The phone side (android/.../Updates.java) finds, downloads and installs; this shows it.
// On the web there is nothing to do: the page is always the newest one.
const $ = id => document.getElementById(id), P = window.Phone?.updates ? window.Phone : null, B = document.body.classList;
let u = {}, open = false, busy = false, say = { open() { }, close() { }, go() { } }, was = '';
const mb = n => `${Math.max(1, Math.round(n / 1048576))} MB`, WHY = { net: 'No connection. Check the internet and try again.', space: 'There is not enough free space on this phone.', file: 'The download was damaged. Try again.', install: 'Android could not install it. Try again.' };
function paint() {
  const s = u.state, has = !!u.next, load = s === 'loading', put = s === 'installing', bad = s === 'error';
  $('newer').hidden = !has; $('newer').querySelector('span').textContent = load ? `${u.percent}%` : 'Update'; B.toggle('fresh', has);
  $('verNow').textContent = `Version ${u.version}`; $('verSay').textContent = s === 'checking' ? 'Looking…' : load ? `Getting ${u.next}, ${u.percent}%` : has ? `${u.next} is ready for you` : bad ? WHY[u.why] || WHY.net : s === 'latest' ? 'You have the newest version' : 'Look for a new version'; $('look').classList.toggle('on', has); $('look').lastElementChild.textContent = load ? `${u.percent}%` : has ? 'Update' : 'Check';
  const f = $('prefs').elements; f.upAuto.checked = u.auto; f.upTell.checked = u.alerts; $('upLet').hidden = !u.auto || u.can !== false;
  if (!has) { if (open) show(false); return; }
  $('upV').textContent = `Version ${u.next}`; $('upN').textContent = u.notes || 'Fixes and improvements.'; $('upBar').style.transform = `scaleX(${load ? u.percent / 100 : s === 'ready' || put ? 1 : 0})`; $('upTrack').classList.toggle('on', load || put);
  $('upSay').textContent = bad ? WHY[u.why] || WHY.net : load ? `${u.percent}% of ${mb(u.size)}` : put ? u.can === false ? 'Android will ask you to allow it. You only do this once.' : 'The game closes now. Open it again in a moment.' : s === 'ready' ? 'Downloaded. Your progress stays.' : `${mb(u.size)}. Your progress stays.`; $('upSay').classList.toggle('bad', bad);
  const go = $('upGo'); go.disabled = load || put; go.textContent = load ? 'Getting it' : put ? 'Installing' : bad ? 'Try again' : s === 'ready' ? 'Install' : 'Update'; $('upNo').textContent = load ? 'Hide' : 'Later';
}
export function show(on) { if (on && !u.next || on === open) return false; open = on; $('up').hidden = !on; B.toggle('asking', on); if (on) { say.open(); $('upGo').focus({ preventScroll: true }); } else say.close(); return true; }
export const isOpen = () => open;
// Called on the home page, the only place where the player is not in the middle of something.
export function atHome(save, keep, ask) {
  if (!P) return; if (P.fromNote() && u.next) return void show(true);
  if (!save.told && save.open > 0 && !u.alerts && u.auto) { save.told = 1; keep(); setTimeout(() => B.contains('home') && !B.contains('asking') && !B.contains('sheet') && ask('Get a note when a new version is out?', 'Yes', () => P.alerts(), 'Not now'), 900); }
}
export function start(sounds) {
  if (!P) return; say = sounds; B.add('app'); $('upBox').hidden = false;
  window.onUpdate = s => { u = s; const wasNext = was; was = u.next; if (B.contains('home') && u.next && P.fromNote()) show(true); paint(); if (!wasNext && u.next) $('newer').animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350, easing: 'cubic-bezier(.2,1.4,.4,1)' }); };
  try { window.onUpdate(JSON.parse(P.updates())); } catch { return; }
  $('newer').onclick = () => show(true); $('upNo').onclick = () => show(false); $('upGo').onclick = () => { say.go(); P.update(); };
  $('look').onclick = () => { if (u.next) show(true); else if (u.state !== 'checking') P.check(); };
  const f = $('prefs').elements; f.upAuto.onchange = e => { e.stopPropagation(); P.auto(e.target.checked); }; $('upLet').onclick = () => P.allow(); f.upTell.onchange = e => { e.stopPropagation(); e.target.checked = u.alerts; P.alerts(); };
}
