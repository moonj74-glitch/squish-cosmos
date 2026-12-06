// Lets the Home Screen app open without internet.
// The game page: try the network first and use it only once it has fully arrived; if there is no
// connection, the server answers with an error, the download breaks off, or nothing complete has
// arrived after PAGE_WAIT_MS, show the last complete copy instead (and keep downloading the new
// one in the background, so it is used next time). Engine and icons: saved copy first.
const CACHE = 'squish-cosmos-v7-security-6';
const PAGE_WAIT_MS = 5000;
const CORE = ['./', './three.min.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  // Validate every complete response before installing any canonical entry.
  e.waitUntil(Promise.all(CORE.map(key => fetchCore(new URL(key, ROOT).href, key)))
    .then(async responses => { const c = await caches.open(CACHE); await Promise.all(responses.map((res, i) => c.put(CORE[i], res))); })
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('squish-cosmos') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const ROOT = new URL('./', self.registration.scope);
const INDEX = new URL('index.html', ROOT);
const isPage = (req, url) => url.origin === ROOT.origin && (url.pathname === ROOT.pathname || url.pathname === INDEX.pathname);

const MIME = {
  './': /^text\/html(?:;|$)/i,
  './three.min.js': /^(?:text|application)\/(?:javascript|ecmascript)(?:;|$)/i,
  './manifest.webmanifest': /^application\/(?:manifest\+json|json)(?:;|$)/i,
  './icon-180.png': /^image\/png(?:;|$)/i,
  './icon-192.png': /^image\/png(?:;|$)/i,
  './icon-512.png': /^image\/png(?:;|$)/i
};
// Installation and runtime use the same origin, path, type and whole-body checks.
function fetchCore(req, key) {
  const requested = new URL(typeof req === 'string' ? req : req.url);
  const expected = new URL(key, ROOT);
  return fetch(req, { cache: 'no-store', redirect: 'error', credentials: 'same-origin' }).then(res => {
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const final = new URL(res.url || requested.href);
    const validPath = key === './' ? isPage(req, final) : final.pathname === expected.pathname;
    if (res.redirected || final.origin !== ROOT.origin || !validPath || final.search !== requested.search || !MIME[key].test(res.headers.get('Content-Type') || '')) throw new Error('Unexpected offline asset');
    return res.arrayBuffer().then(body => {
      const headers = new Headers(res.headers);
      headers.delete('Content-Length'); headers.delete('Content-Encoding');
      return new Response(body, { headers });
    });
  });
}
function fetchWholePage(req) {
  return fetchCore(req, './').then(async res => { const c = await caches.open(CACHE); await c.put('./', res.clone()); return res; });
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
  if (url.origin !== ROOT.origin || url.search) return;
  const key = CORE.find(k => k !== './' && new URL(k, ROOT).pathname === url.pathname);
  if (!key) return; // Unrelated requests do not enter the offline cache.
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(key); if (hit) return hit;
    const res = await fetchCore(req, key); await c.put(key, res.clone()); return res;
  }));
});
