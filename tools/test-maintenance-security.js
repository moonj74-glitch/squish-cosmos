'use strict';
// Exercise the real four HTTP handlers using an in-memory filesystem and responses.
// No browser launch, listener, fixture file, or output artifact is needed.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
let checks = 0;
const check = fn => { fn(); checks++; };
const helperSource = fs.readFileSync(path.join(__dirname, 'safe-test-path.js'), 'utf8');
function fixture(paths, root) {
  root = paths.resolve(root);
  const files = new Map([
    [paths.join(root, 'play/index.html'), '<body>game</body>'],
    [paths.join(root, 'play/sw.js'), "const CACHE = 'test';"],
    [paths.join(root, 'play/icon-192.png'), 'icon'],
    [root + '-private/secret.txt', 'OUTSIDE SECRET'],
  ]);
  const escaped = paths.join(root, 'escape.txt'), inside = paths.join(root, 'inside.html');
  const reads = [];
  const fake = {
    realpathSync(p) {
      p = paths.resolve(p);
      if (p === escaped) return root + '-private/secret.txt';
      if (p === inside) return paths.join(root, 'play/index.html');
      if (p === root || p === paths.join(root, 'play') || files.has(p)) return p;
      throw new Error('ENOENT');
    },
    statSync(p) { return { isFile: () => files.has(p) }; },
    readFileSync(p) {
      reads.push(p);
      if (/v6\.[12]-play-index\.html$/.test(p)) return '<body>historical</body>';
      assert(files.has(p), 'unexpected read: ' + p);
      return files.get(p);
    },
    createReadStream(p) { return { pipe: res => res.end(fake.readFileSync(p)) }; },
  };
  const context = { module: { exports: {} }, require: n => n === 'fs' ? fake : n === 'path' ? paths : require(n) };
  vm.runInNewContext(helperSource, context);
  return { fake, reads, helper: context.module.exports, root };
}

// Explicitly cover both Windows and POSIX path semantics, including links outside the root.
for (const [paths, root] of [[path.win32, 'C:\\fixture\\site'], [path.posix, '/fixture/site']]) {
  const f = fixture(paths, root);
  for (const p of ['/play/', '/play/index.html', '/inside.html'])
    check(() => assert.equal(f.helper.staticFile(root, p), paths.join(root, 'play/index.html')));
  for (const p of ['/../site-private/secret.txt', '/play/../../site-private/secret.txt', '/escape.txt', '/missing', '/play', '/play/index.html:secret', '/..\\site-private\\secret.txt', null])
    check(() => assert.equal(f.helper.staticFile(root, p), null));
}

for (const filename of ['test-offline.js', 'test-v62-probe.js', 'test-v62-saves.js', 'test-v7-progress.js']) {
  const source = fs.readFileSync(path.join(__dirname, filename), 'utf8');
  const start = source.indexOf('const srv = http.createServer('), end = source.indexOf('\n});', start);
  assert(start >= 0 && end > start);
  const f = fixture(path, path.resolve(__dirname, '../squish-cosmos-site'));
  let handler;
  const ctx = {
    __dirname, Buffer, console, setTimeout, process: { env: {} },
    require: n => n === 'playwright' ? { chromium: {} } : n === 'fs' ? f.fake : n === 'http' ? { createServer: cb => { handler = cb; return {}; } } : n === './safe-test-path' ? f.helper : require(n),
  };
  vm.runInNewContext(source.slice(0, end + 4), ctx, { filename });
  function request(url) {
    const result = { status: null, body: '' };
    handler({ url, socket: { destroy() { throw new Error('unexpected network outage'); } } }, {
      writeHead(status) { result.status = status; },
      end(body) { result.body += body === undefined ? '' : String(body); },
    });
    return result;
  }
  for (const p of ['/play/', '/play/index.html?x=1', '/play/%69ndex.html', '/play/sw.js', '/play/icon-192.png'])
    check(() => { const r = request(p); assert.equal(r.status, 200); assert(r.body.length); });
  for (const p of ['/../squish-cosmos-site-private/secret.txt', '/%2e%2e/squish-cosmos-site-private/secret.txt', '/play/%2e%2e/%2e%2e/squish-cosmos-site-private/secret.txt', '/escape.txt', '/%252e%252e/secret.txt', '/..%5csquish-cosmos-site-private%5csecret.txt', '/play/index.html:secret', '/play/%00', '/%', '/%GG', '/play', '/missing'])
    check(() => { const r = request(p); assert.equal(r.status, 404); assert(!r.body.includes('OUTSIDE SECRET')); });
  if (filename !== 'test-offline.js') {
    for (const p of ['/old/play/', '/old/play/index.html'])
      check(() => { const r = request(p); assert.equal(r.status, 200); assert.equal(r.body, '<body>historical</body>'); });
    check(() => assert.equal(request('/old/play/not-an-allowed-file').status, 404));
  }
  check(() => assert(!f.reads.some(p => p.includes('site-private'))));
}
console.log(`PASS ${checks} maintenance-server security checks; no files written`);
