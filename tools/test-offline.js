// Home Screen app offline and update behaviour, against a local server that can misbehave on purpose.
const SWNAME = /const CACHE = '([^']+)'/.exec(require('fs').readFileSync(require('path').resolve(__dirname, '../squish-cosmos-site/play/sw.js'), 'utf8'))[1];   // the cache name the uploaded sw.js uses
// The service worker only runs on https or localhost, so this serves the deploy folder on localhost.
const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const http = require('http'), fs = require('fs'), path = require('path');
const { requestPath, staticFile } = require('./safe-test-path');
const ROOT = process.env.SITE ? path.resolve(process.env.SITE) : path.resolve(__dirname, '../squish-cosmos-site');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails++; };
// What the server does with the game page: 'ok' | 'cut' (send half, then drop the connection) | 'slow' (wait 9 s) | 'error' (HTTP 500).
// NET=false drops every connection at once (a real outage). Playwright's setOffline() alone is not enough:
// in Chromium it does not apply to the service worker's own requests, so it cannot prove offline behaviour.
let MODE = 'ok', VERSION = 1, NET = true, OLDAPP = false;
// OLDAPP=true serves the v6.1 compatibility game page (save validation hardened) instead (tools/fixtures), for the update/rollback checks in 9.
// OLDAPP='62' serves the v6.2 compatibility page (save validation hardened); SWCACHE serves sw.js with another cache name (an older or a newer upload), for 10.
const OLDPAGE = path.resolve(__dirname, 'fixtures/v6.1-play-index.html'), OLD62 = path.resolve(__dirname, 'fixtures/v6.2-play-index.html');
let SWCACHE = null;
const page = () => fs.readFileSync(OLDAPP === '62' ? OLD62 : OLDAPP ? OLDPAGE : path.join(ROOT, 'play', 'index.html'), 'utf8').replace('</body>', `<i id="ver" data-v="${VERSION}"></i></body>`);
const srv = http.createServer((req, res) => {
  if (!NET) return req.socket.destroy();
  const p = requestPath(req.url), f = staticFile(ROOT, p);
  if (!f) { res.writeHead(404); return res.end('nope'); }
  const headers = { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' };
  if (SWCACHE && f.endsWith(path.join('play', 'sw.js'))) { res.writeHead(200, headers); return res.end(fs.readFileSync(f, 'utf8').replace(/const CACHE = '[^']*';/, `const CACHE = '${SWCACHE}';`)); }
  if (!f.endsWith(path.join('play', 'index.html'))) { res.writeHead(200, headers); return fs.createReadStream(f).pipe(res); }
  const body = Buffer.from(page(), 'utf8');
  if (MODE === 'error') { res.writeHead(500, headers); return res.end('server error'); }
  if (MODE === 'cut') { res.writeHead(200, { ...headers, 'Content-Length': body.length }); res.write(body.subarray(0, body.length >> 1)); return setTimeout(() => res.destroy(), 100); }
  if (MODE === 'slow') { return setTimeout(() => { res.writeHead(200, headers); res.end(body); }, 9000); }
  res.writeHead(200, headers); res.end(body);
});
(async () => {
  await new Promise(r => srv.listen(0, 'localhost', r));
  const URL = `http://localhost:${srv.address().port}/play/`;
  const b = await chromium.launch();
  const ver = pg => pg.evaluate(() => { const e = document.getElementById('ver'); return e ? +e.dataset.v : null; }).catch(() => 'no page');
  const complete = pg => pg.evaluate(() => document.title === 'Squish Cosmos' && !!document.querySelector('#tabs') && typeof window.save === 'undefined').catch(() => false);

  // 1. First ever visit with no internet: nothing has been saved yet, so the browser cannot open the game.
  {
    const ctx = await b.newContext(); const pg = await ctx.newPage();
    NET = false; await ctx.setOffline(true);
    let err = null; try { await pg.goto(URL, { timeout: 8000 }); } catch (e) { err = e.message.split('\n')[0]; }
    check('first visit with no internet cannot open the game (nothing saved yet; the browser shows its offline page)', !!err, err);
    await ctx.close(); NET = true;
  }

  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await pg.goto(URL);
  await pg.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
  if (!(await pg.evaluate(() => !!navigator.serviceWorker.controller))) { await pg.reload(); await pg.waitForTimeout(800); }
  check('2. after one online visit the offline helper is installed', await pg.evaluate(() => !!navigator.serviceWorker.controller));
  check('   and the 3D engine and icons are saved', await pg.evaluate(async () => !!(await caches.match('three.min.js')) && !!(await caches.match('icon-180.png'))));
  await pg.fill('#ob-name', 'Offline'); await pg.fill('#ob-pin', '1234');
  await pg.click('[data-act=onboardgo]'); await pg.waitForTimeout(400);

  NET = false; await ctx.setOffline(true); await pg.reload(); await pg.waitForTimeout(1200);
  const off = await pg.evaluate(() => ({ v: (document.getElementById('ver') || {}).dataset?.v, player: document.body.innerText.includes('Offline') }));
  check('3. previously visited: opens with no internet, save still there', off.v === '1' && off.player, off);
  NET = true; await ctx.setOffline(false);

  VERSION = 2; await pg.reload(); await pg.waitForTimeout(800);
  check('4. online, a newly uploaded version (v2) is shown on the next open', await ver(pg) === 2);

  MODE = 'cut'; VERSION = 3; await pg.reload({ timeout: 20000 }).catch(e => console.log('   (reload did not finish: ' + e.message.split('\n')[0] + ')')); await pg.waitForTimeout(1500);
  const cut = { v: await ver(pg), complete: await complete(pg) };
  check('5. download cut off half-way: the last complete copy (v2) is shown, not a broken half page', cut.v === 2 && cut.complete, cut);
  MODE = 'ok'; NET = false; await ctx.setOffline(true); await pg.reload(); await pg.waitForTimeout(800);
  const after = await ver(pg); check('   and the broken download did not replace the saved copy', after === 2, { shown: after });
  NET = true; await ctx.setOffline(false);

  MODE = 'slow'; VERSION = 4;
  const t0 = Date.now(); await pg.reload({ waitUntil: 'domcontentloaded' }); const waited = Date.now() - t0;
  const slowV = await ver(pg); check('6. very slow connection: the saved copy (v2) appears after about 5 s instead of a blank wait', slowV === 2 && waited < 8000, { waitedMs: waited, shown: slowV });
  await pg.waitForTimeout(6000);                       // the slow download finishes in the background
  MODE = 'ok'; NET = false; await ctx.setOffline(true); await pg.reload(); await pg.waitForTimeout(800);
  check('   the slow download finished in the background and is used next time (v4, opened offline)', await ver(pg) === 4);
  NET = true; await ctx.setOffline(false);

  MODE = 'error'; await pg.reload(); await pg.waitForTimeout(800);
  check('7. server error (HTTP 500): the saved copy (v4) is shown instead of an error page', await ver(pg) === 4 && await complete(pg));
  MODE = 'ok'; VERSION = 5; await pg.reload(); await pg.waitForTimeout(800);
  check('8. once the server is fine again, the newest version (v5) is shown', await ver(pg) === 5);

  // 9. Moving saves to the v6.2 format while an old copy of the app is still around, then a rollback and a roll-forward.
  {
    const c9 = await b.newContext({ viewport: { width: 390, height: 844 } }); await c9.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    // the galaxy's stardust orbs add stardust at random moments; switch them off so balances are exact (both versions)
    await c9.addInitScript(() => addEventListener('DOMContentLoaded', () => { try { Object.defineProperty(window.__sc.G, 'orbs', { get: () => [], set: () => {} }); } catch (e) {} }));
    const P = await c9.newPage(); P.on('pageerror', e => errs.push('PAGEERR 9 ' + e.message));
    const st = () => P.evaluate(() => ({ v: +(document.getElementById('ver') || { dataset: {} }).dataset.v, name: window.__sc ? __sc.S.name : null, dust: window.__sc ? __sc.S.dust : null }));
    const pick = async n => { await P.evaluate(n => { const x = [...document.querySelectorAll('[data-act=pickp]')].find(b => b.textContent.includes(n)); if (x) x.click(); }, n); await P.waitForTimeout(400); };
    OLDAPP = true; VERSION = 61; MODE = 'ok';
    await P.goto(URL + '#sctest'); await P.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
    if (!(await P.evaluate(() => !!navigator.serviceWorker.controller))) { await P.reload(); await P.waitForTimeout(800); }
    await P.fill('#ob-name', 'Mover'); await P.click('[data-act=onboardgo]'); await P.waitForTimeout(300);
    await P.evaluate(() => { __sc.S.dust = 640; __sc.save(); });
    OLDAPP = false; VERSION = 62;                                                     // v6.2 is uploaded...
    NET = false; await c9.setOffline(true); await P.reload(); await P.waitForTimeout(900);   // ...but this device is offline
    const a = await st(); await P.evaluate(() => { __sc.S.dust = 655; __sc.save(); });
    check('9. offline after the upload: the saved old app (v6.1) opens and keeps saving in the old format', a.v === 61 && a.name === 'Mover' && a.dust === 640, a);
    NET = true; await c9.setOffline(false); await P.reload(); await P.waitForTimeout(1200);
    const b2 = await st(); const keys = await P.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('sqc2.p.')).length);
    check('   back online: v6.2 opens and moves the save over once, with the old app\'s latest progress (655)', b2.v === 62 && b2.name === 'Mover' && b2.dust === 655 && keys === 1, { ...b2, keys });
    await P.evaluate(() => { __sc.S.dust = 900; __sc.save(); }); await P.evaluate(() => __sc.flushSaves());
    OLDAPP = true; VERSION = 61; await P.reload(); await P.waitForTimeout(900);          // rollback: v6.1 uploaded again
    const c = await st(); await P.evaluate(() => { __sc.S.dust = 660; __sc.save(); });
    check('   rollback to v6.1: it opens its own older copy (655), not the newer v6.2 progress', c.v === 61 && c.name === 'Mover' && c.dust === 655, c);
    OLDAPP = false; VERSION = 62; await P.reload(); await P.waitForTimeout(1500);       // roll forward again
    const d = await st(); const note = await P.evaluate(() => /Progress from an older copy/.test(document.querySelector('#overlay').textContent));
    check('   roll forward to v6.2: the newer progress (900) was not overwritten by the rollback', d.v === 62 && d.dust === 900 && await P.evaluate(() => JSON.parse(localStorage.getItem('sqc2.p.' + __sc.PID)).dust === 900), d);
    check('   and the progress made during the rollback (660) is offered as a separate player, not merged', note);
    await c9.close();
  }

  // 10. The v7 update on a device that has v6.2 installed, then offline, then an interrupted later update.
  {
    const c10 = await b.newContext({ viewport: { width: 390, height: 844 } }); await c10.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await c10.addInitScript(() => addEventListener('DOMContentLoaded', () => { try { Object.defineProperty(window.__sc.G, 'orbs', { get: () => [], set: () => {} }); } catch (e) {} }));
    const P = await c10.newPage(); P.on('pageerror', e => errs.push('PAGEERR 10 ' + e.message));
    const st = () => P.evaluate(() => ({ v: +(document.getElementById('ver') || { dataset: {} }).dataset.v, name: window.__sc ? __sc.S.name : null, dust: window.__sc ? __sc.S.dust : null, lessons: window.__sc ? __sc.LESSONS.length : 0, keep: window.__sc ? (__sc.S.bossKeep || {})[5] || 0 : 0 }));
    const cacheKeys = () => P.evaluate(() => caches.keys());
    const swReady = async () => { await P.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {}); };
    const update = async () => { await P.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {})); await P.waitForTimeout(2500); };
    OLDAPP = '62'; VERSION = 62; MODE = 'ok'; SWCACHE = 'squish-cosmos-v6';            // v6.2 as published (its cache name)
    await P.goto(URL + '#sctest'); await swReady(); if (!(await P.evaluate(() => !!navigator.serviceWorker.controller))) { await P.reload(); await P.waitForTimeout(800); }
    await P.fill('#ob-name', 'Ten'); await P.click('[data-act=onboardgo]'); await P.waitForTimeout(300);
    await P.evaluate(() => { const qs = __sc.ALLQ[5]; qs.slice(0, Math.ceil(qs.length * 0.6)).forEach(q => __sc.S.q[q.id] = { b: 2 }); __sc.S.dust = 640; __sc.save(); return __sc.flushSaves(); });
    const k0 = await cacheKeys();
    OLDAPP = false; VERSION = 70; SWCACHE = null;                                          // v7 is uploaded (its cache name comes from sw.js)
    await P.reload(); await P.waitForTimeout(1200); await update(); await P.reload(); await P.waitForTimeout(1500);
    const a = await st(), k1 = await cacheKeys();
    check('10. v7 uploaded: the device that had v6.2 opens v7 with the same player and stardust; the Orbit 5 boss it had open stays open', a.v === 70 && a.name === 'Ten' && a.dust === 640 && a.lessons === 55 && a.keep === 1, a);
    check('   the offline helper moves to the v7 cache and removes the v6 one', k0.includes('squish-cosmos-v6') && k1.includes(SWNAME) && !k1.includes('squish-cosmos-v6'), { before: k0, after: k1 });
    NET = false; await c10.setOffline(true); await P.reload(); await P.waitForTimeout(1200);
    const o = await st();
    check('   offline reopen: v7 opens from the saved copy, complete, with the player', o.v === 70 && o.name === 'Ten' && o.dust === 640 && await complete(P), o);
    NET = true; await c10.setOffline(false);
    // a later upload whose download breaks off while the new offline helper installs: the cached v7 keeps working
    VERSION = 71; SWCACHE = 'squish-cosmos-v7-next'; MODE = 'cut';
    await update(); await P.reload({ timeout: 20000 }).catch(() => {}); await P.waitForTimeout(1500);
    const i1 = await st(), active = await P.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r && r.active && r.active.scriptURL ? 'yes' : 'no'));
    MODE = 'ok'; NET = false; await c10.setOffline(true); await P.reload(); await P.waitForTimeout(1000);
    const i2 = await st();
    check('   an interrupted update does not break the cached game: v7 still opens online and offline, complete', i1.v === 70 && i2.v === 70 && i2.name === 'Ten' && await complete(P) && active === 'yes', { online: i1, offline: i2 });
    NET = true; await c10.setOffline(false); await update(); await P.reload(); await P.waitForTimeout(1500);
    check('   once the connection is fine, the newer upload arrives normally', (await st()).v === 71);
    SWCACHE = null; VERSION = 1; await c10.close();
  }

  check('no page errors', errs.length === 0, errs);
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
  await b.close(); srv.close();
  process.exit(fails ? 1 : 0);
})();
