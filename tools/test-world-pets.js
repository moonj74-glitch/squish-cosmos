// WORLDv6 D1: the original eggs, Egg Exam, hatching, Pet Book and 3D pets in the world.
// Checks legacy.js against the original game (build-world-legacy.js --check), the free Solar Egg, the exam (5 original
// Orbit 1 questions), odds by score (statistically, through the game's own rollHatch), a hatch saved and reloaded,
// equipping a 3D follower, a part-way exam refunded, save cleaning, and the iPhone layout. Chromium emulation only.
const { chromium, devices } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), http = require('http'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../prototype/world'), SHOTS = path.join(ROOT, 'screenshots');
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'v7-content.json'), 'utf8')), QB = Object.fromEntries(FIX.bank.map((q) => [q.id, q]));
function serve() { return new Promise((res) => { const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, path.normalize(u === '/' ? '/index.html' : u));
  if (!f.startsWith(ROOT + path.sep)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  srv.listen(0, '127.0.0.1', () => res(srv)); }); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined && !ok ? ' ' + JSON.stringify(extra).slice(0, 900) : '')); ok ? pass++ : fail++; };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
async function waitFor(pg, fn, arg, ms = 10000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg)) return true; await sleep(120); } return false; }
const ready = (pg) => waitFor(pg, () => window.__w && __w.ticks > 3, undefined, 20000);
const lxText = (pg) => pg.evaluate(() => document.querySelector('#lx').classList.contains('on') ? document.querySelector('#lxBox').innerText : '');
async function answer(pg, right, tap) { const st = await pg.evaluate(() => __w.lx.q); const q = QB[st.ids[st.i]]; const want = right ? q.a : q.w[0]; await sleep(430);
  const idx = await pg.evaluate((t) => [...document.querySelectorAll('#lxBox .ans')].findIndex((b) => b.querySelector('span:last-child').textContent === t), want);
  if (tap) await pg.tap(`#lxBox .ans[data-i="${idx}"]`); else await pg.evaluate((i) => document.querySelector(`#lxBox .ans[data-i="${i}"]`).click(), idx); return q; }
const click = (pg, sel) => pg.evaluate((s) => { const b = document.querySelector('#lxBox ' + s); if (b) b.click(); return !!b; }, sel);

(async () => {
  let built = true; try { execFileSync(process.execPath, [path.join(__dirname, 'build-world-legacy.js'), '--check'], { stdio: 'pipe' }); } catch (e) { built = false; }
  check('D1: tools/build-world-legacy.js --check: legacy.js equals the original game\'s own run-time data', built);
  const server = await serve(); const URL = `http://127.0.0.1:${server.address().port}/index.html`;
  const b = await chromium.launch({ args: ARGS });
  {
    const ctx = await b.newContext({ viewport: { width: 960, height: 600 } }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(URL + '#wtest-fresh'); await ready(pg);
    const L = await pg.evaluate(() => ({ n: __w.LEG.creatures.length, eggs: Object.keys(__w.LEG.eggs), free: __w.SAVE.free, crew: __w.LEG.creatures.filter((c) => c.cat === 'crew').length, fox: !!__w.LEG.creatures.find((c) => c.id === 'cuddlefox') }));
    check('D1: 99 original creatures (crew left out for privacy), 8 eggs, the Cuddle Fox; a new player has a free Solar Egg', L.n === 99 && L.eggs.length === 8 && L.crew === 0 && L.fox && L.free.solar === 1, L);
    // the Solar Egg pedestal beside the Orbit 1 entrance on the main map, by walking (approached from the map's centre side)
    const eg = await pg.evaluate(() => { const i = __w.WORLDS.outdoor.items.find((x) => x.id === 'egg-solar'); return { x: i.x, z: i.z }; });
    await pg.evaluate(([x, z]) => { const d = Math.hypot(x, z), ux = x / d, uz = z / d; __w.teleport(x - ux * 1.3, z - uz * 1.3, Math.atan2(ux, uz)); }, [eg.x, eg.z]);
    const atEgg = await waitFor(pg, () => __w.near === 'egg-solar' && /free!/.test(document.querySelector('#prompt').innerText), undefined, 3000);
    await pg.keyboard.press('KeyE'); await waitFor(pg, () => __w.lx && __w.lx.view === 'egg', undefined, 3000); const ep = await lxText(pg);
    check('D1: walking up to the Solar Egg says it is free; USE shows the egg, its odds table and the exam button', atEgg && /Solar Egg/.test(ep) && /5 questions from Orbit 1/.test(ep) && /Take the Egg Exam \(free\)/.test(ep) && /Cosmic Mythic/.test(ep), ep.slice(0, 300));
    await pg.screenshot({ path: path.join(SHOTS, 'v6-egg-panel.png') });
    // the exam: 5 original Orbit 1 questions; 5/5
    await click(pg, '[data-lx=exam]'); await waitFor(pg, () => __w.lx && __w.lx.view === 'exam', undefined, 3000);
    const ex = await pg.evaluate(() => ({ ids: __w.lx.q.ids, pend: __w.SAVE.pendEgg, free: __w.SAVE.free.solar }));
    check('D1: the exam asks 5 different original Orbit 1 mission questions (by id); the free egg is used and marked pending', ex.ids.length === 5 && new Set(ex.ids).size === 5 && ex.ids.every((id) => id.startsWith('1-') && QB[id]) && ex.pend && ex.pend.egg === 'solar' && ex.free === 0, ex);
    for (let i = 0; i < 5; i++) { await answer(pg, true); await click(pg, '[data-lx=qnext]'); await sleep(60); }
    // the original three-phase reveal: two taps, a third that starts the charge, then the pet
    check('D1: the exam ends in the egg reveal (tap the egg), not straight away', await pg.evaluate(() => __w.lx.view === 'reveal' && /Tap the egg/.test(document.querySelector('#lxBox').innerText)));
    for (let i = 0; i < 3; i++) await click(pg, '[data-lx=eggtap]'); await waitFor(pg, () => __w.lx.view === 'hatch', undefined, 6000);
    const h = await pg.evaluate(() => ({ view: __w.lx.view, pets: __w.SAVE.pets, cr: __w.SAVE.cr, active: __w.SAVE.active, pend: __w.SAVE.pendEgg, fol: __w.petFollower && __w.petFollower.cid, t: document.querySelector('#lxBox').innerText }));
    const hid = h.pets[0] && h.pets[0].id, hc = await pg.evaluate((id) => __w.LEG.creatures.find((c) => c.id === id), hid);
    check('D1: 5/5 hatches a Solar Egg creature (or the cosmic Cuddle Fox), shown with its original art, rarity and fact; saved; it follows you', h.view === 'hatch' && h.pets.length === 1 && hc && (hc.egg === 'solar' || hc.egg === 'any') && h.cr[hid].n === 1 && !h.pend && h.active === h.pets[0].u && h.fol === hid && h.t.includes(hc.name) && h.t.includes(hc.fact), { h: Object.assign({}, h, { t: h.t.slice(0, 120) }), hc: hc && hc.id });
    await pg.screenshot({ path: path.join(SHOTS, 'v6-hatch.png') });
    // odds, through the game's own roll (many rolls, no save)
    const od = await pg.evaluate(() => { const n = 20000, cnt = (score) => { const c = {}; for (let i = 0; i < n; i++) { const t = __w.rollHatchProbe('solar', score); c[t] = (c[t] || 0) + 1; } return c; }; return { s0: cnt(0), s5: cnt(5), row0: __w.LEG.odds[0], row5: __w.LEG.odds[5], tiers: __w.LEG.tiers }; });
    const pct = (c, t) => 100 * (c[t] || 0) / 20000;
    check('D1: hatch rarity follows the original odds by score (20,000 rolls each at 0/5 and 5/5)', od.tiers.every((t, i) => Math.abs(pct(od.s0, t) - od.row0[i]) < 1.5 && Math.abs(pct(od.s5, t) - od.row5[i]) < 1.5), { s0: od.s0, s5: od.s5 });
    // Pet Book
    await click(pg, '[data-lx=book]'); const bk = await pg.evaluate(() => ({ owned: document.querySelectorAll('#lxBox .bk:not(.sil)').length, sil: document.querySelectorAll('#lxBox .bk.sil').length, t: document.querySelector('#lxBox').innerText }));
    check('D1: the Pet Book shows the 1 creature found with its art and 98 silhouettes ("???")', bk.owned === 1 && bk.sil === 98 && /1 of 99 creatures found/.test(bk.t), bk.owned + '/' + bk.sil);
    await pg.screenshot({ path: path.join(SHOTS, 'v6-pet-book.png') });
    await pg.keyboard.press('Escape');
    // a paid egg with too little stardust is refused, nothing taken
    const d0 = await pg.evaluate(() => __w.SAVE.dust); const no = await pg.evaluate(() => __w.startExam('phd'));
    check('D1: without enough stardust the PhD Egg (800 ✦) cannot start, and nothing is taken', no === false && (await pg.evaluate(() => __w.SAVE.dust)) === d0);
    // part-way exam: closing refunds; a reload during an exam refunds too
    await pg.evaluate(() => { __w.SAVE.dust += 300; }); await pg.evaluate(() => __w.startExam('solar')); await answer(pg, true); await pg.keyboard.press('Escape'); await sleep(200);
    const rf = await pg.evaluate(() => ({ dust: __w.SAVE.dust, pend: __w.SAVE.pendEgg, pets: __w.SAVE.pets.length }));
    check('D1: closing a paid Solar Egg exam part-way refunds the 100 ✦ (nothing lost)', rf.dust === d0 + 300 && !rf.pend && rf.pets === 1, rf);
    await pg.evaluate(() => __w.startExam('solar')); await sleep(200); const mid = await pg.evaluate(() => __w.SAVE.dust);
    await pg.goto('about:blank'); await pg.goto(URL + '#wtest'); await ready(pg); await sleep(300);
    const rl = await pg.evaluate(() => ({ dust: __w.SAVE.dust, pend: __w.SAVE.pendEgg, pets: __w.SAVE.pets, active: __w.SAVE.active, fol: __w.petFollower && __w.petFollower.cid, keys: Object.keys(localStorage) }));
    check('D1: a reload during an exam refunds the egg; the hatched pet and follower come back; only sqcw1.proto is used', mid === d0 + 200 && rl.dust === d0 + 300 && !rl.pend && rl.pets.length === 1 && rl.active === rl.pets[0].u && rl.fol === rl.pets[0].id && rl.keys.join() === 'sqcw1.proto', rl);
    // save cleaning
    await pg.evaluate(() => { const s = JSON.parse(localStorage.getItem('sqcw1.proto')); s.pets.push({ u: 99, id: 'notacreature' }, { u: 'x', id: 'moon' }); s.cr.fake = { n: 3 }; s.free = { solar: 1000, nope: 1 }; s.active = 12345; localStorage.setItem('sqcw1.proto', JSON.stringify(s)); });
    await pg.goto('about:blank'); await pg.goto(URL + '#wtest'); await ready(pg);
    const cl = await pg.evaluate(() => ({ pets: __w.SAVE.pets.length, fake: 'fake' in __w.SAVE.cr, free: __w.SAVE.free, active: __w.SAVE.active }));
    check('D1: unknown creatures, bad pet ids, impossible egg counts and a missing active pet are cleaned on load', cl.pets === 1 && !cl.fake && !('solar' in cl.free) && !('nope' in cl.free) && cl.active === null, cl);
    check('desktop: no page errors', errs.length === 0, errs);
    await ctx.close();
  }
  {
    const ctx = await b.newContext({ ...devices['iPhone 13'] }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(URL + '#wtest-fresh'); await ready(pg);
    await pg.tap('#bPets'); await waitFor(pg, () => __w.lx && __w.lx.view === 'book', undefined, 3000);
    const lay = await pg.evaluate(() => { const bx = document.querySelector('#lxBox').getBoundingClientRect(); return { inside: bx.left >= 0 && bx.right <= innerWidth && bx.bottom <= innerHeight, hs: document.querySelector('#lxBox').scrollWidth > document.querySelector('#lxBox').clientWidth + 1 }; });
    await pg.screenshot({ path: path.join(SHOTS, 'v6-iphone-pet-book.png') });
    check('iPhone: the 🐾 button opens the Pet Book, which fits the screen with no sideways scrolling', lay.inside && !lay.hs, lay);
    await pg.tap('#lxBox .x'); await pg.evaluate(() => __w.startExam('solar')); for (let i = 0; i < 5; i++) { await answer(pg, i < 3, true); await pg.tap('#lxBox [data-lx=qnext]'); await sleep(80); }
    for (let i = 0; i < 3; i++) { await pg.tap('#lxBox [data-lx=eggtap]', { force: true }); await sleep(60); } /* the egg wobbles without end after tap 2, so the 'stand still' wait is skipped; still a real touch */ await waitFor(pg, () => __w.lx.view === 'hatch', undefined, 6000);
    const r = await pg.evaluate(() => ({ view: __w.lx.view, pets: __w.SAVE.pets.length }));
    check('iPhone: the Egg Exam works by tap (3/5) and hatches a pet', r.view === 'hatch' && r.pets === 1, r);
    check('iPhone: no page errors', errs.length === 0, errs);
    await ctx.close();
  }
  await b.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed (Chromium emulation; not Safari or a real phone)`);
  process.exit(fail ? 1 : 0);
})();
