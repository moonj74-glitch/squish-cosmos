// WORLDv11 BEST: "make it the best game we can". Player-facing checks for each step, on desktop and an emulated iPhone 13.
// Step 1 (smooth and safe; camera; phone buttons):
//   - hearts no longer leak textures or grow the sign list; removed apples free their 3D parts; apples stay capped;
//   - behind a full-screen panel the world is drawn at most ~4 times a second, and the game clock still runs;
//   - the render size adapts by time (slow frames drop it within 1.5 s; very slow drops it hard; it recovers slowly);
//   - a lost graphics context shows "The graphics paused" and the world comes back when the context returns;
//   - Settings -> device report (no name, no answers);
//   - the new Follow camera is the default for players, shows landmarks from the start, cycles Follow -> Close -> High,
//     is saved, and an older save moves to Follow once; on a phone the top row is 🐾 📘 ☰.
// Later steps add their own sections below. Chromium emulation only: not Safari or a real phone.
const { chromium, devices } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.resolve(__dirname, '../prototype/world'), SHOTS = path.join(ROOT, 'screenshots');
function serve() { return new Promise((res) => { const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, path.normalize(u === '/' ? '/index.html' : u));
  if (!f.startsWith(ROOT + path.sep)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  srv.listen(0, '127.0.0.1', () => res(srv)); }); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(pg, fn, arg, ms = 10000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sleep(100); } return false; }
const ready = (pg) => waitFor(pg, () => window.__w && __w.ticks > 3, undefined, 30000);
let pass = 0, fail = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined && (!ok || process.env.V) ? ' ' + JSON.stringify(extra).slice(0, 900) : '')); ok ? pass++ : fail++; };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const E = (pg, f, a) => pg.evaluate(f, a);
const go = async (pg, n) => { await waitFor(pg, () => !__w.busy, undefined, 8000); await E(pg, (n) => __w.go(n), n); return waitFor(pg, (n) => __w.world === n && !__w.busy, n, 20000); };
const ONLY = process.argv[2] || '';   // e.g. "step1" to run one section

async function step1(b, URL, label, opts) {
  const ctx = await b.newContext(opts), pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(URL + '#wtest-fresh-adv'); await ready(pg); await sleep(500);
  // ----- hearts -----
  const h0 = await E(pg, () => ({ labels: __w.labels, tex: __w.renderer.info.memory.textures }));
  await E(pg, () => { const it = __w.WORLDS.outdoor.items.find((i) => i.id === 'pet'); for (let k = 0; k < 150; k++) it.act(); });
  await sleep(2600);
  const h1 = await E(pg, () => ({ labels: __w.labels, tex: __w.renderer.info.memory.textures, hearts: __w.pets.reduce((a, p) => a + p.hearts.length, 0) }));
  check(`${label}: 150 pet hearts add no signs and at most one texture, and all fade away`, h1.labels === h0.labels && h1.tex - h0.tex <= 1 && h1.hearts === 0, { h0, h1 });
  // ----- apples -----
  await go(pg, 'moon'); await sleep(400);
  const a0 = await E(pg, () => ({ geo: __w.renderer.info.memory.geometries, props: __w.WORLDS.moon.props.length, items: __w.WORLDS.moon.items.length }));
  for (let k = 0; k < 6; k++) { await E(pg, () => { const it = __w.WORLDS.moon.items.find((i) => i.id === 'apples'); for (let j = 0; j < 5; j++) { it.act(); } }); await sleep(250); }
  await sleep(600);
  const a1 = await E(pg, () => ({ geo: __w.renderer.info.memory.geometries, props: __w.WORLDS.moon.props.length, items: __w.WORLDS.moon.items.length, apples: __w.WORLDS.moon.props.filter((p) => p.kind === 'apple').length }));
  check(`${label}: taking 30 apples leaves at most 8 in the world, and the removed ones free their shapes`, a1.apples <= 8 && a1.props - a0.props <= 8 && a1.geo - a0.geo <= 8 * 6, { a0, a1 });
  await go(pg, 'outdoor');
  // ----- world drawing behind a panel -----
  const d0 = await E(pg, () => ({ d: __w.draws, t: __w.ticks })); await sleep(2000); const d1 = await E(pg, () => ({ d: __w.draws, t: __w.ticks }));
  await E(pg, () => __w.lxOpen('o1-sun', 'home')); await sleep(300);
  const p0 = await E(pg, () => ({ d: __w.draws, t: __w.ticks })); await sleep(2000); const p1 = await E(pg, () => ({ d: __w.draws, t: __w.ticks }));
  await E(pg, () => __w.lxClose());
  check(`${label}: behind a full-screen panel the world is drawn at most ~4 times a second (${p1.d - p0.d} draws in 2 s; ${d1.d - d0.d} without a panel), and the game clock keeps running`, p1.d - p0.d <= 10 && p1.d - p0.d >= 2 && p1.t - p0.t >= 10 && d1.d - d0.d >= p1.d - p0.d, { open: [p0, p1], closed: [d0, d1] });
  // ----- adaptive render size -----
  const q = await E(pg, () => { const out = [__w.quality]; for (let i = 0; i < 16; i++) __w.qualityStep(100); out.push(__w.quality); for (let i = 0; i < 40; i++) __w.qualityStep(40); out.push(__w.quality); for (let i = 0; i < 400; i++) __w.qualityStep(100); out.push(__w.quality);
    for (let i = 0; i < 80; i++) __w.qualityStep(16); const mid = __w.quality; for (let i = 0; i < 8000; i++) __w.qualityStep(16); out.push(mid, __w.quality); return out.map((x) => +x.toFixed(3)); });
  check(`${label}: very slow frames drop the render size hard within 1.6 s, slow frames drop it gently, the floor is 0.5, and it climbs back only slowly`, q[0] === 1 && q[1] === 0.6 && q[2] < q[1] && q[2] >= 0.5 && q[3] === 0.5 && q[4] === 0.5 && q[5] === 1, q);
  // ----- lost graphics context -----
  const lost = await E(pg, async () => { const gl = __w.renderer.getContext(), ex = gl.getExtension('WEBGL_lose_context'); if (!ex) return null; ex.loseContext(); await new Promise((r) => setTimeout(r, 400));
    const a = { lost: __w.ctxLost, shown: document.getElementById('ctxlost').classList.contains('on'), btn: !!document.getElementById('ctxReload').offsetParent }; const d = __w.draws; ex.restoreContext(); await new Promise((r) => setTimeout(r, 1500));
    return { a, b: { lost: __w.ctxLost, shown: document.getElementById('ctxlost').classList.contains('on'), drew: __w.draws > d } }; });
  check(`${label}: a lost graphics context shows "The graphics paused" with a reload button; when the context returns the world draws again`, !!lost && lost.a.lost && lost.a.shown && lost.a.btn && !lost.b.lost && !lost.b.shown && lost.b.drew, lost);
  // ----- device report -----
  if (await pg.isVisible('#bMenu')) await pg.click('#bMenu'); await pg.click('#bSet'); await waitFor(pg, () => __w.lx && __w.lx.view === 'settings');
  await pg.click('#lxBox [data-lx=devreport]'); await sleep(200);
  const rep = await E(pg, () => { const t = [...document.querySelectorAll('#lxBox textarea')].find((x) => /Squish Cosmos 3D world/.test(x.value)); return t ? t.value : ''; });
  check(`${label}: Settings makes a device report (device, screen, graphics, speed, scene, errors) with a Copy button`, /Device: /.test(rep) && /Screen: \d+×\d+/.test(rep) && /Graphics: /.test(rep) && /Speed: \d+ frames\/s/.test(rep) && /Scene: outdoor/.test(rep) && /Errors: /.test(rep) && await pg.isVisible('#lxBox [data-lx=copyrep]'), rep.slice(0, 400));
  await E(pg, () => __w.lxClose());
  // ----- camera -----
  await pg.goto('about:blank'); await pg.goto(URL + '#wtest-fresh-adv'); await ready(pg); await sleep(1200);
  const c0 = await E(pg, () => { const cam = __w.camera, T = window.THREE; cam.updateMatrixWorld(); const vis = (x, y, z) => { const v = new T.Vector3(x, y, z).project(cam); return v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1; };
    const arches = __w.ARCH.filter((a) => vis(a.x, 3, a.z)).map((a) => a.o); return { mode: __w.cam.mode, lbl: document.getElementById('camLbl').textContent, nursery: vis(0, 3, -14), arches }; });
  check(`${label}: players start in the Follow camera, and from the start it shows the Star Nursery ahead`, c0.mode === 'adv' && c0.lbl === 'Follow' && c0.nursery, c0);
  const cyc = []; for (let k = 0; k < 3; k++) { await pg.keyboard.press('KeyC'); await sleep(150); cyc.push(await E(pg, () => __w.cam.mode + ':' + document.getElementById('camLbl').textContent)); }
  check(`${label}: the camera button cycles Follow → Close → High → Follow`, cyc.join() === 'close:Close,high:High,adv:Follow', cyc);
  await pg.keyboard.press('KeyC'); await sleep(200);
  await pg.goto('about:blank'); await pg.goto(URL + '#wtest-adv'); await ready(pg);
  const c1 = await E(pg, () => ({ mode: __w.cam.mode, saved: JSON.parse(localStorage.getItem('sqcw1.proto')) }));
  check(`${label}: the chosen view (Close) is saved and comes back after a reload`, c1.mode === 'close' && c1.saved.cam === 'close' && c1.saved.camV === 2, { mode: c1.mode, cam: c1.saved.cam, camV: c1.saved.camV });
  await E(pg, () => { const s = JSON.parse(localStorage.getItem('sqcw1.proto')); s.cam = 'high'; delete s.camV; s.dust = 77; localStorage.setItem('sqcw1.proto', JSON.stringify(s)); });
  await pg.goto('about:blank'); await pg.goto(URL + '#wtest-adv'); await ready(pg);
  const c2 = await E(pg, () => ({ mode: __w.cam.mode, dust: __w.SAVE.dust }));
  check(`${label}: an older save (High by default, no camera version) moves to Follow once and keeps its progress`, c2.mode === 'adv' && c2.dust === 77, c2);
  if (opts.isMobile) {
    const hud = await E(pg, () => [...document.querySelectorAll('#hudR .chip')].filter((e) => e.offsetParent).map((e) => e.id));
    check(`${label}: the top-right row is 🐾 📘 ☰ (camera, sound, settings and help are inside the menu)`, hud.join() === 'bPets,bAtlas,bMenu', hud);
    await pg.screenshot({ path: path.join(SHOTS, 'best-iphone13-start.png') });
  } else await pg.screenshot({ path: path.join(SHOTS, 'best-desktop-start.png') });
  check(`${label}: no page errors in step 1`, errs.length === 0, errs);
  await ctx.close();
}

(async () => {
  const srv = await serve(), URL = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ARGS });
  for (const [label, opts] of [['desktop', { viewport: { width: 1100, height: 720 } }], ['iPhone 13', { ...devices['iPhone 13'] }]]) {
    if (!ONLY || ONLY === 'step1') await step1(b, URL, label, opts);
  }
  await b.close(); srv.close();
  console.log(`\n${pass} passed, ${fail} failed (Chromium emulation; not Safari or a real phone)`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
