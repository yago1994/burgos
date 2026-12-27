// Keeps the whole walk on the phone, so a dead spot in the old town does not stop it.
const V = 'burgos-survey-2', FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'vendor/three.module.min.js', ...['app', 'cathedral', 'church', 'legs', 'map', 'nav', 'stage', 'stops', 'window'].map((f) => `js/${f}.js`), 'js/cathedral.json', ...['map', 'arco', 'coaches', 'cordon', 'fgonzalez', 'hill', 'plaza', 'river', 'sarmental', 'city1572', 'gate1900', 'apse1900', 'pellejeria', 'esteban1900'].map((f) => `old/${f}.jpg`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => /^(destierro|burgos)-/.test(n) && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return; const mine = u.origin === location.origin, font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname); if (!mine && !font) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(V).then((c) => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then((c) => (c[0] ? c[0].focus() : self.clients.openWindow('./')))); });
