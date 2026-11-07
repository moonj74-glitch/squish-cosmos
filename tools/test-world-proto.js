// World prototype (prototype/world/index.html): real browser play-through in headless Chromium with software WebGL.
// Desktop: keyboard walking, jump, collisions, camera rotate/zoom/modes, door in and out, every Star Forge outcome,
// reward and egg hatch, pets following, Star Log, pixel mode, performance numbers.
// iPhone 13 (emulated, real multi-touch through CDP): joystick, look-drag with a second finger, pinch zoom, JUMP and USE.
// Screenshots go to prototype/world/screenshots/. Device emulation only: not Safari, not a real phone or GPU.
const { chromium, devices } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '../prototype/world/index.html') + '#wtest-fresh';
const SHOTS = path.resolve(__dirname, '../prototype/world/screenshots');
fs.mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); ok ? pass++ : fail++; };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const perfLog = [];

async function waitFor(pg, fn, arg, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg)) return true; await sleep(150); } return false; }
async function walkUntil(pg, key, fn, ms = 15000) { await pg.keyboard.down(key); const ok = await waitFor(pg, fn, undefined, ms); await pg.keyboard.up(key); return ok; }

(async () => {
  const b = await chromium.launch({ args: ARGS });
  // ---------------- desktop ----------------
  {
    const ctx = await b.newContext({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 2 });
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await pg.goto(URL); await sleep(1500);
    const s0 = await pg.evaluate(() => ({ w: __w.world, x: __w.P.x, z: __w.P.z, pets: __w.pets.length, petD: Math.hypot(__w.pets[0].x - __w.P.x, __w.pets[0].z - __w.P.z) }));
    check('desktop: starts outdoors at the home area with Moon Mochi close by', s0.w === 'outdoor' && s0.pets === 1 && s0.petD < 3, s0);
    perfLog.push(['desktop outdoor high (start)', await pg.evaluate(() => __w.perf())]);
    await pg.screenshot({ path: path.join(SHOTS, 'desktop-outdoor-high.png') });

    // walk forward with W: the captain moves toward the Nursery, the pet follows, a sparkle on the path is collected
    await pg.keyboard.down('KeyW'); await sleep(2000); await pg.keyboard.up('KeyW'); await sleep(600);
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
    await pg.keyboard.down('Space'); await pg.keyboard.down('KeyW'); await sleep(300); await pg.keyboard.up('KeyW'); await sleep(250); await pg.keyboard.up('Space'); await sleep(900);
    const st = await pg.evaluate(() => __w.P.y);
    check('desktop: jumping forward from the first step lands on a higher step', st > 1.1, st);

    // enter the Star Nursery by walking through the doorway
    await pg.evaluate(() => __w.teleport(0, -9, Math.PI)); await sleep(300);
    await pg.screenshot({ path: path.join(SHOTS, 'desktop-nursery-door.png') });
    const inOk = await walkUntil(pg, 'KeyW', () => __w.world === 'nursery', 15000); await sleep(900);
    check('desktop: walking through the doorway enters the Star Nursery', inOk);
    const ins = await pg.evaluate(() => ({ z: __w.P.z, petIn: __w.pets[0].o.g.parent === __w.WORLDS.nursery.scene, petD: Math.hypot(__w.pets[0].x - __w.P.x, __w.pets[0].z - __w.P.z) }));
    check('desktop: inside, the captain is at the door and the pet came too', ins.z > 4 && ins.petIn && ins.petD < 3, ins);
    perfLog.push(['desktop nursery high', await pg.evaluate(() => __w.perf())]);
    await pg.screenshot({ path: path.join(SHOTS, 'desktop-nursery-high.png') });

    // Star Forge: every outcome by opening taps and pulling the lever
    const use = async (x, z) => { await pg.evaluate(([x, z]) => __w.teleport(x, z, Math.PI), [x, z]); await sleep(250); const n = await pg.evaluate(() => __w.near); await pg.keyboard.press('KeyE'); return n; };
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
    const prompt0 = await (async () => { await pg.evaluate(() => __w.teleport(-6, -5, Math.PI)); await sleep(250); return pg.evaluate(() => document.querySelector('#prompt').innerText); })();
    check('desktop: standing at a tap shows what it does (E prompt)', /Open the Puff tap/.test(prompt0), prompt0);
    const bd = await make(['puff']);
    check('forge: 0.05 Sun-masses collapses (spinning) and fizzles into a brown dwarf', bd.type === 'bd' && bd.mid === 'collapsing' && /brown dwarf/i.test(bd.card) && /Try more gas/.test(bd.card), { type: bd.type, mid: bd.mid, err: bd.err });
    check('forge: the failed star still teaches what to change (fusion needs about 0.08)', /0\.08 Sun-masses/.test(bd.card));
    check('forge: a brown dwarf gives only a dim red glow', bd.light.i < 6 && bd.light.r > bd.light.b, bd.light);
    await clear();
    const rd = await make(['stream']);
    check('forge: 0.5 Sun-masses makes an orange dwarf (red/orange dwarf type; 3,800 K, about 80 billion years)', rd.type === 'rd' && /orange dwarf/.test(rd.card) && /orange-red/.test(rd.card) && /80 billion years/.test(rd.card) && /3,800 K/.test(rd.card), { type: rd.type });
    check('forge: the room is lit in the star\'s own red-orange colour', rd.light.i > 10 && rd.light.r > rd.light.b, rd.light);
    await sleep(2800);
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
    await pg.evaluate(() => { const p = __w.pets[0]; __w.teleport(p.x + .6, p.z + .6, 0); }); await sleep(250);
    const pn = await pg.evaluate(() => __w.near); await pg.keyboard.press('KeyE'); await sleep(150);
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
      await pg.keyboard.up('Space'); return { peak: +(m - y0).toFixed(2), air: +air.toFixed(2) };
    };
    await pg.evaluate(() => __w.teleport(0, 5, Math.PI)); await sleep(300);
    const home1 = await jumpPeak();
    await pg.evaluate(() => __w.teleport(10, 25.4, Math.PI)); await sleep(300);
    const rp = await pg.evaluate(() => ({ near: __w.near, prompt: document.querySelector('#prompt').innerText }));
    check('moon: the neighbourhood rocket can be boarded (USE prompt)', rp.near === 'rocket' && /Moon Base/.test(rp.prompt), rp);
    const ry0 = await pg.evaluate(() => __w.WORLDS.outdoor.rocket.position.y);
    await pg.keyboard.press('KeyE'); await sleep(450);
    const lift = await pg.evaluate(() => ({ y: __w.WORLDS.outdoor.rocket.position.y, capHidden: !__w.pets[0].o.g.visible }));
    const arrived = await waitFor(pg, () => __w.world === 'moon' && !__w.busy, undefined, 8000); await sleep(900);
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
    await pg.evaluate(() => __w.teleport(11.5, -19, 0)); await sleep(400);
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
    await pg.evaluate(() => __w.teleport(-1.6, 8.5, Math.PI)); await sleep(300);
    const wn = await pg.evaluate(() => __w.near); await pg.keyboard.press('KeyE'); await sleep(300);
    const why = await pg.evaluate(() => document.querySelector('#card').innerHTML);
    check('drop: the "Why? (optional)" sign opens the explanation only when asked (Apollo 15, 1/6, model vs reality)', wn === 'why' && /Apollo 15/.test(why) && /1\/6/.test(why) && /Model vs reality/.test(why));
    await pg.evaluate(() => document.querySelector('#card [data-c=close]').click());
    // pet the pets on the Moon
    await pg.evaluate(() => { const p = __w.pets[0]; __w.teleport(p.x + .6, p.z + .6, 0); }); await sleep(250);
    const pm = await pg.evaluate(() => __w.near); await pg.keyboard.press('KeyE'); await sleep(150);
    check('moon: the pets can be petted here too', pm === 'pet' && (await pg.evaluate(() => __w.pets[0].cheer > 0)));
    // rocket home: physics back exactly to the neighbourhood's
    await pg.evaluate(() => __w.teleport(-6, 14.3, Math.PI)); await sleep(300);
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
    // retro pixels (idea from Vibe's PR #16) lowers the render resolution
    await pg.keyboard.press('KeyP'); await sleep(1500);
    const px = await pg.evaluate(() => __w.perf());
    check('desktop: P switches to retro pixels (render size drops to about a third)', px.ratio < .4, px.ratio);
    perfLog.push(['desktop outdoor retro pixels', px]);
    await pg.screenshot({ path: path.join(SHOTS, 'desktop-outdoor-pixels.png') });
    await pg.keyboard.press('KeyP');
    // saves: only the prototype's own key, nothing in the game's namespaces
    const keys = await pg.evaluate(() => Object.keys(localStorage));
    check('saves: the prototype writes only its own key (sqcw1.proto), never the game\'s saves', keys.length === 1 && keys[0] === 'sqcw1.proto', keys);
    check('desktop: no page errors', errs.length === 0, errs);
    await ctx.close();
  }


  // ---------------- an older prototype save still loads; the game's saves stay untouched ----------------
  {
    const ctx = await b.newContext({ viewport: { width: 800, height: 520 } });
    await ctx.addInitScript(() => { if (location.protocol === 'file:' && window.name !== 'seeded') { window.name = 'seeded';
      localStorage.setItem('sqcw1.proto', JSON.stringify({ dust: 42, stars: { rd: 1, sun: 2 }, hatched: true, starlingColor: '#ffd27a', sound: true }));
      localStorage.setItem('sqc2.reg', '{"v":2,"players":[{"id":"p1","name":"Test"}]}'); localStorage.setItem('squishCosmos.players', '["Test"]'); } });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    const U = URL.replace('#wtest-fresh', '#wtest');
    await pg.goto(U); await sleep(1500);
    const s0 = await pg.evaluate(() => ({ dust: __w.SAVE.dust, stars: __w.SAVE.stars, starling: __w.starling(), pets: __w.pets.length, moon: __w.SAVE.moon, hud: document.querySelector('#dust').innerText }));
    check('save: a prototype save from before the Moon Base still loads (stardust, Star Log, Starling)', s0.dust === 42 && s0.stars.rd === 1 && s0.stars.sun === 2 && s0.starling && s0.pets === 2 && s0.hud === '42' && s0.moon.got.length === 0 && s0.moon.drops === 0, s0);
    await pg.evaluate(() => __w.travel('moon')); await waitFor(pg, () => __w.world === 'moon' && !__w.busy, undefined, 8000); await sleep(300);
    await pg.evaluate(() => __w.teleport(9, 1, 0)); await sleep(500);
    const stored = await pg.evaluate(() => JSON.parse(localStorage.getItem('sqcw1.proto')));
    check('save: Moon progress is added to the same key, keeping the old fields', stored.dust === 52 && stored.stars.sun === 2 && stored.hatched === true && stored.starlingColor === '#ffd27a' && stored.moon.got.join() === 'mA', stored);
    await pg.reload(); await sleep(1500);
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
    await pg.goto(URL); await sleep(1800);
    const cdp = await ctx.newCDPSession(pg);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p) => ({ x: p[0], y: p[1], id: p[2] })) });
    const ui = await pg.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return { touch: document.body.classList.contains('touch'), jump: r('#bJump'), use: r('#bUse'), cam: r('#bCam'), vw: innerWidth, vh: innerHeight }; });
    check('iPhone: touch controls show (joystick area, JUMP, USE), all at least 44 px', ui.touch && ui.jump.width >= 44 && ui.use.width >= 44 && ui.cam.height >= 44, { jump: ui.jump.width, use: ui.use.width, cam: ui.cam.height });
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
    await pg.tap('#bCam'); await sleep(1600);
    check('iPhone: tapping 🎥 switches to the Close camera', (await pg.evaluate(() => __w.cam.mode)) === 'close');
    await pg.screenshot({ path: path.join(SHOTS, 'iphone13-outdoor-close.png') });
    perfLog.push(['iPhone 13 outdoor close', await pg.evaluate(() => __w.perf())]);
    // walk in with the joystick, then USE a tap
    await pg.tap('#bCam'); await pg.evaluate(() => { __w.cam.zoom = 1; __w.teleport(0, -9, Math.PI); }); await sleep(300);
    await touch('touchStart', [[80, 640, 6]]); await touch('touchMove', [[80, 585, 6]]);
    const entered = await waitFor(pg, () => __w.world === 'nursery', undefined, 15000); await touch('touchEnd', []); await sleep(900);
    check('iPhone: walking with the joystick through the doorway enters the Nursery', entered);
    await pg.evaluate(() => __w.teleport(-6, -2.2, Math.PI)); await sleep(400);
    const ready = await pg.evaluate(() => document.querySelector('#bUse').classList.contains('ready'));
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
    check('iPhone: no page errors', errs.length === 0, errs);
    await ctx.close();
  }
  await b.close();
  console.log('\nPerformance in this container (headless Chromium, SOFTWARE WebGL on the CPU; a real phone GPU will differ):');
  for (const [k, v] of perfLog) console.log(`  ${k}: ${v.fps} fps (avg ${v.avgMs} ms/frame), ${v.calls} draw calls, ${(v.triangles / 1000).toFixed(1)}k triangles, pixel ratio ${v.ratio}`);
  console.log(`\n${pass} passed, ${fail} failed (Chromium emulation; not Safari or a real phone)`);
  process.exit(fail ? 1 : 0);
})();
