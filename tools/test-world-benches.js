// WORLDv6 BUILD: orbit zones, the Cosmic Gateway and the hands-on experiment benches (prototype/world/benches.js).
// Real play on desktop by keyboard (walk to the Gateway, enter a zone, turn dials, fail a TEST, then solve it), then
// every bench in every zone: each control reachable on foot, every goal reachable through the bench's own dials,
// a wrong TEST costs nothing, progress saved and restored. Then emulated iPhone 13 by touch.
// Chromium emulation only: not Safari or a real phone.
const { chromium, devices } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.resolve(__dirname, '../prototype/world'), SHOTS = path.join(ROOT, 'screenshots');
const ST = JSON.parse(fs.readFileSync(path.join(__dirname, 'world-stations.json'), 'utf8')).stations;
function serve() { return new Promise((res) => { const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, path.normalize(u === '/' ? '/index.html' : u));
  if (!f.startsWith(ROOT + path.sep)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  srv.listen(0, '127.0.0.1', () => res(srv)); }); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined && !ok ? ' ' + JSON.stringify(extra).slice(0, 1200) : '')); ok ? pass++ : fail++; };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
async function waitFor(pg, fn, arg, ms = 10000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg)) return true; await sleep(120); } return false; }
const settle = async (pg, n = 3) => { const t0 = await pg.evaluate(() => __w.ticks); await waitFor(pg, (t) => __w.ticks >= t, t0 + n, 4000); };
const go = async (pg, w) => { await pg.evaluate((w) => __w.go(w), w); return waitFor(pg, (w) => __w.world === w && !__w.busy, w, 8000); };

(async () => {
  const server = await serve(); const URL = `http://127.0.0.1:${server.address().port}/index.html`;
  const b = await chromium.launch({ args: ARGS });
  const benches = ST.filter((s) => s.slot != null);
  {
    const ctx = await b.newContext({ viewport: { width: 960, height: 600 } });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await pg.goto(URL + '#wtest-fresh'); await waitFor(pg, () => window.__w && __w.ticks > 5); await pg.evaluate(() => __w.buildAllZones()); /* E4: zones build on first visit; this suite checks every bench */
    const inv = await pg.evaluate(() => ({ defs: Object.keys(__w.BDEF), built: Object.keys(__w.BENCH), worlds: Object.keys(__w.WORLDS) }));
    check('every bench station has a bench definition and is built in its zone', benches.every((s) => inv.defs.includes(s.lesson) && inv.built.includes(s.lesson) && inv.worlds.includes(s.world)), { missing: benches.filter((s) => !inv.built.includes(s.lesson)).map((s) => s.lesson) });
    const trivial = await pg.evaluate(() => Object.entries(__w.BENCH).filter(([k, B]) => B.D.goals[0].ok(B.st, B)).map(([k]) => k));
    check('no bench starts with its first goal already met (you have to change something)', trivial.length === 0, trivial);
    check('every bench zone exists, and the main map has all eight orbit entrances', benches.every((s) => inv.worlds.includes(s.world)) && await pg.evaluate(() => [1, 2, 3, 4, 5, 6, 7, 8].every((o) => __w.WORLDS.outdoor.items.some((i) => i.id === 'arch-' + o))), inv.worlds);
    // walk in: the main map's Orbit 2 entrance (the ring map has one entrance per orbit; the old Gateway room is gone)
    const arch = await pg.evaluate(() => { const it = __w.WORLDS.outdoor.items.find((i) => i.id === 'arch-2'); return { x: it.x, z: it.z }; });
    await pg.evaluate(([x, z]) => { const d = Math.hypot(x, z), ux = x / d, uz = z / d; __w.teleport(x - ux * 1.9, z - uz * 1.9, Math.atan2(ux, uz)); }, [arch.x, arch.z]);
    const atArch = await waitFor(pg, () => __w.near === 'arch-2', undefined, 3000); await settle(pg); const ap = await pg.evaluate(() => document.querySelector('#prompt').innerText);
    await pg.keyboard.press('KeyE'); const inZone = await waitFor(pg, () => __w.world === 'stars' && !__w.busy, undefined, 6000);
    check('desktop: the Orbit 2 arch says where it goes; USE enters the Stellar Garden', atArch && /Orbit 2: Stellar Garden/.test(ap) && inZone, ap);
    await pg.screenshot({ path: path.join(SHOTS, 'v6-stellar-garden.png') });
    // a bench by hand: Fusion Furnace
    const it = await pg.evaluate(() => __w.WORLDS.stars.items.filter((i) => i.id.startsWith('bench-o2-shine-')).map((i) => ({ id: i.id, x: i.x, z: i.z })));
    const at = async (id) => { const p = it.find((i) => i.id === id); await pg.evaluate(([x, z]) => __w.teleport(x, z + 1.05, Math.PI), [p.x, p.z]); const ok = await waitFor(pg, (id) => __w.near === id, id, 3000); await settle(pg); return ok; };
    const d0 = await pg.evaluate(() => __w.SAVE.dust);
    await at('bench-o2-shine-test'); await pg.keyboard.press('KeyE'); await sleep(300);
    const f1 = await pg.evaluate(() => ({ goal: __w.BENCH['o2-shine'].goal, msg: __w.BENCH['o2-shine'].msg, dust: __w.SAVE.dust, card: document.querySelector('#benchCard').innerText, toast: document.querySelector('#toast').classList.contains('on') ? document.querySelector('#toast').innerText : '' }));
    check('desktop: TEST before changing anything fails with a hint in the station card (no second message), costs nothing, and the goal stays', f1.goal === 0 && /^✗/.test(f1.msg) && f1.dust === d0 && f1.card.includes(f1.msg) && !/Not yet/.test(f1.toast), f1);
    await at('bench-o2-shine-1'); const pr = await pg.evaluate(() => document.querySelector('#prompt').innerText); await pg.keyboard.press('KeyE'); await sleep(200); await pg.keyboard.press('KeyE'); await sleep(200);
    const st = await pg.evaluate(() => __w.BENCH['o2-shine'].st.slice());
    const card = await pg.evaluate(() => ({ on: document.querySelector('#benchCard').classList.contains('on'), t: document.querySelector('#benchCard').innerText }));
    check('desktop: at a bench, a readable card mirrors its readout (name, goal, state)', card.on && /Fusion Furnace/.test(card.t) && /Goal 1 of 3/.test(card.t) && /15 million|Fusion!/.test(card.t) && /TEST/.test(card.t), card);
    check('desktop: USE on the "Core heat" dial turns it (prompt names the dial and its setting)', /Core heat: 5,500 °C/.test(pr) && st[1] === 2, { pr, st });
    await at('bench-o2-shine-test'); await pg.keyboard.press('KeyE'); await sleep(300);
    const f2 = await pg.evaluate(() => ({ goal: __w.BENCH['o2-shine'].goal, dust: __w.SAVE.dust, act: (__w.SAVE.learn['o2-shine'] || {}).act, saved: JSON.parse(localStorage.getItem('sqcw1.proto')).bench }));
    check('desktop: at 15 million °C with nuclei joining, TEST passes: goal 2 starts, +5 stardust, saved, lesson marked tried', f2.goal === 1 && f2.dust === d0 + 5 && f2.act === 1 && f2.saved['o2-shine'] === 1, f2);
    await pg.evaluate(() => __w.teleport(0, 21, Math.PI)); await settle(pg, 3);
    check('desktop: walking away from the bench hides its card', await pg.evaluate(() => !document.querySelector('#benchCard').classList.contains('on')));
    // every bench, every goal, through its own controls
    const report = []; let readouts = true;
    for (const z of [...new Set(benches.map((s) => s.world))]) {
      await go(pg, z);
      for (const s of benches.filter((q) => q.world === z)) {
        const r = await pg.evaluate((id) => { const B = __w.BENCH[id], out = { id, goals: B.D.goals.length, res: [], freeFail: true, txt: '' };
          for (let k = 0; k < 12 && B.goal < B.D.goals.length; k++) { const G = B.D.goals[B.goal]; if (!G.ok(B.st, B)) { const d = __w.SAVE.dust, g0 = B.goal; const ok = __w.benchTest(B); if (ok || B.goal !== g0 || __w.SAVE.dust !== d) out.freeFail = false; }
            out.res.push(__w.benchSolve(id)); }
          out.done = B.goal; out.txt = B.D.view(B.st, B.R, B).join(' | '); return out; }, s.lesson);
        report.push(r); if (!r.txt || r.txt.length < 20) readouts = false;
      }
    }
    const bad = report.filter((r) => r.done !== r.goals || r.res.some((x) => x !== true) || !r.freeFail);
    check(`all ${report.length} benches: every goal is reachable through the bench's own dials and passes TEST; every failed TEST costs nothing`, bad.length === 0 && report.length === benches.length, bad);
    check('all benches: the readout always explains the current state in words', readouts);
    // every control and post can be reached on foot (facing it) without another object taking the prompt
    const reach = []; for (const z of [...new Set(benches.map((s) => s.world))]) { await go(pg, z);
      const items = await pg.evaluate(() => __w.WORLDS[__w.world].items.filter((i) => /^bench-|^lesson-/.test(i.id)).map((i) => ({ id: i.id, x: i.x, z: i.z })));
      for (const i of items) { await pg.evaluate(([x, z]) => __w.teleport(x, z + (1.05), Math.PI), [i.x, i.z]); const ok = await waitFor(pg, (id) => __w.near === id, i.id, 2000); if (!ok) reach.push(i.id + '→' + (await pg.evaluate(() => __w.near))); } }
    check('every bench dial, TEST button and lesson post is reachable on foot, and is the one offered when you face it', reach.length === 0, reach);
    // nothing overlaps: benches, posts and controls stay clear of each other's colliders
    const ov = await pg.evaluate(() => { const out = []; for (const [n, W] of Object.entries(__w.WORLDS)) { if (!__w.ZONES[n]) continue; const cs = W.circles; for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) if (Math.hypot(cs[i].x - cs[j].x, cs[i].z - cs[j].z) < cs[i].r + cs[j].r) out.push(n + ':' + i + '/' + j);
      for (const it of W.items) for (const c of cs) { const d = Math.hypot(it.x - c.x, it.z - c.z); if (d > .01 && d < c.r + .25 && !/^zone-/.test(it.id)) out.push(n + ':' + it.id + ' inside a collider'); } } return out; });
    check('zones: no two colliders overlap and no control or post sits inside one', ov.length === 0, ov.slice(0, 8));
    const solved = await pg.evaluate(() => ({ bench: __w.SAVE.bench, dust: __w.SAVE.dust }));
    // reload: progress stays
    await pg.goto('about:blank'); await pg.goto(URL + '#wtest'); await waitFor(pg, () => window.__w && __w.ticks > 5); await pg.evaluate(() => __w.buildAllZones()); /* E4: zones build on first visit; this suite checks every bench */
    const back = await pg.evaluate(() => ({ bench: __w.SAVE.bench, goals: Object.fromEntries(Object.entries(__w.BENCH).map(([k, B]) => [k, B.goal])), rims: Object.values(__w.BENCH).filter((B) => B.rim.material.color.getHex() === 0xffd76a).length, keys: Object.keys(localStorage) }));
    check('reload: every bench\'s solved goals come back, benches stay gold, only the prototype key is used', JSON.stringify(back.bench) === JSON.stringify(solved.bench) && Object.entries(back.goals).every(([k, g]) => g === solved.bench[k]) && back.rims === benches.length && back.keys.join() === 'sqcw1.proto', back);
    await pg.evaluate(() => { const s = JSON.parse(localStorage.getItem('sqcw1.proto')); s.bench['zz-fake'] = 3; s.bench['o2-sky'] = 'lots'; s.bench['o2-sun'] = 999; localStorage.setItem('sqcw1.proto', JSON.stringify(s)); });
    await pg.goto('about:blank'); await pg.goto(URL + '#wtest'); await waitFor(pg, () => window.__w && __w.ticks > 5); await pg.evaluate(() => __w.buildAllZones()); /* E4: zones build on first visit; this suite checks every bench */
    const cl = await pg.evaluate(() => __w.SAVE.bench);
    check('save cleaning: unknown ids and impossible values are dropped on load', !('zz-fake' in cl) && !('o2-sky' in cl) && !('o2-sun' in cl), cl);
    check('desktop: no page errors', errs.length === 0, errs);
    await ctx.close();
  }
  {
    const ctx = await b.newContext({ ...devices['iPhone 13'] }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(URL + '#wtest-fresh'); await waitFor(pg, () => window.__w && __w.ticks > 5); await pg.evaluate(() => __w.buildAllZones()); /* E4: zones build on first visit; this suite checks every bench */
    await go(pg, 'light');
    const p = await pg.evaluate(() => { const i = __w.WORLDS.light.items.find((x) => x.id === 'bench-o3-waves-0'); return { x: i.x, z: i.z }; });
    await pg.evaluate(([x, z]) => __w.teleport(x, z + 1.05, Math.PI), [p.x, p.z]); await waitFor(pg, () => __w.near === 'bench-o3-waves-0', undefined, 3000);
    for (let i = 0; i < 3; i++) { await pg.tap('#bUse'); await sleep(250); }
    const s1 = await pg.evaluate(() => __w.BENCH['o3-waves'].st[0]);
    await pg.evaluate(([x, z]) => __w.teleport(x + 1.3, z + 1.05, Math.PI), [p.x, p.z]); await waitFor(pg, () => __w.near === 'bench-o3-waves-test', undefined, 3000); await pg.tap('#bUse'); await sleep(300);
    const r = await pg.evaluate(() => ({ goal: __w.BENCH['o3-waves'].goal, dust: __w.SAVE.dust }));
    await pg.screenshot({ path: path.join(SHOTS, 'v6-iphone-wave-machine.png') });
    check('iPhone: tapping USE turns the Wave Machine dial to 400 nm and TEST passes goal 1 (+5)', s1 === 3 && r.goal === 1 && r.dust === 5, { s1, r });
    check('iPhone: no page errors', errs.length === 0, errs);
    await ctx.close();
  }
  await b.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed (Chromium emulation; not Safari or a real phone)`);
  process.exit(fail ? 1 : 0);
})();
