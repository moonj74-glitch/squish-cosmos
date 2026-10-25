// Lets the Home Screen app open without internet.
// The game page: try the network first and use it only once it has fully arrived; if there is no
// connection, the server answers with an error, the download breaks off, or nothing complete has
// arrived after PAGE_WAIT_MS, show the last complete copy instead (and keep downloading the new
// one in the background, so it is used next time). Engine and icons: saved copy first.
const CACHE = 'squish-cosmos-v7-security-2';
const PAGE_WAIT_MS = 5000;
const CORE = ['./', './three.min.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('squish-cosmos') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const ROOT = new URL('./', self.registration.scope);
const INDEX = new URL('index.html', ROOT);
const isPage = (req, url) => url.origin === ROOT.origin && (url.pathname === ROOT.pathname || url.pathname === INDEX.pathname);

// Resolves with a complete copy of the page (whole body read), or rejects.
function fetchWholePage(req) {
  return fetch(req, { cache: 'no-store' }).then(res => {
    if (!res.ok) throw new Error('HTTP ' + res.status);
    if (!isPage(req, new URL(res.url || req.url)) || !/^text\/html(?:;|$)/i.test(res.headers.get('Content-Type') || '')) throw new Error('Not the game page');
    return res.arrayBuffer().then(body => {
      const headers = new Headers(res.headers);
      headers.delete('Content-Length'); headers.delete('Content-Encoding');
      return caches.open(CACHE)
        .then(c => c.put('./', new Response(body.slice(0), { headers })))
        .then(() => new Response(body, { headers }));
    });
  });
}

function pageResponse(req, network) {
  const saved = () => caches.open(CACHE).then(c => c.match('./'));
  return new Promise(resolve => {
    let done = false;
    const finish = r => { if (!done && r) { done = true; resolve(r); } };
    const fallback = () => saved().then(hit => {
      if (hit) finish(hit);
      else network.then(finish, () => finish(Response.error()));   // nothing saved yet: wait for the network
    });
    const timer = setTimeout(fallback, PAGE_WAIT_MS);
    network.then(r => { clearTimeout(timer); finish(r); }, () => { clearTimeout(timer); fallback(); });
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (isPage(req, url)) {
    const network = fetchWholePage(req);
    e.respondWith(pageResponse(req, network));
    e.waitUntil(network.catch(() => {}));   // finish saving a slow download even after showing the saved copy
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
