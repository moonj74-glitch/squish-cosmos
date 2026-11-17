// World prototype (prototype/world/index.html): real browser play-through in headless Chromium with software WebGL.
// Desktop: keyboard walking, jump, collisions, camera rotate/zoom/modes, door in and out, every Star Forge outcome,
// reward and egg hatch, pets following, Star Log, pixel mode, performance numbers.
// iPhone 13 (emulated, real multi-touch through CDP): joystick, look-drag with a second finger, pinch zoom, JUMP and USE.
// Screenshots go to prototype/world/screenshots/. Device emulation only: not Safari, not a real phone or GPU.
const { chromium, devices } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
// served over http://127.0.0.1 (like a real site), so saved data behaves like it does on the web
const http = require('http'), ROOT = path.resolve(__dirname, '../prototype/world');
let URL = '';
function serve() { return new Promise((res) => { const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, path.normalize(u === '/' ? '/index.html' : u));
  if (!f.startsWith(ROOT + path.sep)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  srv.listen(0, '127.0.0.1', () => res(srv)); }); }
const SHOTS = path.resolve(__dirname, '../prototype/world/screenshots');
fs.mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); ok ? pass++ : fail++; };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const perfLog = [];

async function settle(pg, n = 4) { const t0 = await pg.evaluate(() => __w.ticks); await waitFor(pg, (t) => __w.ticks >= t, t0 + n, 5000); }
async function waitFor(pg, fn, arg, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg)) return true; await sleep(150); } return false; }
async function walkUntil(pg, key, fn, ms = 15000) { await pg.keyboard.down(key); const ok = await waitFor(pg, fn, undefined, ms); await pg.keyboard.up(key); return ok; }

(async () => {
  const server = await serve(); URL = `http://127.0.0.1:${server.address().port}/index.html#wtest-fresh`;
  const b = await chromium.launch({ args: ARGS });
  // ---------------- desktop ----------------
  {
    const ctx = await b.newContext({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 2 });
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await pg.goto(URL); await waitFor(pg, () => window.__w && __w.ticks > 3, undefined, 20000);
    const s0 = await pg.evaluate(() => ({ w: __w.world, x: __w.P.x, z: __w.P.z, pets: __w.pets.length, petD: Math.hypot(__w.pets[0].x - __w.P.x, __w.pets[0].z - __w.P.z) }));
    check('desktop: starts outdoors at the home area with Moon Mochi close by', s0.w === 'outdoor' && s0.pets === 1 && s0.petD < 3, s0);
    perfLog.push(['desktop outdoor high (start)', await pg.evaluate(() => __w.perf())]);
    await pg.screenshot({ path: path.join(SHOTS, 'desktop-outdoor-high.png') });

    // walk forward with W: the captain moves toward the Nursery, the pet follows, a sparkle on the path is collected
    // walk until the captain has passed the first sparkle's spot (z 16), bounded, instead of a fixed 2 s
    await pg.keyboard.down('KeyW'); await waitFor(pg, () => __w.P.z < 15.2, undefined, 12000); await pg.keyboard.up('KeyW'); await settle(pg, 4);
    const s1 = await pg.evaluate(() => ({ z: __w.P.z, f: __w.P.f, petD: Math.hypot(__w.pets[0].x - __w.P.x, __w.pets[0].z - __w.P.z), dust: __w.SAVE.dust }));
    check('desktop: holding W walks the captain forward (toward the Nursery)', s0.z - s1.z > 4, { from: s0.z, to: s1.z });
    check('desktop: the pet follows (stays within 3.5 units)', s1.petD < 3.5, s1.petD);
    check('desktop: walking over a stardust sparkle collects it', s1.dust >= 1, s1.dust);

    // jump: Space lifts the captain off the ground and he lands again
    let maxY = 0; await pg.keyboard.down('Space');
    for (let i = 0; i < 8; i++) { await sleep(60); maxY = Math.max(maxY, await pg.evaluate(() => __w.P.y)); }
    await pg.keyboard.up('Space'); await waitFor(pg, () => __w.P.ground && __w.P.y < .01, undefined, 4000);
    check('desktop: Space jumps (rises over 0.8 m) and lands back on the ground', maxY > .8 && (await pg.evaluate(() => __w.P.y < .01)), { maxY });

    // camera: rotate with . and with a mouse drag; zoom with the wheel
    const y0 = await pg.evaluate(() => __w.cam.yaw); await pg.keyboard.down('Period'); await sleep(500); await pg.keyboard.up('Period');
    const y1 = await pg.evaluate(() => __w.cam.yaw);
    await pg.mouse.move(600, 300); await pg.mouse.down(); for (let i = 1; i <= 6; i++) { await pg.mouse.move(600 + i * 25, 300); await sleep(20); } await pg.mouse.up();
    const y2 = await pg.evaluate(() => __w.cam.yaw);
    check('desktop: the . key turns the camera', Math.abs(y1 - y0) > .3, { y0, y1 });
    check('desktop: dragging with the mouse turns the camera', Math.abs(y2 - y1) > .3, { y1, y2 });
    const z0 = await pg.evaluate(() => __w.cam.zoom); await pg.mouse.wheel(0, -300); await sleep(100); await pg.mouse.wheel(0, -300); await sleep(300);
    const z1 = await pg.evaluate(() => __w.cam.zoom);
    check('desktop: the mouse wheel zooms the camera in', z1 < z0 * .95, { z0, z1 });

    // the two camera modes: really different distance and height, not a squash
    await pg.evaluate(() => { __w.cam.zoom = 1; __w.cam.pitchAdj = 0; __w.teleport(0, 12, Math.PI); }); await sleep(1500);
    const hi = await pg.evaluate(() => ({ d: __w.camDist(), h: __w.camPos()[1] - __w.P.y }));
    await pg.keyboard.press('KeyC'); await sleep(1800);
    const cl = await pg.evaluate(() => ({ d: __w.camDist(), h: __w.camPos()[1] - __w.P.y, mode: __w.cam.mode }));
    check('desktop: High camera sits about 13 m away and high above', Math.abs(hi.d - 13) < 1.2 && hi.h > 8, hi);
    check('desktop: C switches to the Close camera about 5 m behind, low', cl.mode === 'close' && Math.abs(cl.d - 5) < .8 && cl.h < 3, cl);
    await pg.screenshot({ path: path.join(SHOTS, 'desktop-outdoor-close.png') });
    perfLog.push(['desktop outdoor close', await pg.evaluate(() => __w.perf())]);
    // in Close mode the camera swings behind the captain when he turns and walks
    await pg.evaluate(() => { __w.cam.yaw = 0; }); await pg.keyboard.down('KeyD'); await sleep(1600); await pg.keyboard.up('KeyD');
    const cb = await pg.evaluate(() => { const want = __w.P.f + Math.PI; let d = (want - __w.cam.yaw) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); });
    check('desktop: Close camera follows round behind the captain as he walks sideways', cb < 1.2, cb);
    await pg.keyboard.press('KeyC'); await sleep(300);

    // collisions: walking into a tree trunk stops at its edge; a rock step can be stood on
    await pg.evaluate(() => __w.teleport(6.5, 14.5, Math.PI)); await sleep(200);
    await pg.keyboard.down('KeyW'); await sleep(1500); await pg.keyboard.up('KeyW');
    const tr = await pg.evaluate(() => Math.hypot(__w.P.x - 6.5, __w.P.z - 12));
    check('desktop: a tree trunk blocks the captain (he stops at its edge)', tr > .85, tr);
    await pg.evaluate(() => __w.teleport(8, 10, 0)); await sleep(300);
    check('desktop: the captain can stand on top of a rock step (0.6 m)', Math.abs((await pg.evaluate(() => __w.P.y)) - .6) < .02);
    // jump up the next step from the first one
    await pg.evaluate(() => __w.teleport(8.6, 9.4, Math.PI * .75)); await sleep(200);
    await settle(pg); await pg.keyboard.down('Space'); await pg.keyboard.down('KeyW'); await settle(pg, 9); await pg.keyboard.up('KeyW'); await settle(pg, 15); await pg.keyboard.up('Space'); await waitFor(pg, () => __w.P.ground, undefined, 5000); await sleep(300); // timed in game updates (0.15 s of W, landing mid-step), not wall-clock
    const st = await pg.evaluate(() => __w.P.y);
    check('desktop: jumping forward from the first step lands on a higher step', st > 1.1, st);

    // enter the Star Nursery by walking through the doorway
    await pg.evaluate(() => __w.teleport(0, -9, Math.PI)); await sleep(300);
    await pg.screenshot({ path: path.join(SHOTS, 'desktop-nursery-door.png') });
    // record where the captain is the moment the Nursery loads (a 4 ms timer runs before the switch's 60 ms un-pause timer, so no game update can move the captain first)
    await pg.evaluate(() => { window.__entry = null; const iv = setInterval(() => { if (__w.world === 'nursery') { window.__entry = { x: __w.P.x, z: __w.P.z, busy: __w.busy }; clearInterval(iv); } }, 4); });
    const inOk = await walkUntil(pg, 'KeyW', () => __w.world === 'nursery', 15000);
    await waitFor(pg, () => !__w.busy && __w.pets[0].o.g.parent === __w.WORLDS.nursery.scene, undefined, 5000); await settle(pg, 8);
    check('desktop: walking through the doorway enters the Star Nursery', inOk);
    const ins = await pg.evaluate(() => ({ entry: window.__entry, door: __w.WORLDS.nursery.door, z: __w.P.z, petIn: __w.pets[0].o.g.parent === __w.WORLDS.nursery.scene, petD: Math.hypot(__w.pets[0].x - __w.P.x, __w.pets[0].z - __w.P.z) }));
    check('desktop: inside, the captain is at the door and the pet came too', !!ins.entry && ins.entry.busy && ins.entry.z > 4 && Math.hypot(ins.entry.x - ins.door.x, ins.entry.z - ins.door.z) < .05 && ins.petIn && ins.petD < 3, ins);
    perfLog.push(['desktop nursery high', await pg.evaluate(() => __w.perf())]);
    await pg.screenshot({ path: path.join(SHOTS, 'desktop-nursery-high.png') });

    // Star Forge: every outcome by opening taps and pulling the lever
    const use = async (x, z) => { await pg.evaluate(([x, z]) => __w.teleport(x, z, Math.PI), [x, z]); await settle(pg); const n = await pg.evaluate(() => __w.near); await pg.keyboard.press('KeyE'); await settle(pg); return n; };
    const TAPZ = { puff: -5, stream: -2.2, flood: .6 };
    const make = async (taps) => {
      for (const t of taps) { const u0 = await pg.evaluate(() => __w.forge.units); const n = await use(-6, TAPZ[t]); if (n !== 'tap-' + t) return { err: 'not at tap ' + t + ' (' + n + ')' }; await waitFor(pg, (u) => __w.forge.units > u, u0); }
      const units = await pg.evaluate(() => __w.forge.units);
      const n = await use(1.9, 3.2); if (n !== 'lever') return { err: 'not at lever' };
      await sleep(1200); const mid = await pg.evaluate(() => __w.forge.state);
      await waitFor(pg, () => __w.forge.state === 'star' && document.querySelector('#card').classList.contains('on'), undefined, 20000);
      const r = await pg.evaluate(() => ({ type: __w.forge.type, light: __w.lightColor(), card: document.querySelector('#card').innerText, dust: __w.SAVE.dust }));
      return Object.assign(r, { units, mid });
    };
    const clear = async () => { await pg.evaluate(() => { const x = document.querySelector('#card [data-c=close]'); if (x) x.click(); }); const n = await use(-1.9, 3.2); await sleep(300); return n; };
    const prompt0 = await (async () => { await pg.evaluate(() => __w.teleport(-6, -5, Math.PI)); await waitFor(pg, () => __w.near === 'tap-puff' && /Puff/.test(document.querySelector('#prompt').innerText), undefined, 3000); return pg.evaluate(() => document.querySelector('#prompt').innerText); })();
    check('desktop: standing at a tap shows what it does (E prompt)', /Open the Puff tap/.test(prompt0), prompt0);
    const bd = await make(['puff']);
    check('forge: 0.05 Sun-masses collapses (spinning) and fizzles into a brown dwarf', bd.type === 'bd' && bd.mid === 'collapsing' && /brown dwarf/i.test(bd.card) && /Try more gas/.test(bd.card), { type: bd.type, mid: bd.mid, err: bd.err });
    check('forge: the failed star still teaches what to change (fusion needs about 0.08)', /0\.08 Sun-masses/.test(bd.card));
    check('forge: a brown dwarf gives only a dim red glow', bd.light.i < 6 && bd.light.r > bd.light.b, bd.light);
    await clear();
    const rd = await make(['stream']);
    check('forge: 0.5 Sun-masses makes an orange dwarf (red/orange dwarf type; 3,800 K, about 80 billion years)', rd.type === 'rd' && /orange dwarf/.test(rd.card) && /orange-red/.test(rd.card) && /80 billion years/.test(rd.card) && /3,800 K/.test(rd.card), { type: rd.type });
    check('forge: the room is lit in the star\'s own red-orange colour', rd.light.i > 10 && rd.light.r > rd.light.b, rd.light);
    await waitFor(pg, () => __w.starling() && __w.pets.length === 2 && __w.SAVE.hatched, undefined, 12000);
    const hatched = await pg.evaluate(() => ({ starling: __w.starling(), pets: __w.pets.length, saved: __w.SAVE.hatched }));
    check('reward: the first real star warms the egg, which hatches a Starling that joins you', hatched.starling && hatched.pets === 2 && hatched.saved, hatched);
    await clear();
    const sun = await make(['stream', 'stream']);
    check('forge: 1 Sun-mass makes a Sun-like star (5,800 K, 10 billion years)', sun.type === 'sun' && /5,800 K/.test(sun.card) && /10 billion years/.test(sun.card), { type: sun.type });
    await clear();
    const wh = await make(['flood']);
    check('forge: 5 Sun-masses makes a bright white star', wh.type === 'white' && /15,000 K|15,500 K/.test(wh.card), { type: wh.type, card: wh.card.slice(0, 120) });
    await clear();
    const bl = await make(['flood', 'flood']);
    check('forge: 10 Sun-masses makes a blue giant that will explode as a supernova', bl.type === 'blue' && /supernova/.test(bl.card) && /25 million years/.test(bl.card), { type: bl.type });
    check('forge: a blue giant lights the room blue and very brightly', bl.light.b > bl.light.r && bl.light.i > 50, bl.light);
    check('reward: all five star types gives the Star Forger bonus (+100)', /Star Forger/.test(bl.card) && bl.dust >= 225, { dust: bl.dust });
    await pg.screenshot({ path: path.join(SHOTS, 'desktop-forge-blue-giant.png') });
    perfLog.push(['desktop nursery with blue giant', await pg.evaluate(() => __w.perf())]);
    const tooBig = await (async () => { await clear(); for (let i = 0; i < 12; i++) { const u0 = await pg.evaluate(() => __w.forge.units); await use(-6, .6); await waitFor(pg, (u) => __w.forge.units > u, u0, 5000); } await use(-6, .6); await sleep(400); return pg.evaluate(() => ({ units: __w.forge.units, toast: document.querySelector('#toast').innerText })); })();
    check('forge: the chamber stops at 60 Sun-masses and says so', tooBig.units === 1200 && /60 Sun-masses/.test(tooBig.toast), tooBig);
    await clear();
    // Star Log
    await use(6.2, 0); await sleep(300);
    const log = await pg.evaluate(() => document.querySelector('#card').innerText);
    check('desktop: the Star Log lists all five types', /Star Log 5\/5/.test(log), log.slice(0, 60));
    await pg.evaluate(() => document.querySelector('#card [data-c=close]').click());
    // pet the pets
    await pg.evaluate(() => { __w.teleport(-3, 5, Math.PI); __w.pets[0].x = -2.5; __w.pets[0].z = 4.3; }); await settle(pg, 2);
    const pn = await pg.evaluate(() => __w.near); await pg.keyboard.press('KeyE'); await settle(pg, 3);
    const ch = await pg.evaluate(() => ({ cheer: __w.pets[0].cheer, hearts: __w.pets[0].hearts.length }));
    check('pets: pressing E next to Moon Mochi pets it (hop and a heart)', pn === 'pet' && ch.cheer > 0 && ch.hearts > 0, { pn, ch });
    // close camera inside
    await pg.evaluate(() => { __w.setMode('close'); __w.teleport(2.5, 4.6, Math.PI * 1.15); }); await sleep(1800);
    await pg.screenshot({ path: path.join(SHOTS, 'desktop-nursery-close.png') });
    perfLog.push(['desktop nursery close', await pg.evaluate(() => __w.perf())]);
    // walls between the camera and the captain fade so the captain stays visible
    await pg.evaluate(() => { __w.setMode('high'); __w.teleport(4, 6, Math.PI); }); await sleep(1500);
    const faded = await pg.evaluate(() => __w.WORLDS.nursery.fade.filter((m) => m.material.opacity < .6).length);
    check('desktop: a wall in front of the camera fades out', faded >= 1, faded);
    // leave with both pets
    await pg.evaluate(() => __w.teleport(0, 5.4, 0)); await sleep(200);
    const outOk = await walkUntil(pg, 'KeyW', () => __w.world === 'outdoor', 10000); await sleep(800);
    const out = await pg.evaluate(() => ({ z: __w.P.z, pets: __w.pets.map((p) => p.o.g.parent === __w.WORLDS.outdoor.scene) }));
    check('desktop: walking out of the door returns outside, with both pets', outOk && out.z > -13.5 && out.pets.length === 2 && out.pets.every(Boolean), out);
    // jumping through a doorway also works (Vibe review): never stranded in the Nursery's empty outer shell
    await pg.evaluate(() => __w.teleport(0, -9, Math.PI)); await sleep(300);
    await pg.keyboard.down('KeyW'); await sleep(250); await pg.keyboard.down('Space');
    const jin = await waitFor(pg, () => __w.world === 'nursery', undefined, 8000); await pg.keyboard.up('Space'); await pg.keyboard.up('KeyW'); await sleep(900);
    check('desktop: a running jump through the Nursery doorway goes inside', jin);
    await pg.evaluate(() => __w.teleport(0, 5.4, 0)); await sleep(300);
    await pg.keyboard.down('KeyW'); await sleep(120); await pg.keyboard.down('Space');
    const jout = await waitFor(pg, () => __w.world === 'outdoor', undefined, 8000); await pg.keyboard.up('Space'); await pg.keyboard.up('KeyW'); await sleep(900);
    check('desktop: a running jump out of the doorway comes back outside', jout);
    await pg.evaluate(() => __w.teleport(0, -22, Math.PI)); await sleep(500);
    const shell = await waitFor(pg, () => __w.world === 'nursery', undefined, 6000); await sleep(700);
    check('desktop: being anywhere inside the outer shell counts as inside the Nursery', shell);
    await pg.evaluate(() => __w.go('outdoor')); await waitFor(pg, () => __w.world === 'outdoor' && !__w.busy, undefined, 6000); await sleep(400);

    // ---------------- Moon Base (WORLDv2) ----------------
    const jumpPeak = async () => {
      await waitFor(pg, () => __w.P.ground, undefined, 8000); const y0 = await pg.evaluate(() => __w.P.y); let m = y0, left = false, t0 = Date.now(), air = 0;
      await pg.keyboard.down('Space');
      for (let i = 0; i < 300; i++) { await sleep(30); const s = await pg.evaluate(() => ({ y: __w.P.y, g: __w.P.ground })); m = Math.max(m, s.y); if (s.y > y0 + .05) left = true; if (left && s.g) { air = (Date.now() - t0) / 1000; break; } }
      // the game records each jump's highest point every update (P.peak), which polling every 30 ms can miss
      await pg.keyboard.up('Space'); const gp = await pg.evaluate(() => __w.P.peak); return { peak: +gp.toFixed(2), sampled: +(m - y0).toFixed(2), air: +air.toFixed(2) };
    };
    await pg.evaluate(() => __w.teleport(0, 5, Math.PI)); await sleep(300);
    const home1 = await jumpPeak();
    await pg.evaluate(() => __w.teleport(10, 25.4, Math.PI)); await sleep(300);
    const rp = await pg.evaluate(() => ({ near: __w.near, prompt: document.querySelector('#prompt').innerText }));
    check('moon: the neighbourhood rocket can be boarded (USE prompt)', rp.near === 'rocket' && /Moon Base/.test(rp.prompt), rp);
    const ry0 = await pg.evaluate(() => __w.WORLDS.outdoor.rocket.position.y);
    await pg.evaluate(() => { const R = __w.WORLDS.outdoor.rocket; window.__lift = { y: R.position.y, capHidden: false, frames: 0 }; const w = () => { const L = window.__lift; if (__w.world !== 'outdoor') return; L.frames++; if (R.position.y > L.y) { L.y = R.position.y; L.capHidden = !__w.pets[0].o.g.visible; } requestAnimationFrame(w); }; requestAnimationFrame(w); });
    await pg.keyboard.press('KeyE');
    const arrived = await waitFor(pg, () => __w.world === 'moon' && !__w.busy, undefined, 8000); await sleep(900);
    const lift = await pg.evaluate(() => window.__lift);
    check('moon: the rocket lifts off with the captain and pets aboard', lift.y > ry0 + .3 && lift.capHidden, { ry0, lift });
    check('moon: the trip arrives at the Moon Base', arrived);
    const cont = await pg.evaluate(() => { const sc = Object.values(__w.WORLDS).map((w) => w.scene); const groups = __w.pets.map((p) => p.o.g);
      const where = groups.map((g) => sc.filter((s) => s.children.includes(g)).length);
      return { pets: __w.pets.length, inMoon: groups.every((g) => g.parent === __w.WORLDS.moon.scene), onePlaceEach: where.every((n) => n === 1), visible: groups.every((g) => g.visible),
        near: __w.pets.map((p) => +Math.hypot(p.x - __w.P.x, p.z - __w.P.z).toFixed(2)), mode: __w.cam.mode, loc: document.querySelector('#loc').innerText, outdoorRocketBack: __w.WORLDS.outdoor.rocket.position.y }; });
    check('moon: both pets arrive with the captain, each exactly once, visible and close by', cont.pets === 2 && cont.inMoon && cont.onePlaceEach && cont.visible && cont.near.every((d) => d < 3.5), cont);
    check('moon: the camera mode is kept and the location reads "Moon Base · gravity ⅙"', cont.mode === 'high' && /Moon Base · gravity ⅙/.test(cont.loc), cont.loc);
    check('moon: the neighbourhood rocket is back on its pad', Math.abs(cont.outdoorRocketBack - ry0) < 1e-6, cont.outdoorRocketBack);
    await pg.screenshot({ path: path.join(SHOTS, 'moon-arrival-high.png') });
    perfLog.push(['desktop moon high', await pg.evaluate(() => __w.perf())]);
    const g = await pg.evaluate(() => ({ g: __w.grav, home: __w.GRAV_HOME }));
    check('moon: gravity here is exactly 1/6 of the neighbourhood\'s', g.g === g.home / 6, g);
    await pg.evaluate(() => __w.teleport(0, 9, Math.PI)); await sleep(300);
    const moon1 = await jumpPeak();
    check('moon: the same jump goes about 6 times higher', moon1.peak / home1.peak > 5.5 && moon1.peak / home1.peak < 6.6, { home: home1, moon: moon1 });
    check('moon: and stays in the air much longer (falls slower)', moon1.air > home1.air * 2, { home: home1.air, moon: moon1.air });
    await pg.keyboard.press('KeyC'); await sleep(1800);
    const mc = await pg.evaluate(() => ({ d: __w.camDist(), mode: __w.cam.mode }));
    check('moon: the Close camera works here too (about 5 m behind)', mc.mode === 'close' && Math.abs(mc.d - 5) < .8, mc);
    await pg.screenshot({ path: path.join(SHOTS, 'moon-close.png') });
    perfLog.push(['desktop moon close', await pg.evaluate(() => __w.perf())]);
    await pg.keyboard.press('KeyC'); await sleep(400);
    // crystal A: a real running moon-jump from the ground up onto the 5 m mesa
    const dust0 = await pg.evaluate(() => __w.SAVE.dust);
    await pg.evaluate(() => __w.teleport(4.6, 1, Math.PI / 2)); await sleep(300);
    await pg.keyboard.down('Space'); await pg.keyboard.down('KeyW'); await sleep(900); await pg.keyboard.up('KeyW');
    await waitFor(pg, () => __w.P.ground, undefined, 8000); await pg.keyboard.up('Space'); await sleep(300);
    // then walk across the mesa top to the crystal (turn the camera so W heads straight at it)
    const walkT = await pg.evaluate(() => { const dx = 9 - __w.P.x, dz = 1 - __w.P.z; __w.cam.yaw = Math.atan2(-dx, -dz); return Math.hypot(dx, dz) / 6.2 * 1000 + 150; });
    if (!(await pg.evaluate(() => __w.SAVE.moon.got.includes('mA')))) { await pg.keyboard.down('KeyW'); await sleep(Math.min(900, walkT)); await pg.keyboard.up('KeyW'); await sleep(300); }
    const ma = await pg.evaluate(() => ({ y: +__w.P.y.toFixed(2), got: [...__w.SAVE.moon.got] }));
    check('moon: a running moon-jump from the ground lands on top of the 5 m mesa, and walking over collects its crystal', Math.abs(ma.y - 5) < .05 && ma.got.includes('mA'), ma);
    // crystal B: top of the pillar path (stand on the top pillar)
    await pg.evaluate(() => __w.teleport(11.5, -19, 0)); await waitFor(pg, () => __w.SAVE.moon.got.includes('mB'), undefined, 3000); await sleep(150);   // waits on the game, not a fixed pause
    const mb = await pg.evaluate(() => ({ y: __w.P.y, got: [...__w.SAVE.moon.got], loc: document.querySelector('#loc').innerText }));
    check('moon: the crystal on the top pillar (6.5 m) is collected there, and the counter reads 2/3', mb.got.includes('mB') && /2\/3/.test(mb.loc), mb);
    // a missed jump: walk off the 6.5 m pillar and land safely; nothing is lost
    const before = await pg.evaluate(() => ({ dust: __w.SAVE.dust, pets: __w.pets.length }));
    await pg.keyboard.down('KeyW'); await sleep(700); await pg.keyboard.up('KeyW');
    await waitFor(pg, () => __w.P.ground && __w.P.y < .01, undefined, 8000); await sleep(200);
    const after = await pg.evaluate(() => ({ y: __w.P.y, dust: __w.SAVE.dust, pets: __w.pets.length, world: __w.world, card: document.querySelector('#card').classList.contains('on') }));
    check('moon: falling 6.5 m off a pillar just lands safely: no penalty, nothing lost, no failure screen', after.y < .01 && after.dust === before.dust && after.pets === 2 && after.world === 'moon' && !after.card, { before, after });
    // a short hop at the mesa wall falls back to the ground: try again freely
    await pg.evaluate(() => __w.teleport(5.6, 1, Math.PI / 2)); await sleep(300);
    await pg.keyboard.down('KeyW'); await pg.keyboard.down('Space'); await sleep(90); await pg.keyboard.up('Space'); await sleep(500); await pg.keyboard.up('KeyW');
    await waitFor(pg, () => __w.P.ground, undefined, 8000); await sleep(200);
    const miss = await pg.evaluate(() => ({ y: __w.P.y, dust: __w.SAVE.dust }));
    check('moon: a short hop at the mesa wall misses and lands back on the ground (try again)', miss.y < .01 && miss.dust === after.dust, miss);
    // crystal C: too high from the ground, reachable with a full jump from the crater's central peak
    await pg.evaluate(() => __w.teleport(-10, -2.2, Math.PI)); await sleep(300);
    await jumpPeak();
    const c0 = await pg.evaluate(() => __w.SAVE.moon.got.includes('mC'));
    await pg.evaluate(() => __w.teleport(-10, -5, Math.PI)); await sleep(300);
    const onPeak = await pg.evaluate(() => __w.P.y);
    await jumpPeak();
    const mc3 = await pg.evaluate(() => ({ got: [...__w.SAVE.moon.got], dust: __w.SAVE.dust, toast: document.querySelector('#toast').innerText, loc: document.querySelector('#loc').innerText }));
    check('moon: the high crystal can\'t be reached from the ground…', !c0);
    check('moon: …but a full jump from the crater\'s peak reaches it (all three: Moon Hopper bonus)', Math.abs(onPeak - 2.4) < .05 && mc3.got.length === 3 && /Moon Hopper/.test(mc3.toast) && /3\/3/.test(mc3.loc), mc3);
    check('moon: the three crystals paid 10 + 10 + 10 + 30 bonus stardust', mc3.dust - dust0 === 60, { dust0, dust: mc3.dust });
    // Lunar Drop Tower: release, watch, reset, repeat; free; no card or question
    await pg.evaluate(() => __w.teleport(-5, 8.4, Math.PI)); await sleep(400);
    const dp = await pg.evaluate(() => ({ near: __w.near, prompt: document.querySelector('#prompt').innerText, state: __w.drop.state }));
    check('drop: the tower\'s console offers to release the hammer and the feather', dp.near === 'drop' && dp.state === 'ready' && /hammer \(1\.32 kg\) and the feather \(0\.03 kg\)/.test(dp.prompt), dp);
    const dustD = await pg.evaluate(() => __w.SAVE.dust);
    await pg.keyboard.press('KeyE');
    const samples = [];
    for (let i = 0; i < 6; i++) { await sleep(180); samples.push(await pg.evaluate(() => __w.drop.objs.map((o) => o.position.y))); if (i === 3) await pg.screenshot({ path: path.join(SHOTS, 'moon-drop-tower-falling.png') }); }
    const same = samples.every(([a, b]) => Math.abs(a - b) < 1e-9), falling = samples[0][0] > samples[samples.length - 1][0];
    check('drop: while falling, the heavy hammer and the light feather are always at the same height', same && falling, samples.map((s) => s.map((v) => +v.toFixed(3))));
    await waitFor(pg, () => __w.drop.state === 'landed', undefined, 8000);
    const d1 = await pg.evaluate(() => ({ t: __w.drop.landT, drops: __w.SAVE.moon.drops, toast: document.querySelector('#toast').innerText, card: document.querySelector('#card').classList.contains('on') }));
    check('drop: they land at the same moment, after √(2h/g) = 1.73 s in Moon gravity', d1.t[0] === d1.t[1] && Math.abs(d1.t[0] - Math.sqrt(12 / 4)) < .02, d1.t);
    check('drop: one short reaction appears; no card, question or reading is required', /same moment/.test(d1.toast) && !d1.card, d1);
    const rs = await pg.evaluate(() => document.querySelector('#prompt').innerText);
    await pg.keyboard.press('KeyE'); await waitFor(pg, () => __w.drop.state === 'ready', undefined, 6000);
    const top = await pg.evaluate(() => __w.drop.objs.map((o) => o.position.y));
    check('drop: USE again lifts both back to the top for free (reset)', /Lift them back/.test(rs) && top.every((y) => Math.abs(y - 6.1) < 1e-6), { rs, top });
    await pg.keyboard.press('KeyE'); await waitFor(pg, () => __w.drop.state === 'landed', undefined, 8000);
    await pg.keyboard.press('KeyE'); await waitFor(pg, () => __w.drop.state === 'ready', undefined, 6000);
    await pg.keyboard.press('KeyE'); await waitFor(pg, () => __w.drop.state === 'landed', undefined, 8000);
    const d3 = await pg.evaluate(() => ({ drops: __w.SAVE.moon.drops, dust: __w.SAVE.dust, t: __w.drop.landT }));
    check('drop: repeated drops give the same result every time and cost nothing', d3.drops === 3 && d3.dust === dustD && d3.t[0] === d3.t[1], d3);
    // the optional "why"
    await pg.evaluate(() => __w.teleport(-1.6, 8.5, Math.PI)); await waitFor(pg, () => __w.near === 'why', undefined, 3000);
    const wn = await pg.evaluate(() => __w.near); await pg.keyboard.press('KeyE'); await waitFor(pg, () => document.querySelector('#card').classList.contains('on'), undefined, 3000);
    const why = await pg.evaluate(() => document.querySelector('#card').innerHTML);
    check('drop: the "Why? (optional)" sign opens the explanation only when asked (Apollo 15, 1/6, model vs reality)', wn === 'why' && /Apollo 15/.test(why) && /1\/6/.test(why) && /Model vs reality/.test(why));
    await pg.evaluate(() => document.querySelector('#card [data-c=close]').click());
    // pet the pets on the Moon
    await pg.evaluate(() => { __w.teleport(1, -5, 0); __w.pets[0].x = 1.5; __w.pets[0].z = -4.3; }); await settle(pg, 2);
    await waitFor(pg, () => __w.near === 'pet', undefined, 4000);
    const pm = await pg.evaluate(() => ({ near: __w.near, cap: [__w.P.x, __w.P.z], pet: [__w.pets[0].x, __w.pets[0].z] })); await pg.keyboard.press('KeyE');
    const petted = await waitFor(pg, () => __w.pets[0].cheer > 0, undefined, 3000);
    check('moon: the pets can be petted here too', pm.near === 'pet' && petted, { pm, petted });
    // WORLDv6 fix: a pet resting behind you stays put when you turn and walk up to it (it used to run behind you again)
    await pg.evaluate(() => __w.teleport(1, -5, 0)); const pStart = await pg.evaluate(() => [__w.pets[0].x, __w.pets[0].z]); await walkUntil(pg, 'KeyW', () => __w.P.z > 1.5, 8000);
    const rested = await waitFor(pg, () => __w.pets.every((p) => !p.follow), undefined, 8000);
    const pr0 = await pg.evaluate(() => { const p = __w.pets[0], a = Math.atan2(p.x - __w.P.x, p.z - __w.P.z); __w.P.f = a; __w.cam.yaw = a + Math.PI; return { d: Math.hypot(p.x - __w.P.x, p.z - __w.P.z), x: p.x, z: p.z }; });
    const reached = await walkUntil(pg, 'KeyW', () => __w.near === 'pet', 6000);
    const pr1 = await pg.evaluate(() => ({ near: __w.near, moved: 0, x: __w.pets[0].x, z: __w.pets[0].z, follow: __w.pets[0].follow }));
    check('moon: walking up to a resting pet reaches it (the pet waits instead of running behind you)', rested && Math.hypot(pr0.x - pStart[0], pr0.z - pStart[1]) > 2 && pr0.d > 1.3 && reached && Math.hypot(pr1.x - pr0.x, pr1.z - pr0.z) < .3, { rested, pStart, pr0, pr1 });
    // rocket home: physics back exactly to the neighbourhood's
    await pg.evaluate(() => __w.teleport(-6, 14.3, Math.PI));
    await waitFor(pg, () => __w.near === 'rocket' && /home/.test(document.querySelector('#prompt').innerText), undefined, 4000);
    const hn = await pg.evaluate(() => ({ near: __w.near, prompt: document.querySelector('#prompt').innerText }));
    await pg.keyboard.press('KeyE');
    const home = await waitFor(pg, () => __w.world === 'outdoor' && !__w.busy, undefined, 8000); await sleep(900);
    const hc = await pg.evaluate(() => ({ g: __w.grav, x: __w.P.x, z: __w.P.z, pets: __w.pets.map((p) => p.o.g.parent === __w.WORLDS.outdoor.scene), moonHasPets: __w.pets.some((p) => p.o.g.parent === __w.WORLDS.moon.scene), loc: document.querySelector('#loc').innerText }));
    check('moon: the Moon rocket takes everyone home to the neighbourhood pad', hn.near === 'rocket' && /home/.test(hn.prompt) && home && Math.hypot(hc.x - 10, hc.z - 25.6) < .1 && hc.pets.every(Boolean) && !hc.moonHasPets, { hn, hc });
    await pg.evaluate(() => __w.teleport(0, 5, Math.PI)); await sleep(300);
    const home2 = await jumpPeak();
    check('moon: back home, gravity and jumps are exactly the original ones', hc.g === 24 && Math.abs(home2.peak - home1.peak) < .05, { before: home1, after: home2, g: hc.g });
    // a second round trip is just as reliable
    await pg.evaluate(() => __w.teleport(10, 25.4, Math.PI)); await sleep(250); await pg.keyboard.press('KeyE');
    const again = await waitFor(pg, () => __w.world === 'moon' && !__w.busy, undefined, 8000); await sleep(400);
    await pg.evaluate(() => __w.teleport(-6, 14.3, Math.PI)); await sleep(250); await pg.keyboard.press('KeyE');
    const back = await waitFor(pg, () => __w.world === 'outdoor' && !__w.busy, undefined, 8000); await sleep(400);
    const pc = await pg.evaluate(() => { const sc = Object.values(__w.WORLDS).map((w) => w.scene); return __w.pets.map((p) => sc.filter((s) => s.children.includes(p.o.g)).length); });
    check('moon: a second round trip works too, and no pet is duplicated or left behind', again && back && pc.length === 2 && pc.every((n) => n === 1), pc);
    // the cartoon look: scenery is merged into a few meshes, characters have outlines, there is no pixel mode
    const look = await pg.evaluate(() => ({ merge: __w.WORLDS.outdoor.mergeInfo, pixBtn: !!document.querySelector('#bPix'), toon: __w.WORLDS.outdoor.scene.children.filter((o) => o.isMesh && o.material && o.material.isMeshToonMaterial).length }));
    check('desktop: cartoon look: fixed scenery merged (far fewer meshes), toon shading, and no retro-pixel mode', look.merge.after < look.merge.before / 2 && look.toon > 5 && !look.pixBtn, look);
    // saves: only the prototype's own key, nothing in the game's namespaces
    const keys = await pg.evaluate(() => Object.keys(localStorage));
    check('saves: the prototype writes only its own key (sqcw1.proto), never the game\'s saves', keys.length === 1 && keys[0] === 'sqcw1.proto', keys);
    check('desktop: no page errors', errs.length === 0, errs);
    await ctx.close();
  }


  // ---------------- WORLDv3: Moon Base gameplay (fresh player; everything reached by walking) ----------------
  {
    const ctx = await b.newContext({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 2 });
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await pg.goto(URL); await waitFor(pg, () => window.__w && __w.ticks > 3, undefined, 20000);
    await pg.evaluate(() => __w.travel('moon')); await waitFor(pg, () => __w.world === 'moon' && !__w.busy, undefined, 8000); await sleep(600);
    const T = async (x, z, f) => { await pg.evaluate(([x, z, f]) => __w.teleport(x, z, f), [x, z, f]); await settle(pg); };
    // walk with W, steering by turning the camera toward the target (as a player does), until `id` is in focus
    const walkTo = async (tx, tz, id, ms = 14000) => { const t0 = Date.now(); let ok = false; await pg.keyboard.down('KeyW');
      while (Date.now() - t0 < ms) { const st = await pg.evaluate(([tx, tz, id]) => { const dx = tx - __w.P.x, dz = tz - __w.P.z; __w.cam.yaw = Math.atan2(-dx, -dz); return { d: Math.hypot(dx, dz), near: __w.near }; }, [tx, tz, id]);
        if (id && st.near === id) { ok = true; break; } if (st.d < .35) break; await sleep(90); }
      await pg.keyboard.up('KeyW'); await sleep(150); if (id) ok = (await pg.evaluate(() => __w.near)) === id; return ok; };
    const E = async () => { await settle(pg, 2); await pg.keyboard.press('KeyE'); await settle(pg, 4); await sleep(100); };
    const notes = [];
    const useUntil = async (what, fn) => { await settle(pg, 2); await pg.keyboard.press('KeyE'); if (await waitFor(pg, fn, undefined, 1500)) return true;
      const k = await pg.evaluate(() => ({ keysSeen: window.__ek, near: __w.near, held: __w.held && __w.held.kind, at: [+__w.P.x.toFixed(1), +__w.P.y.toFixed(2), +__w.P.z.toFixed(1)] }));
      notes.push(what); console.log('NOTE retry:', what, JSON.stringify(k)); await pg.keyboard.press('KeyE'); return waitFor(pg, fn, undefined, 2000); };
    const card = () => pg.evaluate(() => document.querySelector('#card').classList.contains('on') ? document.querySelector('#card').innerText : '');
    const closeCard = () => pg.evaluate(() => { const x = document.querySelector('#card [data-c=close]'); if (x) x.click(); });
    // 1. every Moon machine is reachable by walking up to it from a normal path
    const routes = [['rocket', 0, 13.5, -6, 17], ['drop', -1, 11, -5, 7.4], ['why', 1, 9, -1.6, 7.6], ['bench', 4.6, 12.2, 4.6, 8.2], ['dial', 7.6, 14, 10.8, 14], ['apples', 13.4, 3.2, 13.4, 6.6],
      ['balls', 8.2, 9.6, 10.7, 9.6], ['press-force', 16.85, 18.2, 16.85, 14.5], ['press-go', 21.6, 17.4, 19.95, 14.5], ['gp-why', 7.8, 11.8, 10.4, 11.8], ['evidence', -7.6, 9.2, -10.6, 7.2],
      ['plaque', -15.6, 9.4, -21.6, 10.6], ['flag', -13.6, 15.6, -16.6, 14.2], ['flag-rod', -13.6, 18, -16.6, 16.4], ['camera', -11.6, 3.6, -14.6, 6.2], ['lro', -20.6, 2.6, -23.4, 5.4]];
    const reach = [];
    for (const [id, sx, sz, tx, tz] of routes) { await T(sx, sz, 0); await sleep(200); const ok = await walkTo(tx, tz, id); const d = await pg.evaluate(([tx, tz]) => +Math.hypot(tx - __w.P.x, tz - __w.P.z).toFixed(2), [tx, tz]); reach.push([id, ok, d]); }
    const miss = reach.filter((r) => !r[1]);
    check(`v3 reach: walking up to each of the ${routes.length} Moon machines brings up its E/USE prompt`, miss.length === 0, miss.length ? miss : reach.map((r) => r[0] + '@' + r[2]).join(' '));
    // standing beside (not in front of) a machine, facing away, still works
    await T(-2.7, 17, 0); await sleep(250); const side1 = await pg.evaluate(() => __w.near);
    await T(-3.8, 7.4, Math.PI / 2); await sleep(250); const side2 = await pg.evaluate(() => __w.near);
    check('v3 reach: standing beside the rocket pad or the drop console, even facing away, still offers them', side1 === 'rocket' && side2 === 'drop', { side1, side2 });
    // a pet right next to the machine never steals the prompt
    await T(-5, 8.7, Math.PI); await pg.evaluate(() => { __w.pets.forEach((p) => { p.x = -5.3; p.z = 8.2; }); }); await sleep(120);
    const pn = await pg.evaluate(() => ({ near: __w.near, petD: Math.hypot(__w.pets[0].x - __w.P.x, __w.pets[0].z - __w.P.z) }));
    check('v3 reach: a pet standing at the console does not take the prompt from the machine', pn.near === 'drop' && pn.petD < 1.6, pn);
    // focus cue is drawn in the world
    const cue = await pg.evaluate(() => ({ ring: __w.WORLDS.moon.focus.hl.visible, marker: __w.WORLDS.moon.focus.ar.visible }));
    check('v3 cue: the machine in focus gets a bright ring and a marker above it', cue.ring && cue.marker, cue);
    // 2. gravity dial: Moon → Earth → 3× Earth → Moon; it changes the field only
    await T(7.6, 14, Math.PI / 2); await walkTo(10.8, 14, 'dial');
    const modes = []; for (let i = 0; i < 3; i++) { await E(); modes.push(await pg.evaluate(() => ({ m: __w.WORLDS.moon.gp.mode, g: __w.gravAt(__w.WORLDS.moon, 15, 11), out: __w.gravAt(__w.WORLDS.moon, 0, 0), loc: document.querySelector('#loc').innerText }))); }
    check('v3 dial: each turn switches the field Moon → Earth → 3× Earth → Moon, and outside the field stays Moon gravity', modes.map((x) => x.m).join() === '1,2,0' && modes[0].g === 24 && modes[1].g === 72 && modes[2].g === 4 && modes.every((x) => x.out === 4), modes);
    check('v3 dial: the location label says the field\'s gravity while you stand in it', /Gravity field: Earth/.test(modes[0].loc) && /3× Earth \(game only\)/.test(modes[1].loc), modes.map((x) => x.loc));
    const jp = async () => { await waitFor(pg, () => __w.P.ground, undefined, 8000); const y0 = await pg.evaluate(() => __w.P.y); let m = y0, left = false; await pg.keyboard.down('Space');
      for (let i = 0; i < 300; i++) { await sleep(30); const s = await pg.evaluate(() => ({ y: __w.P.y, g: __w.P.ground })); m = Math.max(m, s.y); if (s.y > y0 + .05) left = true; if (left && s.g) break; } await pg.keyboard.up('Space'); return +(await pg.evaluate(() => __w.P.peak)).toFixed(2); }; // the game records each jump's highest point
    await pg.evaluate(() => __w.setGravityMode(__w.WORLDS.moon, 1)); await T(15, 13.2, 0); await sleep(300); const jE = await jp();
    await pg.evaluate(() => __w.setGravityMode(__w.WORLDS.moon, 2)); await sleep(200); const jX = await jp();
    await T(1, 2, 0); await sleep(300); const jOut = await jp();
    check('v3 dial: jumping in the field follows the dial (Earth ≈1.5 m, 3× Earth ≈0.5 m) and outside it is still a Moon jump (≈9 m)', Math.abs(jE - 1.54) < .12 && Math.abs(jX - .51) < .1 && Math.abs(jOut - 9.24) < .3, { jE, jX, jOut });
    // 3. apples: take one (free), drop it; the result depends on height and gravity
    const takeApple = async () => { await T(13.4, 7.9, Math.PI); await waitFor(pg, () => __w.near === 'apples', undefined, 3000); const n = await pg.evaluate(() => __w.near); await useUntil('take apple', () => __w.held && __w.held.kind === 'apple'); return n === 'apples' && (await pg.evaluate(() => __w.held && __w.held.kind === 'apple')); };
    const dropHere = async (x, z, f) => { await T(x, z, f); await sleep(250); const lbl = await pg.evaluate(() => document.querySelector('#prompt').innerText); await useUntil('put down apple', () => !__w.held);
      await waitFor(pg, () => { const p = __w.WORLDS.moon.props.filter((q) => q.kind === 'apple'); return p.length && p[p.length - 1].state !== 'fall' && !__w.held; }, undefined, 8000); await sleep(200);
      return { lbl, last: await pg.evaluate(() => __w.WORLDS.moon.gpLast) }; };
    await pg.evaluate(() => __w.setGravityMode(__w.WORLDS.moon, 0));
    const tk = await takeApple(); const a1 = await dropHere(15, 12.6, 0);
    check('v3 apples: the crate hands you an apple, and USE puts it down', tk && /Put down the apple/.test(a1.lbl), { tk, lbl: a1.lbl });
    check('v3 apples: dropped from your hands in Moon gravity it lands gently and is fine', a1.last.result === 'fine', a1.last);
    // WORLDv6: a quiet hint, only while holding an apple or ball near the field (never required)
    const lblAt = async (x, z, re) => { await T(x, z, 0); await waitFor(pg, (r) => new RegExp(r).test(document.querySelector('#prompt').innerText), re, 3000); return pg.evaluate(() => ({ near: __w.near, lbl: document.querySelector('#prompt').innerText, inField: __w.inField() })); };
    await takeApple(); const hIn = await lblAt(15, 12.6, 'Moon gravity here'); const hRim = await lblAt(15, 20.6, 'carry it into'); const hFar = await lblAt(0, 13.5, 'Put down the apple$');
    check('v6 hint: holding an apple near the field the prompt adds "or carry it into the gravity field"; inside it names the field; far away it says nothing extra',
      hIn.inField && /Put down the apple · Moon gravity here/.test(hIn.lbl) && !hRim.inField && /Put down the apple · or carry it into the gravity field/.test(hRim.lbl) && hFar.near === 'drop-held' && /Put down the apple\s*$/.test(hFar.lbl) && !/·/.test(hFar.lbl), { hIn, hRim, hFar });
    await useUntil('put down apple far', () => !__w.held);
    await pg.evaluate(() => __w.setGravityMode(__w.WORLDS.moon, 1)); await takeApple(); const a2 = await dropHere(15, 12.6, 0);
    check('v3 apples: the same drop in Earth gravity bruises it (it hits faster)', a2.last.result === 'bruise', a2.last);
    // carry one up the stairs and drop it off the platform's far edge
    const fromPlatform = async () => { await takeApple(); await T(12.2, 9.4, Math.PI / 2); await sleep(250); await pg.keyboard.down('KeyW');
      const up = await waitFor(pg, () => __w.P.y > 3.4 && __w.P.x > 18.7, undefined, 20000); await pg.keyboard.up('KeyW'); await sleep(350);
      if (!up) { const at = await pg.evaluate(() => [__w.P.x, __w.P.y, __w.P.z, !!__w.held]); console.log('NOTE climb: did not reach the platform top', JSON.stringify(at)); notes.push('climb'); }
      if (up) { await T(19.5, 9.4, Math.PI / 2); await sleep(300); } // after the real climb, stand at the platform's edge (the yellow line)
      const top = await pg.evaluate(() => ({ y: __w.P.y, x: __w.P.x })); await useUntil('drop from platform', () => !__w.held);
      await waitFor(pg, () => { const p = __w.WORLDS.moon.props.filter((q) => q.kind === 'apple'); return p.length && p[p.length - 1].state !== 'fall' && !__w.held; }, undefined, 8000); await sleep(200);
      return { top, last: await pg.evaluate(() => __w.WORLDS.moon.gpLast) }; };
    const pE = await fromPlatform();
    check('v3 apples: walking up the stairs carrying an apple and dropping it off the 3.5 m platform in Earth gravity splits it', Math.abs(pE.top.y - 3.5) < .05 && pE.last.result === 'split', pE);
    await pg.screenshot({ path: path.join(SHOTS, 'moon-v3-platform-drop.png') });
    await pg.evaluate(() => __w.setGravityMode(__w.WORLDS.moon, 2)); const pX = await fromPlatform();
    check('v3 apples: the same drop at 3× Earth (game only) splats it', pX.last.result === 'splat' && Math.abs(pX.top.y - 3.5) < .05, pX);
    await pg.evaluate(() => __w.setGravityMode(__w.WORLDS.moon, 0)); const pM = await fromPlatform();
    check('v3 apples: from the platform in Moon gravity it only bruises', pM.last.result === 'bruise' && Math.abs(pM.top.y - 3.5) < .05, pM);
    for (let i = 0; i < 9; i++) { await takeApple(); await pg.evaluate(() => { const h = __w.held; }); await dropHere(14.5 + (i % 3) * .5, 12.6, 0); }
    const many = await pg.evaluate(() => __w.WORLDS.moon.props.filter((p) => p.kind === 'apple').length);
    check('v3 apples: apples are unlimited (older ones tidy away, at most 8 lie around)', many <= 8 && many >= 4, many);
    // 4. the scale: heavier with more gravity, but never crushed by gravity alone
    await takeApple(); await T(13.8, 15.9, Math.PI); await sleep(250); const sn = await pg.evaluate(() => __w.near); await E(); await sleep(700);
    const rd = []; for (const m of [0, 1, 2]) { await pg.evaluate((m) => __w.setGravityMode(__w.WORLDS.moon, m), m); await sleep(400); rd.push(await pg.evaluate(() => { const s = __w.WORLDS.moon.gp.scale; const a = __w.WORLDS.moon.props.find((p) => p.kind === 'apple' && Math.abs(p.x - s.x) < .7 && Math.abs(p.z - s.z) < .7); return { N: s.reading, state: a && a.state, result: a && a.result }; })); }
    check('v3 scale: an apple on the scale weighs 0.32 N (Moon), 1.96 N (Earth), 5.89 N (3× Earth)', sn === 'scale' && rd[0].N === .32 && rd[1].N === 1.96 && rd[2].N === 5.89, { sn, rd });
    check('v3 scale: even at 3× Earth the resting apple is not crushed', rd.every((r) => r.state === 'rest') && rd[2].result !== 'split' && rd[2].result !== 'splat', rd);
    await pg.screenshot({ path: path.join(SHOTS, 'moon-v3-gravity-playground.png') });
    // 5. a rubber ball bounces
    await pg.evaluate(() => __w.setGravityMode(__w.WORLDS.moon, 1)); await T(10.7, 11, Math.PI); await waitFor(pg, () => __w.near === 'balls', undefined, 3000); const bn = await pg.evaluate(() => __w.near + (__w.held ? ' (holding ' + __w.held.kind + ')' : '')); await E();
    let retried = 0; if (!(await waitFor(pg, () => __w.held && __w.held.kind === 'ball', undefined, 1500))) { const k = await pg.evaluate(() => ({ ek: window.__ek, near: __w.near, held: __w.held && __w.held.kind })); console.log('NOTE ball: first Use press had no effect', JSON.stringify(k)); retried = 1; await E(); }
    await T(15.5, 12.6, 0); await sleep(150); await E();
    await waitFor(pg, () => { const b = __w.WORLDS.moon.props.filter((p) => p.kind === 'ball').pop(); return b && b.state === 'rest'; }, undefined, 8000);
    const bb = await pg.evaluate(() => { const b = __w.WORLDS.moon.props.filter((p) => p.kind === 'ball').pop(); return b ? { bounces: b.bounces || 0, state: b.state } : null; }); const bounced = !!bb && bb.bounces >= 2 && bb.state === 'rest';
    if (!bounced) console.log('DIAG ball', await pg.evaluate(() => JSON.stringify({ rm: (window.__rm || []).slice(-6), pk: (window.__pk || []).slice(-6), held: __w.held && __w.held.kind, props: __w.WORLDS.moon.props.filter((p) => p.kind !== 'rock').map((p) => p.kind[0] + ':' + p.state) })));
    check('v3 ball: the rubber ball bounces (several times) and then comes to rest, unharmed', bn === 'balls' && bounced, { bn, bb, retried });
    // 6. the press: gentle springs back, firm bruises, crushing flattens; reload and repeat
    const press = async (force) => { await T(16.85, 15.6, Math.PI); await sleep(200); let f = await pg.evaluate(() => __w.WORLDS.moon.gp.press.force); while (f !== force) { await E(); f = await pg.evaluate(() => __w.WORLDS.moon.gp.press.force); }
      await T(19.95, 15.6, Math.PI); await sleep(200); const n = await pg.evaluate(() => __w.near); await E(); await waitFor(pg, () => __w.WORLDS.moon.gp.press.state === 'done', undefined, 8000); await sleep(400);
      const r = await pg.evaluate(() => { const p = __w.WORLDS.moon.gp.press; return { n: null, last: __w.WORLDS.moon.pressLast, sy: +p.apple.userData.body.scale.y.toFixed(2), crushed: !!p.crushed, bruised: !!p.bruised, label: document.querySelector('#prompt').innerText }; }); r.n = n; return r; };
    const g1 = await press(0); const g2 = await press(1);
    check('v3 press: a gentle squeeze leaves the apple whole (it springs back)', g1.n === 'press-go' && g1.last === 'gentle' && g1.sy > .97 && !g1.crushed && !g1.bruised, g1);
    check('v3 press: a firm squeeze dents and bruises it', g2.last === 'firm' && g2.bruised && g2.sy < .9, g2);
    await E(); await waitFor(pg, () => __w.WORLDS.moon.gp.press.state === 'ready', undefined, 5000);
    const g3 = await press(2);
    check('v3 press: a crushing squeeze flattens it (SPLAT), whatever the gravity', g3.last === 'crushing' && g3.crushed && g3.sy < .3 && /Load a fresh apple/.test(g3.label), g3);
    await pg.screenshot({ path: path.join(SHOTS, 'moon-v3-press.png') });
    await E(); const rl = await waitFor(pg, () => __w.WORLDS.moon.gp.press.state === 'ready' && __w.WORLDS.moon.gp.press.apple.userData.body.scale.y === 1, undefined, 5000);
    check('v3 press: "Load a fresh apple" resets it, free, for more tries', rl);
    // 7. rocks: find one by walking, carry it to the Sample Lab, see it magnified
    await T(-13.5, -14.5, Math.PI); await sleep(250); const rk = await walkTo(-16, -17, 'prop');
    const rl1 = await pg.evaluate(() => document.querySelector('#prompt').innerText); await E();
    const held = await pg.evaluate(() => __w.held && { kind: __w.held.kind, type: __w.held.rtype, id: __w.held.rid });
    check('v3 rocks: walking up to a rock on the dark plain offers "Pick up the rock sample" (its kind isn\'t given away)', rk && /Pick up the rock sample/.test(rl1) && held && held.kind === 'rock', { rk, rl1, held });
    await T(4.6, 12.4, Math.PI); await sleep(200); const bk = await walkTo(4.6, 8.2, 'bench'); await E(); const c1 = await card();
    check('v3 rocks: carrying it to the Sample Lab and pressing USE magnifies it and shows what you can see', bk && /Mare basalt/.test(c1) && /vesicles/.test(c1) && (await pg.evaluate(() => !!__w.WORLDS.moon.lab.shown && !!__w.WORLDS.moon.lab.rack.basalt)), c1.slice(0, 120));
    await pg.screenshot({ path: path.join(SHOTS, 'moon-v3-sample-lab.png') }); await closeCard();
    await E(); const log1 = await pg.evaluate(() => ({ txt: document.querySelector('#card').innerText, cmp: document.querySelectorAll('#card [data-cmp]').length })); await closeCard();
    check('v6 compare: with only one kind found, the collection has no compare buttons', /Rock collection 1\/3/.test(log1.txt) && log1.cmp === 0, log1);
    for (const id of ['a2', 'c1']) { const sp = await pg.evaluate((id) => __w.ROCK_SPOTS.find((r) => r[0] === id), id); await T(sp[2], sp[3] + 1, Math.PI); await sleep(250); await E(); await T(4.6, 9.6, Math.PI); await sleep(250); await E(); await sleep(150); }
    const c3 = await card(); const rocks = await pg.evaluate(() => ({ saved: [...__w.SAVE.moon.rocks], rack: Object.keys(__w.WORLDS.moon.lab.rack).sort() }));
    check('v3 rocks: anorthosite and breccia too; all three kinds earns Rock Hound', /Impact breccia/.test(c3) && /Rock Hound/.test(c3) && rocks.saved.length === 3 && rocks.rack.join() === 'anorthosite,basalt,breccia', rocks);
    await closeCard();
    // WORLDv6: compare two kinds side by side (the single-rock view above is unchanged)
    await waitFor(pg, () => __w.near === 'bench', undefined, 3000); await E();
    const log3 = await pg.evaluate(() => [...document.querySelectorAll('#card [data-cmp]')].map((b) => b.dataset.cmp));
    await pg.evaluate(() => document.querySelector('#card [data-cmp="basalt,anorthosite"]').click()); await settle(pg, 2);
    const cmp = await pg.evaluate(() => { const L = __w.WORLDS.moon.lab; return { txt: document.querySelector('#card').innerText, cols: document.querySelectorAll('#card .cmpcol').length, pair: !!(L.shown && L.shown.userData.pair), n: L.shown ? L.shown.children.length : 0 }; });
    await pg.screenshot({ path: path.join(SHOTS, 'moon-v6-compare.png') });
    await pg.evaluate(() => document.querySelector('#card [data-log]').click()); const back = await card();
    check('v6 compare: with three kinds the Sample Lab offers all three pairs; a pair shows both magnified on the bench with their observations side by side',
      log3.join('|') === 'basalt,anorthosite|basalt,breccia|anorthosite,breccia' && cmp.cols === 2 && /Mare basalt/.test(cmp.txt) && /Highland anorthosite/.test(cmp.txt) && /vesicles/.test(cmp.txt) && cmp.pair && cmp.n === 2 && /Rock collection 3\/3/.test(back), { log3, cmp, back: back.slice(0, 60) });
    await closeCard();
    // 8. Apollo Evidence Trail: discover by doing, then read the optional board
    await T(-11, 9.4, -Math.PI / 2); await sleep(200); for (const [x, z] of [[-13, 9.7], [-15, 10.6], [-17.4, 11.5]]) await walkTo(x, z, null, 6000); await sleep(300);
    const pc = await pg.evaluate(() => ({ clues: [...__w.SAVE.moon.clues], prints: __w.WORLDS.moon.printN, toast: document.querySelector('#toast').innerText }));
    check('v3 Apollo: walking the bootprint trail leaves your own prints, which stay (clue found)', pc.clues.includes('prints') && pc.prints > 12, pc);
    await T(-13.6, 15.6, 0); await walkTo(-16.6, 14.2, 'flag'); await E(); await sleep(400); const a0 = await pg.evaluate(() => __w.WORLDS.moon.apollo.flag.amp); await sleep(3000); const a3 = await pg.evaluate(() => __w.WORLDS.moon.apollo.flag.amp);
    check('v3 Apollo: twisting the flagpole sets the flag swinging, and with no air it is still swinging 3 s later', a0 > .15 && a3 > .08, { a0, a3 });
    await T(-13.6, 18, 0); await walkTo(-16.6, 16.4, 'flag-rod'); await E(); const rod = await pg.evaluate(() => __w.WORLDS.moon.apollo.flag.rod);
    check('v3 Apollo: pulling the top rod in lets the flag droop (the rod is what held it out)', rod === 0);
    await pg.screenshot({ path: path.join(SHOTS, 'moon-v3-apollo-flag.png') });
    await T(-11.6, 3.6, 0); await walkTo(-14.6, 6.2, 'camera'); await E(); const t1 = await pg.evaluate(() => document.querySelector('#toast').innerText); await E(); const t2 = await pg.evaluate(() => document.querySelector('#toast').innerText);
    check('v3 Apollo: two photos: short exposure (no stars) and long exposure (stars, ground washed out)', /stars are too dim/.test(t1) && /faint stars appear/.test(t2) && (await pg.evaluate(() => __w.SAVE.moon.clues.includes('camera'))), { t1, t2 });
    await pg.screenshot({ path: path.join(SHOTS, 'moon-v3-apollo-camera.png') });
    await T(-20.6, 2.6, 0); await walkTo(-23.4, 5.4, 'lro'); await E(); const lc = await pg.evaluate(() => document.querySelector('#card').innerHTML);
    check('v3 Apollo: the view from orbit is clearly a diagram, not a photo, and credits NASA/GSFC/ASU', /not the photograph/.test(lc) && /NASA\/GSFC\/Arizona State University/.test(lc) && /<img/.test(lc));
    await closeCard();
    await T(-15.6, 9.4, 0); await walkTo(-21.6, 10.6, 'plaque'); await E(); const pq = await card();
    check('v3 Apollo: the plaque replica and Apollo 11 history (July 20, 1969; Eagle; Collins in orbit)', /WE CAME IN PEACE/.test(pq) && /July 20, 1969/.test(pq) && /Collins/.test(pq) && /recreation/.test(pq));
    await closeCard();
    await T(-7.6, 9.2, 0); await walkTo(-10.6, 7.2, 'evidence'); const bl = await pg.evaluate(() => document.querySelector('#prompt').innerText); await E(); const ev = await pg.evaluate(() => document.querySelector('#card').innerHTML);
    check('v3 Apollo: the Evidence board lists all 4 clues you found, each with what you saw and why', /4\/4 clues/.test(bl) && (ev.match(/<details>/g) || []).length === 5 && /What you saw/.test(ev), bl);
    check('v3 Apollo: real history is accurate: the hammer-feather drop was from about 1.6 m', /about 1\.6 m/.test(ev) && /David Scott/.test(ev));
    await closeCard();
    // the drop tower's own "why" was corrected too
    await T(-1.6, 8.7, Math.PI); await sleep(250); await E(); const dw = await pg.evaluate(() => document.querySelector('#card').innerHTML);
    check('v3 drop tower: its explanation now says Scott released them from about 1.6 m (the tower is 6 m to make it easier to watch)', /about 1\.6 m/.test(dw) && /6 m tall/.test(dw)); await closeCard();
    await pg.evaluate(() => { __w.setMode('high'); __w.teleport(-14, 10.5, -1.2); }); await sleep(1500); await pg.screenshot({ path: path.join(SHOTS, 'moon-v3-apollo-trail.png') });
    perfLog.push(['desktop moon v3 Apollo trail', await pg.evaluate(() => __w.perf())]);
    await pg.evaluate(() => { __w.teleport(13, 4, 0); }); await sleep(1500); perfLog.push(['desktop moon v3 Gravity Playground', await pg.evaluate(() => __w.perf())]);
    // 9. saved progress survives a reload; rocks don't respawn; only the prototype key is used
    await pg.keyboard.press('KeyC'); await settle(pg, 2); const camSet = await pg.evaluate(() => ({ mode: __w.cam.mode, saved: JSON.parse(localStorage.getItem('sqcw1.proto')).cam }));
    const before = await pg.evaluate(() => JSON.parse(localStorage.getItem('sqcw1.proto')).moon);
    await pg.goto('about:blank'); await pg.goto(URL.replace('#wtest-fresh', '#wtest')); await waitFor(pg, () => window.__w && __w.ticks > 3, undefined, 20000); // a real reopen of the page
    const after = await pg.evaluate(() => ({ moon: __w.SAVE.moon, rocksLeft: __w.WORLDS.moon.props.filter((p) => p.kind === 'rock').map((p) => p.rid), rack: Object.keys(__w.WORLDS.moon.lab.rack).length, keys: Object.keys(localStorage) }));
    check('v3 save: rocks, clues and Moon progress come back after a reload; collected rocks stay collected', after.moon.rocks.length === 3 && after.moon.clues.length === 4 && !after.rocksLeft.some((r) => before.rocks.includes(r)) && after.rack === 3, { before, after: after.moon });
    const camAfter = await pg.evaluate(() => ({ mode: __w.cam.mode, lbl: document.querySelector('#camLbl').innerText, pressed: document.querySelector('#bCam').getAttribute('aria-pressed') }));
    check('v6 camera: the High/Close view is kept in the prototype save and comes back after a reload', camSet.mode === 'close' && camSet.saved === 'close' && camAfter.mode === 'close' && camAfter.lbl === 'Close' && camAfter.pressed === 'true', { camSet, camAfter });
    check('v3 save: still only the prototype\'s own key', after.keys.length === 1 && after.keys[0] === 'sqcw1.proto', after.keys);
    console.log('v3 retries needed:', notes.length, JSON.stringify(notes));
    check('v3: no page errors', errs.length === 0, errs);
    await ctx.close();
  }

  // ---------------- an older prototype save still loads; the game's saves stay untouched ----------------
  {
    const ctx = await b.newContext({ viewport: { width: 800, height: 520 } });
    await ctx.addInitScript(() => { if (location.hostname === '127.0.0.1' && window.name !== 'seeded') { window.name = 'seeded';
      localStorage.setItem('sqcw1.proto', JSON.stringify({ dust: 42, stars: { rd: 1, sun: 2 }, hatched: true, starlingColor: '#ffd27a', sound: true }));
      localStorage.setItem('sqc2.reg', '{"v":2,"players":[{"id":"p1","name":"Test"}]}'); localStorage.setItem('squishCosmos.players', '["Test"]'); } });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    const U = URL.replace('#wtest-fresh', '#wtest');
    await pg.goto(U); await waitFor(pg, () => window.__w && __w.ticks > 3, undefined, 20000);
    const s0 = await pg.evaluate(() => ({ dust: __w.SAVE.dust, stars: __w.SAVE.stars, starling: __w.starling(), pets: __w.pets.length, moon: __w.SAVE.moon, hud: document.querySelector('#dust').innerText }));
    check('v6 camera: an older save without a camera setting starts in the High view', await pg.evaluate(() => __w.cam.mode === 'high' && document.querySelector('#camLbl').innerText === 'High'));
    check('save: a prototype save from before the Moon Base still loads (stardust, Star Log, Starling)', s0.dust === 42 && s0.stars.rd === 1 && s0.stars.sun === 2 && s0.starling && s0.pets === 2 && s0.hud === '42' && s0.moon.got.length === 0 && s0.moon.drops === 0, s0);
    await pg.evaluate(() => __w.travel('moon')); await waitFor(pg, () => __w.world === 'moon' && !__w.busy, undefined, 8000); await sleep(300);
    await pg.evaluate(() => __w.teleport(9, 1, 0)); await sleep(500);
    const stored = await pg.evaluate(() => JSON.parse(localStorage.getItem('sqcw1.proto')));
    check('save: Moon progress is added to the same key, keeping the old fields', stored.dust === 52 && stored.stars.sun === 2 && stored.hatched === true && stored.starlingColor === '#ffd27a' && stored.moon.got.join() === 'mA', stored);
    await pg.goto('about:blank'); await pg.goto(U); await waitFor(pg, () => window.__w && __w.ticks > 3, undefined, 20000); // reopen the page (as a player would)
    const s1 = await pg.evaluate(() => ({ got: __w.SAVE.moon.got, visible: __w.WORLDS.moon.sparkles.find((x) => x.id === 'mA').g.visible, dust: __w.SAVE.dust }));
    check('save: after a reload the collected Moon crystal stays collected', s1.got.join() === 'mA' && !s1.visible && s1.dust === 52, s1);
    const prod = await pg.evaluate(() => ({ reg: localStorage.getItem('sqc2.reg'), old: localStorage.getItem('squishCosmos.players'), keys: Object.keys(localStorage).sort() }));
    check('save: the game\'s own save keys are left exactly as they were', prod.reg === '{"v":2,"players":[{"id":"p1","name":"Test"}]}' && prod.old === '["Test"]' && prod.keys.join() === 'sqc2.reg,sqcw1.proto,squishCosmos.players', prod);
    check('save test: no page errors', errs.length === 0, errs);
    await ctx.close();
  }

  // ---------------- iPhone 13 (emulated touch) ----------------
  {
    const ctx = await b.newContext({ ...devices['iPhone 13'] });
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(URL); await waitFor(pg, () => window.__w && __w.ticks > 3, undefined, 20000);
    const cdp = await ctx.newCDPSession(pg);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p) => ({ x: p[0], y: p[1], id: p[2] })) });
    const ui = await pg.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return { touch: document.body.classList.contains('touch'), jump: r('#bJump'), use: r('#bUse'), cam: r('#bMenu'), vw: innerWidth, vh: innerHeight }; });
    check('iPhone: touch controls show (joystick area, JUMP, USE, the ☰ menu), all at least 44 px', ui.touch && ui.jump.width >= 44 && ui.use.width >= 44 && ui.cam.height >= 44, { jump: ui.jump.width, use: ui.use.width, cam: ui.cam.height });
    await pg.screenshot({ path: path.join(SHOTS, 'iphone13-outdoor.png') });
    // joystick: left thumb drags up; at the same time the right thumb drags to turn the camera
    const z0 = await pg.evaluate(() => __w.P.z), y0 = await pg.evaluate(() => __w.cam.yaw);
    await touch('touchStart', [[80, 640, 1]]); for (let i = 1; i <= 5; i++) { await touch('touchMove', [[80, 640 - i * 12, 1]]); await sleep(30); }
    await sleep(700);
    const zMid = await pg.evaluate(() => __w.P.z);
    await touch('touchStart', [[80, 580, 1], [300, 380, 2]]); for (let i = 1; i <= 6; i++) { await touch('touchMove', [[80, 580, 1], [300 - i * 15, 380, 2]]); await sleep(40); }
    await sleep(500);
    const both = await pg.evaluate(() => ({ z: __w.P.z, yaw: __w.cam.yaw }));
    await touch('touchEnd', []); await sleep(400);
    check('iPhone: dragging the left thumb up walks forward', z0 - zMid > 1.5, { z0, zMid });
    check('iPhone: a second finger on the right turns the camera while walking (multi-touch)', Math.abs(both.yaw - y0) > .3 && both.z < zMid, { y0, yaw: both.yaw });
    const still = await pg.evaluate(() => Math.hypot(__w.P.vx, __w.P.vz)); await sleep(300);
    check('iPhone: letting go of the joystick stops the captain', still < 1.5 && (await pg.evaluate(() => Math.hypot(__w.P.vx, __w.P.vz))) < .1);
    // pinch to zoom on the right side
    const zm0 = await pg.evaluate(() => __w.cam.zoom);
    await touch('touchStart', [[260, 300, 3], [320, 300, 4]]); for (let i = 1; i <= 6; i++) { await touch('touchMove', [[260 - i * 8, 300, 3], [320 + i * 8, 300, 4]]); await sleep(30); } await touch('touchEnd', []); await sleep(200);
    const zm1 = await pg.evaluate(() => __w.cam.zoom);
    check('iPhone: pinching apart zooms the camera in', zm1 < zm0 * .8, { zm0, zm1 });
    // JUMP button
    const jc = [ui.jump.x + ui.jump.width / 2, ui.jump.y + ui.jump.height / 2];
    await touch('touchStart', [[jc[0], jc[1], 5]]); let jy = 0; for (let i = 0; i < 6; i++) { await sleep(60); jy = Math.max(jy, await pg.evaluate(() => __w.P.y)); } await touch('touchEnd', []);
    check('iPhone: the JUMP button jumps', jy > .6, jy);
    // camera button
    await pg.tap('#bMenu'); await pg.tap('#bCam'); await sleep(1600);   // on a phone the camera button is inside the ☰ menu
    check('iPhone: tapping 🎥 switches to the Close camera', (await pg.evaluate(() => __w.cam.mode)) === 'close');
    await pg.screenshot({ path: path.join(SHOTS, 'iphone13-outdoor-close.png') });
    perfLog.push(['iPhone 13 outdoor close', await pg.evaluate(() => __w.perf())]);
    // walk in with the joystick, then USE a tap
    if (!(await pg.isVisible('#bCam'))) await pg.tap('#bMenu'); await pg.tap('#bCam'); await pg.evaluate(() => { document.getElementById('hudR').classList.remove('open'); __w.cam.zoom = 1; __w.teleport(0, -9, Math.PI); }); await sleep(300);
    await touch('touchStart', [[80, 640, 6]]); await touch('touchMove', [[80, 585, 6]]);
    const entered = await waitFor(pg, () => __w.world === 'nursery', undefined, 15000); await touch('touchEnd', []); await sleep(900);
    check('iPhone: walking with the joystick through the doorway enters the Nursery', entered);
    await pg.evaluate(() => __w.teleport(-6, -2.2, Math.PI));
    const ready = await waitFor(pg, () => document.querySelector('#bUse').classList.contains('ready'), undefined, 3000);   // lights up (waits on the page, not a fixed pause)
    const uc = await pg.evaluate(() => { const r = document.querySelector('#bUse').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await touch('touchStart', [[uc[0], uc[1], 7]]); await sleep(80); await touch('touchEnd', []);
    const got = await waitFor(pg, () => __w.forge.units === 10, undefined, 8000);
    check('iPhone: at a tap the USE button lights up, and tapping it feeds the cloud', ready && got);
    await sleep(500); await pg.screenshot({ path: path.join(SHOTS, 'iphone13-nursery.png') });
    perfLog.push(['iPhone 13 nursery high', await pg.evaluate(() => __w.perf())]);
    // Moon Base on the phone: rocket by USE, a held JUMP, joystick walking, the drop tower
    await pg.evaluate(() => __w.go('outdoor')); await waitFor(pg, () => __w.world === 'outdoor' && !__w.busy, undefined, 6000);
    await pg.evaluate(() => __w.teleport(10, 25.4, Math.PI)); await sleep(400);
    const uc2 = await pg.evaluate(() => { const r = document.querySelector('#bUse').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await touch('touchStart', [[uc2[0], uc2[1], 8]]); await sleep(80); await touch('touchEnd', []);
    const onMoon = await waitFor(pg, () => __w.world === 'moon' && !__w.busy, undefined, 8000); await sleep(900);
    check('iPhone: USE at the rocket flies to the Moon Base', onMoon);
    await pg.screenshot({ path: path.join(SHOTS, 'iphone13-moon.png') });
    perfLog.push(['iPhone 13 moon high', await pg.evaluate(() => __w.perf())]);
    await touch('touchStart', [[jc[0], jc[1], 9]]); let my = 0; for (let i = 0; i < 40; i++) { await sleep(60); my = Math.max(my, await pg.evaluate(() => __w.P.y)); } await touch('touchEnd', []);
    check('iPhone: holding JUMP on the Moon gives a huge jump (over 6 m)', my > 6, my);
    await waitFor(pg, () => __w.P.ground, undefined, 8000);
    const mz0 = await pg.evaluate(() => __w.P.z);
    await touch('touchStart', [[80, 640, 10]]); await touch('touchMove', [[80, 590, 10]]); await sleep(900); await touch('touchEnd', []);
    check('iPhone: the joystick walks on the Moon', mz0 - (await pg.evaluate(() => __w.P.z)) > 1.5);
    await pg.evaluate(() => __w.teleport(-5, 8.4, Math.PI)); await sleep(400);
    const uc3 = await pg.evaluate(() => { const r = document.querySelector('#bUse').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await touch('touchStart', [[uc3[0], uc3[1], 11]]); await sleep(80); await touch('touchEnd', []); await sleep(900);
    await pg.screenshot({ path: path.join(SHOTS, 'iphone13-moon-drop.png') });
    const pl = await waitFor(pg, () => __w.drop.state === 'landed', undefined, 8000);
    check('iPhone: USE at the drop tower drops both; they land together', pl && (await pg.evaluate(() => __w.drop.landT[0] === __w.drop.landT[1])));
    // WORLDv3 on the phone: walk to the gravity dial with the joystick, turn it with USE, take an apple, put it down
    await pg.evaluate(() => __w.teleport(7.6, 14, Math.PI / 2)); await sleep(400);
    await touch('touchStart', [[80, 640, 12]]); await touch('touchMove', [[80, 590, 12]]);
    const dialNear = await waitFor(pg, () => __w.near === 'dial', undefined, 8000); await touch('touchEnd', []); await sleep(300);
    const uc4 = await pg.evaluate(() => { const r = document.querySelector('#bUse').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    const m0 = await pg.evaluate(() => __w.WORLDS.moon.gp.mode); await touch('touchStart', [[uc4[0], uc4[1], 13]]); await sleep(80); await touch('touchEnd', []); await sleep(300);
    check('iPhone v3: the joystick walks to the gravity dial and USE turns it', dialNear && (await pg.evaluate((m0) => __w.WORLDS.moon.gp.mode === (m0 + 1) % 3, m0)));
    await pg.evaluate(() => __w.teleport(13.4, 7.9, Math.PI)); await sleep(400);
    await touch('touchStart', [[uc4[0], uc4[1], 14]]); await sleep(80); await touch('touchEnd', []); await sleep(300);
    const hasApple = await pg.evaluate(() => !!__w.held);
    await touch('touchStart', [[uc4[0], uc4[1], 15]]); await sleep(80); await touch('touchEnd', []); await sleep(300);
    check('iPhone v3: USE at the crate takes an apple, and USE again puts it down', hasApple && (await pg.evaluate(() => !__w.held)));
    await sleep(600); await pg.screenshot({ path: path.join(SHOTS, 'iphone13-moon-v3-playground.png') });
    perfLog.push(['iPhone 13 moon v3 playground', await pg.evaluate(() => __w.perf())]);
    check('iPhone: no page errors', errs.length === 0, errs);
    await ctx.close();
  }
  await b.close(); server.close();
  console.log('\nPerformance in this container (headless Chromium, SOFTWARE WebGL on the CPU; a real phone GPU will differ):');
  for (const [k, v] of perfLog) console.log(`  ${k}: ${v.fps} fps (avg ${v.avgMs} ms/frame), ${v.calls} draw calls, ${(v.triangles / 1000).toFixed(1)}k triangles, pixel ratio ${v.ratio}`);
  console.log(`\n${pass} passed, ${fail} failed (Chromium emulation; not Safari or a real phone)`);
  process.exit(fail ? 1 : 0);
})();
