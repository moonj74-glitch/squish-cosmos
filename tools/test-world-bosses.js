// WORLDv6 D2: orbit progression, bosses in every zone, scientist cards and graduation (original rules).
// Fresh player: the Orbit 1 boss stays closed until 60% of Orbit 1 is done (by exploring the Solar Walk models), the Star
// Egg stays closed until the Orbit 1 boss is beaten; a lost battle costs nothing; a won battle pays the original first-win
// rewards; a lesson clear unlocks its scientist card. A returning player with Orbits 1-7 beaten wins Orbit 8: the Cuddle Fox,
// 2 PhD Eggs, the Orbit 8 card and the diploma. Chromium emulation only.
const { chromium, devices } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.resolve(__dirname, '../prototype/world'), SHOTS = path.join(ROOT, 'screenshots');
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'v7-content.json'), 'utf8')), QB = Object.fromEntries(FIX.bank.map((q) => [q.id, q])), XQ = Object.fromEntries(FIX.lessons.flatMap((l) => l.checks.map((c) => [c.id, c])));
function serve() { return new Promise((res) => { const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, path.normalize(u === '/' ? '/index.html' : u));
  if (!f.startsWith(ROOT + path.sep)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  srv.listen(0, '127.0.0.1', () => res(srv)); }); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined && !ok ? ' ' + JSON.stringify(extra).slice(0, 900) : '')); ok ? pass++ : fail++; };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
async function waitFor(pg, fn, arg, ms = 10000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg)) return true; await sleep(120); } return false; }
// E4: orbit zones are built on first visit; this suite checks zone contents, so it builds them all (test-only hook)
const ready = async (pg) => { const ok = await waitFor(pg, () => window.__w && __w.ticks > 3, undefined, 20000); if (ok) await pg.evaluate(() => __w.buildAllZones()); return ok; };
const go = async (pg, w) => { await pg.evaluate((w) => __w.go(w), w); return waitFor(pg, (w) => __w.world === w && !__w.busy, w, 8000); };
const lxText = (pg) => pg.evaluate(() => document.querySelector('#lx').classList.contains('on') ? document.querySelector('#lxBox').innerText : '');
const click = (pg, sel) => pg.evaluate((s) => { const b = document.querySelector('#lxBox ' + s); if (b && !b.disabled) b.click(); return !!b && !b.disabled; }, sel);
async function answer(pg, right) { const st = await pg.evaluate(() => __w.lx.q); const id = st.ids[st.i], q = QB[id] || XQ[id]; const want = right ? q.a : q.w[0]; await sleep(430);
  await pg.evaluate((t) => { const b = [...document.querySelectorAll('#lxBox .ans')].find((x) => x.querySelector('span:last-child').textContent === t); b.click(); }, want); }
async function useAt(pg, id) { const it = await pg.evaluate((id) => { const i = __w.WORLDS[__w.world].items.find((x) => x.id === id); return { x: i.x, z: i.z, s: i.size || 0 }; }, id);
  await pg.evaluate(([x, z, s]) => __w.teleport(x, z + s + 1.0, Math.PI), [it.x, it.z, it.s]); const ok = await waitFor(pg, (id) => __w.near === id, id, 3000); await pg.keyboard.press('KeyE'); const t0 = await pg.evaluate(() => __w.ticks); await waitFor(pg, (t) => __w.ticks >= t, t0 + 3, 4000); return ok; }
async function battle(pg, rights) { for (let k = 0; k < 60; k++) { const v = await pg.evaluate(() => __w.lx && __w.lx.view); if (v !== 'boss') break; await answer(pg, rights(k)); await click(pg, '[data-lx=qnext]'); await sleep(40); } }

(async () => {
  const server = await serve(); const URL = `http://127.0.0.1:${server.address().port}/index.html`;
  const b = await chromium.launch({ args: ARGS });
  {
    const ctx = await b.newContext({ viewport: { width: 960, height: 600 } }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(URL + '#wtest-fresh'); await ready(pg);
    const pods = await pg.evaluate(() => Object.keys(__w.BOSS3D).map(Number));
    check('D2: a boss stands in every orbit zone (Orbit 1 in the Solar Walk)', pods.join() === '1,2,3,4,5,6,7,8', pods);
    await go(pg, 'solar'); await useAt(pg, 'boss-1'); await waitFor(pg, () => __w.lx && __w.lx.view === 'bossintro', undefined, 3000);
    const lock = await lxText(pg); const lockBtn = await pg.evaluate(() => document.querySelector('#lxBox [data-lx=bossgo]').disabled);
    check('D2: the Orbit 1 boss is closed at first and says what to do (finish more of the orbit)', lockBtn && /Finish \d+ more of this orbit/.test(lock) && /Baron Von Smog/.test(lock), lock.slice(0, 200));
    await pg.keyboard.press('Escape');
    const star0 = await pg.evaluate(() => __w.startExam('star'));
    check('D2: the Star Egg stays closed until the Orbit 1 boss is beaten', star0 === false && (await pg.evaluate(() => /Orbit 1 boss/.test(document.querySelector('#toast').innerText))));
    // explore: turn five Solar Walk models (each counts as tried) -> 5 of 7 = 60%+
    for (const m of ['sun', 'rocky', 'giants', 'spin', 'moon']) await useAt(pg, 'solar-' + m);
    const pr = await pg.evaluate(() => ({ p: __w.orbitProgress(1), open: __w.bossOpen(1) }));
    check('D2: exploring five Solar Walk models (5 of 7 lessons) opens the Orbit 1 boss', pr.open && pr.p.done === 5 && pr.p.need === 5, pr);
    // lose first: nothing lost
    const s0 = await pg.evaluate(() => ({ dust: __w.SAVE.dust, pets: __w.SAVE.pets.length, free: JSON.stringify(__w.SAVE.free) }));
    await useAt(pg, 'boss-1'); await waitFor(pg, () => __w.lx && __w.lx.view === 'bossintro', undefined, 3000); await click(pg, '[data-lx=bossgo]');
    const b0 = await pg.evaluate(() => __w.lx.q.ids.every((id) => id.startsWith('1-')));
    await battle(pg, () => false); const lost = await lxText(pg); const s1 = await pg.evaluate(() => ({ dust: __w.SAVE.dust, pets: __w.SAVE.pets.length, free: JSON.stringify(__w.SAVE.free), beaten: __w.SAVE.beaten }));
    check('D2: a lost battle (4 misses) shows the boss\'s original "lose" line and costs nothing', b0 && /Not this time/.test(lost) && /Train up|come back stronger/i.test(lost) && s1.dust === s0.dust && s1.pets === s0.pets && s1.free === s0.free && !s1.beaten.length, { s0, s1, lost: lost.slice(0, 160) });
    // win: 8 hits
    await click(pg, '[data-lx=bossgo]'); await battle(pg, () => true); const won = await lxText(pg);
    const s2 = await pg.evaluate(() => ({ dust: __w.SAVE.dust, free: __w.SAVE.free, beaten: __w.SAVE.beaten, star: __w.orbitOpen(2), lum: __w.SAVE.lum }));
    check('D2: 8 right answers beat Baron Von Smog: original win line, +300 ✦, a free Star Egg, Orbit 2 open', /Victory/.test(won) && /The Moon sparkles again/.test(won) && s2.dust === s0.dust + 300 && s2.free.star === 1 && s2.beaten.join() === '1' && s2.star, s2);
    await pg.screenshot({ path: path.join(SHOTS, 'v6-boss-victory.png') });
    await click(pg, '[data-lx=close]'); await click(pg, '[data-lx=bossgo]');
    // a lesson clear unlocks its scientist card (o1-sun -> Carl Sagan in the original)
    await pg.evaluate(() => __w.lxOpen('o1-sun', 'home')); await click(pg, '[data-lx=check]'); for (let i = 0; i < 3; i++) { await answer(pg, true); await click(pg, '[data-lx=qnext]'); await sleep(40); }
    const lc = await pg.evaluate(() => ({ lum: __w.SAVE.lum, t: document.querySelector('#lxBox').innerText }));
    check('D2: clearing "The Sun Runs the Show" unlocks its original scientist card (Carl Sagan)', lc.lum.includes('sagan') && /VIEW YOUR NEW CARD[\s\S]*Carl Sagan/.test(lc.t), lc.lum);
    await pg.evaluate(() => __w.lxOpen('o1-sun', 'book')); await click(pg, '[data-lx=cards]'); const cards = await lxText(pg);
    check('D2: the scientist cards list shows Carl Sagan and tells how to find the others', /1 of 22 collected/.test(cards) && /Carl Sagan/.test(cards) && /Orbit 4 boss/.test(cards) && /Orbit \d lesson/.test(cards), cards.slice(0, 200));
    await pg.goto('about:blank'); await pg.goto(URL + '#wtest'); await ready(pg);
    const rl = await pg.evaluate(() => ({ beaten: __w.SAVE.beaten, lum: __w.SAVE.lum, star: __w.orbitOpen(2), free: __w.SAVE.free }));
    check('D2: progress survives a reload (boss beaten, card, Orbit 2 open, free Star Egg)', rl.beaten.join() === '1' && rl.lum.includes('sagan') && rl.star && rl.free.star === 1, rl);
    check('desktop: no page errors', errs.length === 0, errs);
    await ctx.close();
  }
  // a returning player with Orbits 1-7 beaten (a save seeded before the page opens) finishes the game
  {
    const ctx = await b.newContext({ viewport: { width: 960, height: 600 } });
    await ctx.addInitScript(() => { if (location.hostname === '127.0.0.1' && window.name !== 'seeded') { window.name = 'seeded'; const bench = {};
      localStorage.setItem('sqcw1.proto', JSON.stringify({ dust: 50, beaten: [1, 2, 3, 4, 5, 6, 7], lum: [], free: {}, bench })); } });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(URL + '#wtest'); await ready(pg);
    // solve five Research Station benches (60% of 7) through their own dials
    await go(pg, 'research'); await pg.evaluate(() => { for (const id of ['o8-balance', 'o8-remnants', 'o8-messengers', 'o8-blackholes', 'o8-exoplanets']) for (let k = 0; k < 6; k++) __w.benchSolve(id); });
    const open8 = await pg.evaluate(() => __w.bossOpen(8));
    await useAt(pg, 'boss-8'); await waitFor(pg, () => __w.lx && __w.lx.view === 'bossintro', undefined, 3000); await click(pg, '[data-lx=bossgo]');
    await battle(pg, (k) => k % 6 !== 5); const fin = await lxText(pg);
    const s = await pg.evaluate(() => ({ beaten: __w.SAVE.beaten, fox: __w.SAVE.pets.some((p) => p.id === 'cuddlefox'), phd: __w.SAVE.free.phd, lum: __w.SAVE.lum, grad: __w.SAVE.grad }));
    check('D2: with 5 Research benches solved, the Gloom Mega-Mech battle opens; winning with a few misses pays the Cuddle Fox, 2 PhD Eggs and the Orbit 8 card (Frank Kameny)', open8 && /Victory/.test(fin) && s.beaten.length === 8 && s.fox && s.phd === 2 && s.lum.includes('kameny'), s);
    check('D2: beating all eight bosses awards the diploma', !!s.grad && /See your diploma/.test(fin));
    await click(pg, '[data-lx=diploma]'); const dip = await lxText(pg); await pg.screenshot({ path: path.join(SHOTS, 'v6-diploma.png') });
    check('D2: the diploma lists lessons, benches, creatures and scientist cards (no player name)', /Diploma/.test(dip) && /of 55 lessons cleared/.test(dip) && /of 46 experiment benches solved/.test(dip) && /of 99 creatures found/.test(dip), dip.slice(0, 300));
    check('returning player: no page errors', errs.length === 0, errs);
    await ctx.close();
  }
  await b.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed (Chromium emulation; not Safari or a real phone)`);
  process.exit(fail ? 1 : 0);
})();
