// WORLDv9 E4: start-up measurement for the 3D world prototype (repeatable; not a pass/fail test).
// Loads prototype/world/index.html N times (default 5) on desktop Chromium and on an emulated iPhone 13, each in a fresh
// context (no cache, no save), and reports the median and range of:
//   first frame - milliseconds from navigation start (performance.now() in the page) to the first drawn world frame;
//   scenes      - how many worlds were built at start; meshes - Mesh objects across those scenes;
//   heap        - Chromium's used JS heap after the first frame (MB).
// Usage: node tools/measure-world-startup.js [runs]   (env ROOT=... measures another copy of the folder)
// Numbers come from this container's software renderer (SwiftShader); a real phone's GPU will differ.
const { chromium, devices } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.resolve(process.env.ROOT || path.join(__dirname, '../prototype/world')), N = +process.argv[2] || 5;
function serve() { return new Promise((res) => { const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, path.normalize(u === '/' ? '/index.html' : u));
  if (!f.startsWith(ROOT + path.sep)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  srv.listen(0, '127.0.0.1', () => res(srv)); }); }
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
(async () => {
  const srv = await serve(), URL = `http://127.0.0.1:${srv.address().port}/index.html#wtest-fresh`;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const out = {};
  for (const [label, opts] of [['desktop', { viewport: { width: 1280, height: 800 } }], ['iPhone 13', { ...devices['iPhone 13'] }]]) {
    const rows = [];
    for (let i = 0; i < N; i++) {
      const ctx = await b.newContext(opts), pg = await ctx.newPage();
      await pg.goto(URL);
      await pg.waitForFunction(() => window.__w && __w.ticks > 0, null, { polling: 'raf', timeout: 60000 });
      rows.push(await pg.evaluate(() => {
        const t = performance.now(), W = __w.WORLDS || {}, names = Object.keys(W);
        let meshes = 0; for (const n of names) W[n].scene.traverse((o) => { if (o.isMesh || o.isInstancedMesh) meshes++; });
        return { t: Math.round(t), scenes: names.length, meshes, heap: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null };
      }));
      await ctx.close();
    }
    const T = rows.map((r) => r.t);
    out[label] = { firstFrameMs: { median: med(T), min: Math.min(...T), max: Math.max(...T) }, scenes: rows[0].scenes, meshes: rows[0].meshes, heapMB: med(rows.map((r) => r.heap)), runs: T };
    console.log(`${label}: first frame median ${med(T)} ms (min ${Math.min(...T)}, max ${Math.max(...T)}, ${N} runs) · worlds built ${rows[0].scenes} · meshes ${rows[0].meshes} · heap ${out[label].heapMB} MB`);
  }
  console.log(JSON.stringify(out));
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
