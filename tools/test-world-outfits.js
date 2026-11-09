// WORLDv7 E2: the original outfits at the Boutique (buy once, any pet can wear; head/face/neck slots; original prices and art),
// 3D outfits on the follower, and the original three-phase egg reveal (two taps, a charge of 0.9/1.8/2.6 s, skip guarded
// for 500 ms, a flash for big pulls). Chromium emulation only.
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
async function waitFor(pg, fn, arg, ms = 10000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sleep(100); } return false; }
const ready = (pg) => waitFor(pg, () => window.__w && __w.ticks > 3, undefined, 20000);
const click = (pg, sel) => pg.evaluate((s) => { const b = document.querySelector('#lxBox ' + s); if (b && !b.disabled) { b.click(); return true; } return false; }, sel);
const lxText = (pg) => pg.evaluate(() => document.querySelector('#lx').classList.contains('on') ? document.querySelector('#lxBox').innerText : '');
const seed = (ctx, save) => ctx.addInitScript((sv) => { if (location.hostname === '127.0.0.1' && window.name !== 'seeded') { window.name = 'seeded'; localStorage.setItem('sqcw1.proto', JSON.stringify(sv)); } }, save);
const accessories = (pg) => pg.evaluate(() => { const f = __w.petFollower; if (!f) return -1; let n = 0; f.o.g.children.forEach((c) => { if (c.isGroup) n += c.children.length; }); return n; });

(async () => {
  const server = await serve(); const URL = `http://127.0.0.1:${server.address().port}/index.html`;
  const b = await chromium.launch({ args: ARGS });
  {
    const ctx = await b.newContext({ viewport: { width: 960, height: 600 } });
    await seed(ctx, { dust: 1000, pets: [{ u: 1, id: 'moon', age: 0, xp: 0, nova: 0, needs: [] }, { u: 2, id: 'mars', age: 0, xp: 0, nova: 0, needs: [] }], nu: 3, active: 1, cr: { moon: { n: 1, s: 0 }, mars: { n: 1, s: 0 } } });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto(URL + '#wtest'); await ready(pg);
    const L = await pg.evaluate(() => ({ n: __w.LEG.fits.length, art: __w.LEG.fits.every((f) => /<svg/.test(f.svg)), clash: (() => { const W = __w.WORLDS.outdoor, it = W.items.find((i) => i.id === 'boutique'); return W.circles.filter((c) => Math.hypot(c.x - it.x, c.z - it.z) < c.r + 1.4 && Math.hypot(c.x - it.x, c.z - it.z) > .01).length; })() }));
    check('E2: the 12 original outfits, each with its original art; the Boutique stands clear of other objects', L.n === 12 && L.art && L.clash === 0, L);
    await pg.evaluate(() => __w.teleport(-7, 8.6, Math.PI)); const at = await waitFor(pg, () => __w.near === 'boutique', undefined, 3000); await pg.keyboard.press('KeyE'); await waitFor(pg, () => __w.lx && __w.lx.view === 'boutique');
    const t0 = await lxText(pg); check('E2: walking up to the Boutique opens it, dressing the follower (Moon Mochi), with prices', at && /Dressing: Moon Mochi/.test(t0) && /Shutter Shades/.test(t0) && /800 ✦/.test(t0), t0.slice(0, 200));
    await pg.screenshot({ path: path.join(SHOTS, 'v7-boutique.png') });
    const a0 = await accessories(pg); await click(pg, '[data-lx=fitbuy][data-f=shades]'); await sleep(200);
    const s1 = await pg.evaluate(() => ({ dust: __w.SAVE.dust, own: __w.SAVE.fits, fit: __w.SAVE.pets[0].fit })); const a1 = await accessories(pg);
    check('E2: buying Shutter Shades costs 200 ✦ (original price), puts them on, and the 3D follower now wears them', s1.dust === 800 && s1.own.shades === 1 && s1.fit.face === 'shades' && a0 === 0 && a1 >= 2, { s1, a0, a1 });
    await click(pg, '[data-lx=fitbuy][data-f=scarf]'); await click(pg, '[data-lx=fitoff][data-f=shades]'); const s2 = await pg.evaluate(() => ({ dust: __w.SAVE.dust, fit: __w.SAVE.pets[0].fit }));
    check('E2: a scarf (neck) can be worn with other slots; "Take off" removes only that outfit', s2.dust === 550 && s2.fit.neck === 'scarf' && !s2.fit.face, s2);
    await pg.evaluate(() => { __w.SAVE.active = 2; }); await click(pg, '[data-lx=fitwear][data-f=shades]'); const s3 = await pg.evaluate(() => ({ dust: __w.SAVE.dust, fit: __w.SAVE.pets[1].fit }));
    check('E2: another pet can wear an outfit already bought, for free (original rule)', s3.dust === 550 && s3.fit.face === 'shades', s3);
    const poor = await pg.evaluate(() => { __w.SAVE.dust = 100; __w.lxOpen('o1-sun', 'boutique'); return document.querySelector('#lxBox [data-lx=fitbuy][data-f=tiara]').disabled; });
    check('E2: with too little stardust the Star Tiara (800 ✦) cannot be bought', poor);
    await pg.keyboard.press('Escape'); await pg.goto('about:blank'); await pg.goto(URL + '#wtest'); await ready(pg);
    const rl = await pg.evaluate(() => ({ own: Object.keys(__w.SAVE.fits).sort(), p2: __w.SAVE.pets[1].fit, active: __w.SAVE.active })); const a3 = await accessories(pg);
    check('E2: outfits owned and worn come back after a reload, and the follower is dressed again', rl.own.join() === 'scarf,shades' && rl.p2.face === 'shades' && rl.active === 2 && a3 >= 2, { rl, a3 });
    // the reveal
    const cm = await pg.evaluate(() => [__w.chargeMs({ c: { rar: 'common', id: 'moon' } }), __w.chargeMs({ c: { rar: 'legendary', id: 'sun' } }), __w.chargeMs({ c: { rar: 'rare', id: 'x' }, shiny: true }), __w.chargeMs({ c: { rar: 'cosmic', id: 'cuddlefox' } })]);
    check('E2: charge times are the original 0.9 s, 1.8 s (legendary, shiny) and 2.6 s (Cuddle Fox)', cm.join() === '900,1800,1800,2600', cm);
    await pg.evaluate(() => { __w.SAVE.free.solar = 1; __w.startExam('solar'); }); for (let i = 0; i < 5; i++) { const st = await pg.evaluate(() => __w.lx.q); const q = QB[st.ids[st.i]]; await sleep(430); await pg.evaluate((t) => [...document.querySelectorAll('#lxBox .ans')].find((x) => x.querySelector('span:last-child').textContent === t).click(), q.a); await click(pg, '[data-lx=qnext]'); }
    const r0 = await lxText(pg); await click(pg, '[data-lx=eggtap]'); const r1 = await lxText(pg); await click(pg, '[data-lx=eggtap]');
    const tell = await pg.evaluate(() => ({ gc: document.querySelector('#lxBox .eggstage').style.getPropertyValue('--gc'), rar: __w.LEG.rar[__w.SAVE.pets[__w.SAVE.pets.length - 1].id === 'cuddlefox' ? 'cosmic' : __w.LEG.creatures.find((c) => c.id === __w.SAVE.pets[__w.SAVE.pets.length - 1].id).rar].col }));
    await click(pg, '[data-lx=eggtap]'); const ch = await pg.evaluate(() => ({ v: __w.lx.view, charge: !!document.querySelector('#lxBox .eggstage.charge') })); await click(pg, '[data-lx=eggskip]'); const early = await pg.evaluate(() => __w.lx.view);
    await pg.screenshot({ path: path.join(SHOTS, 'v7-egg-charge.png') });
    const done = await waitFor(pg, () => __w.lx.view === 'hatch', undefined, 4000);
    check('E2: the reveal: "Tap the egg!", "Something is moving...", the 2nd tap glows in the hidden pet\'s rarity colour, the 3rd starts the charge; a skip within 0.5 s is ignored; then the pet appears', /Tap the egg/.test(r0) && /Something is moving/.test(r1) && tell.gc === tell.rar && ch.v === 'reveal' && ch.charge && early === 'reveal' && done, { tell, ch, early });
    check('outfits/reveal: no page errors', errs.length === 0, errs); await ctx.close();
  }
  { // save cleaning, and the iPhone Boutique
    const ctx = await b.newContext({ ...devices['iPhone 13'] });
    await seed(ctx, { dust: 300, fits: { shades: 1, crown: 1 }, pets: [{ u: 1, id: 'moon', fit: { face: 'scarf', head: 'tiara', neck: 'scarf' } }], nu: 2, active: 1, cr: { moon: { n: 1, s: 0 } } });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto(URL + '#wtest'); await ready(pg);
    const c = await pg.evaluate(() => ({ own: Object.keys(__w.SAVE.fits), fit: __w.SAVE.pets[0].fit }));
    check('E2: unknown outfits and outfits in the wrong slot are dropped on load', c.own.join() === 'shades' && !c.fit.face && c.fit.head === 'tiara' && c.fit.neck === 'scarf', c);
    await pg.evaluate(() => __w.teleport(-7, 8.6, Math.PI)); await waitFor(pg, () => __w.near === 'boutique'); await pg.tap('#bUse'); await waitFor(pg, () => __w.lx && __w.lx.view === 'boutique');
    await pg.tap('#lxBox [data-lx=fitbuy][data-f=beanie]'); await sleep(200);
    const lay = await pg.evaluate(() => { const bx = document.querySelector('#lxBox').getBoundingClientRect(); return { inside: bx.right <= innerWidth && bx.bottom <= innerHeight, hs: document.querySelector('#lxBox').scrollWidth > document.querySelector('#lxBox').clientWidth + 1, dust: __w.SAVE.dust, head: __w.SAVE.pets[0].fit.head }; });
    await pg.screenshot({ path: path.join(SHOTS, 'v7-iphone-boutique.png') });
    check('iPhone: the Boutique by tap: buy a Beanie (200 ✦), worn at once; the panel fits with no sideways scroll', lay.inside && !lay.hs && lay.dust === 100 && lay.head === 'beanie', lay);
    check('iPhone: no page errors', errs.length === 0, errs); await ctx.close();
  }
  await b.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed (Chromium emulation; not Safari or a real phone)`);
  process.exit(fail ? 1 : 0);
})();
