import { intro, partsEs } from './es.js';
import { recordings } from './recordings.js';
import { Guide } from './guide.js';
import { reading } from './santamaria.js';
import { STOPS, PREAMBLE } from './stops.js'; import { OldMap } from './map.js'; import { Nav, dist } from './nav.js';
const $ = (i) => document.getElementById(i), KEY = 'burgos-survey-jesuitas', load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, st = { at: 0, seen: [], ...load() }, save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
st.at = Math.max(0, Math.min(STOPS.length - 1, st.at | 0));
const nav = new Nav(), map = new OldMap($('sheet')); map.at = st.at; map.seen = new Set(st.seen); let cur = 0, pk = 0, screen = 'open', told = -1, toastT;
let current = STOPS[0];

st.lang ||= /^es\b/i.test(navigator.language || '') ? 'es' : 'en';
const spanish = () => st.lang === 'es';
const tr = (en, es) => spanish() ? es : en;
const PC = () => current.pics[pk], when = (p) => p.year === 1979 ? tr('October 1979','Octubre de 1979') : spanish() ? (p.year === 1863 ? 'Foto de 1863' : p.year < 1800 ? `Grabado de ${p.year}` : `Foto hacia ${p.year}`) : (p.year === 1863 ? 'Photographed in 1863' : p.year < 1800 ? `Engraved in ${p.year}` : `Photographed about ${p.year}`);
const toast = (t, ms = 5000) => { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, ms); };

const guide = new Guide($('listen'), $('sound'), toast);

const preGuide = new Guide($('prelisten'), $('introSound'), toast);
const saveBed = value => { st.bed = value; save(); };
const langCode = () => spanish() ? 'es' : 'en';
function dim() {
  $('startDim').setAttribute('aria-pressed', String(!!st.dim));
  document.documentElement.classList.toggle('dim', !!st.dim);
  $('dim').setAttribute('aria-pressed', String(!!st.dim));
}
dim();
$('startDim').onclick = $('dim').onclick = () => { st.dim = !st.dim; dim(); save(); };
for (const id of ['en', 'es']) $(id).onclick = () => {
  const pos = $('stop').scrollTop;
  st.lang = id;
  save();
  translate();
  open(cur, false);
  $('stop').scrollTop = pos;
};
for (const input of document.querySelectorAll('[data-track]')) {
  const id = input.dataset.track;
  input.value = st.levels?.[id] ?? input.defaultValue;
  const adjust = () => [guide, preGuide].forEach(g => g.setLevel(id, Number(input.value) / 100));
  adjust();
  input.oninput = () => {
    adjust();
    st.levels ||= {};
    st.levels[id] = Number(input.value);
    save();
  };
}

// ---- Reading aloud, sentence by sentence ----------------------------------------------
function text(el, paras) {
  el.replaceChildren();
  const spans = [];
  for (const paragraph of paras) {
    const p = document.createElement('p');
    for (const line of paragraph.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [paragraph]) {
      const span = document.createElement('span');
      span.className = 's';
      span.textContent = line;
      p.append(span);
      spans.push(span);
    }
    el.append(p);
  }
  return spans;
}

let returning = false;
function translate() {
  document.documentElement.lang = langCode();
  for (const f of $('open').querySelectorAll('footer')) f.hidden = f.lang !== langCode();
  $('startEs').setAttribute('aria-pressed', String(spanish()));
  $('startEn').setAttribute('aria-pressed', String(!spanish()));
  $('startDim').textContent = tr('Night','Noche');
  $('open').querySelector('h1').textContent = tr('The Burgos Survey','Burgos a pie');
  $('open').querySelector('.sub').textContent = tr('Eleven centuries on foot. 27 stops, about 8 km. Start at the flag by Jesuitas.', 'Once siglos a pie. 27 paradas y unos 8 km. Empieza en la bandera junto a Jesuitas.');
  $('begin').textContent = returning ? tr('Back to the map','Volver al mapa') : st.seen.length ?
    tr(`Continue at stop ${st.at+1}`,`Seguir en la parada ${st.at+1}`) : tr('Begin the walk','Empezar el paseo');
  $('about').textContent = tr('About','Inicio');
  $('whole').textContent = tr('Route','Ruta');
  $('find').textContent = tr('Show the way','Ver camino');
  label();
  preGuide.close();
  preGuide.prepare(langCode(), text($('pre'), spanish() ? intro : PREAMBLE), st.bed !== false, saveBed, 'intro');
}
$('startEs').onclick = () => { st.lang='es'; save(); translate(); };
$('startEn').onclick = () => { st.lang='en'; save(); translate(); };

// ---- Screens -----------------------------------------------------------------------------
function go(n) {
  if (screen === 'stop' && n !== 'stop') guide.close();
  if (screen === 'open' && n !== 'open') preGuide.close();
  $('map').setAttribute('aria-hidden', String(n !== 'map'));
  $('stop').classList.remove('enter');
  $('toast').hidden = true; if (screen === 'pic' && n !== 'pic') cancelAnimationFrame(za); if (screen === 'ar' && n !== 'ar') endAR(); if (screen === 'church' && n !== 'church') church?.stop(); screen = n; $('open').classList.toggle('on', n === 'open'); for (const s of ['stop', 'pic', 'ar', 'church']) $(s).hidden = s !== n; n === 'map' ? map.start() : map.stop(); if (n === 'map') { map.dirty = 1; card(); } }
const metres = (m) => (m < 1000 ? `${Math.round(m / 5) * 5} m` : `${(m / 1000).toFixed(1)} km`);
function card() {
  const s = reading(STOPS[st.at],st.lang); $('cy').textContent = s.y; $('ct').textContent = `${s.n}. ${s.t}`; $('ca').textContent = s.at; const near = nav.pos && nav.src === 'gps' && nav.gps === 'ok' ? dist(nav.pos, s) : null;
  const here = near !== null && nav.arrived(s);
  if (here) { $('far').textContent = tr('You are here.', 'Ya estás aquí.'); if (told !== st.at) { told = st.at; navigator.vibrate?.([120, 60, 200]); toast(tr(`You have reached ${s.at}. The year is ${s.y}.`,`Has llegado a ${s.at}. Año ${s.y}.`), 9000); try { if (document.hidden && Notification.permission === 'granted') navigator.serviceWorker?.ready.then((r) => r.showNotification(`${s.y}: ${s.t}`, { body: tr(`You have reached ${s.at}.`,`Has llegado a ${s.at}.`), icon: 'icon-192.png', tag: 'burgos' })); } catch {} } }
  else if (near !== null) $('far').textContent = near > 6000
    ? tr(`You are ${metres(near)} from Burgos. You can still open every stop.`,`Estás a ${metres(near)} de Burgos. Puedes abrir todas las paradas.`)
    : tr(`${metres(near)} away in a straight line. Follow the red line.`,`A ${metres(near)} en línea recta. Sigue el trazo rojo.`);
  else {
    const point = ([lat,lng]) => ({lat,lng});
    const d = metres(s.leg.slice(1).reduce((m,v,i) => m+dist(point(s.leg[i]),point(v)),0));
    const leg = s.n === 1 ? tr(`Start at Jesuitas. ${d} on foot to Casa de Miranda.`,`Salida junto a Jesuitas. ${d} a pie hasta la Casa de Miranda.`)
      : tr(`${d} on foot from stop ${s.n-1}.`,`${d} a pie desde la parada ${s.n-1}.`);
    const status = nav.gps === 'denied' ? tr('Your location is switched off for this page.','La ubicación está desactivada.')
      : nav.gps === 'wait' ? tr('Looking for you…','Buscando tu posición…') : '';
    $('far').textContent = (leg+' '+status).trim();
  }
  $('here').textContent = here ? tr('Step into ','Viajar a ') + s.y : tr('Open this stop','Abrir parada');
  mapPadding();
}
nav.addEventListener('change', () => { if (nav.pos) map.setMe(nav.pos.lat, nav.pos.lng, nav.pos.acc, nav.heading); if (screen === 'map') card(); });
setInterval(() => { if (nav.pos && screen === 'map') map.setMe(nav.pos.lat, nav.pos.lng, nav.pos.acc, nav.heading); }, 80);
function open(i, enter = true) {
  guide.close();
  cur = i;
  const s = current = reading(STOPS[i], st.lang);
  const lang = spanish() ? 'es' : 'en';
  $('languagesStop').hidden = false;
  for (const id of ['stop', 'pic', 'ar']) $(id).lang = lang;
  $('nearby').hidden = !['santamaria','cid','sarmental','consulado','mayor','mirador','retablo'].includes(s.id);
  for (const id of ['en', 'es']) $(id).setAttribute('aria-pressed', String(id === lang));
  $('listen').onclick = () => guide.toggleVoice();
  $('dim').textContent = tr('Night', 'Noche');
  $('loadLabel').textContent = tr('Adjust sound', 'Ajustar sonido');
  $('riverLabel').textContent = s.id === 'santamaria' ? tr('River and footsteps', 'Río y pasos') : tr('Ambience','Ambiente');
  $('organLabel').textContent = s.id === 'santamaria' ? tr('Organ', 'Órgano') : tr('Music','Música');
  $('lookTitle').textContent = tr('Look closely', 'Fíjate bien');
  $('sureTitle').textContent = tr('How sure are we?', '¿Qué sabemos con certeza?');
  $('hold').textContent = tr('Hold the old picture up to the real place', 'Compara la foto con lo que ves delante');
  $('tomap').textContent = tr('Map', 'Mapa');
  $('pfit').textContent = tr('Full picture', 'Foto entera');
  $('pback').textContent = $('aback').textContent = tr('Back', 'Volver');
  $('pnext').textContent = tr('Next detail', 'Otro detalle');
  $('phold').textContent = tr('Hold it up here', 'Ver con la cámara');
  $('place').textContent = tr('Place again', 'Recolocar');
  $('shoot').textContent = tr('Take the picture', 'Hacer la foto');
  const ends = $('ar').querySelectorAll('.ends span');
  ends[0].textContent = tr('Today', 'Hoy');
  ends[2].textContent = tr('See through', 'Transparente');
  ends[3].textContent = tr('Solid', 'Opaca');
  $('wipe').setAttribute('aria-label', tr('Slide between today and the old photograph', 'Desliza entre el presente y la foto antigua'));
  $('fade').setAttribute('aria-label', tr('How solid the old photograph is', 'Opacidad de la foto antigua'));
  $('sy').textContent = s.y; $('st').textContent = s.t; $('sa').textContent = `${tr('Stop', 'Parada')} ${s.n} ${tr('of', 'de')} ${STOPS.length} · ${s.at}`;
  const h = $('hero'); h.innerHTML = ''; const lab = document.createElement('span'); lab.className = 'ui'; pk = 0; const p0 = s.pics[0]; if (p0) { const im = document.createElement('img'); im.src = p0.url; im.alt = `${s.at}, ${p0.year}`; if (p0.pos) im.style.objectPosition = p0.pos; h.append(im); lab.textContent = `${when(p0)} · ${tr('Tap to explore', 'Toca para explorar')}`; } else { const c = document.createElement('canvas'); c.width = 900; c.height = 700; h.append(c); map.detail(i, c); lab.textContent = tr('This spot on the 1877 map','Este lugar en el plano de 1877'); } h.append(lab); h.disabled = !p0; $('more').innerHTML = ''; $('more').hidden = s.pics.length < 2; s.pics.forEach((p, j) => { if (!j) return; const b = document.createElement('button'), im = document.createElement('img'); im.src = p.url; im.alt = ''; b.append(im, `${tr('Another old picture', 'Otra imagen histórica')} · ${when(p)}`); b.onclick = () => pic(j); $('more').append(b); });
  guide.prepare(lang, text($('story'), s.s), st.bed !== false, saveBed, s.id);
  $('recordings').hidden = $('sound').hidden;
  for (const input of document.querySelectorAll('[data-track]')) input.parentElement.hidden = !guide.layers[input.dataset.track];
  const duration = !guide.synthetic && recordings[lang]?.[s.id];
  $('mins').textContent = duration ? Math.floor(duration/60)+':'+String(duration%60).padStart(2,'0')+tr(' · Synthetic narration · English',' · Narración sintética · Español') : tr('Device voice · English','Voz del dispositivo · Español');
  $('hold').hidden = !p0;
  $('model').hidden = !s.church;
  $('model').textContent = tr('Explore the Cathedral in 3D','Explorar la catedral en 3D');
  if (!$('nearby').hidden) {
    const targets = {
      sarmental: [3,'The large building to the left of the steps has disappeared. Where would the old archbishop’s palace stand today?', 'El edificio grande a la izquierda de la escalinata ha desaparecido. ¿Dónde estaría hoy el antiguo palacio arzobispal?'],
      consulado: [3,'Imagine the riverbank as a place to work. Find the laundry drying below the promenade.', 'Imagina la orilla como lugar de trabajo. Busca la colada que se secaba bajo el paseo.'],
      mayor: [6,'Where did the animals wait on market day? Line up the bronze king and look for the mules.', '¿Dónde esperaban los animales los días de mercado? Alinea al rey de bronce y busca las mulas.'],
      mirador: [0,'Compare the ruins on the hill with the roofs of the castle in 1572.', 'Compara las ruinas del cerro con los tejados del castillo en 1572.'],
      retablo: [0,'Look for the gap between the church and the houses in the lower town. How much is still open today?', 'Busca el espacio entre la iglesia y las casas de la parte baja. ¿Cuánto queda libre hoy?'],
      santamaria:[s.pics[0].dots.findIndex(d => d[2] === 'Posters' || d[2] === 'Carteles')],
      cid:[1]
    };
    const [target,en,es] = targets[s.id];
    $('posters').onclick = () => { pic(0); detail(target); };
    $('nearbyTitle').textContent = tr('What was here?', '¿Qué había aquí?');
    $('nearbyText').textContent = tr(
      'Look up above the arch. The council used to meet in that room. Now look down at the foot of the tower in Laurent’s photograph. Can you spot where people put up posters in 1863?',
      'Mira encima del arco. En esa sala se reunía el concejo. Ahora baja la vista hasta el pie de la torre en la foto de Laurent. ¿Ves dónde pegaban los carteles en 1863?'
    );
    $('posters').textContent = tr('Find the posters in the photo', 'Ver los carteles en la foto');
    if (en) {
      $('nearbyText').textContent = tr(en,es);
      $('posters').textContent = tr('Show me the detail','Ver el detalle');
    }
    if (s.id === 'cid') {
      $('nearbyText').textContent = tr(
        'Find the Teatro Principal. Now look across the square and imagine it without the bronze horse. Around 1900, travellers boarded coaches here. Can you spot the driver above the carriage?',
        'Busca el Teatro Principal. Mira la plaza e imagínala sin el caballo de bronce. Hacia 1900, aquí se subía a las diligencias. ¿Ves al cochero en lo alto del carruaje?');
      $('posters').textContent = tr('Find the driver in the photo','Ver al cochero en la foto');
    }
  }
  $('look').innerHTML = ''; for (const l of s.look) { const li = document.createElement('li'); li.textContent = l; $('look').append(li); } $('sure').textContent = s.sure; $('src').innerHTML = ''; $('src').append(tr('Sources', 'Fuentes')); for (const [n, u] of s.src) { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.textContent = n; $('src').append(a); }
  $('next').textContent = i < STOPS.length - 1 ? `${tr('Next', 'Siguiente')} · ${STOPS[i + 1].y}` : tr('Back to the map','Volver al mapa'); go('stop');
  if (enter) $('stop').classList.add('enter');
  $('stop').scrollTop = 0;
}
function done(i) { if (!st.seen.includes(i)) st.seen.push(i); map.seen.add(i); st.at = Math.min(STOPS.length - 1, i + 1); map.at = st.at; save(); }
$('next').onclick = () => { done(cur); if (nav.gps !== 'ok') nav.origin(STOPS[cur]); go('map'); map.size(); map.leg(); };
$('tomap').onclick = () => {
  go('map');
  if (!map.W) { map.size(); map.leg(); map.v = { ...map.dest }; map.dest = null; }
}; $('here').onclick = () => open(st.at); $('find').onclick = () => map.leg(); $('whole').onclick = () => { map.all(); label(); }; $('about').onclick = () => { returning = true; translate(); go('open'); };
const label = () => { $('follow').textContent = map.follow ? tr('Stop following','Dejar de seguir') : tr('Follow me','Seguirme'); }; $('follow').onclick = () => { if (!nav.pos || nav.src !== 'gps') { nav.startSensors(); nav.startGPS(); return toast(nav.gps === 'denied' ? tr('Allow location for this page in your browser settings, then tap again.','Activa la ubicación en tu navegador y vuelve a pulsar.') : tr('Looking for your position. Tap again in a moment.','Buscando tu posición. Vuelve a pulsar en unos segundos.')); } if (!map.near()) return toast(tr('You are off the edge of this map.','Estás fuera de este plano.')); map.follow = !map.follow; if (map.follow) map.v.z = Math.max(map.v.z, 0.9); label(); }; map.addEventListener('free', label);
map.addEventListener('pin', (e) => { st.at = e.detail; map.at = st.at; save(); card(); map.leg(); });
function mapPadding() {
  map.pad = [$('about').parentElement.offsetHeight + 10, $('card').offsetHeight || 220];
}
map.addEventListener('size', mapPadding);
if ('ResizeObserver' in window) new ResizeObserver(mapPadding).observe($('card'));
$('prelisten').onclick = () => preGuide.toggleVoice();
$('begin').onclick = async () => { preGuide.close(); const m = nav.startSensors(); nav.startGPS(); try { if (window.Notification?.permission === 'default') Notification.requestPermission(); } catch {} try { (await window.claude?.use?.('permissions'))?.request?.(['motion']); } catch {} go('map'); map.size(); mapPadding(); map.leg(); map.v = { ...map.dest }; map.dest = null; await m; try { await navigator.wakeLock?.request('screen'); } catch {} setTimeout(() => { if (nav.gps === 'denied' || nav.gps === 'none') toast(tr('No location here, so tap the numbers on the map to move along the route.','Sin ubicación. Toca los números del plano para seguir la ruta.'), 8000); }, 1500); };

// ---- The old picture, close up ---------------------------------------------------------
const Z = { x: 0, y: 0, k: 1, i: -1 }; const draw = () => { $('pimg').style.transform = `translate(${Z.x}px,${Z.y}px) scale(${Z.k})`; document.querySelectorAll('.dot').forEach((d, i) => { const w = PC(), p = w.dots[i]; d.style.left = Z.x + p[0] * w.w * Z.k + 'px'; d.style.top = Z.y + p[1] * w.h * Z.k + 'px'; }); };
let za; const glide = (x, y, k) => { const a = { ...Z }, t0 = performance.now(), T = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 650; cancelAnimationFrame(za); const f = (n) => { const u = Math.min(1, (n - t0) / T), e = u * u * (3 - 2 * u); Z.k = a.k + (k - a.k) * e; Z.x = a.x + (x - a.x) * e; Z.y = a.y + (y - a.y) * e; draw(); if (u < 1) za = requestAnimationFrame(f); }; za = requestAnimationFrame(f); };
const caption = $('pic').querySelector('.sheet');
function framePicture(instant = false) {
  cancelAnimationFrame(za);
  const p = PC(), dot = p.dots[Z.i], zone = $('pzone');
  const top = $('pback').parentElement.offsetHeight + 8;
  const w = zone.clientWidth, h = Math.max(1, zone.clientHeight - top - caption.offsetHeight);
  const fit = Math.min(w / p.w, h / p.h);
  const k = dot ? Math.min(6, Math.max(w / p.w, h / p.h) * 2.1) : fit;
  const x = w / 2 - (dot?.[0] ?? 0.5) * p.w * k;
  const y = top + h / 2 - (dot?.[1] ?? 0.5) * p.h * k;
  if (instant) { Object.assign(Z, { x, y, k }); draw(); }
  else glide(x, y, k);
}
function detail(i, instant = false) {
  const p = PC(), dot = p.dots[i];
  Z.i = i;
  document.querySelectorAll('.dot').forEach((d, j) => d.classList.toggle('on', j === i));
  $('pt').textContent = dot ? dot[2] : p.year === 1979 ? when(p) : p.year === 1863 ? tr('6 January 1863', '6 de enero de 1863') : p.year < 1800 ? String(p.year) : `${tr('About', 'Hacia')} ${p.year}`;
  $('px').textContent = dot ? dot[3] : tr(`${p.dots.length} details are marked. Tap one, or pinch to look around.`, `Hay ${p.dots.length} detalles marcados. Toca uno o amplía la foto con dos dedos.`);
  caption.scrollTop = 0;
  framePicture(instant);
}
$('pfit').onclick = () => detail(-1);
addEventListener('resize', () => { if (screen === 'pic') framePicture(true); });
function pic(j = 0) { pk = j; const p = PC(); if (!p) return; go('pic'); const im = $('pimg'); im.src = p.url; im.alt = current.at; im.style.width = p.w + 'px'; im.style.height = p.h + 'px'; document.querySelectorAll('.dot').forEach((d) => d.remove()); p.dots.forEach((d, i) => { const b = document.createElement('button'); b.className = 'dot'; b.setAttribute('aria-label', d[2]); b.onclick = () => detail(i); $('pzone').append(b); }); $('pc').textContent = p.credit;
  $('rights').hidden = !p.source;
  if (p.source) {
    $('original').href = p.source;
    $('original').textContent = tr('Original image','Imagen original');
  }
  detail(-1, true); }
{ const P = new Map(), el = $('pzone'); let g0 = 0, mx, my; el.addEventListener('pointerdown', (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); g0 = 0; cancelAnimationFrame(za); }); const up = (e) => { P.delete(e.pointerId); g0 = 0; }; addEventListener('pointerup', up); addEventListener('pointercancel', up); const zoom = (r, cx, cy) => { const k = Math.max(Math.min(0.15, Z.k), Math.min(6, Z.k * r)); r = k / Z.k; Z.x = cx - (cx - Z.x) * r; Z.y = cy - (cy - Z.y) * r; Z.k = k; };
  addEventListener('pointermove', (e) => { const o = P.get(e.pointerId); if (!o || screen !== 'pic') return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { Z.x += dx; Z.y += dy; } else { const [a, b] = [...P.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]), cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2; if (g0) { zoom(g / g0, cx, cy); Z.x += cx - mx; Z.y += cy - my; } g0 = g; mx = cx; my = cy; } draw(); }); el.addEventListener('wheel', (e) => { e.preventDefault(); cancelAnimationFrame(za); zoom(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); draw(); }, { passive: false }); }
$('hero').onclick = () => pic(0); $('pback').onclick = () => back(); $('pnext').onclick = () => detail((Z.i + 1) % PC().dots.length); $('phold').onclick = () => hold(); $('hold').onclick = () => { pk = 0; hold(); };
const back = () => { const y = $('stop').scrollTop; go('stop'); $('stop').scrollTop = y; };

// ---- The old picture, held up to the real place --------------------------------------------
let stage, win;
async function hold() {
  const p = PC(); go('ar'); $('ay').textContent = $('athen').textContent = p.year; $('wipe').value = 1; $('fade').value = 0.85; $('amsg').textContent = tr('Opening the camera…', 'Abriendo la cámara…'); const mine = cur;
  const [{ Stage }, { oldWindow }] = await Promise.all([import('./stage.js'), import('./window.js')]); if (screen !== 'ar' || mine !== cur) return; stage ||= new Stage($('gl'), $('feed')); win = oldWindow(p); stage.show(win); stage.lift = 0.16; win.fade(0.85);
  const m = stage.askMotion(); try { await (await window.claude?.use?.('permissions'))?.request?.(['camera', 'motion']); } catch {} await m; const ok = await stage.openCamera(); if (screen !== 'ar') return stage.stop(); stage.place(); $('amsg').textContent = ok ? tr('Point at the real place. Drag to turn, pinch to resize, then slide between the years.', 'Apunta al lugar de la foto. Arrastra para girar, ajusta el tamaño con dos dedos y desliza entre las dos épocas.') : tr('The camera is not available in this window. Open the page in Safari or Chrome on your phone.', 'Cámara no disponible. Abre la página en Safari o Chrome en el móvil.');
}
function endAR() { stage?.stop(); win = null; }
$('wipe').oninput = (e) => { const v = +e.target.value, y = PC().year, n = new Date().getFullYear(); win?.set(v); $('ay').textContent = Math.round(n + (y - n) * v); }; $('fade').oninput = (e) => win?.fade(+e.target.value); $('place').onclick = () => stage?.place(); $('aback').onclick = back;
$('shoot').onclick = async () => { if (!win) return; const s = current, b = await stage.snap(`${s.at.split(',')[0]}, ${PC().year} ${tr('and today', 'y hoy')}`, PC().source ? 'LBM1948 · CC BY-SA 4.0 · '+PC().source : 'The Burgos Survey'); const f = new File([b], `burgos-${s.id}.jpg`, { type: 'image/jpeg' }); try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); toast(tr('Picture saved.', 'Foto guardada.')); };

// ---- The Cathedral -----------------------------------------------------------------------
let church, PARTS, part = -1;
async function cathedral() {
  go('church'); $('cn').textContent = tr('Fetching the model…','Cargando la maqueta…'); $('cw').textContent = $('ctext').textContent = '';
  if (!church) { try { const m = await import('./church.js'); PARTS = m.PARTS; church = new m.Church($('ccanvas')); await church.load(); } catch (e) { console.error(e); church = null; $('cn').textContent = tr('The model could not be loaded','No se pudo cargar la maqueta'); $('ctext').textContent = tr('Check your signal and try again.','Comprueba la conexión e inténtalo de nuevo.'); return; }
    church.onYear = (y, p) => { $('cyear').textContent = y; if (document.activeElement !== $('ctime')) $('ctime').value = p; }; church.onDone = () => { $('cplay').textContent = tr('Build it','Construir'); };
    const all = [{ n: 'Whole church' }, ...PARTS]; all.forEach((q, i) => { const b = document.createElement('button'); b.textContent = i ? `${i}. ${q.n}` : q.n; b.onclick = () => see(i - 1); $('parts').append(b); if (i) { const t = document.createElement('button'); t.className = 'tag'; t.textContent = i; t.setAttribute('aria-label', q.n); t.onclick = () => see(i - 1); $('tags').append(t); } });
    church.onFrame = () => { const sh = $('church').querySelector('.sheet').offsetHeight; church.shift = sh / 2 / (church.H || 1) * 0.85; [...$('tags').children].forEach((t, i) => { const [x, y, z] = church.project(...PARTS[i].at), off = z > 1 || church.p < 0.99 || y > church.H - sh - 20 || y < 60; t.style.display = off ? 'none' : ''; t.style.left = x + 'px'; t.style.top = y + 'px'; }); }; }
  if (screen !== 'church') return;
  $('cback').textContent = tr('Back','Volver');
  $('cpan').textContent = church.panMode ? tr('Turn','Girar') : tr('Move','Mover');
  $('ctime').setAttribute('aria-label',tr('Year of building','Año de construcción'));
  $('cplay').textContent = tr('Build it','Construir');
  $('parts').firstChild.textContent = tr('Whole church','Catedral completa');
  PARTS.forEach((p,i) => {
    const name = tr(p.n,partsEs[p.id][0]);
    $('parts').children[i+1].textContent = (i+1)+'. '+name;
    $('tags').children[i].setAttribute('aria-label',name);
  });
  $('collapse').textContent = tr('Hide details','Ocultar detalles');
  $('church').classList.remove('compact');
  $('collapse').setAttribute('aria-expanded','true');
  church.start(); see(-1);
}
function see(i) { part = i; [...$('parts').children].forEach((b, j) => { b.classList.toggle('on', j === i + 1); if (j === i + 1) $('parts').scrollTo({ left: b.offsetLeft - 60, behavior: 'smooth' }); }); [...$('tags').children].forEach((t, j) => t.classList.toggle('on', j === i)); const original = PARTS[i];
  const [n,y,x] = original && spanish() ? partsEs[original.id] : [];
  const p = n ? {...original,n,y,x} : original; $('cn').textContent = p ? p.n : tr('The Cathedral at work','La catedral en obras'); $('cw').textContent = p ? p.y : tr('First stone, 20 July 1221','Primera piedra, 20 de julio de 1221'); $('ctext').textContent = p ? p.x : tr('Drag to turn. Two fingers move and zoom. Tap a number to visit a part, or press Build it to watch five centuries of work.','Arrastra para girar. Con dos dedos puedes mover y ampliar. Toca un número para explorar una parte o pulsa Construir para ver cinco siglos de obras.'); if (p && church.p < 0.99) { church.run = 0; church.set(1); $('cplay').textContent = tr('Build it','Construir'); } church.fly(p ? p.v : { x: 6, y: 22, z: 4, az: 0.55, el: 0.3, d: 158 }); }
$('collapse').onclick = () => {
  const hidden = $('church').classList.toggle('compact');
  $('collapse').setAttribute('aria-expanded',String(!hidden));
  $('collapse').textContent = hidden ? tr('Details','Detalles') : tr('Hide details','Ocultar detalles');
};
$('model').onclick = cathedral; $('cback').onclick = back; $('cplay').onclick = () => { if (!church) return; if (church.run) { church.run = 0; $('cplay').textContent = tr('Go on','Continuar'); } else { church.build(); $('cplay').textContent = tr('Stop','Pausa'); if (part >= 0) see(-1); } }; $('ctime').oninput = (e) => { if (church) { church.run = 0; $('cplay').textContent = tr('Go on','Continuar'); church.set(+e.target.value); } }; $('ctime').onchange = (e) => e.target.blur(); $('cpan').onclick = () => { if (!church) return; church.panMode = !church.panMode; $('cpan').textContent = church.panMode ? tr('Turn','Girar') : tr('Move','Mover'); };

translate();
if ('serviceWorker' in navigator && location.hostname.endsWith('github.io')) navigator.serviceWorker.register('sw.js').catch(() => {});
window.survey = { nav, map, open, go, STOPS, get church() { return church; }, ready: 1 };

$('map').setAttribute('aria-hidden', 'true');
$('sample').onclick = () => open(STOPS.findIndex(s => s.id === 'santamaria'));
if (window.location.hash === '#santamaria') $('sample').click();
