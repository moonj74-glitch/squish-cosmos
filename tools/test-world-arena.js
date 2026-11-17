// WORLDv8 E3: the original first-person boss arena inside the world. All eight bosses open and close cleanly (the world
// rests while the arena draws; the arena's renderer is disposed on leaving); a real win by aiming and firing photon shots;
// a loss by taking hits; the treasure chest gives +1 shield for 3 right answers; first-win and rematch rewards through
// the world's boss rules; save/reload; the Classic battle fallback; iPhone touch controls. Chromium emulation only.
const { chromium, devices } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), http = require('http'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../prototype/world'), SHOTS = path.join(ROOT, 'screenshots');
function serve() { return new Promise((res) => { const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, path.normalize(u === '/' ? '/index.html' : u));
  if (!f.startsWith(ROOT + path.sep)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  srv.listen(0, '127.0.0.1', () => res(srv)); }); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined && !ok ? ' ' + JSON.stringify(extra).slice(0, 900) : '')); ok ? pass++ : fail++; };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc'];
async function waitFor(pg, fn, arg, ms = 10000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sleep(120); } return false; }
const ready = (pg) => waitFor(pg, () => window.__w && __w.ticks > 3, undefined, 20000);
const seed = (ctx, save) => ctx.addInitScript((sv) => { if (location.hostname === '127.0.0.1' && window.name !== 'seeded') { window.name = 'seeded'; localStorage.setItem('sqcw1.proto', JSON.stringify(sv)); } }, save);
const built = (pg) => waitFor(pg, () => __w.ARX && __w.ARX.AR && __w.ARX.AR.boss && __w.ARX.AR.renderer, undefined, 30000);
const E = (pg, fn, arg) => pg.evaluate(fn, arg);
const face = (pg) => E(pg, () => { const a = __w.ARX.AR, p = a.p, b = a.boss; p.yaw = Math.atan2(-(b.x - p.x), -(b.z - p.z)); p.pitch = .05; });
async function winFight(pg) { // aim at the boss and fire until its HP is gone (boss held still, out of cover)
  await E(pg, () => { const a = __w.ARX.AR; a.pause = null; a.boss.x = 0; a.boss.z = -12; a.boss.t = 999; a.boss.st = 'idle'; a.hp = 2; a.p.x = 0; a.p.z = 8; a.inv = 99; });
  for (let i = 0; i < 40; i++) { await face(pg); await E(pg, () => { const a = __w.ARX.AR; a.fireCd = 0; a.en = 99; __w.ARX.arFire(); }); if (await E(pg, () => __w.ARX.AR && __w.ARX.AR.over === 'win')) return true; await sleep(250); }
  return false; }

(async () => {
  let ok = true; try { execFileSync(process.execPath, [path.join(__dirname, 'build-world-arena.js'), '--check'], { stdio: 'pipe' }); } catch (e) { ok = false; }
  check('E3: tools/build-world-arena.js --check: arena.js is the game\'s arena, unchanged', ok);
  const server = await serve(); const URL = `http://127.0.0.1:${server.address().port}/index.html`;
  const b = await chromium.launch({ args: ARGS });
  {
    const ctx = await b.newContext({ viewport: { width: 900, height: 560 } });
    await seed(ctx, { dust: 0, learn: { 'o1-sun': { act: 1 }, 'o1-rocky': { act: 1 }, 'o1-giants': { act: 1 }, 'o1-spin': { act: 1 }, 'o1-moon': { act: 1 } } });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto(URL + '#wtest'); await ready(pg);
    // the boss panel offers the 3D arena and the Classic battle
    await E(pg, () => { __w.go('solar'); }); await waitFor(pg, () => __w.world === 'solar' && !__w.busy);
    await E(pg, () => __w.teleport(0, -13.2, Math.PI)); await waitFor(pg, () => __w.near === 'boss-1'); await pg.keyboard.press('KeyE'); await waitFor(pg, () => __w.lx && __w.lx.view === 'bossintro');
    const btns = await E(pg, () => [...document.querySelectorAll('#lxBox .lxbtns button')].map((x) => x.textContent.trim()));
    check('E3: the boss panel offers "⚔ Battle in 3D!" and the Classic battle', btns[0] === '⚔ Battle in 3D!' && btns.includes('Classic battle'), btns);
    await pg.click('#lxBox [data-lx=arena]'); const b1 = await built(pg); const t0 = await E(pg, () => __w.ticks); await sleep(800); const t1 = await E(pg, () => __w.ticks);
    const s1 = await E(pg, () => ({ on: __w.arenaOn(), lx: !!__w.lx, name: document.querySelector('#arena').innerText.includes('Baron Von Smog'), canvases: document.querySelectorAll('canvas').length }));
    await pg.screenshot({ path: path.join(SHOTS, 'v8-arena-orbit1.png') });
    check('E3: the original arena opens over the world with the original villain; the world stops updating while it runs', b1 && s1.on && !s1.lx && s1.name && t1 === t0, { s1, t0, t1 });
    // a real win: aim and fire
    const won = await winFight(pg); await E(pg, () => { const b = document.querySelector('#arena [data-arl=results]'); if (b) b.click(); }); await waitFor(pg, () => __w.lx && __w.lx.view === 'bossdone', undefined, 8000);
    const r1 = await E(pg, () => ({ beaten: __w.SAVE.beaten, dust: __w.SAVE.dust, star: __w.SAVE.free.star, t: document.querySelector('#lxBox').innerText, gone: !document.getElementById('arena'), on: __w.arenaOn(), AR: !!__w.ARX.AR }));
    check('E3: firing photon shots at Baron Von Smog wins; leaving the arena disposes it and pays the original first-win rewards (+300 ✦, free Star Egg)', won && r1.gone && !r1.on && !r1.AR && r1.beaten.join() === '1' && r1.dust === 300 && r1.star === 1 && /Victory/.test(r1.t), r1);
    const t2 = await E(pg, () => __w.ticks); await sleep(600); check('E3: the world updates again after the arena closes', (await E(pg, () => __w.ticks)) > t2);
    await pg.keyboard.press('Escape');
    // rematch: +150
    await E(pg, () => __w.arenaGo(1)); await built(pg); const won2 = await winFight(pg); await E(pg, () => document.querySelector('#arena [data-arl=results]').click()); await waitFor(pg, () => __w.lx && __w.lx.view === 'bossdone');
    check('E3: a rematch win in the arena pays the original +150 ✦', won2 && (await E(pg, () => __w.SAVE.dust)) === 450); await pg.keyboard.press('Escape');
    // the chest: 3 right answers refill shields; answers move question boxes
    await E(pg, () => __w.arenaGo(2)); await built(pg); await E(pg, () => { const a = __w.ARX.AR; a.pause = null; a.sh = 1; });
    await E(pg, () => __w.ARX.arOpenPanel('chest')); let right = 0;
    for (let k = 0; k < 12 && right < 3; k++) { const st = await E(pg, () => { const P = __w.ARX.AR.panel; return P && P.q ? { a: P.q.a, opts: P.opts, pick: P.pick } : null; }); if (!st) break;
      if (st.pick === null) { await sleep(450); await E(pg, (i) => __w.ARX.arPanelAnswer(i), st.opts.indexOf(st.a)); right++; } await sleep(200); await E(pg, () => { const b = document.querySelector('#arena [data-arl=pnext]'); if (b) b.click(); }); await sleep(150); }
    await E(pg, () => { const b = document.querySelector('#arena [data-arl=pclose]'); if (b) b.click(); });
    const ch = await E(pg, () => ({ sh: __w.ARX.AR.sh, max: __w.ARX.AR.maxSh, q: Object.keys(__w.SAVE.q).filter((id) => id.startsWith('2-')).length }));
    check('E3: the treasure chest asks Orbit 2 questions; 3 right give +1 shield (original: "3 correct answers = +1 shield"); the answers move the question boxes', right === 3 && ch.sh === 2 && ch.q >= 3, { right, ch });
    // a loss: shots that land cost shields; at zero the fight is lost and nothing is taken
    const d0 = await E(pg, () => __w.SAVE.dust); await E(pg, () => { const a = __w.ARX.AR, bb = a.boss; a.pause = null; a.sh = 1; a.inv = 0; a.p.x = 0; a.p.z = 12.5; bb.x = 0; bb.z = -12; bb.st = 'tele'; bb.t = 1.2; bb.tx = a.p.x; bb.tz = a.p.z; });
    const lost = await waitFor(pg, () => __w.ARX.AR && __w.ARX.AR.over === 'lose', undefined, 60000);
    await pg.screenshot({ path: path.join(SHOTS, 'v8-arena-lost.png') });
    await E(pg, () => { const b = document.querySelector('#arena [data-arl=results]'); if (b) b.click(); }); await waitFor(pg, () => __w.lx && __w.lx.view === 'bossdone');
    const l = await E(pg, () => ({ beaten: __w.SAVE.beaten, dust: __w.SAVE.dust, t: document.querySelector('#lxBox').innerText }));
    check('E3: a hit with the last shield loses the fight; the boss\'s original lose line, nothing taken, Orbit 2 not beaten', lost && l.beaten.join() === '1' && l.dust === d0 && /Not this time/.test(l.t), l);
    await pg.keyboard.press('Escape');
    // all eight: open, check the villain, close; memory stays bounded
    const heap0 = await E(pg, () => { if (window.gc) gc(); return performance.memory ? performance.memory.usedJSHeapSize : 0; }); const names = [];
    for (let o = 1; o <= 8; o++) { await E(pg, (o) => __w.arenaGo(o), o); const okb = await built(pg); names.push(okb && (await E(pg, (o) => document.querySelector('#arena').innerText.includes(__w.LEG.bosses[o].name), o)));
      await E(pg, () => __w.ARX.arenaTeardown()); await waitFor(pg, () => !__w.arenaOn()); }
    const heap1 = await E(pg, () => { if (window.gc) gc(); return performance.memory ? performance.memory.usedJSHeapSize : 0; });
    check(`E3: all eight bosses open in the arena with their original names and close again (heap ${(heap0 / 1e6).toFixed(0)} → ${(heap1 / 1e6).toFixed(0)} MB)`, names.every(Boolean) && heap1 - heap0 < 40e6 && (await E(pg, () => !document.getElementById('arena'))), { names, heap0, heap1 });
    // save/reload
    await pg.goto('about:blank'); await pg.goto(URL + '#wtest'); await ready(pg);
    check('E3: arena wins are saved: Orbit 1 beaten after a reload', (await E(pg, () => __w.SAVE.beaten.join())) === '1');
    check('desktop: no page errors', errs.length === 0, errs); await ctx.close();
  }
  { // iPhone: touch controls, Fire, pause and leave
    const ctx = await b.newContext({ ...devices['iPhone 13'] }); await seed(ctx, { dust: 0, beaten: [1] });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto(URL + '#wtest'); await ready(pg);
    await E(pg, () => __w.arenaGo(2)); const okb = await built(pg); await E(pg, () => { __w.ARX.AR.pause = null; });
    const ui = await E(pg, () => ({ fire: !!document.querySelector('#arena [data-ar=fire]'), pause: !!document.querySelector('#arena [data-ar=pause]'), touch: __w.ARX.AR.touch }));
    const f0 = await E(pg, () => __w.ARX.AR.bolts.length); await pg.tap('#arena [data-ar=fire]'); await sleep(200); const f1 = await E(pg, () => __w.ARX.AR.bolts.length + (__w.ARX.AR.fireCd > 0 ? 1 : 0));
    await pg.screenshot({ path: path.join(SHOTS, 'v8-iphone-arena.png') });
    check('iPhone: the arena opens with touch controls; tapping Fire fires a photon shot', okb && ui.fire && ui.pause && ui.touch && f1 > f0, { ui, f0, f1 });
    await pg.tap('#arena [data-ar=pause]'); await sleep(200); const pm = await E(pg, () => !!document.querySelector('#arena [data-arl=leave]'));
    await pg.tap('#arena [data-arl=leave]'); const back = await waitFor(pg, () => !__w.arenaOn() && !document.getElementById('arena'), undefined, 5000);
    check('iPhone: pause shows the menu; Leave closes the arena and returns to the world', pm && back);
    check('iPhone: no page errors', errs.length === 0, errs); await ctx.close();
  }
  await b.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed (Chromium emulation; not Safari or a real phone)`);
  process.exit(fail ? 1 : 0);
})();
