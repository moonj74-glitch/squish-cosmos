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

// ---------- Step 2: the next-step guide, riding, squishing, Home ----------
async function step2(b, URL, label, opts) {
  const ctx = await b.newContext(opts), pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(URL + '#wtest-fresh-adv'); await ready(pg); await sleep(500);
  const chip = () => E(pg, () => document.getElementById('gwPtr').innerText.replace(/\s+/g, ' ').trim());
  // ----- the guide follows the save -----
  const g0 = await E(pg, () => __w.guideStep());
  check(`${label}: a new player's next step is the free Solar Egg`, g0.k === 'egg' && /Hatch your free Solar Egg/.test(await chip()), g0);
  await E(pg, () => { __w.SAVE.pets.push({ u: 1, id: 'moon', sh: 0, at: 1, age: 0, xp: 0, nova: 0, needs: [] }); __w.SAVE.active = 1; __w.SAVE.cr.moon = { n: 1, s: 0 }; __w.SAVE.free.solar = 0; __w.guideNow(); });
  await sleep(700); const g1 = await E(pg, () => ({ g: __w.guideStep(), wp: __w.guideWaypoint(__w.guideStep()), a1: __w.ARCH.find((a) => a.o === 1) }));
  check(`${label}: with a pet, the next step is an Orbit 1 station, and on the main map the arrow points to the Orbit 1 entrance`, g1.g.k === 'stn' && g1.g.o === 1 && g1.wp && Math.hypot(g1.wp.x - g1.a1.x, g1.wp.z - g1.a1.z) < .1 && /Orbit 1 entrance/.test(g1.wp.via), g1);
  await go(pg, 'solar'); await sleep(600);
  const g2 = await E(pg, () => { const g = __w.guideStep(), wp = __w.guideWaypoint(g), st = __w.CUR.stations.find((s) => s.lesson === g.id); return { g, wp, st: { x: st.x, z: st.z, world: st.world } }; });
  check(`${label}: inside the Solar Walk the arrow points at that station itself ("${await chip()}")`, g2.st.world === 'solar' && g2.wp && !g2.wp.via && Math.hypot(g2.wp.x - g2.st.x, g2.wp.z - g2.st.z) < .1, g2);
  const g3 = await E(pg, () => { for (const l of __w.CUR.lessons.filter((l) => l.o === 1)) (__w.SAVE.learn[l.id] = __w.SAVE.learn[l.id] || {}).act = 1; __w.guideNow(); const g = __w.guideStep(); return { g, wp: __w.guideWaypoint(g) }; });
  check(`${label}: once enough Orbit 1 stations are done, the next step is the Orbit 1 boss, here in the Solar Walk`, g3.g.k === 'boss' && g3.g.o === 1 && g3.wp && !g3.wp.via, g3);
  const g4 = await E(pg, () => { __w.SAVE.beaten = [1]; __w.zoneRefresh(); __w.guideNow(); const g = __w.guideStep(); return { g, wp: __w.guideWaypoint(g) }; });
  check(`${label}: after that boss the guide moves to Orbit 2 and points to the way back to the main map`, g4.g.o === 2 && g4.wp && /main map/.test(g4.wp.via), g4);
  const g5 = await E(pg, () => { __w.SAVE.beaten = [1, 2, 3, 4, 5, 6, 7, 8]; __w.guideNow(); return __w.guideStep(); });
  check(`${label}: with all eight bosses beaten the guide says so and needs no arrow`, g5.k === 'done' && g5.w === null, g5);
  await E(pg, () => { __w.SAVE.beaten = [1]; __w.guideNow(); __w.lxOpen('o1-sun', 'home'); }); await sleep(300);
  const hid = await E(pg, () => getComputedStyle(document.getElementById('gwPtr')).display); await E(pg, () => __w.lxClose());
  check(`${label}: the guide chip hides while a panel is open`, hid === 'none', hid);
  // ----- riding -----
  await go(pg, 'outdoor'); await E(pg, () => __w.teleport(0, 20, Math.PI)); await sleep(500);
  const walkFor = async (ms) => { const p0 = await E(pg, () => ({ x: __w.P.x, z: __w.P.z })); await pg.keyboard.down('w'); await sleep(ms); await pg.keyboard.up('w'); const p1 = await E(pg, () => ({ x: __w.P.x, z: __w.P.z })); return Math.hypot(p1.x - p0.x, p1.z - p0.z); };
  const dWalk = await walkFor(1500); await E(pg, () => __w.teleport(0, 20, Math.PI)); await sleep(400);
  if (opts.isMobile) await pg.tap('#bRide'); else await pg.click('#bRide'); await sleep(900);
  const r0 = await E(pg, () => ({ on: !!__w.ride, name: __w.ride && __w.ride.o.name, lbl: document.getElementById('rideLbl').textContent, pressed: document.getElementById('bRide').getAttribute('aria-pressed'), capY: +(__w.rideY).toFixed(2), scale: +__w.ride.o.g.scale.x.toFixed(2) }));
  check(`${label}: ${opts.isMobile ? 'tapping' : 'clicking'} Ride puts the captain on the pet (it grows; the button says "Hop off")`, r0.on && r0.lbl === 'Hop off' && r0.pressed === 'true' && r0.capY > .8 && r0.scale > 1.2, r0);
  const dRide = await walkFor(1500);
  check(`${label}: riding is clearly faster than walking (${dRide.toFixed(1)} m vs ${dWalk.toFixed(1)} m in 1.5 s)`, dRide > dWalk * 1.35, { dRide, dWalk });
  await pg.screenshot({ path: path.join(SHOTS, `best-${opts.isMobile ? 'iphone13' : 'desktop'}-ride.png`) });
  const together = await E(pg, () => { const p = __w.ride; return Math.hypot(p.x - __w.P.x, p.z - __w.P.z); });
  await pg.keyboard.down('Space'); await sleep(260); const jy = await E(pg, () => ({ y: __w.P.y, on: !!__w.ride })); await pg.keyboard.up('Space'); await sleep(1000);   // (after a mouse click on Ride, Space must jump, not press Ride again)
  check(`${label}: the pet stays under the captain, and you can still jump while riding`, together < .05 && jy.y > .3 && jy.on, { together, jy });
  await go(pg, 'stars'); const r1 = await E(pg, () => ({ on: !!__w.ride, world: __w.world, d: Math.hypot(__w.ride.x - __w.P.x, __w.ride.z - __w.P.z) }));
  check(`${label}: you stay on your pet through an orbit entrance`, r1.on && r1.world === 'stars' && r1.d < .05, r1);
  await go(pg, 'outdoor');
  if (opts.isMobile) await pg.tap('#bRide'); else await pg.keyboard.press('r'); await sleep(300);
  const r2 = await E(pg, () => ({ on: !!__w.ride, lbl: document.getElementById('rideLbl').textContent, scale: +__w.pets[__w.pets.length - 1].o.g.scale.x.toFixed(2) }));
  check(`${label}: ${opts.isMobile ? 'the same button' : 'the R key'} hops off, and the pet returns to its normal size`, !r2.on && r2.lbl === 'Ride' && r2.scale <= 1.01, r2);
  // ----- squish by tap -----
  await E(pg, () => { __w.teleport(0, 20, Math.PI); }); await sleep(1200);
  const spot = await E(pg, () => { const p = __w.pets[0], T = window.THREE, v = new T.Vector3(p.x, p.y + .4, p.z).project(__w.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; });
  if (opts.isMobile) await pg.touchscreen.tap(spot.x, spot.y); else await pg.mouse.click(spot.x, spot.y); await sleep(150);
  const sq = await E(pg, () => ({ squish: __w.pets[0].squish, hearts: __w.pets[0].hearts.length }));
  check(`${label}: ${opts.isMobile ? 'tapping' : 'clicking'} Moon Mochi squishes it and sends up a heart`, sq.squish > 0 && sq.hearts >= 1, { sq, spot });
  // ----- Home -----
  const builtBefore = await E(pg, () => Object.keys(__w.WORLDS).includes('home'));
  await E(pg, () => { const it = __w.WORLDS.outdoor.items.find((i) => i.id === 'home-door'); __w.teleport(it.x + 1.4, it.z, -Math.PI / 2); }); const atDoor = await waitFor(pg, () => __w.near === 'home-door', undefined, 3000);
  await pg.keyboard.press('e'); const inHome = await waitFor(pg, () => __w.world === 'home' && !__w.busy, undefined, 10000); await sleep(500);
  const h0 = await E(pg, () => ({ n: __w.WORLDS.home.homePets.map((h) => h.id), items: __w.WORLDS.home.items.filter((i) => /^homepet-/.test(i.id)).length, loc: document.getElementById('loc').textContent }));
  check(`${label}: the Home door on the main map leads inside (built on the first visit), and the hatched Moon Mochi creature lives there`, !builtBefore && atDoor && inHome && h0.n.join() === 'moon' && h0.items === 1 && /Home/.test(h0.loc), { builtBefore, atDoor, inHome, h0 });
  await E(pg, () => { for (const id of ['cuddlefox', 'sun', 'earth', 'mars', 'saturn', 'comet']) if (__w.LEG.creatures.find((c) => c.id === id)) __w.SAVE.cr[id] = { n: id === 'mars' ? 3 : 1, s: id === 'sun' ? 1 : 0 }; __w.persist(); });
  await go(pg, 'outdoor'); await go(pg, 'home'); await sleep(500);
  const h1 = await E(pg, () => ({ ids: __w.WORLDS.home.homePets.map((h) => h.id), list: __w.homeList(), rar: __w.WORLDS.home.homePets.map((h) => __w.LEG.creatures.find((c) => c.id === h.id).rar), tiers: __w.LEG.tiers }));
  const ranks = h1.rar.map((r) => h1.tiers.indexOf(r));
  check(`${label}: new creatures move in on the next visit (${h1.ids.length} now), rarest first (the Cuddle Fox in the middle)`, h1.ids.length === 7 && h1.ids[0] === 'cuddlefox' && ranks.every((r, i) => i === 0 || r <= ranks[i - 1]), h1);
  const fact = await E(pg, () => { const e = __w.WORLDS.home.homePets[0], it = __w.WORLDS.home.items.find((i) => i.id === 'homepet-' + e.id); __w.teleport(it.x, it.z + 1.5, Math.PI); it.act(); const c = __w.LEG.creatures.find((c) => c.id === e.id); return { toast: document.getElementById('toast').innerText, fact: c.fact, name: c.name, squish: e.squish, hearts: e.hearts.length }; });
  check(`${label}: USE on a creature at home squishes it and shows its name, rarity and original fact`, fact.squish > 0 && fact.hearts === 1 && fact.toast.includes(fact.name) && fact.toast.includes(fact.fact), fact);
  await sleep(600); await pg.screenshot({ path: path.join(SHOTS, `best-${opts.isMobile ? 'iphone13' : 'desktop'}-home.png`) });
  const m0 = await E(pg, () => __w.renderer.info.memory.geometries); for (let k = 0; k < 3; k++) { await E(pg, (k) => { __w.SAVE.cr.sun.s = k % 2; }, k); await go(pg, 'outdoor'); await go(pg, 'home'); }
  const m1 = await E(pg, () => ({ geo: __w.renderer.info.memory.geometries, pets: __w.WORLDS.home.homePets.length, items: __w.WORLDS.home.items.filter((i) => /^homepet-/.test(i.id)).length }));
  check(`${label}: re-filling the Home three times does not pile up shapes or duplicate creatures`, m1.pets === 7 && m1.items === 7 && m1.geo - m0 <= 12, { m0, m1 });
  await E(pg, () => { const it = __w.WORLDS.home.items.find((i) => i.id === 'home-exit'); __w.teleport(it.x, it.z - 1.2, 0); }); await waitFor(pg, () => __w.near === 'home-exit', undefined, 3000); await pg.keyboard.press('e');
  const out = await waitFor(pg, () => __w.world === 'outdoor' && !__w.busy, undefined, 10000); const at = await E(pg, () => ({ x: __w.P.x, z: __w.P.z }));
  check(`${label}: the way out returns to the main map beside the Home`, out && Math.hypot(at.x + 5.4, at.z - 22) < 1.5, at);
  await sleep(300); await pg.goto('about:blank'); await pg.goto(URL + '#wtest-adv'); await ready(pg);
  const sv = await E(pg, () => ({ keys: Object.keys(localStorage), tip: __w.SAVE.rideTip, cr: Object.keys(__w.SAVE.cr).length }));
  check(`${label}: the save is still only the prototype's own key, with the collection and the ride tip kept`, sv.keys.join() === 'sqcw1.proto' && sv.tip === 1 && sv.cr === 7, sv);
  check(`${label}: no page errors in step 2`, errs.length === 0, errs);
  await ctx.close();
}

// ---------- Step 3: hands-on stations, orbit looks, do first, sound ----------
async function step3(b, URL, label, opts) {
  const ctx = await b.newContext(opts), pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const QB = JSON.parse(fs.readFileSync(path.join(__dirname, 'v7-content.json'), 'utf8')); const XQ = Object.fromEntries(QB.lessons.flatMap((l) => l.checks.map((c) => [c.id, c])));
  await pg.goto(URL + '#wtest-fresh-adv'); await ready(pg); await sleep(400);
  // ----- every orbit zone has its own sky, floor colour and landmark -----
  const looks = [];
  for (const z of ['stars', 'light', 'orbital', 'galaxy', 'horizon', 'mathlab', 'research']) { await go(pg, z); looks.push(await E(pg, () => { const W = __w.WORLDS[__w.world]; let dome = 0, far = 0; W.scene.traverse((o) => { if (o.isMesh && o.geometry.type === 'SphereGeometry' && o.geometry.parameters.radius === 190) dome++; if (o.parent && o.parent.position && o.parent.position.z === -64 && o.parent.parent === W.scene) far++; });
    return { z: __w.world, dome, far, fog: W.scene.fog.color.getHexString() }; })); await go(pg, 'outdoor'); }
  check(`${label}: each of the seven orbit zones has its own sky dome, its own colour and a landmark in the distance`, looks.every((l) => l.dome === 1 && l.far >= 2) && new Set(looks.map((l) => l.fog)).size === 7, looks);
  // ----- a station worked from the screen -----
  await go(pg, 'stars'); await E(pg, () => { const B = __w.BENCH['o2-color']; __w.teleport(B.x, B.z + 4.3, Math.PI); });
  const shown = await waitFor(pg, () => document.getElementById('benchCard').classList.contains('on') && __w.benchNear() && __w.benchNear().id === 'o2-color', undefined, 4000);
  const card0 = await E(pg, () => { const el = document.getElementById('benchCard'), r = el.getBoundingClientRect(), bs = [...el.querySelectorAll('.bc button')]; return { n: bs.length, small: bs.filter((x) => x.getBoundingClientRect().height < 43.5).length, inside: r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight, text: el.innerText, guide: getComputedStyle(document.getElementById('gwPtr')).display, ctrls: __w.BENCH['o2-color'].D.ctrls.length }; });
  check(`${label}: standing in front of a station shows its card with one button per dial, TEST and the lesson button (all 44 px or taller, on screen)`, shown && card0.n === card0.ctrls + 2 && card0.small === 0 && card0.inside && /Goal 1 of 3/.test(card0.text) && card0.guide === 'none', card0);
  await pg.screenshot({ path: path.join(SHOTS, `best-${opts.isMobile ? 'iphone13' : 'desktop'}-station.png`) });
  const tapSel = async (sel) => { if (opts.isMobile) await pg.tap(sel); else await pg.click(sel); await sleep(120); };
  const v0 = await E(pg, () => __w.BENCH['o2-color'].st.slice()); await tapSel('#benchCard [data-bc="0"]'); const v1 = await E(pg, () => ({ st: __w.BENCH['o2-color'].st.slice(), act: (__w.SAVE.learn['o2-color'] || {}).act }));
  check(`${label}: tapping a dial button on the card turns that dial (and counts as trying the station)`, v1.st[0] !== v0[0] && v1.act === 1, { v0, v1 });
  // a wrong TEST gives a hint; then solve all three goals with the card's buttons only
  const plan = () => E(pg, () => { const B = __w.BENCH['o2-color'], D = B.D, G = D.goals[B.goal]; if (!G) return null; const idx = D.ctrls.map((c, i) => c.v ? i : -1).filter((i) => i >= 0); let found = null;
    const rec = (k, cand) => { if (found) return; if (k === idx.length) { if (G.ok(cand, B)) found = cand.slice(); return; } const i = idx[k]; for (let v = 0; v < D.ctrls[i].v.length; v++) { cand[i] = v; rec(k + 1, cand); } }; rec(0, B.st.slice()); return { found, st: B.st.slice(), ok: G.ok(B.st, B) }; });
  let p0 = await plan(); if (p0.ok) { await tapSel('#benchCard [data-bc="0"]'); p0 = await plan(); }
  if (!p0.ok) { await tapSel('#benchCard [data-bc=test]'); }
  const hint = await E(pg, () => { const n = document.querySelector('#benchCard .no'); return n ? n.textContent : ''; });
  check(`${label}: a wrong TEST costs nothing and shows a hint on the card`, hint.length > 8 && (await E(pg, () => __w.BENCH['o2-color'].goal)) === 0, hint);
  for (let g = 0; g < 3; g++) { const pl = await plan(); if (!pl || !pl.found) break; for (let i = 0; i < pl.found.length; i++) { let n = 0; while ((await E(pg, (i) => __w.BENCH['o2-color'].st[i], i)) !== pl.found[i] && n++ < 12) await tapSel(`#benchCard [data-bc="${i}"]`); } await tapSel('#benchCard [data-bc=test]'); await sleep(200); }
  const solved = await E(pg, () => ({ goal: __w.BENCH['o2-color'].goal, saved: __w.SAVE.bench['o2-color'], dust: __w.SAVE.dust }));
  check(`${label}: all three goals are solved from the card (saved, +5 ✦ each)`, solved.goal === 3 && solved.saved === 3 && solved.dust >= 15, solved);
  const recap = await waitFor(pg, () => __w.lx && __w.lx.view === 'home' && __w.lx.id === 'o2-color', undefined, 9000);
  const rc = await E(pg, () => { const box = document.getElementById('lxBox'), f = box.querySelector('.found'), bs = [...box.querySelectorAll('.lxbtns button')].map((b) => b.dataset.lx); return { found: f ? [...f.querySelectorAll('li')].map((li) => li.textContent) : [], yes: __w.BDEF['o2-color'].goals.map((g) => g.yes).filter(Boolean), first: bs[0], bs }; });
  check(`${label}: finishing the station by hand opens the lesson on "What you found" (the bench's own results), with the quick check as the first button`, recap && rc.found.length === rc.yes.length && rc.found.every((t, i) => t === rc.yes[i]) && rc.first === 'check' && !rc.bs.includes('goexp'), rc);
  await pg.screenshot({ path: path.join(SHOTS, `best-${opts.isMobile ? 'iphone13' : 'desktop'}-recap.png`) });
  const d0 = await E(pg, () => __w.SAVE.dust); await tapSel('#lxBox [data-lx=check]');
  for (let i = 0; i < 3; i++) { const st = await E(pg, () => __w.lx.q); const q = XQ[st.ids[st.i]]; await sleep(430); const idx = await E(pg, (t) => [...document.querySelectorAll('#lxBox .ans')].findIndex((b) => b.querySelector('span:last-child').textContent === t), q.a); await tapSel(`#lxBox .ans[data-i="${idx}"]`); await tapSel('#lxBox [data-lx=qnext]'); }
  await waitFor(pg, () => __w.lx && __w.lx.view === 'done', undefined, 6000);
  const cl = await E(pg, () => ({ s: (__w.SAVE.learn['o2-color'] || {}).s, dust: __w.SAVE.dust })); await E(pg, () => __w.lxClose());
  check(`${label}: the quick check still decides clearing, with the original reward (+60 ✦ for the first clear)`, cl.s === 'learned' && cl.dust - d0 === 60, { cl, d0 });
  await E(pg, () => __w.teleport(0, 18, Math.PI)); const gone = await waitFor(pg, () => !document.getElementById('benchCard').classList.contains('on') && getComputedStyle(document.getElementById('gwPtr')).display !== 'none', undefined, 4000);
  check(`${label}: walking away closes the station card and the next-step chip comes back`, gone);
  // ----- do first: the lesson panel sends you to the station -----
  await E(pg, () => __w.lxOpen('o2-sky', 'home')); await sleep(200);
  const hb = await E(pg, () => [...document.querySelectorAll('#lxBox .lxbtns button')].map((b) => b.dataset.lx)); await tapSel('#lxBox [data-lx=goexp]'); await sleep(500);
  const pin = await E(pg, () => ({ open: !!__w.lx, pin: __w.guidePin, chip: document.getElementById('gwPtr').innerText.replace(/\s+/g, ' ').trim(), wp: __w.guideWaypoint(__w.guideStep()), B: { x: __w.BENCH['o2-sky'].x, z: __w.BENCH['o2-sky'].z } }));
  check(`${label}: a lesson whose station is not done offers "Do the experiment" first; tapping it closes the panel and points the arrow at that station`, hb[0] === 'goexp' && hb.includes('read') && hb.includes('check') && !pin.open && pin.pin === 'o2-sky' && /Reading the Night Sky/.test(pin.chip) && Math.hypot(pin.wp.x - pin.B.x, pin.wp.z - pin.B.z) < .1, { hb, pin });
  await E(pg, () => __w.lxOpen('o2-color', 'home')); const hc = await E(pg, () => [...document.querySelectorAll('#lxBox .lxbtns button')].map((b) => b.dataset.lx)); await E(pg, () => __w.lxClose());
  check(`${label}: a cleared lesson opens with reading first (no "Do the experiment")`, hc[0] === 'read' && !hc.includes('goexp'), hc);
  // ----- the ☰ menu stays usable at a station (the card must not cover it) -----
  if (opts.isMobile) { await go(pg, 'stars'); await E(pg, () => { const B = __w.BENCH['o2-sky']; __w.teleport(B.x, B.z + 3.2, Math.PI); }); await waitFor(pg, () => document.getElementById('benchCard').classList.contains('on'));
    await pg.tap('#bMenu'); let ok = true; try { await pg.tap('#bSet', { timeout: 4000 }); } catch (e) { ok = false; } const sv = ok && await waitFor(pg, () => __w.lx && __w.lx.view === 'settings', undefined, 4000);
    check(`${label}: at a station, ☰ then ⚙ can be tapped (the station card does not cover the menu)`, ok && sv, { ok, sv }); await E(pg, () => __w.lxClose()); }
  // ----- sound -----
  await go(pg, 'outdoor'); await E(pg, () => { __w.teleport(0, 20, Math.PI); window.__st = 0; window.__hp = 0; const a = __w.SFX.step, h = __w.SFX.hop; __w.SFX.step = () => { window.__st++; a(); }; __w.SFX.hop = () => { window.__hp++; h(); }; }); await sleep(300);
  await E(pg, () => { window.__ft = { lo: 9, hi: -9 }; window.__fti = setInterval(() => { const z = __w.cap.feet[0].position.z; __ft.lo = Math.min(__ft.lo, z); __ft.hi = Math.max(__ft.hi, z); }, 16); });
  await pg.keyboard.down('w'); await sleep(1500); await pg.keyboard.up('w'); const st1 = await E(pg, () => window.__st);
  const ft = await E(pg, () => { clearInterval(window.__fti); return window.__ft; });
  check(`${label}: the captain's feet swing while walking`, ft.hi - ft.lo > .2, ft);
  await E(pg, () => __w.rideToggle()); await sleep(500); await pg.keyboard.down('w'); await sleep(1500); await pg.keyboard.up('w'); const hp1 = await E(pg, () => ({ hop: window.__hp, step: window.__st })); await E(pg, () => __w.rideToggle());
  check(`${label}: walking makes footsteps (${st1} in 1.5 s) and riding makes hops instead (${hp1.hop})`, st1 >= 2 && hp1.hop >= 2 && hp1.step === st1, { st1, hp1 });
  if (opts.isMobile) await pg.tap('#bMenu'); await tapSel('#bMus'); const m1 = await E(pg, () => ({ music: __w.SAVE.music, pressed: document.getElementById('bMus').getAttribute('aria-pressed'), first: Object.keys(__w.LEG.music)[0] }));
  if (opts.isMobile && !(await pg.isVisible('#bMus'))) await pg.tap('#bMenu'); await tapSel('#bMus'); const m2 = await E(pg, () => ({ music: __w.SAVE.music, pressed: document.getElementById('bMus').getAttribute('aria-pressed') }));
  check(`${label}: the 🎵 button turns the original music on (first piece) and off again, and the choice is saved`, m1.music === m1.first && m1.pressed === 'true' && m2.music === null && m2.pressed === 'false', { m1, m2 });
  check(`${label}: no page errors in step 3`, errs.length === 0, errs);
  await ctx.close();
}

// ---------- Step 4 (BEST4): Home Screen app, Daily Star, backups, pet chat, vibration ----------
async function step4(b, URL, label, opts) {
  const toastSays = async (re) => { await waitFor(pg, (src) => new RegExp(src).test(document.getElementById('toast').innerText) && document.getElementById('toast').classList.contains('on'), re.source, 30000); return E(pg, () => document.getElementById('toast').innerText); };
  const ctx = await b.newContext(opts); await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(URL + '#wtest-fresh-adv'); await ready(pg); await sleep(400);
  // ----- Home Screen app -----
  const hs = await E(pg, async () => { const m = document.querySelector('link[rel=manifest]'), ic = document.querySelector('link[rel=apple-touch-icon]'); const r = await fetch(m.href); const j = await r.json();
    const icons = await Promise.all(j.icons.map((i) => fetch(new URL(i.src, m.href)).then((x) => x.ok && x.headers.get('content-length') !== '0'))); const t = await fetch(ic.href);
    return { name: j.name, display: j.display, start: j.start_url, icons, touch: t.ok, title: (document.querySelector('meta[name=apple-mobile-web-app-title]') || {}).content }; });
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  check(`${label}: Home Screen app: manifest (standalone, its own start page), all icons and the iPhone icon load; offline cache includes them`, hs.display === 'standalone' && hs.start === './index.html' && hs.icons.length === 3 && hs.icons.every(Boolean) && hs.touch && hs.title === 'Squish World' && ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'].every((f) => sw.includes(`'${f}'`)), hs);
  const tip = await E(pg, () => [__w.a2hsTip(), __w.a2hsTip(), __w.SAVE.a2hsTip]); const tipT = opts.isMobile ? await toastSays(/Add to Home Screen/) : '';
  if (opts.isMobile) check(`${label}: on iPhone Safari the Add to Home Screen tip shows once (with the separate-progress warning)`, tip[0] === true && tip[1] === false && tip[2] === 1 && /Add to Home Screen/.test(tipT) && /own progress/.test(tipT), { tip, tipT });
  else check(`${label}: on a computer the Add to Home Screen tip does not show`, tip[0] === false && !tip[2], tip);
  // ----- Daily Star -----
  const d1 = await E(pg, () => ({ r: __w.dailyCheck(), last: __w.SAVE.lastDaily, today: __w.today(), solar: __w.SAVE.free.solar }));
  check(`${label}: Daily Star: a brand-new player's first day counts the starting Solar Egg (no second egg)`, d1.r === null && d1.last === d1.today && d1.solar === 1, d1);
  await E(pg, () => { __w.SAVE.beaten = [1]; __w.SAVE.pets.push({ u: 900, id: 'moon', sh: 0, at: 1, age: 0, xp: 0, nova: 0, needs: [] }); __w.SAVE.lastDaily = '2020-1-1'; __w.SAVE.free = { solar: 0, star: 5 }; });
  const d2 = await E(pg, () => ({ r: __w.dailyCheck(), again: __w.dailyCheck(), star: __w.SAVE.free.star, best: __w.bestEgg() })); const d2t = await toastSays(/Daily Star/);
  check(`${label}: Daily Star: next day, a free egg of the newest open orbit (Star Egg after the Orbit 1 boss), once per day, with a message`, d2.r === 'star' && d2.again === null && d2.star === 6 && d2.best === 'star' && /Daily Star/.test(d2t) && /Orbit 2/.test(d2t), { d2, d2t });
  // ----- backup reminder and Save Code copy -----
  await E(pg, () => { for (let i = 0; i < 2; i++) __w.SAVE.pets.push({ u: 901 + i, id: 'moon', sh: 0, at: 1, age: 0, xp: 0, nova: 0, needs: [] }); delete __w.SAVE.bk; delete __w.SAVE.bkNag; });
  const bk = await E(pg, () => [__w.bkNudge(), __w.bkNudge()]); const bkT = await toastSays(/Save Code/);
  check(`${label}: backup reminder: with 3+ pets and no backup it shows once (not again within 5 days)`, bk[0] === true && bk[1] === false && /Save Code/.test(bkT), { bk, bkT });
  if (opts.isMobile) await pg.tap('#bMenu'); await pg.click('#bSet'); await waitFor(pg, () => __w.lx && __w.lx.view === 'settings');
  const s0 = await E(pg, () => document.getElementById('lxBox').innerText);
  await pg.click('#lxBox [data-lx=mkcode]'); await pg.click('#lxBox [data-lx=copycode]'); const copied = await waitFor(pg, () => !!__w.SAVE.bk, undefined, 4000);
  const s1 = await E(pg, () => document.getElementById('lxBox').innerText);
  check(`${label}: Settings shows "Last backup: never", then "today" once the Save Code is copied; it explains full-screen play on iPhone`, /Last backup: never/.test(s0) && copied && /Last backup: today/.test(s1) && /Add to Home Screen/.test(s1), { copied, s0: s0.slice(0, 300) });
  // ----- vibration -----
  await E(pg, () => { window.__bz = []; }); await pg.click('#lxBox [data-lx=hap]'); const h1 = await E(pg, () => ({ off: __w.SAVE.hapOff, bz: window.__bz.slice(), txt: document.querySelector('#lxBox [data-lx=hap]').innerText }));
  await pg.click('#lxBox [data-lx=hap]'); const h2 = await E(pg, () => ({ off: !!__w.SAVE.hapOff, bz: window.__bz.slice(), txt: document.querySelector('#lxBox [data-lx=hap]').innerText }));
  check(`${label}: Settings → Vibration turns off (no tap) and on again (one test tap)`, h1.off === 1 && h1.bz.length === 0 && /off/.test(h1.txt) && !h2.off && h2.bz.join() === 'good' && /on/.test(h2.txt), { h1, h2 });
  await E(pg, () => __w.lxClose());
  await E(pg, () => { window.__bz = []; __w.SFX.crystal(); __w.SFX.fizzle(); __w.SFX.hatch(); __w.buzz('win'); });
  const bz = await E(pg, () => window.__bz.join());
  check(`${label}: a solved goal, a miss, a hatch and a boss win each give their original vibration pattern`, bz === 'good,bad,reveal,win', bz);
  // ----- pet chat -----
  await go(pg, 'outdoor'); await E(pg, () => { __w.teleport(0, 20, Math.PI); }); await sleep(1200);
  const L = await E(pg, () => __w.LEG.chat); await E(pg, () => __w.chatStart()); await sleep(400);
  const c1 = await E(pg, () => { const el = document.getElementById('chat'), r = el.getBoundingClientRect(); return { on: el.classList.contains('on'), t: el.innerText, r: [r.left, r.top, r.right, r.bottom], W: innerWidth, H: innerHeight }; });
  await sleep(3000); const c2 = await E(pg, () => ({ on: document.getElementById('chat').classList.contains('on'), t: document.getElementById('chat').innerText }));
  const onScr = (c) => c.r[0] >= 0 && c.r[1] >= 40 && c.r[2] <= c.W && c.r[3] <= c.H;
  check(`${label}: pet chat: Moon Mochi says an original opener, then a pet answers with an original space fact, in a bubble on screen`, c1.on && /^Moon Mochi:/.test(c1.t) && L.open.some((o) => c1.t.endsWith(o)) && onScr(c1) && c2.on && L.fact.some((f) => c2.t.endsWith(f)), { c1, c2 });
  await E(pg, () => __w.lxOpen(__w.CUR.lessons[0].id, 'home')); await sleep(300); const c3 = await E(pg, () => ({ on: document.getElementById('chat').classList.contains('on'), chat: !!__w.CHAT.on }));
  await E(pg, () => __w.lxClose());
  check(`${label}: opening a panel ends the chat bubble`, !c3.on && !c3.chat, c3);
  await sleep(3200);
  const spot = await E(pg, () => { const p = __w.pets[0], T = window.THREE, v = new T.Vector3(p.x, p.y + .4, p.z).project(__w.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; });
  if (opts.isMobile) await pg.touchscreen.tap(spot.x, spot.y); else await pg.mouse.click(spot.x, spot.y); await sleep(400);
  const c4 = await E(pg, () => ({ on: document.getElementById('chat').classList.contains('on'), t: document.getElementById('chat').innerText, sq: __w.pets[0].squish }));
  check(`${label}: ${opts.isMobile ? 'tapping' : 'clicking'} a pet squishes it and it says a space fact`, c4.on && c4.sq > 0 && L.fact.some((f) => c4.t.endsWith(f)), c4);
  await pg.screenshot({ path: path.join(SHOTS, `best4-chat-${opts.isMobile ? 'iphone' : 'desktop'}.png`) });
  // ----- saved across a reload -----
  await E(pg, () => { __w.SAVE.hapOff = 1; __w.persist(); }); await pg.goto(URL + '#wtest-adv'); await pg.reload(); await ready(pg);
  const rl = await E(pg, () => ({ last: __w.SAVE.lastDaily, today: __w.today(), bk: !!__w.SAVE.bk, nag: !!__w.SAVE.bkNag, tip: __w.SAVE.a2hsTip, hap: __w.SAVE.hapOff, star: __w.SAVE.free.star }));
  check(`${label}: Daily Star date, backup times, tip seen, vibration off and a 6-egg shelf all survive a reload`, rl.last === rl.today && rl.bk && rl.nag && rl.tip === (opts.isMobile ? 1 : undefined) && rl.hap === 1 && rl.star === 6, rl);
  check(`${label}: no page errors in step 4`, errs.length === 0, errs);
  await ctx.close();
}

// ---------- Step 5 (BEST4): wild critters on the main map ----------
async function step5(b, URL, label, opts) {
  const ctx = await b.newContext(opts), pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(URL + '#wtest-fresh-adv'); await ready(pg); await sleep(400);
  const n = await E(pg, () => [__w.critSpawn(), __w.critSpawn()]);
  const c0 = await E(pg, () => __w.crit.map((k) => ({ id: k.id, x: k.x, z: k.z, inScene: !!k.o.g.parent })));
  check(`${label}: six original critters (not Moon Mochi) roam the main map; spawning twice adds none`, n[0] === 6 && n[1] === 6 && c0.every((k) => k.inScene && k.id !== 'moon' && Math.hypot(k.x, k.z) <= 62) && new Set(c0.map((k) => k.id)).size === 6, c0);
  await sleep(4000); const c1 = await E(pg, () => __w.crit.map((k) => ({ x: k.x, z: k.z })));
  const moved = c1.filter((k, i) => Math.hypot(k.x - c0[i].x, k.z - c0[i].z) > .3).length;
  check(`${label}: critters wander (${moved} of 6 moved in 4 s) and stay inside the map`, moved >= 2 && c1.every((k) => Math.hypot(k.x, k.z) <= 62.01), { moved });
  // bump: walk into one
  const b0 = await E(pg, () => { const k = __w.crit[0]; k.wait = 99; k.tx = k.x; k.tz = k.z; __w.teleport(k.x, k.z + 3, Math.PI); return { dust: __w.SAVE.dust, id: k.id }; });
  await E(pg, () => { const k = __w.crit[0]; __w.teleport(k.x, k.z + 1, Math.PI); }); await sleep(600);
  const b1 = await E(pg, () => { const k = __w.crit[0]; return { dust: __w.SAVE.dust, cd: k.cd, jt: k.jt, away: Math.hypot(k.tx - k.x, k.tz - k.z) }; });
  await E(pg, () => { const k = __w.crit[0]; k.wait = 99; k.tx = k.x; k.tz = k.z; __w.teleport(k.x, k.z + 1, Math.PI); }); await sleep(600);
  const b2 = await E(pg, () => __w.SAVE.dust);
  check(`${label}: bumping a critter gives +4 ✦ (original), it hops and runs off; bumping again within 8 s gives nothing`, b1.dust === b0.dust + 4 && b1.cd > 6 && b2 === b1.dust, { b0, b1, b2 });
  // chat: a near critter opens the chat with an original opener, your pet answers
  await E(pg, () => { __w.CHAT.on = null; const k = __w.crit[1]; k.wait = 99; k.tx = k.x; k.tz = k.z; __w.teleport(k.x + 3, k.z + 3, Math.PI); __w.chatStart(); }); await sleep(400);
  const ch = await E(pg, () => ({ t: document.getElementById('chat').innerText, name: __w.LEG.creatures.find((c) => c.id === __w.crit[1].id).name, open: __w.LEG.chat.open }));
  check(`${label}: a critter near the captain starts the chat with an original opener`, ch.t.startsWith(ch.name + ':') && ch.open.some((o) => ch.t.endsWith(o)), ch);
  // tap one
  await E(pg, () => { __w.CHAT.on = null; __w.CHAT.tapAt = -99; }); await sleep(3500);
  const k2 = await E(pg, () => { const k = __w.crit[2]; k.wait = 99; k.tx = k.x; k.tz = k.z; __w.teleport(k.x, k.z + 4.5, Math.PI); return k.id; }); await sleep(1500);
  const spot = await E(pg, () => { const k = __w.crit[2], v = new window.THREE.Vector3(k.x, k.y + .35, k.z).project(__w.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; });
  if (opts.isMobile) await pg.touchscreen.tap(spot.x, spot.y); else await pg.mouse.click(spot.x, spot.y); await sleep(300);
  const tp = await E(pg, () => ({ sq: __w.crit[2].cheer, t: document.getElementById('chat').innerText, facts: __w.LEG.chat.fact }));
  check(`${label}: ${opts.isMobile ? 'tapping' : 'clicking'} a critter squishes it and it says a space fact`, tp.sq > 0 && tp.facts.some((f) => tp.t.endsWith(f)), { sq: tp.sq, t: tp.t, spot });
  await pg.screenshot({ path: path.join(SHOTS, `best4-critters-${opts.isMobile ? 'iphone' : 'desktop'}.png`) });
  // travel away and back: they stay in the main map only, and nothing piles up
  await go(pg, 'nursery'); const inN = await E(pg, () => !!__w.WORLDS.nursery.crit); await go(pg, 'outdoor'); await sleep(500);
  const back = await E(pg, () => ({ n: __w.crit.length, ok: __w.crit.every((k) => !!k.o.g.parent), labels: __w.labels }));
  const cull = await E(pg, async () => { __w.teleport(0, 20, Math.PI); await new Promise((r) => setTimeout(r, 600)); const ks = __w.crit, P = __w.P;
    return ks.map((k) => ({ d: Math.hypot(k.x - P.x, k.z - P.z), v: k.o.g.visible })); });
  check(`${label}: critters more than 24 m away are not drawn; near ones are`, cull.every((c) => (c.d < 23 ? c.v : c.d > 25 ? !c.v : true)), cull);
  check(`${label}: critters live only on the main map, and are still there after a trip (6)`, !inN && back.n === 6 && back.ok, back);
  check(`${label}: no page errors in step 5`, errs.length === 0, errs);
  await ctx.close();
}

// Static check: this file keeps many statements on one line, so a `//` comment added in the middle of a line silently
// switches off the code after it (this happened twice). No `//` comment may be followed by code on the same line.
function hiddenCode() { const out = [];
  for (const f of ['index.html', 'benches.js']) fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').forEach((l, n) => { const re = /(?<![:'"`\\/])\/\/(?!\/)/g; let m;
    while ((m = re.exec(l))) { const pre = l.slice(0, m.index); if ((pre.split("'").length - 1) % 2 || (pre.split('"').length - 1) % 2 || (pre.split('`').length - 1) % 2) continue;
      const rest = l.slice(m.index + 2);   // prose has a space after a semicolon; this file's code does not, and code ends with ');'
      if (/;[^\s]/.test(rest) || /\);\s*$/.test(rest) || /[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*|\[[^\]]*\])+\s*(?:=(?!=)|\()[^;]*;\s*[A-Za-z_$(]/.test(rest)) out.push(`${f}:${n + 1} ${l.slice(m.index, m.index + 90)}`); break; } });
  return out; }

(async () => {
  const hc = hiddenCode(); check('static: no // comment hides code on the same line (index.html, benches.js)', hc.length === 0, hc);
  const srv = await serve(), URL = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ARGS });
  for (const [label, opts] of [['desktop', { viewport: { width: 1100, height: 720 } }], ['iPhone 13', { ...devices['iPhone 13'] }]]) {
    if (!ONLY || ONLY === 'step1') await step1(b, URL, label, opts);
    if (!ONLY || ONLY === 'step2') await step2(b, URL, label, opts);
    if (!ONLY || ONLY === 'step3') await step3(b, URL, label, opts);
    if (!ONLY || ONLY === 'step4') await step4(b, URL, label, opts);
    if (!ONLY || ONLY === 'step5') await step5(b, URL, label, opts);
  }
  await b.close(); srv.close();
  console.log(`\n${pass} passed, ${fail} failed (Chromium emulation; not Safari or a real phone)`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
