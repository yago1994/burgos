// The game: screens, state and the walk from one stop to the next.
import { START, STOPS, BARS, UI } from './story.js';
import { Nav, dist, bearing, turn } from './nav.js';
import { Stage, stamp } from './stage.js';
import { SCENES, title, sentry } from './scenes.js';
import { S, wake, speak, quiet } from './sound.js';
import { loadCathedral } from './cathedral.js';

const $ = (id) => document.getElementById(id);
const KEY = 'destierro.v1';
const fresh = () => ({ i: 0, phase: 'home', ms: 0, hints: 0, misses: 0, shown: 0, lang: null, going: false, done: false });
let st = fresh(); try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
st.lang ||= /^es/i.test(navigator.language) ? 'es' : 'en';
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
const t = (k, v) => { let s = (typeof k === 'string' ? UI[k] : k)[st.lang]; for (const [a, b] of Object.entries(v || {})) s = s.replace(`{${a}}`, b); return s; };
const stop = () => STOPS[Math.min(st.i, 8)];
const demo = location.hash === '#ensayo'; // rehearsal: a simulated walker, for testing at a desk

// ---- photos: IndexedDB if allowed, memory if not ----
const pics = new Map(); let dbp;
const idb = () => (dbp ||= new Promise((r) => { try { const q = indexedDB.open('destierro', 1); q.onupgradeneeded = () => q.result.createObjectStore('p'); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch { r(null); } }));
async function putPic(id, blob) { pics.set(id, blob); const d = await idb(); try { d?.transaction('p', 'readwrite').objectStore('p').put(blob, id); } catch {} }
async function loadPics() { const d = await idb(); if (!d) return; await new Promise((r) => { try { const q = d.transaction('p').objectStore('p').openCursor(); q.onsuccess = () => { const c = q.result; if (c) { pics.set(c.key, c.value); c.continue(); } else r(); }; q.onerror = r; } catch { r(); } }); }
async function wipePics() { pics.clear(); const d = await idb(); try { d?.transaction('p', 'readwrite').objectStore('p').clear(); } catch {} }

const nav = new Nav(), world = $('world');
let stage; try { stage = new Stage($('gl'), $('feed')); } catch { stage = null; }
const buzz = (p) => { try { navigator.vibrate?.(p); } catch {} };

// ---- the sword: nine pieces, drawn once and used by the compass and the reward screen ----
function swordSVG(n, hot = -1) {
  // Lies along +x from 0 to 300, centred on y = 0.
  const P = [
    '<circle cx="13" cy="0" r="13"/>', '<path d="M26-6h34v12H26z"/>', '<path d="M60-36h13v72H60z"/>',
    ...[0, 1, 2, 3, 4].map((i) => `<path d="M${74 + i * 38}-11h37v22h-37z"/><path d="M${80 + i * 38}-2h25v4h-25z" fill="#0003" stroke="none"/>`), '<path d="M264-11h10L302 0l-28 11h-10z"/>'];
  const col = ['#d9a520', '#8c4a1c', '#d9a520', ...Array(6).fill('#e6eef3')];
  return P.map((d, i) => `<g fill="${i < n ? col[i] : 'none'}" stroke="${i < n ? '#26120a' : '#8d4a57'}" stroke-width="${i < n ? 1.5 : 1.2}" ${i < n ? '' : 'stroke-dasharray="4 4"'}>${d}${i === hot ? '<animateTransform attributeName="transform" type="translate" from="0 -70" to="0 0" dur=".7s" calcMode="spline" keySplines=".2 .8 .3 1" keyTimes="0;1"/>' : ''}</g>`).join('');
}
function drawDial() {
  let ring = ''; for (let i = 0; i < 36; i++) { const a = i * 10; ring += `<g transform="rotate(${a})"><rect x="-12.4" y="-156" width="24.8" height="27" rx="2.5" fill="${i % 9 === 0 ? '#8f1a2d' : i % 2 ? '#5a1a29' : '#64202f'}"/><circle cx="0" cy="-142.500" r="6.500" fill="${i % 9 === 0 ? '#a82238' : i % 2 ? '#6b2333' : '#77293a'}"/></g>`; }
  $('dial').innerHTML = `<circle r="128" fill="#1d060d"/><g id="ring">${ring}</g><circle r="96" fill="none" stroke="#45131f" stroke-width="2"/><g id="glow" opacity="0"><circle r="122" fill="none" stroke="#fac80a" stroke-width="6"/></g><g id="needle"><g transform="rotate(-90) scale(.72) translate(-141 0)">${swordSVG(st.i)}</g>${st.i < 9 ? '<path d="M0-122l13 23H-13z" fill="#fac80a"/>' : ''}</g>`;
}

// ---- screens ----
const SCREENS = ['home', 'brief', 'phone', 'seek', 'tell', 'echo', 'facts', 'truce', 'end']; let cur = '';
function go(name) {
  const was = cur; cur = name; quiet(); for (const s of SCREENS) $(s).hidden = s !== name; $(name).scrollTop = 0; $('sure').hidden = true;
  if (!['home', 'echo', 'end'].includes(name) && stage) { stage.stop(); clearStill(); }
  if (['seek', 'tell', 'echo', 'facts', 'truce', 'end'].includes(name) && name !== st.phase && !(name === 'echo' && checking)) { st.phase = name; save(); }
  ({ home: home, seek: seek, tell: tell, facts: facts, truce: truce, end: end }[name])?.(was);
  awake();
}
function labels() {
  document.documentElement.lang = st.lang;
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); });
  document.querySelectorAll('[data-lang]').forEach((e) => e.setAttribute('aria-pressed', e.dataset.lang === st.lang));
  $('bShot').setAttribute('aria-label', t('shoot'));
  const ic = ['<circle cx="22" cy="22" r="19" fill="#1d060d" stroke="#71293a" stroke-width="4"/><path d="M22 6l7 17-7-3-7 3z" fill="#fac80a" transform="rotate(38 22 22)"/>', '<path d="M10 32c4-4 3-9 3-14a9 9 0 0118 0c0 5-1 10 3 14z" fill="#fac80a"/><circle cx="22" cy="36" r="4" fill="#f6ede2"/>', '<rect x="12" y="4" width="20" height="36" rx="4" fill="#f6ede2"/><rect x="15" y="9" width="14" height="24" fill="#1e5aa8"/><path d="M17 33v-9h3v-4h4v4h3v9z" fill="#d7ba8c"/>', '<g transform="translate(22 22) rotate(-45) scale(.13) translate(-150 0)">' + swordSVG(6) + '</g>'];
  $('how').innerHTML = UI.how.map((h, i) => `<li><svg viewBox="0 0 44 44" aria-hidden="true">${ic[i]}</svg><span>${h[st.lang]}</span></li>`).join('');
  bars('trBars', BARS.truce); bars('enBars', BARS.end);
}
const bars = (id, list) => { $(id).innerHTML = list.map(([n, d]) => `<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(n + ', Burgos')}"><b>${n}</b><i>${t('map')}</i><span>${d[st.lang]}</span></a>`).join(''); };

// ---- clock: only runs while you are playing, stops at the bar ----
let lastTick = Date.now();
setInterval(() => { const now = Date.now(), d = Math.min(now - lastTick, 90000); lastTick = now; if (st.going && !st.done && !['truce', 'home', 'brief', 'phone'].includes(cur)) { st.ms += d; if (Math.random() < 0.1) save(); } if (cur === 'seek') $('sClock').textContent = clock(); }, 1000);
const clock = () => { const m = Math.floor(st.ms / 60000); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} h`; };
let lock; async function awake() { if (!st.going || document.hidden || lock) return; try { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { awake(); if (st.going) nav.startGPS(); document.title = 'Destierro'; } else save(); });

// ---- home ----
function home() { world.className = 'night'; $('bStart').textContent = st.going && !st.done ? t('resume') : t('start'); $('bReset').hidden = !st.going; $('bReset').textContent = t('restart'); $('bReset').dataset.arm = ''; if (stage) { stage.stop(); const s = title(); s.view = [-0.72, 0.1]; stage.show(s); stage.zoom = 0.86; stage.lift = -0.06; } }
$('bStart').onclick = () => { wake(); S.tune('title'); if (st.done) { st = { ...fresh(), lang: st.lang }; wipePics(); } go('brief'); };
$('bReset').onclick = (e) => { if (!e.target.dataset.arm) { e.target.dataset.arm = 1; e.target.textContent = t('sure'); return; } st = { ...fresh(), lang: st.lang }; save(); wipePics(); home(); };
$('bCheck').onclick = () => { wake(); go('phone'); };
document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => go(b.dataset.go); });
document.querySelectorAll('[data-lang]').forEach((b) => { b.onclick = () => { st.lang = b.dataset.lang; save(); labels(); home(); }; });

// Some viewers hand out camera and motion through their own prompt, which reloads the page.
async function platform() { try { const p = await Promise.race([window.claude?.use?.('permissions'), new Promise((r) => setTimeout(r, 1500))]); if (!p) return; const want = []; for (const k of ['motion', 'camera']) { let s; try { s = await p.state?.(k); } catch {} if (s !== 'granted' && s !== 'unavailable') want.push(k); } if (want.length) await p.request(want); } catch {} }
$('bAllow').onclick = async () => {
  wake(); const first = !st.going; if (first) { st.going = true; st.phase = 'seek'; } save();
  const s = nav.startSensors(); nav.startGPS(); await s; await platform();
  try { if ('Notification' in window && Notification.permission === 'default' && top === self) Notification.requestPermission(); } catch {}
  if (nav.src === 'none') nav.origin(st.i ? STOPS[st.i - 1] : START);
  go(st.phase === 'home' ? 'seek' : st.phase === 'echo' ? 'tell' : st.phase);
};

// ---- phone test ----
let checking = false;
const mark = (id, ok, s) => { $(id).textContent = s; $(id).className = ok === null ? '' : ok ? 'ok' : 'no'; };
$('bRun').onclick = async () => {
  wake(); for (const k of ['kLoc', 'kComp', 'kCam']) mark(k, null, '…'); const s = nav.startSensors(); nav.startGPS(); await s; await platform();
  if (stage) { const c = await stage.openCamera(); mark('kCam', c, c ? t('ckOk') : t('ckNo')); stage.stop(); } else mark('kCam', false, 'WebGL');
  const t0 = Date.now(); const poll = setInterval(() => { const late = Date.now() - t0 > 12000; if (nav.compassAt) mark('kComp', true, `${Math.round(nav.heading)}°`); else if (Date.now() - t0 > 2500) mark('kComp', false, t('ckNo')); if (nav.src === 'gps') mark('kLoc', true, `± ${Math.round(nav.pos.acc)} m`); else if (nav.gps === 'denied' || nav.gps === 'none' || late) mark('kLoc', false, t('ckGpsNo')); if (cur !== 'phone') clearInterval(poll); }, 400);
};
$('bBell').onclick = () => { wake(); arriveSound(); };
$('bSentry').onclick = () => { checking = true; openEcho(sentry(), { photo: UI.ck, name: { en: 'Destierro', es: 'Destierro' } }); };

// ---- walking ----
let armed = false;
function seek(was) {
  const s = stop(); if (was !== 'seek') armed = true; world.className = 'night';
  if (nav.src !== 'gps' && was !== 'seek') nav.origin(st.i ? STOPS[st.i - 1] : START);
  $('sDay').textContent = `${t('day')} ${st.i + 1} ${t('of')} 9`; $('sClock').textContent = clock();
  $('days').innerHTML = STOPS.map((_, i) => `<i class="${i < st.i ? 'on' : i === st.i ? 'now' : ''}"></i>`).join('');
  $('riddle').textContent = t(s.riddle); hints(); drawDial(); needle();
}
function hints() { const s = stop(); $('hints').innerHTML = ''; if (st.shown > 0) add(t(s.hint)); if (st.shown > 1) add(`${t(s.name)}. ${t(s.sub)}.`); function add(x) { const p = document.createElement('p'); p.textContent = x; $('hints').append(p); } $('bHint').textContent = st.shown ? t('hint2') : t('hint'); $('bHint').disabled = st.shown > 1; $('bHint').style.opacity = st.shown > 1 ? 0.4 : 1; }
$('bHint').onclick = () => { if (st.shown < 2) { st.shown++; st.hints++; save(); S.tap(); hints(); $('hints').lastChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } };
let ang = 0, legMax = 0, lastBeep = 0;
function needle() {
  const s = stop(), v = nav.to(s); if (!v) { $('fM').textContent = '···'; $('fH').textContent = ''; } else {
    const m = v.m < 30 ? Math.round(v.m / 5) * 5 : Math.round(v.m / 10) * 10; $('fM').textContent = `${m} m`;
    const h = v.m < 45 ? 4 : v.m < 90 ? 3 : v.m < 180 ? 2 : v.m < 320 ? 1 : 0; $('fH').textContent = `${UI.heat[h][st.lang]}`;
    $('seek').style.background = ['#2a0a13', '#300b15', '#3a0d17', '#480f1a', '#5c121d'][h];
    const north = nav.heading === null ? 0 : nav.heading; ang += turn(ang, v.b - north); $('needle')?.setAttribute('transform', `rotate(${ang.toFixed(1)})`); $('ring')?.setAttribute('transform', `rotate(${(-north).toFixed(1)})`);
    const on = nav.heading !== null && Math.abs(turn(0, ang)) < 12; $('glow')?.setAttribute('opacity', on ? 0.9 : 0); if (on && !needle.on && Date.now() - lastBeep > 5000) { lastBeep = Date.now(); buzz(18); } needle.on = on;
  }
  const parts = []; if (nav.src === 'gps') parts.push(t('sGps', { a: Math.round(nav.pos.acc) })); else parts.push(t(nav.gps === 'denied' || nav.gps === 'none' ? 'sDenied' : 'sWait')); if (nav.heading === null) parts.push(t('sNoComp'), t('sUp')); $('gps').textContent = parts.join(' ');
  if (cur === 'seek' && armed && nav.arrived(s)) arrive();
}
nav.addEventListener('change', () => { if (cur === 'seek') needle(); });
(function spin() { if (cur === 'seek' && !document.hidden) { needle(); } else if (cur === 'tell') aimStep(); setTimeout(() => requestAnimationFrame(spin), 60); })();
const arriveSound = () => { S.bell(); setTimeout(() => S.tune('arrive'), 500); buzz([120, 80, 120, 80, 400]); };
async function arrive() {
  if (!armed) return; armed = false; arriveSound(); document.title = '🔔 Destierro';
  if (document.hidden) try { const o = { body: t('note'), icon: 'icon-192.png', tag: 'stop', vibrate: [200, 100, 200] }; const r = await navigator.serviceWorker?.getRegistration(); if (r) r.showNotification('Destierro', o); else new Notification('Destierro', o); } catch {}
  go('tell');
}
$('bHere').onclick = () => { const v = nav.to(stop()); if (v && v.m > 90 + Math.min(60, v.acc)) { $('sureT').textContent = t('far', { m: Math.round(v.m / 10) * 10 }); $('sure').hidden = false; $('sure').scrollIntoView({ block: 'nearest' }); } else { armed = true; arrive(); } };
$('bYes').onclick = () => { armed = true; arrive(); }; $('bNo').onclick = () => { $('sure').hidden = true; };

// ---- arrival: story and the detail in the stone ----
let solved = false, aimHeld = 0, aimAt = 0;
function tell() {
  const s = stop(); solved = false; aimHeld = 0; $('tDay').textContent = `${t('day')} ${st.i + 1}. ${t('arrived')}`; $('tName').textContent = t(s.name); $('tSub').textContent = t(s.sub);
  $('story').innerHTML = ''; for (const x of t(s.story).split('\n')) { const p = document.createElement('p'); p.textContent = x; $('story').append(p); }
  $('bListen').textContent = t('listen'); $('bListen').hidden = !('speechSynthesis' in window); $('qAsk').textContent = t(s.ask); $('qSay').textContent = ''; $('qSay').className = 'say'; $('bOpen').hidden = true; $('bSkipQ').hidden = false; $('bSkipQ').textContent = s.aim ? t('aimOk') : t('skipQ');
  const body = $('qBody');
  if (s.aim) body.innerHTML = `<div id="aim"><span>${t('offL')}</span><span>${t('offR')}</span><div class="z"></div><div class="m"></div><div class="f"></div></div>`;
  else if (s.grid) { const man = (i) => `<svg viewBox="0 0 40 60" aria-hidden="true"><g fill="#8a6d45"><circle cx="20" cy="15" r="8"/><path d="M8 60V32q0-9 12-9t12 9v28z"/>${i === 1 ? '<path d="M12 8l3-7 5 4 5-4 3 7z"/><circle cx="33" cy="40" r="6"/>' : i === 2 ? '<path d="M33 8h3v44h-3zM29 40h11v3H29z"/><path d="M13 17h14l-7 14z"/>' : i === 0 ? '<path d="M12 10h16l-8-9z"/>' : i === 4 ? '<path d="M12 10h16l-8-9z"/><path d="M4 34h9v13q-4 4-9 0z"/>' : '<path d="M11 7h18v4H11z"/>'}</g></svg>`; body.innerHTML = `<div class="niches">${s.grid.map((n, i) => `<button data-a="${i}" aria-label="${i < 3 ? 1 : 2}-${i % 3 + 1}">${man(i)}</button>`).join('')}</div>`; }
  else body.innerHTML = `<div class="opts">${s.opts.map((o, i) => `<button data-a="${i}">${o[st.lang]}</button>`).join('')}</div>`;
  body.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { if (solved) return; if (+b.dataset.a === s.right) { b.classList.add('yes'); good(); } else { b.classList.add('nope'); b.disabled = true; st.misses++; save(); S.bad(); buzz(60); say(t(s.nudge), 'bad'); } }; });
}
const say = (x, c) => { $('qSay').textContent = x; $('qSay').className = 'say ' + c; };
function good(skip) { solved = true; if (!skip) { S.good(); buzz([40, 40, 40]); } const s = stop(); say(skip ? `${s.opts ? t(s.opts[s.right]) : s.grid ? s.grid[s.right] : t('right')}` : t('right'), 'good'); if (s.grid) document.querySelectorAll('.niches button').forEach((b, i) => { b.classList.toggle('yes', i === s.right); }); $('bSkipQ').hidden = true; $('bOpen').hidden = false; $('bOpen').scrollIntoView({ block: 'end', behavior: 'smooth' }); }
$('bSkipQ').onclick = () => { if (!stop().aim) st.misses++; save(); good(!stop().aim); };
function aimStep() {
  const s = stop(), el = $('aim'); if (!s.aim || solved || !el || nav.heading === null) { aimAt = 0; return; } const now = performance.now(), dt = aimAt ? now - aimAt : 0; aimAt = now;
  const from = nav.src === 'gps' ? nav.pos : s, off = turn(nav.heading, bearing(from, s.aim)); el.querySelector('.m').style.left = `${50 + Math.max(-48, Math.min(48, off * 0.8))}%`;
  if (Math.abs(off) < 11) { aimHeld += dt; if (aimHeld > 150) say(t('onAim'), ''); } else { aimHeld = Math.max(0, aimHeld - dt * 2); if ($('qSay').textContent) say('', ''); } el.querySelector('.f').style.width = `${Math.min(100, aimHeld / 18)}%`; if (aimHeld > 1800) good();
}
$('bListen').onclick = () => { const s = stop(), u = speak(t(s.story), st.lang); $('bListen').textContent = u ? t('stop') : t('listen'); if (u) u.onend = () => { $('bListen').textContent = t('listen'); }; };

// ---- the echo ----
let shot = false, played = {}, capT;
const cap = (x) => { $('eCap').textContent = x; };
function clearStill() { const i = $('still'); if (i.src) URL.revokeObjectURL(i.src); i.removeAttribute('src'); i.hidden = true; }
async function openEcho(made, s) {
  if (!stage) return go('facts'); wake(); quiet(); shot = false; played = {}; stage.stop(); clearStill();
  const m = stage.askMotion(); go('echo'); $('polar').hidden = true; $('yr').hidden = !made.scrub; $('scrub').hidden = !made.scrub; $('bNext').className = checking ? 'lit' : ''; $('bBg').hidden = true;
  const mo = await m; const cam = demo ? false : await stage.openCamera(); if (cur !== 'echo') { stage.stop(); return; } world.className = cam ? '' : 'night'; $('bBg').hidden = cam; $('bCentre').style.visibility = mo && cam ? '' : 'hidden';
  stage.show(made); stage.lift = made.world ? 0 : 0.13; stage.s = s; const mission = () => { $('eCap').innerHTML = ''; const b = document.createElement('b'); b.textContent = `${t('photoT')}: `; $('eCap').append(b, t(s.photo)); };
  if (cam || checking) mission(); else cap(t('noCam')); clearTimeout(capT); capT = setTimeout(() => { if (cur === 'echo') cap(stage.sensing ? t('drag2') : made.world ? t('dragW') : t('drag')); capT = setTimeout(() => cur === 'echo' && mission(), 4500); }, 6500);
  stage.mission = mission; acts();
}
const ctx = { s: S, buzz, cap: (x) => { clearTimeout(capT); cap(t(x)); capT = setTimeout(() => cur === 'echo' && stage.mission?.(), 7500); }, year: (y) => { $('yr').textContent = y; }, done: (id) => { played[id] = 'done'; if (cur === 'echo') { $('bNext').className = 'lit'; acts(); } if (id === 'fin') $('end').dataset.fin = 1; } };
function acts() {
  const m = stage?.made, el = $('acts'); el.innerHTML = ''; if (!m) return;
  for (const a of m.acts) {
    const n = played[a.id + '#'] || 0, over = n >= (a.n || 1); if (a.after && played[a.after] !== 'done') continue; if (over && !(a.again && played[a.id] === 'done')) continue;
    const L = a[st.lang], b = document.createElement('button'); b.className = 'go'; b.textContent = L[Math.min(n, L.length - 1)]; b.id = 'act-' + a.id;
    b.onclick = () => { if (b.disabled) return; wake(); const k = played[a.id + '#'] || 0; if (a.again) { played[a.id] = ''; played[a.id + '#'] = 0; } played[a.id + '#'] = (a.again ? 0 : k) + 1; if (a.loop) { played[a.loop] = ''; played[a.loop + '#'] = 0; setTimeout(() => { played[a.id + '#'] = 0; if (cur === 'echo') acts(); }, 4500); } a.run(a.again ? 0 : k); b.disabled = true; b.style.opacity = 0.5; if ((a.n || 1) > k + 1) setTimeout(acts, 1700); else setTimeout(() => { if (played[a.id] !== 'done') el.innerHTML = ''; }, 250); };
    el.append(b);
  }
}
setInterval(() => { const s = stage?.made?.scrub; if (s && cur === 'echo' && document.activeElement !== $('scrub')) $('scrub').value = s.get(); }, 120);
$('scrub').oninput = (e) => { stage?.made?.scrub?.set(+e.target.value); }; $('scrub').onchange = (e) => e.target.blur();
$('bOpen').onclick = () => { checking = false; const s = stop(); openEcho(SCENES[s.id](ctx), s); };
$('bCentre').onclick = () => { S.tap(); stage.place(); };
$('fBg').onchange = (e) => { const f = e.target.files[0]; if (!f) return; const i = $('still'); clearStill(); i.src = URL.createObjectURL(f); i.hidden = false; world.className = ''; e.target.value = ''; };
$('bShot').onclick = async () => {
  if (!stage?.made) return; S.shutter(); $('flash').className = ''; void $('flash').offsetWidth; $('flash').className = 'go2';
  const s = stage.s, d = new Date().toLocaleDateString(st.lang === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), still = $('still').hidden ? null : $('still');
  const blob = await stage.snap(t(s.name), `Destierro · ${checking ? '' : `${t('day')} ${st.i + 1} · `}${d}`, still); if (!checking) { await putPic(st.i, blob); $('bNext').className = 'lit'; } shot = true;
  const p = $('polar'), im = p.querySelector('img'); if (im.src) URL.revokeObjectURL(im.src); im.src = URL.createObjectURL(blob); p.hidden = false; cap(checking ? '' : t('kept')); setTimeout(() => { p.hidden = true; if (cur === 'echo') stage.mission?.(); }, 2600);
};
$('bNext').onclick = () => { clearTimeout(capT); if (checking) { checking = false; go('phone'); } else { S.good(); go('facts'); } };

// ---- reward ----
function facts() {
  const s = stop(); $('fPiece').textContent = t('piece', { n: st.i + 1 }); $('fName').textContent = t(s.name); $('fSword').innerHTML = `<g transform="translate(20 45)">${swordSVG(st.i + 1, st.i)}</g>`; setTimeout(() => cur === 'facts' && (S.clang(), buzz(70)), 600);
  $('fList').innerHTML = s.facts.map(([k, f]) => `<div class="fact ${k === 'legend' ? 'l' : ''}"><b>${t('t_' + k)}</b><p>${f[st.lang]}</p></div>`).join(''); $('bOn').textContent = st.i === 8 ? t('finish') : t('onward');
}
$('bOn').onclick = () => { const s = stop(), i = st.i; st.i++; st.shown = 0; nav.origin(s); save(); if (i === 8) return go('end'); go(s.truce ? 'truce' : 'seek'); };
function truce() { S.tune('sea'); } $('bRide').onclick = () => { wake(); go('seek'); };

// ---- finale ----
let posterBlob;
async function end() {
  st.done = true; save(); world.className = 'night'; if (stage) { stage.stop(); const s = SCENES.tizona(ctx); s.view = [0.4, 0.22]; stage.show(s); stage.zoom = 0.66; stage.points(stage.scale); stage.lift = 0.31; }
  const w = st.hints + st.misses, rank = w <= 3 ? 0 : w <= 9 ? 1 : 2; $('eRank').textContent = UI.ranks[rank][st.lang];
  $('eStats').innerHTML = [[clock(), t('time')], [w, t('helps')], [pics.size, t('shots')]].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
  posterBlob = await poster(UI.ranks[rank][st.lang]); const im = $('poster'); if (im.src) URL.revokeObjectURL(im.src); im.src = URL.createObjectURL(posterBlob);
}
async function poster(rank) {
  try { await Promise.all([document.fonts.load("600 60px 'Grenze Gotisch'"), document.fonts.load("500 30px 'Alegreya Sans'")]); } catch {}
  const c = document.createElement('canvas'), W = c.width = 1200, H = c.height = 1960, x = c.getContext('2d'); x.fillStyle = '#2a0a13'; x.fillRect(0, 0, W, H); x.fillStyle = '#720e1f'; x.fillRect(0, 0, W, 330);
  for (let i = 0; i < 16; i++) { x.fillStyle = '#8f1a2d'; x.beginPath(); x.roundRect(20 + i * 74, 318, 50, 12, 4); x.fill(); }
  x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.font = "600 190px 'Grenze Gotisch', serif"; x.fillText('Destierro', 56, 200); x.font = "500 38px 'Alegreya Sans', sans-serif"; x.fillStyle = '#f3d9c4'; x.fillText(`Burgos, ${new Date().toLocaleDateString(st.lang === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. ${rank}, ${clock()}`, 60, 272);
  for (let i = 0; i < 9; i++) { const X = 40 + (i % 3) * 380, Y = 370 + Math.floor(i / 3) * 500, w = 360, h = 420; x.fillStyle = '#45131f'; x.fillRect(X, Y, w, h); const b = pics.get(i); if (b) try { const im = await createImageBitmap(b), k = Math.max(w / im.width, h / (im.height * 0.87)); x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.drawImage(im, X + (w - im.width * k) / 2, Y + (h - im.height * 0.87 * k) / 2, im.width * k, im.height * k); x.restore(); } catch {} x.fillStyle = '#f6ede2'; x.font = "700 27px 'Alegreya Sans', sans-serif"; x.fillText(`${i + 1}. ${t(STOPS[i].name)}`, X, Y + h + 36, w); }
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
}
$('bSave').onclick = async () => {
  if (!posterBlob) return; const name = 'Destierro Burgos.jpg', f = new File([posterBlob], name, { type: 'image/jpeg' });
  try { const d = await window.claude?.use?.('downloads'); if (d) { await d.save({ filename: name, data: posterBlob }); $('saveSay').textContent = t('saved'); return; } } catch { $('saveSay').textContent = t('noSave'); return; }
  try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: 'Destierro' }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  if (window.claude) { $('saveSay').textContent = t('noSave'); return; } const a = document.createElement('a'); a.href = URL.createObjectURL(posterBlob); a.download = name; a.click(); $('saveSay').textContent = t('saved');
};
$('bAlbum').onclick = () => { const g = $('shots'); g.innerHTML = ''; if (!pics.size) g.textContent = t('noPh'); [...pics].sort((a, b) => a[0] - b[0]).forEach(([, b]) => { const i = new Image(); i.src = URL.createObjectURL(b); i.alt = ''; g.append(i); }); $('album').showModal(); };
$('bClose').onclick = () => $('album').close();

// ---- rehearsal walker ----
if (demo) {
  nav.startGPS = () => {}; nav.startSensors = async () => true; nav.gps = 'ok'; nav.src = 'gps'; nav.pos = { ...START, acc: 6 }; nav.heading = 0; let run = false;
  const { move } = await import('./nav.js'); window.hunt = { nav, get st() { return st; }, stage, go, walk: (v) => { run = v; } };
  setInterval(() => { if (!run || cur !== 'seek') return; const v = nav.to(stop()); nav.feedHeading(v.b + Math.sin(Date.now() / 700) * 14); nav.pos = { ...move(nav.pos, 6, v.b), acc: 6 }; nav.fire(); }, 60);
}
labels(); await loadPics(); go('home');
if ('serviceWorker' in navigator && location.protocol === 'https:' && top === self && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => {});
window.ready = 1;
setTimeout(() => loadCathedral().catch(() => {}), 1500); // fetched early, while there is signal
