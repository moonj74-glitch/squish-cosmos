// WORLDv6 D3: settings: Save Codes (make, check, restore into another browser, undo), the original music, offline reopen,
// and the iPhone top bar. Chromium emulation only (not Safari): the service worker and audio run in Chromium here.
const { chromium, devices } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.resolve(__dirname, '../prototype/world'), SHOTS = path.join(ROOT, 'screenshots');
function serve() { return new Promise((res) => { const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, path.normalize(u === '/' ? '/index.html' : u));
  if (!f.startsWith(ROOT + path.sep)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  srv.listen(0, '127.0.0.1', () => res(srv)); }); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined && !ok ? ' ' + JSON.stringify(extra).slice(0, 900) : '')); ok ? pass++ : fail++; };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'];
async function waitFor(pg, fn, arg, ms = 10000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sleep(150); } return false; }
const ready = (pg) => waitFor(pg, () => window.__w && __w.ticks > 3, undefined, 20000);
const click = (pg, sel) => pg.evaluate((s) => { const b = document.querySelector('#lxBox ' + s); if (b) b.click(); return !!b; }, sel);
const lxText = (pg) => pg.evaluate(() => document.querySelector('#lxBox').innerText);
(async () => {
  const server = await serve(); const URL = `http://127.0.0.1:${server.address().port}/index.html`;
  const b = await chromium.launch({ args: ARGS });
  let code = '', state = null;
  { // browser A: some progress, then a Save Code
    const ctx = await b.newContext({ viewport: { width: 960, height: 600 } }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(URL + '#wtest-fresh'); await ready(pg);
    await pg.evaluate(() => { __w.SAVE.dust = 1234; __w.SAVE.beaten = [1, 2]; __w.SAVE.bench['o2-sun'] = 2; __w.SAVE.lum = ['sagan']; });
    await pg.click('#bSet'); await waitFor(pg, () => __w.lx && __w.lx.view === 'settings'); await click(pg, '[data-lx=mkcode]');
    code = await pg.evaluate(() => document.querySelector('#lxBox textarea.code[readonly]').value); state = await pg.evaluate(() => JSON.stringify(__w.SAVE));
    const rt = await pg.evaluate((c) => JSON.stringify(__w.readSaveCode(c).o), code);
    check('D3: "Make a Save Code" shows a SQW1: code that reads back to exactly the same save', /^SQW1:/.test(code) && rt === state, code.slice(0, 20));
    await pg.screenshot({ path: path.join(SHOTS, 'v6-settings.png') });
    // music: the original tracks
    await pg.evaluate(() => { const ctx = window.AudioContext; }); await click(pg, '[data-lx=music][data-k=canon]'); await sleep(600);
    const m1 = await pg.evaluate(() => ({ key: __w.MUS.key, saved: __w.SAVE.music, n: Object.keys(__w.LEG.music).length }));
    await click(pg, '[data-lx=music][data-k=""]'); const m2 = await pg.evaluate(() => ({ key: __w.MUS.key, saved: __w.SAVE.music }));
    check('D3: picking "Canon in D" plays it (an original track) and saves the choice; "Off" stops it', m1.key === 'canon' && m1.saved === 'canon' && m1.n === 4 && m2.key === null && m2.saved === null, { m1, m2 });
    check('browser A: no page errors', errs.length === 0, errs); await ctx.close();
  }
  { // browser B: different storage; a bad code is refused, the good one restores; undo works
    const ctx = await b.newContext({ viewport: { width: 960, height: 600 } }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    // #wtest (not #wtest-fresh) so the stored save is loaded after the restore's reload
    await pg.goto(URL + '#wtest'); await ready(pg); await pg.evaluate(() => { __w.SAVE.dust = 7; }); await pg.evaluate(() => localStorage.setItem('sqcw1.proto', JSON.stringify(__w.SAVE)));
    await pg.click('#bSet'); await waitFor(pg, () => __w.lx && __w.lx.view === 'settings');
    for (const bad of ['hello', 'SQW1:@@@notbase64', 'SQW1:' + Buffer.from('[1,2]').toString('base64')]) { await pg.fill('#pasteCode', bad); await click(pg, '[data-lx=chkcode]'); }
    const t1 = await lxText(pg); const d1 = await pg.evaluate(() => __w.SAVE.dust);
    check('D3: a damaged or foreign code is refused with a plain message and changes nothing', /does not hold a world save|damaged|not a Squish Cosmos/.test(t1) && !/Yes, restore it/.test(t1) && d1 === 7, t1.slice(-200));
    await pg.fill('#pasteCode', code); await click(pg, '[data-lx=chkcode]'); const t2 = await lxText(pg);
    check('D3: a good code shows what it holds before anything is replaced', /1234 ✦/.test(t2) && /2 bosses beaten/.test(t2) && /kept as a backup/.test(t2), t2.slice(-300));
    await click(pg, '[data-lx=restore]'); await sleep(800); await ready(pg);
    const r = await pg.evaluate(() => ({ dust: __w.SAVE.dust, beaten: __w.SAVE.beaten, bench: __w.SAVE.bench, lum: __w.SAVE.lum, bak: !!localStorage.getItem('sqcw1.proto.bak'), bakDust: JSON.parse(localStorage.getItem('sqcw1.proto.bak')).dust }));
    check('D3: restoring loads the code\'s progress in the other browser and keeps the old progress as a backup', r.dust === 1234 && r.beaten.join() === '1,2' && r.bench['o2-sun'] === 2 && r.lum.join() === 'sagan' && r.bak && r.bakDust === 7, r);
    await pg.click('#bSet'); await waitFor(pg, () => __w.lx && __w.lx.view === 'settings'); await click(pg, '[data-lx=undorestore]'); await sleep(800); await ready(pg);
    check('D3: "Undo the last restore" brings the earlier progress back', (await pg.evaluate(() => __w.SAVE.dust)) === 7);
    check('browser B: no page errors', errs.length === 0, errs); await ctx.close();
  }
  { // offline: after one visit with the service worker, the world opens with no network
    const ctx = await b.newContext({ viewport: { width: 800, height: 500 } }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(URL + '#wtest-sw'); await ready(pg); const reg = await waitFor(pg, () => navigator.serviceWorker && navigator.serviceWorker.controller !== undefined && navigator.serviceWorker.ready.then(() => true), undefined, 15000);
    await pg.reload(); await ready(pg); const ctl = await waitFor(pg, () => !!navigator.serviceWorker.controller, undefined, 15000);
    await ctx.setOffline(true); await pg.reload(); const off = await ready(pg); const n = off ? await pg.evaluate(() => ({ L: __w.CUR.lessons.length, C: __w.LEG.creatures.length, B: (__w.buildAllZones(), Object.keys(__w.BENCH).length) })) /* E4: zones build on first visit; built offline here */ : null;
    check('D3: after one visit, the world opens with the network switched off (lessons, creatures and benches all there)', reg && ctl && off && n && n.L === 55 && n.C === 99 && n.B === 46, { reg, ctl, off, n });
    await ctx.setOffline(false); check('offline: no page errors', errs.length === 0, errs); await ctx.close();
  }
  { // iPhone: the top bar and the settings panel
    const ctx = await b.newContext({ ...devices['iPhone 13'] }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(URL + '#wtest-fresh'); await ready(pg);
    const hud = await pg.evaluate(() => { const rs = [...document.querySelectorAll('.hud .chip')].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return { id: e.id || e.textContent.trim().slice(0, 8), l: r.left, r: r.right, t: r.top, b: r.bottom, h: r.height }; });
      const ov = []; for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], c = rs[j]; if (a.l < c.r - 1 && c.l < a.r - 1 && a.t < c.b - 1 && c.t < a.b - 1) ov.push(a.id + '/' + c.id); }
      return { ov, out: rs.filter((r) => r.l < 0 || r.r > innerWidth).map((r) => r.id), small: rs.filter((r) => /^b/.test(r.id) && r.h < 40).map((r) => r.id) }; });
    await pg.screenshot({ path: path.join(SHOTS, 'v6-iphone-hud.png') });
    check('iPhone: the top bar\'s buttons (🐾 📘 ☰) all fit on screen without overlapping', !hud.ov.length && !hud.out.length, hud);
    // the ☰ menu: closed it hides camera, sound, settings and help; open it shows all four, on screen, 44 px or taller
    const m0 = await pg.evaluate(() => ['#bCam', '#bSnd', '#bSet', '#bHelp'].filter((s) => document.querySelector(s).offsetParent).length);
    await pg.tap('#bMenu'); await sleep(150);
    const m1 = await pg.evaluate(() => ['#bCam', '#bSnd', '#bSet', '#bHelp'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.width > 0 && r.height >= 43.5 && r.left >= 0 && r.right <= innerWidth + 1; }));
    await pg.touchscreen.tap(60, 500); await sleep(150);
    const m2 = await pg.evaluate(() => document.getElementById('hudR').classList.contains('open'));
    check('iPhone: ☰ opens the camera, sound, settings and help buttons (44 px, on screen); a tap elsewhere closes it', m0 === 0 && m1.every(Boolean) && m2 === false, { m0, m1, m2 });
    await pg.tap('#bMenu'); await pg.tap('#bSet'); await waitFor(pg, () => __w.lx && __w.lx.view === 'settings');
    const lay = await pg.evaluate(() => { const bx = document.querySelector('#lxBox').getBoundingClientRect(); return { inside: bx.left >= 0 && bx.right <= innerWidth && bx.bottom <= innerHeight, hs: document.querySelector('#lxBox').scrollWidth > document.querySelector('#lxBox').clientWidth + 1, small: [...document.querySelectorAll('#lxBox button')].filter((x) => x.offsetParent && x.getBoundingClientRect().height < 44).length, fs: getComputedStyle(document.querySelector('#pasteCode')).fontSize }; });
    check('iPhone: the settings panel fits, no sideways scroll, 44 px buttons, 16 px code box (no zoom on focus)', lay.inside && !lay.hs && !lay.small && lay.fs === '16px', lay);
    check('iPhone: no page errors', errs.length === 0, errs); await ctx.close();
  }
  await b.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed (Chromium emulation; not Safari or a real phone)`);
  process.exit(fail ? 1 : 0);
})();
