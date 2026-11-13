// WORLDv7 E1: missions with the original spaced repetition and Hydrogen, streak bonuses, banking on leave, boss Hydrogen
// and the rematch bonus, the Fusion Core (all 7 original recipes, no loss on a failed fusion), the Nova Lab (Nova and Mega
// Nova), pet needs and ages, save cleaning, and iPhone touch. Chromium emulation only.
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
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined && !ok ? ' ' + JSON.stringify(extra).slice(0, 900) : '')); ok ? pass++ : fail++; };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
async function waitFor(pg, fn, arg, ms = 10000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sleep(120); } return false; }
// E4: orbit zones are built on first visit; this suite checks zone contents, so it builds them all (test-only hook)
const ready = async (pg) => { const ok = await waitFor(pg, () => window.__w && __w.ticks > 3, undefined, 20000); if (ok) await pg.evaluate(() => __w.buildAllZones()); return ok; };
const settle = async (pg, n = 3) => { const t0 = await pg.evaluate(() => __w.ticks); await waitFor(pg, (t) => __w.ticks >= t, t0 + n, 5000); };
const go = async (pg, w) => { await pg.evaluate((w) => __w.go(w), w); return waitFor(pg, (w) => __w.world === w && !__w.busy, w, 8000); };
const lxText = (pg) => pg.evaluate(() => document.querySelector('#lx').classList.contains('on') ? document.querySelector('#lxBox').innerText : '');
const click = (pg, sel) => pg.evaluate((s) => { const b = document.querySelector('#lxBox ' + s); if (b && !b.disabled) { b.click(); return true; } return false; }, sel);
async function answer(pg, right, tap) { const st = await pg.evaluate(() => __w.lx.q); const id = st.ids[st.i], q = QB[id]; const want = right ? q.a : q.w[0]; await sleep(430);
  const idx = await pg.evaluate((t) => [...document.querySelectorAll('#lxBox .ans')].findIndex((b) => b.querySelector('span:last-child').textContent === t), want);
  if (tap) await pg.tap(`#lxBox .ans[data-i="${idx}"]`); else await pg.evaluate((i) => document.querySelector(`#lxBox .ans[data-i="${i}"]`).click(), idx); return id; }
const next = (pg, tap) => tap ? pg.tap('#lxBox [data-lx=qnext]') : click(pg, '[data-lx=qnext]');
async function useAt(pg, id, dz = 1.0) { const it = await pg.evaluate((id) => { const i = __w.WORLDS[__w.world].items.find((x) => x.id === id); return { x: i.x, z: i.z, s: i.size || 0 }; }, id);
  await pg.evaluate(([x, z, s, dz]) => __w.teleport(x, z + s + dz, Math.PI), [it.x, it.z, it.s, dz]); const ok = await waitFor(pg, (id) => __w.near === id, id, 3000); await pg.keyboard.press('KeyE'); await settle(pg, 3); return ok; }
const seed = (ctx, save) => ctx.addInitScript((sv) => { if (location.hostname === '127.0.0.1' && window.name !== 'seeded') { window.name = 'seeded'; localStorage.setItem('sqcw1.proto', JSON.stringify(sv)); } }, save);

(async () => {
  const server = await serve(); const URL = `http://127.0.0.1:${server.address().port}/index.html`;
  const b = await chromium.launch({ args: ARGS });
  { // missions on a fresh save (Orbit 1 is open from the start)
    const ctx = await b.newContext({ viewport: { width: 960, height: 600 } }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(URL + '#wtest-fresh'); await ready(pg);
    const terms = await pg.evaluate(() => Object.entries(__w.WORLDS).flatMap(([n, W]) => W.items.filter((i) => /^mission-/.test(i.id)).map((i) => i.id)).sort());
    check('E1: a Mission Control terminal stands in all eight orbit zones', terms.join() === 'mission-1,mission-2,mission-3,mission-4,mission-5,mission-6,mission-7,mission-8', terms);
    await go(pg, 'solar'); const at = await useAt(pg, 'mission-1'); await waitFor(pg, () => __w.lx && __w.lx.view === 'missionintro');
    const intro = await lxText(pg); check('E1: walking up to Mission Control opens the Orbit 1 mission (learned 0/37, Hydrogen explained)', at && /Learned 0\/37/.test(intro) && /Hydrogen/.test(intro), intro.slice(0, 200));
    await click(pg, '[data-lx=missiongo]'); const ids = await pg.evaluate(() => __w.lx.q.ids);
    check('E1: a mission is 10 different original Orbit 1 questions', ids.length === 10 && new Set(ids).size === 10 && ids.every((id) => id.startsWith('1-') && QB[id]), ids);
    const plan = [true, true, true, false, true, true, true, true, true, true]; const got = [];
    for (let i = 0; i < 10; i++) { got.push(await answer(pg, plan[i])); if (i === 2) { const t = await lxText(pg); check('E1: three in a row is a Hot streak: +1 bonus Hydrogen (original tiers)', /Hot streak! 3 in a row: \+1 bonus Hydrogen/.test(t), t.slice(0, 300)); }
      if (i === 3) { const t = await lxText(pg); const lid = FIX.lessons.find((l) => l.qs.includes(got[3])); check('E1: after a miss, the feedback points to the lesson and the place in the world to practise it', t.includes(`This is from "${lid.title}"`) && /practise it at/.test(t), t.slice(-300)); }
      await next(pg); await sleep(40); }
    const r = await pg.evaluate(() => ({ view: __w.lx.view, H: __w.SAVE.el.H, q: __w.SAVE.q, stats: __w.SAVE.stats, t: document.querySelector('#lxBox').innerText }));
    // 9 right = 9 H; streak bonuses: 3 in a row (+1) for answers 1-3, then 6 in a row after the miss: +1 at 3, +2 at 5 -> 4 bonus
    check('E1: 9 of 10 right pays 9 + 4 bonus = 13 Hydrogen, banked once', r.view === 'missiondone' && r.H === 13 && /9 of 10 right/.test(r.t) && /\+13 Hydrogen/.test(r.t), { H: r.H, view: r.view });
    check('E1: question boxes move as in the original (right: box 1; the missed one: box 0 with one wrong)', got.every((id, i) => plan[i] ? r.q[id].b === 1 && r.q[id].r === 1 : r.q[id].b === 0 && r.q[id].w === 1) && r.stats.rounds === 1 && r.stats.answered === 10, { q: got.map((id) => r.q[id]) });
    await pg.screenshot({ path: path.join(SHOTS, 'v7-mission-results.png') });
    // spaced repetition: questions in a high box come up far less often than new or missed ones
    const sr = await pg.evaluate(() => { const pool = __w.CUR.bank.filter((q) => q.id.startsWith('1-')); for (const q of pool) __w.SAVE.q[q.id] = { b: 5, r: 5, w: 0 }; __w.SAVE.q['1-0'] = { b: 0, r: 0, w: 1 };
      let hits = 0; for (let i = 0; i < 400; i++) if (__w.pickQs(1, 10).some((q) => q.id === '1-0')) hits++; for (const q of pool) delete __w.SAVE.q[q.id]; return hits; });
    check('E1: spaced repetition: a missed question (box 0) shows up in most missions when the rest are mastered (box 5)', sr > 300, sr);
    // leaving part-way keeps the Hydrogen earned (original bankRound)
    await click(pg, '[data-lx=missiongo]'); await answer(pg, true); await next(pg); await answer(pg, true); await pg.keyboard.press('Escape'); await sleep(150);
    const bk = await pg.evaluate(() => ({ H: __w.SAVE.el.H, toast: document.querySelector('#toast').innerText }));
    check('E1: closing a mission part-way keeps the 2 Hydrogen already earned', bk.H === 15 && /\+2 Hydrogen from this round was saved/.test(bk.toast), bk);
    const lock = await pg.evaluate(() => { __w.lxOpen('o2-shine', 'home'); return __w.startMission(2); }); await pg.keyboard.press('Escape');
    check('E1: Orbit 2 missions stay closed until the Orbit 1 boss is beaten (original rule)', lock === false);
    // the journal: missions and elements tabs
    await pg.keyboard.press('KeyL'); await waitFor(pg, () => __w.lx && __w.lx.view === 'atlas'); await click(pg, '[data-tab=missions]'); const mj = await lxText(pg);
    check('E1: the journal has Lessons / Missions / Elements tabs; Missions shows each orbit\'s learned questions and Hydrogen', /Lessons/.test(mj) && /Elements/.test(mj) && /15 Hydrogen/.test(mj) && /Orbit 1\s+\d+\/37 learned/.test(mj), mj.slice(0, 300));
    await pg.keyboard.press('Escape'); check('missions: no page errors', errs.length === 0, errs); await ctx.close();
  }
  { // boss Hydrogen and the rematch bonus; Fusion Core; needs and ages; Nova Lab (a returning player's save)
    const ctx = await b.newContext({ viewport: { width: 960, height: 600 } });
    const now = Date.now(); const pets = []; let u = 1; for (let i = 0; i < 4; i++) pets.push({ u: u++, id: 'moon', sh: 0, at: now, age: 5, xp: 20, nova: 0, needs: [] });
    for (let i = 0; i < 4; i++) pets.push({ u: u++, id: 'mars', sh: 0, at: now, age: 5, xp: 20, nova: 1, needs: [] }); pets.push({ u: u++, id: 'earth', sh: 0, at: now, age: 0, xp: 1, nova: 0, needs: ['hungry', 'curious'] });
    await seed(ctx, { dust: 0, beaten: [], free: {}, pets, nu: u, active: u - 1, cr: { moon: { n: 4, s: 0 }, mars: { n: 4, s: 0 }, earth: { n: 1, s: 0 } }, el: { H: 4, He: 4, C: 1, O: 2, Si: 2, Fe: 4, NS: 2 },
      learn: { 'o1-sun': { act: 1 }, 'o1-rocky': { act: 1 }, 'o1-giants': { act: 1 }, 'o1-spin': { act: 1 }, 'o1-moon': { act: 1 } } });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(URL + '#wtest'); await ready(pg);
    const chip = await pg.evaluate(() => ({ shown: getComputedStyle(document.querySelector('#needChip')).display !== 'none', t: document.querySelector('#needChip').innerText }));
    check('E1: the active pet\'s need shows as a chip under the place name', chip.shown && /Hungry for starlight/.test(chip.t), chip);
    // needs: the Sun in the Solar Walk
    await go(pg, 'solar'); await pg.evaluate(() => __w.teleport(0, 8.5, Math.PI)); await waitFor(pg, () => !__w.SAVE.pets.find((p) => p.id === 'earth').needs.includes('hungry'), undefined, 5000);
    const nd = await pg.evaluate(() => ({ p: __w.SAVE.pets.find((p) => p.id === 'earth'), dust: __w.SAVE.dust, toast: document.querySelector('#toast').innerText }));
    check('E1: walking the pet to the Sun meets "Hungry for starlight": +25 ✦, growth 2 → Junior (original thresholds)', nd.dust === 25 && nd.p.xp === 2 && nd.p.age === 1 && /Junior/.test(nd.toast), nd);
    // boss 1: win once (Hydrogen + first-win rewards), then a rematch (+150)
    await pg.evaluate(() => __w.teleport(0, -13.2, Math.PI)); await waitFor(pg, () => __w.near === 'boss-1'); await pg.keyboard.press('KeyE'); await waitFor(pg, () => __w.lx && __w.lx.view === 'bossintro');
    const H0 = await pg.evaluate(() => __w.SAVE.el.H);
    for (const round of [0, 1]) { await click(pg, '[data-lx=bossgo]'); for (let k = 0; k < 20; k++) { if ((await pg.evaluate(() => __w.lx.view)) !== 'boss') break; await answer(pg, true); await next(pg); await sleep(30); } if (!round) await click(pg, '[data-lx=close]'), await pg.evaluate(() => { __w.lxOpen('o1-sun', 'home'); __w.lx; }), await pg.evaluate(() => { const L = window.__w; }); if (!round) { await pg.keyboard.press('Escape'); await pg.evaluate(() => __w.teleport(0, -13.2, Math.PI)); await waitFor(pg, () => __w.near === 'boss-1'); await pg.keyboard.press('KeyE'); await waitFor(pg, () => __w.lx && __w.lx.view === 'bossintro'); } }
    const bs = await pg.evaluate(() => ({ H: __w.SAVE.el.H, dust: __w.SAVE.dust, beaten: __w.SAVE.beaten, t: document.querySelector('#lxBox').innerText, curious: __w.SAVE.pets.find((p) => p.id === 'earth').needs }));
    // each win: 8 right in a row = 8 H + 1 + 2 + 3 streak bonus = 14 H; two wins = 28; rematch +150 (+300 first win)
    check('E1: boss battles earn Hydrogen like missions (8 hits in a row = 14 H each) and a rematch win pays +150 ✦ (original)', bs.H - H0 === 28 && bs.dust === 25 + 300 + 25 + 150 && bs.beaten.join() === '1' && /rematch bonus/.test(bs.t), bs);
    check('E1: a right answer met the pet\'s "Curious about space" need', !bs.curious.includes('curious'));
    await pg.keyboard.press('Escape');
    // Fusion Core: a failed fusion loses nothing; all seven recipes
    await go(pg, 'stars'); const el0 = await pg.evaluate(() => JSON.stringify(__w.SAVE.el));
    await useAt(pg, 'fusion-load'); await useAt(pg, 'fusion-load'); await useAt(pg, 'fusion-load'); const in3 = await pg.evaluate(() => JSON.stringify(__w.FC.chamber)); await useAt(pg, 'fusion-fuse');
    const fz = await pg.evaluate(() => ({ el: JSON.stringify(__w.SAVE.el), ch: JSON.stringify(__w.FC.chamber), toast: document.querySelector('#toast').innerText }));
    check('E1: three Hydrogen do not fuse: nothing is lost, everything goes back, and a hint follows', in3 === '{"H":3}' && fz.el === el0 && fz.ch === '{}' && /Nothing fused/.test(fz.toast) && /different number/.test(fz.toast), fz);
    for (let i = 0; i < 4; i++) await useAt(pg, 'fusion-load'); await useAt(pg, 'fusion-fuse'); await waitFor(pg, () => __w.lx && __w.lx.view === 'fused');
    const f1 = await pg.evaluate(() => ({ el: __w.SAVE.el, seen: __w.SAVE.elSeen, rec: __w.SAVE.recipes, t: document.querySelector('#lxBox').innerText }));
    check('E1: four Hydrogen fuse into Helium: the original recipe text, a new element, the recipe recorded', f1.el.H === JSON.parse(el0).H - 4 && f1.el.He === JSON.parse(el0).He + 1 && f1.seen.He === 1 && f1.rec.join() === '0' && /Hydrogen fusion/.test(f1.t) && /Recipe discovered/.test(f1.t) && /600 million tons/.test(f1.t), f1);
    await pg.screenshot({ path: path.join(SHOTS, 'v7-fusion-helium.png') }); await pg.keyboard.press('Escape');
    const chain = await pg.evaluate(() => { const out = []; const F = __w.FC, ELS = __w.LEG.elements.map((e) => e.k);
      const recipe = (from) => { for (const [k, n] of Object.entries(from)) { F.sel = ELS.indexOf(k); for (let i = 0; i < n; i++) __w.fcLoad(); } const ok = __w.fcFuse(); __w.lxClose(); return ok; };
      for (const r of __w.LEG.recipes.slice(1)) out.push(r.to + ':' + recipe(r.from)); return { out, el: __w.SAVE.el, rec: __w.SAVE.recipes.slice().sort() }; });
    check('E1: the other six original recipes work through the same Load and FUSE controls, ending in Kilonova Gold', chain.out.every((x) => x.endsWith('true')) && chain.el.Au === 1 && chain.rec.join() === '0,1,2,3,4,5,6', chain);
    // Nova Lab: 4 Full Grown Moon Mochi -> Nova; 4 Full Grown Nova Mars Puff -> Mega Nova
    const at = await useAt(pg, 'nova-lab', 1.0); await waitFor(pg, () => __w.lx && __w.lx.view === 'nova'); const nv = await lxText(pg);
    await click(pg, '[data-k="moon|0"]'); await settle(pg); const n1 = await pg.evaluate(() => ({ moon: __w.SAVE.pets.filter((p) => p.id === 'moon'), active: __w.SAVE.active, t: document.querySelector('#lxBox').innerText }));
    await click(pg, '[data-k="mars|1"]'); const n2 = await pg.evaluate(() => __w.SAVE.pets.filter((p) => p.id === 'mars'));
    check('E1: walking up to the Nova Lab lists 4/4 groups; combining 4 Full Grown Moon Mochi makes one Newborn "Nova Moon Mochi"', at && /4\/4 Full Grown/.test(nv) && n1.moon.length === 1 && n1.moon[0].nova === 1 && n1.moon[0].age === 0 && /Nova Moon Mochi is born/.test(n1.t), { nv: nv.slice(0, 200), n1 });
    check('E1: four Full Grown Novas of one kind make a Mega Nova (original rule)', n2.length === 1 && n2[0].nova === 2, n2);
    await pg.screenshot({ path: path.join(SHOTS, 'v7-nova-lab.png') }); await pg.keyboard.press('Escape');
    // everything survives a reload
    await pg.goto('about:blank'); await pg.goto(URL + '#wtest'); await ready(pg);
    const rl = await pg.evaluate(() => ({ el: __w.SAVE.el, rec: __w.SAVE.recipes.length, novas: __w.SAVE.pets.filter((p) => p.nova).map((p) => p.nova).sort(), earth: __w.SAVE.pets.find((p) => p.id === 'earth') }));
    check('E1: elements, recipes, Novas and pet growth come back after a reload', rl.el.Au === 1 && rl.rec === 7 && rl.novas.join() === '1,2' && rl.earth.age === 1 && rl.earth.xp >= 3, rl);
    check('returning player: no page errors', errs.length === 0, errs); await ctx.close();
  }
  { // save cleaning
    const ctx = await b.newContext({ viewport: { width: 800, height: 500 } });
    await seed(ctx, { dust: 5, q: { '1-0': { b: 9 }, 'zz': { b: 1 }, '1-1': { b: 3, r: 'x' } }, el: { H: -3, Xx: 5, He: 2.5, C: 2 }, recipes: [0, 99, 'a'], pets: [{ u: 1, id: 'moon', age: 9, xp: -1, nova: 3, needs: ['hungry', 'flying'] }], stats: { rounds: -1, fusions: 2 } });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto(URL + '#wtest'); await ready(pg);
    const c = await pg.evaluate(() => ({ q: __w.SAVE.q, el: __w.SAVE.el, rec: __w.SAVE.recipes, p: __w.SAVE.pets[0], st: __w.SAVE.stats }));
    check('E1: impossible boxes, unknown elements, bad recipe numbers, pet ages and needs are cleaned on load', !('1-0' in c.q) && !('zz' in c.q) && c.q['1-1'].b === 3 && c.q['1-1'].r === 0 && c.el.C === 2 && !('Xx' in c.el) && !('He' in c.el) && c.el.H === 0 && c.rec.join() === '0' && c.p.age === 0 && c.p.xp === 0 && c.p.nova === 0 && c.p.needs.join() === 'hungry' && !('rounds' in c.st) && c.st.fusions === 2, c);
    check('cleaning: no page errors', errs.length === 0, errs); await ctx.close();
  }
  { // iPhone: a mission by tap, the Fusion Core by tap, the need chip in the top bar
    const ctx = await b.newContext({ ...devices['iPhone 13'] });
    await seed(ctx, { dust: 0, el: { H: 4 }, pets: [{ u: 1, id: 'moon', age: 0, xp: 0, nova: 0, needs: ['sleepy'] }], nu: 2, active: 1, cr: { moon: { n: 1, s: 0 } }, beaten: [1] });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto(URL + '#wtest'); await ready(pg);
    const hud = await pg.evaluate(() => { const rs = [...document.querySelectorAll('.hud .chip')].filter((e) => e.offsetParent && getComputedStyle(e).display !== 'none').map((e) => { const r = e.getBoundingClientRect(); return { id: e.id, l: r.left, r: r.right, t: r.top, b: r.bottom }; }); const ov = []; for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], c = rs[j]; if (a.l < c.r - 1 && c.l < a.r - 1 && a.t < c.b - 1 && c.t < a.b - 1) ov.push(a.id + '/' + c.id); } return { ov, n: rs.length, ids: rs.map((r) => r.id) }; });
    check('iPhone: the need chip joins the top bar without overlapping anything', !hud.ov.length && hud.ids.includes('needChip') && hud.ids.includes('bMenu'), hud);   // (the phone bar is now 🐾 📘 ☰, so the old count of 9 chips no longer applies)
    await go(pg, 'stars'); const t = await pg.evaluate(() => { const i = __w.WORLDS.stars.items.find((x) => x.id === 'mission-2'); return { x: i.x, z: i.z }; });
    await pg.evaluate(([x, z]) => __w.teleport(x, z + 1.8, Math.PI), [t.x, t.z]); await waitFor(pg, () => __w.near === 'mission-2'); await pg.tap('#bUse'); await waitFor(pg, () => __w.lx && __w.lx.view === 'missionintro');
    await pg.tap('#lxBox [data-lx=missiongo]'); for (let i = 0; i < 10; i++) { await answer(pg, true, true); await next(pg, true); await sleep(60); }
    const m = await pg.evaluate(() => ({ view: __w.lx.view, H: __w.SAVE.el.H, inside: (() => { const r = document.querySelector('#lxBox').getBoundingClientRect(); return r.right <= innerWidth && r.bottom <= innerHeight; })() }));
    await pg.screenshot({ path: path.join(SHOTS, 'v7-iphone-mission.png') });
    // 10 in a row: 10 + 1 (3) + 2 (5) + 3 (8) = 16
    check('iPhone: an Orbit 2 mission by tap (open after the Orbit 1 boss): 10 right = 16 Hydrogen; the panel fits', m.view === 'missiondone' && m.H === 4 + 16 && m.inside, m);
    await pg.tap('#lxBox .x'); const f = await pg.evaluate(() => { const i = __w.WORLDS.stars.items.find((x) => x.id === 'fusion-load'); return { x: i.x, z: i.z }; });
    await pg.evaluate(([x, z]) => __w.teleport(x, z + 1.35, Math.PI), [f.x, f.z]); await waitFor(pg, () => __w.near === 'fusion-load'); for (let i = 0; i < 4; i++) { await pg.tap('#bUse'); await settle(pg, 3); }
    await pg.evaluate(([x, z]) => __w.teleport(x + 2.6, z + 1.35, Math.PI), [f.x, f.z]); await waitFor(pg, () => __w.near === 'fusion-fuse'); await pg.tap('#bUse'); const fused = await waitFor(pg, () => __w.lx && __w.lx.view === 'fused', undefined, 4000);
    await pg.screenshot({ path: path.join(SHOTS, 'v7-iphone-fusion.png') });
    check('iPhone: four taps on Load and one on FUSE make Helium', fused && (await pg.evaluate(() => __w.SAVE.el.He)) === 1);
    check('iPhone: no page errors', errs.length === 0, errs); await ctx.close();
  }
  await b.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed (Chromium emulation; not Safari or a real phone)`);
  process.exit(fail ? 1 : 0);
})();
