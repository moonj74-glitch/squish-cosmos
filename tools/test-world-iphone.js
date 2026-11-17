// WORLDv7: one continuous iPhone 13 journey by touch (emulated): neighbourhood -> Cosmic Gateway -> Solar Egg exam and hatch
// -> Solar Walk (five models) -> Orbit 1 boss -> a bench in every orbit zone (dial + TEST) -> Save Code -> offline reopen ->
// restore the code on a second phone. Also: start-up time, a screenshot per zone, and proof that the 46 bench models are
// built differently (mesh/colour signatures), not recoloured copies. Chromium emulation only: not Safari or a real phone.
const { chromium, devices } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.resolve(__dirname, '../prototype/world'), SHOTS = path.join(ROOT, 'screenshots');
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'v7-content.json'), 'utf8')), QB = Object.fromEntries(FIX.bank.map((q) => [q.id, q]));
function serve() { return new Promise((res) => { const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, path.normalize(u === '/' ? '/index.html' : u));
  if (!f.startsWith(ROOT + path.sep)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  srv.listen(0, '127.0.0.1', () => res(srv)); }); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined && (!ok || process.env.V) ? ' ' + JSON.stringify(extra).slice(0, 900) : '')); ok ? pass++ : fail++; };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
async function waitFor(pg, fn, arg, ms = 10000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sleep(120); } return false; }
const ready = (pg) => waitFor(pg, () => window.__w && __w.ticks > 3, undefined, 30000);
const settle = async (pg, n = 3) => { const t0 = await pg.evaluate(() => __w.ticks); await waitFor(pg, (t) => __w.ticks >= t, t0 + n, 5000); };
const go = async (pg, w) => { await pg.evaluate((w) => __w.go(w), w); return waitFor(pg, (w) => __w.world === w && !__w.busy, w, 8000); };
async function tapAt(pg, id, dz = 1.0) { const it = await pg.evaluate((id) => { const i = __w.WORLDS[__w.world].items.find((x) => x.id === id); return i && { x: i.x, z: i.z, s: i.size || 0 }; }, id); if (!it) return false;
  const near = async (f) => { await pg.evaluate(([x, z, f]) => __w.teleport(x, z, f), f); return waitFor(pg, (id) => __w.near === id, id, 2500); };
  let ok = await near([it.x, it.z + it.s + dz, Math.PI]); if (!ok) { const d = Math.hypot(it.x, it.z) || 1; ok = await near([it.x - it.x / d * (it.s + dz), it.z - it.z / d * (it.s + dz), Math.atan2(it.x, it.z)]); }
  if (!ok) { const d = Math.hypot(it.x, it.z) || 1; ok = await near([it.x + it.x / d * (it.s + dz), it.z + it.z / d * (it.s + dz), Math.atan2(-it.x, -it.z)]); }
  await pg.tap('#bUse'); await settle(pg, 3); return ok; }
async function answerTap(pg, right) { const st = await pg.evaluate(() => __w.lx.q); const q = QB[st.ids[st.i]]; await sleep(430);
  const idx = await pg.evaluate((t) => [...document.querySelectorAll('#lxBox .ans')].findIndex((b) => b.querySelector('span:last-child').textContent === t), right ? q.a : q.w[0]); await pg.tap(`#lxBox .ans[data-i="${idx}"]`); }
const fits = (pg, sel) => pg.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; }, sel);

(async () => {
  const server = await serve(); const URL = `http://127.0.0.1:${server.address().port}/index.html`;
  const b = await chromium.launch({ args: ARGS });
  { // the 46 bench models are different builds
    const ctx = await b.newContext({ viewport: { width: 800, height: 500 } }); const pg = await ctx.newPage(); await pg.goto(URL + '#wtest-fresh'); await ready(pg); await pg.evaluate(() => __w.buildAllZones()); /* E4: zones build on first visit; this check needs every bench */
    const sig = await pg.evaluate(() => Object.fromEntries(Object.entries(__w.BENCH).map(([id, B]) => { const parts = []; B.model.traverse((m) => { if (m.isMesh || m.isLine || m.isSprite) parts.push((m.isLine ? 'L' : m.isSprite ? 'S' : m.geometry.type.replace('Geometry', '')) + ':' + (m.material.color ? m.material.color.getHexString() : '')); }); return [id, parts.sort().join('|')]; })));
    const vals = Object.values(sig), dup = vals.filter((v, i) => vals.indexOf(v) !== i);
    check('all 46 bench models are distinct builds (no two share the same set of shapes and colours)', vals.length === 46 && dup.length === 0, { n: vals.length, dup: dup.length });
    await ctx.close();
  }
  const ctx = await b.newContext({ ...devices['iPhone 13'] }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const t0 = Date.now(); await pg.goto(URL + '#wtest-sw'); await ready(pg); const startMs = Date.now() - t0;
  check(`iPhone: the world starts (${startMs} ms in this container's software renderer)`, startMs < 15000, startMs);
  // the main map: all eight orbit entrances stand around the ring (the old Gateway room is gone)
  const ring = await pg.evaluate(() => [1, 2, 3, 4, 5, 6, 7, 8].every((o) => __w.WORLDS.outdoor.items.some((i) => i.id === 'arch-' + o)));
  await pg.screenshot({ path: path.join(SHOTS, 'v7-iphone-gateway.png') });
  check('iPhone: the main map has an entrance for each of the eight orbits', ring);
  // Solar Egg by taps
  await tapAt(pg, 'egg-solar'); await waitFor(pg, () => __w.lx && __w.lx.view === 'egg'); await pg.tap('#lxBox [data-lx=exam]');
  for (let i = 0; i < 5; i++) { await answerTap(pg, i !== 2); await pg.tap('#lxBox [data-lx=qnext]'); await sleep(60); }
  for (let i = 0; i < 3; i++) { await pg.tap('#lxBox [data-lx=eggtap]', { force: true }); await sleep(60); } /* after tap 2 the egg wobbles without end, so Playwright's 'stand still' wait is skipped; it is still a real touch on the egg */ await waitFor(pg, () => __w.lx.view === 'hatch', undefined, 6000);
  const hatch = await pg.evaluate(() => ({ v: __w.lx.view, pets: __w.SAVE.pets.length })); const hfit = await fits(pg, '#lxBox');
  await pg.screenshot({ path: path.join(SHOTS, 'v7-iphone-hatch.png') });
  check('iPhone: the Solar Egg exam by tap (4/5) hatches a pet; the panel fits', hatch.v === 'hatch' && hatch.pets === 1 && hfit, hatch);
  await pg.tap('#lxBox [data-lx=equip]'); await pg.tap('#lxBox .x');
  // Orbit 1 arch -> Solar Walk; five models; boss
  await tapAt(pg, 'arch-1'); const inSolar = await waitFor(pg, () => __w.world === 'solar' && !__w.busy, undefined, 8000);
  for (const m of ['sun', 'rocky', 'giants', 'spin', 'moon']) await tapAt(pg, 'solar-' + m);
  const open1 = await pg.evaluate(() => __w.bossOpen(1)); await pg.screenshot({ path: path.join(SHOTS, 'v7-iphone-solar.png') });
  check('iPhone: through the Orbit 1 arch into the Solar Walk; turning five models by tap opens the boss', inSolar && open1);
  await tapAt(pg, 'boss-1'); await waitFor(pg, () => __w.lx && __w.lx.view === 'bossintro'); await pg.tap('#lxBox [data-lx=bossgo]');
  for (let k = 0; k < 20; k++) { if ((await pg.evaluate(() => __w.lx.view)) !== 'boss') break; await answerTap(pg, true); if (k === 0) await pg.screenshot({ path: path.join(SHOTS, 'v7-iphone-boss.png') }); await pg.tap('#lxBox [data-lx=qnext]'); await sleep(40); }
  const boss = await pg.evaluate(() => ({ v: __w.lx.view, beaten: __w.SAVE.beaten, star: __w.SAVE.free.star })); const bfit = await fits(pg, '#lxBox');
  check('iPhone: the Orbit 1 boss battle by tap is won (free Star Egg); the panel fits', boss.v === 'bossdone' && boss.beaten.join() === '1' && boss.star === 1 && bfit, boss);
  await pg.tap('#lxBox [data-lx=close]');
  // one bench in every zone: a dial and TEST by tap, the bench card on screen
  const zr = [];
  for (const z of ['stars', 'light', 'orbital', 'galaxy', 'horizon', 'mathlab', 'research']) { await go(pg, z);
    const id = await pg.evaluate(() => Object.keys(__w.BENCH).find((k) => __w.BENCH[k].W.name === __w.world));
    const c = await tapAt(pg, `bench-${id}-0`); const st = await pg.evaluate((id) => __w.BENCH[id].st[0], id);
    const t = await tapAt(pg, `bench-${id}-test`); const r = await pg.evaluate((id) => ({ msg: __w.BENCH[id].msg, card: document.querySelector('#benchCard').classList.contains('on') }), id); const cf = await fits(pg, '#benchCard');
    await pg.screenshot({ path: path.join(SHOTS, `v7-iphone-${z}.png`) }); zr.push({ z, id, c, t, st, msg: r.msg.slice(0, 2), card: r.card && cf }); }
  check('iPhone: in all seven bench zones a dial and TEST work by tap, with the bench card on screen', zr.every((r) => r.c && r.t && r.msg.length && r.card), zr);
  // Save Code by tap, then offline reopen
  await pg.tap('#bMenu'); await pg.tap('#bSet'); await waitFor(pg, () => __w.lx && __w.lx.view === 'settings'); await pg.tap('#lxBox [data-lx=mkcode]'); const code = await pg.evaluate(() => document.querySelector('#lxBox textarea.code[readonly]').value);
  await pg.tap('#lxBox .x'); check('iPhone: ⚙ makes a Save Code by tap', /^SQW1:/.test(code));
  const ctl = await waitFor(pg, () => !!navigator.serviceWorker && !!navigator.serviceWorker.controller, undefined, 15000) || (await pg.reload(), await ready(pg), await waitFor(pg, () => !!navigator.serviceWorker.controller, undefined, 15000));
  await ctx.setOffline(true); await pg.reload(); const off = await ready(pg); const offOk = off && (await pg.evaluate(() => __w.SAVE.beaten.join() === '1' && __w.SAVE.pets.length === 1));
  await ctx.setOffline(false);
  check('iPhone: offline (network off) the world reopens with the progress intact', ctl && offOk, { ctl, off });
  check('iPhone journey: no page errors', errs.length === 0, errs); await ctx.close();
  { // the code restores on a second phone
    const c2 = await b.newContext({ ...devices['iPhone 13'] }); const p2 = await c2.newPage(); const e2 = []; p2.on('pageerror', (e) => e2.push(e.message)); await p2.goto(URL + '#wtest'); await ready(p2);
    await p2.tap('#bMenu'); await p2.tap('#bSet'); await waitFor(p2, () => __w.lx && __w.lx.view === 'settings'); await p2.fill('#pasteCode', code); await p2.tap('#lxBox [data-lx=chkcode]'); await p2.tap('#lxBox [data-lx=restore]'); await sleep(900); await ready(p2);
    const r = await p2.evaluate(() => ({ beaten: __w.SAVE.beaten, pets: __w.SAVE.pets.length, bench: Object.keys(__w.SAVE.bench).length }));
    check('second iPhone: pasting the Save Code restores the journey (boss, pet)', r.beaten.join() === '1' && r.pets === 1, r);
    check('second iPhone: no page errors', e2.length === 0, e2); await c2.close();
  }
  await b.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed (Chromium emulation; not Safari or a real phone)`);
  process.exit(fail ? 1 : 0);
})();
