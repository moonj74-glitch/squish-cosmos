/* Squish Cosmos 3D world: offline support. Network first (so a new upload is used as soon as it is reachable); when the
   network is gone, the last copy of each file is used. Only this folder's own files are cached; nothing else is touched. */
const CACHE = 'sqc-world-v12-3';
const FILES = ['./', 'index.html', 'three.min.js', 'curriculum.js', 'legacy.js', 'from2d.js', 'benches.js', 'arena.js', 'speech.js', 'lessons.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('sqc-world-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
