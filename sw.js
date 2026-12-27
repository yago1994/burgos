// Keeps the whole walk on the phone, so a dead spot in the old town does not stop it.
const CUES = 'intro miranda santamaria cid cordon sanjuan haro capitania sangil flora tenebregosa esteban retablo mirador sanmartin solar empecinado fgonzalez celestina coroneria llana paloma sarmental catedral gadea isla consulado mayor'.split(' ');
const V = 'burgos-survey-6', FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'vendor/three.module.min.js', ...['app', 'es', 'recordings', 'beds', 'guide', 'santamaria', 'cathedral', 'church', 'legs', 'map', 'nav', 'stage', 'stops', 'window'].map((f) => `js/${f}.js`), 'js/cathedral.json', ...['es', 'en'].flatMap((l) => CUES.map((id) => `audio/${l}/${id}.json`)), ...['map', 'teatro1979', 'puente1979', 'arco', 'coaches', 'cordon', 'fgonzalez', 'hill', 'plaza', 'river', 'sarmental', 'city1572', 'gate1900', 'apse1900', 'pellejeria', 'esteban1900'].map((f) => `old/${f}.jpg`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => /^(destierro|burgos)-/.test(n) && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
// Mobile media elements use byte ranges. Cache the full track only when requested.
async function track(request) {
  const cache = await caches.open(V);
  const url = request.url;
  let full = await cache.match(url);
  if (!full) {
    full = await fetch(url);
    if (full.status !== 200) return full;
    try { await cache.put(url, full.clone()); } catch { /* Playback still works without space. */ }
  }
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('Range') || '');
  if (!range) return full;
  const data = await full.blob(), start = Number(range[1]);
  const end = range[2] ? Math.min(Number(range[2]), data.size - 1) : data.size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${data.size}` } });
  return new Response(data.slice(start, end + 1), { status: 206, headers: {
    'Accept-Ranges': 'bytes', 'Content-Type': data.type || 'audio/mp4',
    'Content-Length': String(end - start + 1), 'Content-Range': `bytes ${start}-${end}/${data.size}`
  } });
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return; const mine = u.origin === location.origin, font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname); if (!mine && !font) return;
  if (mine && u.pathname.endsWith('.m4a')) { e.respondWith(track(e.request)); return; }
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(V).then((c) => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then((c) => (c[0] ? c[0].focus() : self.clients.openWindow('./')))); });
