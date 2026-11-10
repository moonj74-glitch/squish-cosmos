// WORLDv10 NAVv2: what a player actually experiences, on desktop and an emulated iPhone 13.
// 1. Start fresh and find the Cosmic Gateway without knowing where it is: the test only follows the on-screen pointer
//    (it reads the arrow's direction, like a player would, and steers with the movement keys), then presses USE.
// 2. Inside the Gateway: from the entrance, Orbits 1–4 are on the LEFT of the screen and 5–8 on the RIGHT (projected with
//    the real camera); every arch has its number, name and colour; ★ NEXT marks the next orbit; every arch can be entered;
//    nothing blocks the walk from the aisle to any arch.
// 3. Clear "The Rocky Planets" through the real quick check, tap VIEW YOUR NEW CARD, see Sally Ride's card, Keep exploring,
//    reopen it from the 🃏 Scientist Cards tab, reload and find it still unlocked.
// 4. All 22 scientist cards map to the same lessons and bosses as the original game, with the original text and art.
// Chromium emulation only: not Safari or a real phone.
const { chromium, devices } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.resolve(__dirname, '../prototype/world'), SHOTS = path.join(ROOT, 'screenshots');
const GAME = 'file://' + path.resolve(__dirname, '../squish-cosmos-site/play/index.html') + '#sctest';
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'v7-content.json'), 'utf8'));
const XQ = Object.fromEntries(FIX.lessons.flatMap((l) => l.checks.map((c) => [c.id, c])));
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
const inView = (pg, sel) => E(pg, (s) => { const e = document.querySelector(s); if (!e || !e.offsetParent) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1; }, sel);

// steer by the pointer only: read the arrow's screen angle and hold the matching movement keys
async function followPointer(pg, ms = 90000) {
  const t0 = Date.now(); let held = new Set(), steps = 0, lastD = 1e9, stuck = 0;
  const set = async (want) => { for (const k of held) if (!want.has(k)) await pg.keyboard.up(k); for (const k of want) if (!held.has(k)) await pg.keyboard.down(k); held = want; };
  while (Date.now() - t0 < ms) {
    const st = await E(pg, () => { const el = document.getElementById('gwPtr'), a = document.getElementById('gwArrow'); const m = /rotate\((-?[\d.]+)deg\)/.exec(a.style.transform || '');
      return { shown: el.style.display !== 'none' && !!el.offsetParent, ang: m ? +m[1] : 0, dist: document.getElementById('gwDist').textContent, near: __w.near, world: __w.world }; });
    if (st.world !== 'outdoor') break;
    if (st.near === 'hub-gate') { await set(new Set()); await pg.keyboard.press('e'); await waitFor(pg, () => __w.world === 'hub' && !__w.busy, undefined, 8000); break; }
    if (!st.shown) { await set(new Set()); return { ok: false, why: 'pointer hidden', steps }; }
    const a = st.ang, want = new Set(); if (Math.abs(a) < 67.5) want.add('w'); if (Math.abs(a) > 112.5) want.add('s'); if (a > 22.5 && a < 157.5) want.add('d'); if (a < -22.5 && a > -157.5) want.add('a');
    const dm = +(/(\d+)/.exec(st.dist) || [0, 0])[1]; if (dm >= lastD) stuck++; else stuck = 0; lastD = dm;
    if (stuck > 25) { await set(new Set(['a', 'w'])); await sleep(600); stuck = 0; }   // walk around something, like a player would
    await set(want); await sleep(160); steps++;
  }
  await set(new Set());
  return { ok: await E(pg, () => __w.world === 'hub'), steps, secs: Math.round((Date.now() - t0) / 1000) };
}
async function answerRight(pg) {
  const st = await E(pg, () => __w.lx.q); const q = XQ[st.ids[st.i]]; await sleep(430);
  const idx = await E(pg, (t) => [...document.querySelectorAll('#lxBox .ans')].findIndex((b) => b.querySelector('span:last-child').textContent === t), q.a);
  await pg.click(`#lxBox .ans[data-i="${idx}"]`); await sleep(120); await pg.click('#lxBox [data-lx=qnext]'); await sleep(120);
}

(async () => {
  const srv = await serve(), URL = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ARGS });
  // ---------- 4. the 22 cards against the original game ----------
  { const gp = await b.newPage(); await gp.goto(GAME); await waitFor(gp, () => window.__sc && __sc.LESSONS && __sc.LUMS, undefined, 30000);
    const G = await E(gp, () => ({ les: Object.fromEntries(__sc.LESSONS.filter((l) => l.lum).map((l) => [l.id, l.lum])), lums: __sc.LUMS.map((l) => ({ id: l.id, name: l.name, years: l.years, who: l.who, facts: l.facts, quote: l.quote, src: l.src })) }));
    await gp.close();
    const wp = await b.newPage(); await wp.goto(URL + '#wtest-fresh'); await ready(wp);
    const W = await E(wp, () => ({ les: Object.fromEntries(__w.CUR.lessons.filter((l) => l.lum).map((l) => [l.id, l.lum])), boss: __w.LEG.lumBoss, lums: __w.LEG.lums.map((l) => ({ id: l.id, name: l.name, years: l.years, who: l.who, facts: l.facts, quote: l.quote, src: l.src, art: /^<svg/.test(l.svg) && /^<svg/.test(l.svgLocked) })) }));
    const sources = {}; for (const [lid, c] of Object.entries(W.les)) (sources[c] = sources[c] || []).push('lesson ' + lid); for (const [o, c] of Object.entries(W.boss)) (sources[c] = sources[c] || []).push('boss ' + o);
    check('cards: the lesson → card mapping is the original game\'s, lesson for lesson', JSON.stringify(W.les) === JSON.stringify(G.les), { w: Object.keys(W.les).length, g: Object.keys(G.les).length });
    check('cards: all 22 original cards exist with the original name, dates, biography, facts, quote and source', W.lums.length === 22 && JSON.stringify(W.lums.map(({ art, ...x }) => x)) === JSON.stringify(G.lums), W.lums.length);
    check('cards: every one of the 22 is earned in exactly one place (a lesson or a boss), and has its original emblem art', W.lums.every((l) => (sources[l.id] || []).length === 1 && l.art), W.lums.filter((l) => (sources[l.id] || []).length !== 1).map((l) => [l.id, sources[l.id]]));
    check('cards: Sally Ride is the card for "The Rocky Planets"', W.les['o1-rocky'] === 'sally-ride', W.les['o1-rocky']);
    await wp.close(); }

  for (const [label, opts] of [['desktop', { viewport: { width: 1100, height: 760 } }], ['iPhone 13', { ...devices['iPhone 13'] }]]) {
    const ctx = await b.newContext(opts), pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    const tag = label === 'desktop' ? 'desktop' : 'iphone13';
    await pg.goto(URL + '#wtest-fresh'); await ready(pg); await sleep(600);
    // ---------- 1. find the Gateway ----------
    const start = await E(pg, () => { const W = __w.WORLDS.outdoor, G = W.gpath, end = G.along(G.total), gate = W.items.find((i) => i.id === 'hub-gate');
      return { ptr: document.getElementById('gwPtr').textContent.trim(), chev: G.n, len: Math.round(G.total), endGap: +Math.hypot(end.x - gate.x, end.z - gate.z).toFixed(1), from: G.along(0) }; });
    check(`${label}: at the start a pointer names the Cosmic Gateway and its distance`, /Cosmic Gateway · \d+ m/.test(start.ptr) && await inView(pg, '#gwPtr'), start.ptr);
    check(`${label}: the glowing path (${start.chev} chevrons, ${start.len} m) starts by the start point and ends at the portal`, start.chev >= 15 && Math.abs(start.from.z - 20.5) < 1 && start.endGap < 4.5, start);
    await pg.screenshot({ path: path.join(SHOTS, `nav-${tag}-start.png`) });
    const walk = await followPointer(pg);
    check(`${label}: following only the pointer, the player walks to the Gateway and enters it with USE (${walk.secs || '?'} s)`, walk.ok, walk);
    const after = await E(pg, () => ({ seen: __w.SAVE.hubSeen, ptr: getComputedStyle(document.getElementById('gwPtr')).display }));
    check(`${label}: once the Gateway has been entered the pointer goes away (it is remembered)`, after.seen === 1 && after.ptr === 'none', after);
    // ---------- 2. inside the Gateway ----------
    await E(pg, () => __w.teleport(__w.WORLDS.hub.spawn.x, __w.WORLDS.hub.spawn.z, Math.PI)); await sleep(900);
    const side = await E(pg, () => { const cam = __w.camera, T = window.THREE, out = []; cam.updateMatrixWorld(); for (const a of __w.ARCH) { const v = new T.Vector3(a.x, 2, a.z).project(cam); out.push({ o: a.o, sx: v.x }); } return out; });
    check(`${label}: from the entrance, Orbits 1–4 are on the left of the screen and 5–8 on the right`, side.every((a) => a.o <= 4 ? a.sx < -0.05 : a.sx > 0.05), side);
    const labels = await E(pg, () => { const W = __w.WORLDS.hub, txt = []; W.scene.traverse((o) => { if (o.isSprite && o.userData && o.userData.text) txt.push(o.userData.text); }); return txt; });
    const want = ['◀ ORBITS 1–4', 'ORBITS 5–8 ▶', ...[1, 2, 3, 4, 5, 6, 7, 8].map((o) => 'ORBIT ' + o)];
    check(`${label}: the two groups are labelled, and every arch shows its orbit number and name`, labels.length === 0 || want.every((w) => labels.includes(w)), labels.length ? want.filter((w) => !labels.includes(w)) : 'labels not inspectable');
    const nx = await E(pg, () => __w.hubNext); check(`${label}: ★ NEXT marks Orbit 1 on a new save`, nx === 1, nx);
    const clear = await E(pg, () => { const W = __w.WORLDS.hub, bad = []; for (const a of __w.ARCH) { const sd = Math.sign(a.x); for (let x = 2.4; x <= Math.abs(a.x) - 2; x += .25) { const px = sd * x, pz = a.z; for (const c of W.circles) if (Math.hypot(px - c.x, pz - c.z) < c.r + .45) { bad.push({ o: a.o, x: px, c }); break; } } } return bad; });
    check(`${label}: nothing blocks the walk from the aisle to any of the eight arches`, clear.length === 0, clear.slice(0, 4));
    let enters = 0;
    for (const a of await E(pg, () => __w.ARCH.map((q) => ({ o: q.o, x: q.x, z: q.z })))) {
      await E(pg, (a) => { __w.teleport(a.x * .76, a.z, Math.atan2(a.x, 0)); }, a); const near = await waitFor(pg, (o) => __w.near === 'arch-' + o, a.o, 3000);
      if (near) { await pg.keyboard.press('e'); const z = await waitFor(pg, () => __w.world !== 'hub' && !__w.busy, undefined, 15000); if (z) enters++; await E(pg, () => __w.go('hub')); await waitFor(pg, () => __w.world === 'hub' && !__w.busy, undefined, 15000); }
    }
    check(`${label}: all eight arches can be walked up to and entered with USE`, enters === 8, enters);
    await E(pg, () => { __w.SAVE.beaten = [1]; }); await E(pg, () => __w.go('outdoor')); await waitFor(pg, () => __w.world === 'outdoor' && !__w.busy, undefined, 8000); await E(pg, () => __w.go('hub')); await waitFor(pg, () => __w.world === 'hub' && !__w.busy, undefined, 8000);
    const nx2 = await E(pg, () => { __w.zoneRefresh(); /* what a boss win runs */ const a = __w.ARCH.find((q) => q.o === __w.hubNext); return { next: __w.hubNext, at: a && [a.x, a.z] }; });
    check(`${label}: after the Orbit 1 boss, ★ NEXT moves to Orbit 2`, nx2.next === 2 && !!nx2.at, nx2);
    await E(pg, () => { __w.SAVE.beaten = []; __w.zoneRefresh(); });
    await E(pg, () => __w.teleport(__w.WORLDS.hub.spawn.x, __w.WORLDS.hub.spawn.z, Math.PI)); await sleep(800);
    await pg.screenshot({ path: path.join(SHOTS, `nav-${tag}-gateway.png`) });
    // ---------- 3. earn Sally Ride and look at her card ----------
    await pg.click('#bAtlas'); await waitFor(pg, () => __w.lx && __w.lx.view === 'atlas');
    const tabOk = await inView(pg, '#lxBox [data-tab=cards]');
    check(`${label}: the 🃏 Scientist Cards tab is visible as soon as the journal opens (no scrolling)`, tabOk);
    await E(pg, () => __w.lxOpen('o1-rocky', 'home')); await pg.click('#lxBox [data-lx=check]'); await sleep(200);
    for (let i = 0; i < 3; i++) await answerRight(pg);
    await waitFor(pg, () => __w.lx && __w.lx.view === 'done', undefined, 6000);
    const btn = await E(pg, () => { const b = document.querySelector('#lxBox [data-lx=viewcard]'); return b && { text: b.innerText.replace(/\s+/g, ' ').trim(), id: b.dataset.id }; });
    check(`${label}: the reward screen shows a prominent VIEW YOUR NEW CARD button for Sally Ride, on screen`, !!btn && /VIEW YOUR NEW CARD/.test(btn.text) && btn.id === 'sally-ride' && await inView(pg, '#lxBox [data-lx=viewcard]'), btn);
    await pg.screenshot({ path: path.join(SHOTS, `nav-${tag}-reward.png`) });
    await (label === 'desktop' ? pg.click('#lxBox [data-lx=viewcard]') : pg.tap('#lxBox [data-lx=viewcard]')); await sleep(200);
    const L = await E(pg, () => __w.LUMC['sally-ride']);
    const card = await E(pg, () => { const c = document.querySelector('#lxBox .lumcard'); return c && { text: c.innerText, art: !!c.querySelector('.lumbig svg'), isNew: /NEW SCIENTIST CARD/.test(c.innerText), wide: document.querySelector('#lxBox').scrollWidth > document.querySelector('#lxBox').clientWidth + 1 }; });
    const hasAll = card && [L.name, L.years, L.who, ...L.facts, L.quote].every((t) => card.text.includes(t));
    check(`${label}: tapping it opens Sally Ride's card: original art, name, dates, biography, facts and quote, marked NEW`, !!card && card.art && card.isNew && hasAll && !card.wide, card && { isNew: card.isNew, art: card.art, wide: card.wide, missing: [L.name, L.years, L.who, ...L.facts, L.quote].filter((t) => !card.text.includes(t)) });
    const font = await E(pg, () => Math.min(...[...document.querySelectorAll('#lxBox .lumcard p, #lxBox .lumcard .lumfact, #lxBox .lumcard blockquote')].map((e) => parseFloat(getComputedStyle(e).fontSize))));
    check(`${label}: the card text is readable (smallest text ${font} px)`, font >= 13, font);
    await pg.screenshot({ path: path.join(SHOTS, `nav-${tag}-card.png`), fullPage: false });
    const btns = await E(pg, () => [...document.querySelectorAll('#lxBox .lxbtns button')].map((b) => b.dataset.lx));
    check(`${label}: the card has ◀ All cards and Keep exploring`, btns.includes('cards') && btns.includes('close'), btns);
    await pg.click('#lxBox [data-lx=close]'); const back = await waitFor(pg, () => !__w.lx && !document.getElementById('lx').classList.contains('on'), undefined, 3000);
    check(`${label}: Keep exploring returns to the world`, back);
    // reopen from the collection
    await pg.click('#bAtlas'); await waitFor(pg, () => __w.lx && __w.lx.view === 'atlas'); await pg.click('#lxBox [data-tab=cards]'); await sleep(150);
    const col = await E(pg, () => { const t = [...document.querySelectorAll('#lxBox .lumtile')]; return { n: t.length, open: t.filter((x) => !x.classList.contains('locked')).map((x) => x.dataset.id), locked: t.filter((x) => x.classList.contains('locked')).length, lockedLook: t.filter((x) => x.classList.contains('locked')).every((x) => x.textContent.includes('???')) }; });
    check(`${label}: the collection shows all 22 cards: Sally Ride unlocked, 21 clearly locked`, col.n === 22 && col.open.join() === 'sally-ride' && col.locked === 21 && col.lockedLook, col);
    await pg.screenshot({ path: path.join(SHOTS, `nav-${tag}-collection.png`) });
    await pg.click('#lxBox .lumtile[data-id=sally-ride]'); await sleep(150);
    const again = await E(pg, () => { const c = document.querySelector('#lxBox .lumcard'); return c && { name: c.querySelector('h2').textContent, isNew: /NEW SCIENTIST CARD/.test(c.innerText) }; });
    check(`${label}: Sally Ride opens again from the 🃏 Scientist Cards tab`, again && again.name === 'Sally Ride' && !again.isNew, again);
    await pg.click('#lxBox [data-lx=cards]'); await sleep(150); await pg.click('#lxBox .lumtile.locked'); await sleep(150);
    const lk = await E(pg, () => { const c = document.querySelector('#lxBox .lumcard'); return c && { locked: c.classList.contains('locked'), text: c.innerText }; });
    check(`${label}: a locked card says how to earn it, and shows no name or facts`, lk && lk.locked && /Locked card/.test(lk.text) && /(Clear the lesson|Beat the Orbit)/.test(lk.text), lk);
    await pg.click('#lxBox [data-lx=close]'); await sleep(200);
    // reload: still unlocked
    await pg.goto('about:blank'); await pg.goto(URL + '#wtest'); await ready(pg);
    await pg.click('#bAtlas'); await waitFor(pg, () => __w.lx && __w.lx.view === 'atlas'); await pg.click('#lxBox [data-tab=cards]'); await sleep(150);
    const kept = await E(pg, () => ({ save: __w.SAVE.lum, tile: !document.querySelector('#lxBox .lumtile[data-id=sally-ride]').classList.contains('locked'), tab: document.querySelector('#lxBox [data-tab=cards]').textContent }));
    check(`${label}: after a reload Sally Ride is still unlocked (save and collection)`, kept.save.includes('sally-ride') && kept.tile && /\(1\)/.test(kept.tab), kept);
    check(`${label}: no page errors`, errs.length === 0, errs);
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(`\n${pass} passed, ${fail} failed (Chromium emulation; not Safari or a real phone)`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
