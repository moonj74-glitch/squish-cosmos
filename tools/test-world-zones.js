// WORLDv9 E4: orbit zones are built on the first visit only. Checks, on desktop and an emulated iPhone 13:
// start-up builds the five home worlds and no zone; each zone is built exactly once, on its first visit, with all its
// benches, 📘 posts, boss pod, Mission Control (and the Fusion Core and Nova Lab in Orbit 2); two full rounds through the
// Gateway to all eight orbits (Solar Walk + seven zones) never build twice or add meshes; the captain and every pet arrive
// in each zone; bench progress saved in a zone survives a reload; a pet need in an unbuilt zone can be met there; the 3D
// arena opens from a zone and returns to it; __w.buildAllZones() (test-only) builds the rest, once. Chromium emulation only.
const { chromium, devices } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.resolve(__dirname, '../prototype/world');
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
const ORDER = ['solar', 'stars', 'light', 'orbital', 'galaxy', 'horizon', 'mathlab', 'research'];
const HOME = ['outdoor', 'nursery', 'moon', 'solar'];   // the ring map has no Gateway room
// a save with one hatched pet (Moon Mochi creature) as the active follower
const SEED = { v: 1, dust: 500, pets: [{ u: 1, id: 'moon', sh: 0, at: 1, age: 0, xp: 0, nova: 0, needs: [] }], cr: { moon: { n: 1 } }, nu: 2, active: 1, free: {} };
const seed = (ctx) => ctx.addInitScript((sv) => { if (location.hostname === '127.0.0.1' && window.name !== 'seeded') { window.name = 'seeded'; localStorage.setItem('sqcw1.proto', JSON.stringify(sv)); } }, SEED);
const info = (pg) => pg.evaluate(() => { const W = __w.WORLDS, m = {}; for (const n of Object.keys(W)) { let k = 0; W[n].scene.traverse((o) => { if (o.isMesh) k++; }); m[n] = k; }
  return { worlds: Object.keys(W), built: __w.zonesBuilt, meshes: m, benches: Object.keys(__w.BENCH).length, posts: __w.POSTS.length, postIds: new Set(__w.POSTS.map((p) => p.s.lesson)).size, boss: Object.keys(__w.BOSS3D).map(Number).sort(), fc: !!__w.FC.core }; });
const here = (pg) => pg.evaluate(() => { const W = __w.WORLDS[__w.world], has = (g) => { let f = false; W.scene.traverse((o) => { if (o === g) f = true; }); return f; };
  return { world: __w.world, cap: __w.pets.every((p) => has(p.o.g)), fol: !__w.petFollower || has(__w.petFollower.o.g) }; });
async function go(pg, name) { await waitFor(pg, () => !__w.busy, undefined, 8000); await pg.evaluate((n) => __w.go(n), name); return waitFor(pg, (n) => __w.world === n && !__w.busy, name, 15000); }

(async () => {
  const srv = await serve(), URL = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ARGS });
  for (const [label, opts] of [['desktop', { viewport: { width: 1000, height: 700 } }], ['iPhone 13', { ...devices['iPhone 13'] }]]) {
    const ctx = await b.newContext(opts); await seed(ctx); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(URL + '#wtest'); await ready(pg);
    let I = await info(pg);
    check(`${label}: start-up builds only the ${HOME.length} home worlds (no orbit zone yet)`, I.worlds.sort().join() === HOME.slice().sort().join() && I.built === 0 && I.benches === 0 && I.boss.join() === '1', I);
    check(`${label}: the 9 stations outside the zones have their 📘 posts at start`, I.posts === 9 && I.postIds === 9, { posts: I.posts });
    await sleep(1500); I = await info(pg); check(`${label}: normal play does not build zones by itself`, I.built === 0 && I.worlds.length === HOME.length, I.worlds);
    // round 1: main map -> each orbit -> main map; each zone is built on its first visit
    const firstMeshes = {}; let r1 = true, arrive = true, log = [];
    for (const z of ORDER) {
      const before = (await info(pg)).built; const okH = await go(pg, 'outdoor'); const ok = await go(pg, z); const a = await info(pg), h = await here(pg);
      firstMeshes[z] = a.meshes[z]; const want = z === 'solar' ? before : before + 1;
      if (!(okH && ok && a.built === want)) { r1 = false; log.push({ z, okH, ok, built: a.built, want }); }
      if (!(h.cap && h.fol)) { arrive = false; log.push({ z, h }); }
    }
    I = await info(pg);
    check(`${label}: round 1 builds each of the seven zones once, on its first visit`, r1 && I.built === 7, log);
    check(`${label}: the captain, Mochi and the hatched pet arrive in every zone`, arrive, log);
    check(`${label}: after all eight orbits: ${HOME.length + 7} worlds, 46 benches, 55 posts (one per lesson), 8 boss pods, the Fusion Core`, I.worlds.length === HOME.length + 7 && I.benches === 46 && I.posts === 55 && I.postIds === 55 && I.boss.join() === '1,2,3,4,5,6,7,8' && I.fc, I);
    // round 2: revisits never rebuild or add meshes
    let r2 = true; log = [];
    for (const z of ORDER.slice().reverse()) { await go(pg, 'outdoor'); await go(pg, z); const a = await info(pg); if (a.built !== 7 || a.meshes[z] !== firstMeshes[z] || a.posts !== 55 || a.benches !== 46) { r2 = false; log.push({ z, built: a.built, m: a.meshes[z], m0: firstMeshes[z] }); } }
    check(`${label}: round 2 (all eight again, reverse order): nothing is built twice, mesh counts unchanged`, r2, log);
    // bench progress in a zone survives a reload; zones are unbuilt again after the reload until visited
    await go(pg, 'light'); const solved = await pg.evaluate(() => { const id = __w.CUR.stations.find((s) => s.world === 'light' && __w.BENCH[s.lesson]).lesson; return { id, ok: __w.benchSolve(id), goal: __w.BENCH[id].goal }; });
    await sleep(300);
    await pg.reload(); await ready(pg); const after = await info(pg);
    await go(pg, 'light'); const g2 = await pg.evaluate((id) => ({ goal: __w.BENCH[id] && __w.BENCH[id].goal, saved: __w.SAVE.bench[id] }), solved.id);
    check(`${label}: bench progress made in a zone is saved; after a reload the zone is built again with it`, solved.ok === true && after.built === 0 && g2.goal === solved.goal && g2.saved === solved.goal, { solved, g2, built: after.built });
    // a pet need placed in a zone that is not built yet can be met there
    const nd = await pg.evaluate(() => { const p = __w.SAVE.pets[0]; p.needs = ['stargaze']; return { stars: !!__w.WORLDS.stars }; });
    await go(pg, 'stars'); const NP = await pg.evaluate(() => __w.NEED_PLACE.stargaze);
    await pg.evaluate((n) => __w.teleport(n.x, n.z), NP); const met = await waitFor(pg, () => !__w.SAVE.pets[0].needs.includes('stargaze'), undefined, 8000);
    check(`${label}: a pet need in an unbuilt zone (stargaze, Orbit 2) is met after the zone is built`, !nd.stars && met, { nd, met });
    // the Fusion Core and Nova Lab of a lazily built Orbit 2 work
    const fc = await pg.evaluate(() => ({ core: !!__w.FC.core, orbs: __w.FC.orbs && __w.FC.orbs.length, nl: !!(__w.WORLDS.stars.items.find((i) => /nova/i.test(i.id))) }));
    check(`${label}: the Fusion Core (12 orbs) and Nova Lab exist in the lazily built Orbit 2 zone`, fc.core && fc.orbs === 12 && fc.nl, fc);
    // arena from a zone and back
    await go(pg, 'galaxy'); const i0 = await info(pg), m0 = i0.meshes.galaxy;
    await pg.evaluate(() => __w.arenaGo(5)); const inA = await waitFor(pg, () => __w.arenaOn() && __w.ARX && __w.ARX.AR && __w.ARX.AR.renderer, undefined, 30000);
    await pg.evaluate(() => document.querySelector('#arena [data-ar=pause]').click()); await waitFor(pg, () => !!document.querySelector('#arena [data-arl=leave]'), undefined, 5000);
    const lv = await pg.evaluate(() => { const b = document.querySelector('#arena [data-arl=leave]'); if (b) { b.click(); return true; } return false; });
    const back = await waitFor(pg, () => !__w.arenaOn() && !document.getElementById('arena'), undefined, 8000); const t0 = await pg.evaluate(() => __w.ticks); await sleep(600);
    const a2 = await pg.evaluate(() => ({ world: __w.world, ticks: __w.ticks })); const i2 = await info(pg);
    check(`${label}: the 3D arena opens from a zone (Orbit 5) and returns to it; the world runs again, nothing rebuilt`, inA && lv && back && a2.world === 'galaxy' && a2.ticks > t0 && i2.meshes.galaxy === m0 && i2.built === i0.built, { inA, lv, back, a2, t0, built: i2.built });
    // test-only hook
    const all = await pg.evaluate(() => [__w.buildAllZones(), __w.zonesBuilt, __w.buildAllZones(), __w.zonesBuilt, Object.keys(__w.BENCH).length, __w.POSTS.length]);
    check(`${label}: __w.buildAllZones() builds the rest once (${HOME.length + 7} worlds, 46 benches, 55 posts) and is safe to call twice`, all.join() === `${HOME.length + 7},7,${HOME.length + 7},7,46,55`, all);
    check(`${label}: no page errors`, errs.length === 0, errs);
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
