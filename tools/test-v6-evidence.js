// v6 evidence for save safety, interrupted Egg Exams and rapid taps.
// GAME=/path/to/play/index.html runs the same checks against another build (to show what they catch).
const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const path = require('path');
const URL = require('node:url').pathToFileURL(process.env.GAME ? path.resolve(process.env.GAME) : path.resolve(__dirname, '../squish-cosmos-site/play/index.html')).href + '#sctest';
let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function loadPage(pg) {
  if (pg.url() === URL) await pg.reload(); else await pg.goto(URL);
  await pg.waitForFunction(() => !!window.__sc);
}
async function showPlayerChooser(pg) {
  const add = pg.locator('#overlay:not([hidden]) [data-act=newp]');
  if (await add.isVisible()) return;
  const passive = pg.locator('#passiveBar');
  if (await passive.isVisible()) {
    await pg.bringToFront();
    await passive.click();
    await pg.waitForFunction(() => !document.getElementById('passiveBar'));
  }
  await pg.locator('[data-tab=settings]').click();
  await pg.locator('[data-act=switchp]').click();
  await add.waitFor({state:'visible'});
}
async function boot(pg, name, pin = '') {
  await loadPage(pg);
  const welcome = pg.locator('#ob-name');
  if (!(await welcome.isVisible())) {
    await showPlayerChooser(pg);
    await pg.locator('#overlay:not([hidden]) [data-act=newp]').click();
    await welcome.waitFor({state:'visible'});
  }
  await welcome.fill(name); await pg.fill('#ob-pin', pin);
  await pg.locator('#overlay:not([hidden]) [data-act=onboardgo]').click();
  await pg.waitForFunction(n => __sc.PID && __sc.S.name === n && __sc.S.onboarded, name);
  await pg.evaluate(() => __sc.flushSaves());
  await pg.addStyleTag({ content: '#toasts{display:none!important}' });
}
async function open(pg, name, pin = '') {
  await loadPage(pg);
  const active = await pg.evaluate(n => __sc.PID && __sc.S.name === n && __sc.S.onboarded, name);
  if (!active) {
    await showPlayerChooser(pg);
    const pick = pg.locator('#overlay:not([hidden]) [data-act=pickp]').filter({has:pg.getByText(name,{exact:true})});
    await pick.click();
    if (await pg.locator('#pin-in').isVisible()) { await pg.fill('#pin-in', pin); await pg.click('#pin-go'); }
    await pg.waitForFunction(n => __sc.PID && __sc.S.name === n && __sc.S.onboarded, name);
  }
  await pg.addStyleTag({ content: '#toasts{display:none!important}' });
}
const stored = async (pg, nm) => { await pg.evaluate(() => __sc.flushSaves()); return pg.evaluate(n => { const r = JSON.parse(localStorage.getItem('sqc2.reg') || '{"players":[]}'); const m = r.players.find(x => x.name === n); return m ? JSON.parse(localStorage.getItem('sqc2.p.' + m.id)) : null; }, nm); };
// Barrier: page L holds the save lock until released, so saves from other windows queue up deterministically.
const hold = L => L.evaluate(() => new Promise(ok => navigator.locks.request('sqc2.write', () => { ok(); return new Promise(r => { window.__rel = r; }); })));
const release = L => L.evaluate(() => window.__rel());
const has = (pg, k) => pg.evaluate(k => k in window.__sc, k);

(async () => {
  const b = await chromium.launch();
  const errs = [];
  const only = process.env.ONLY || '';
  // ---------------- A. save concurrency ----------------
  if (!only || only === 'A') {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    const A = await ctx.newPage(); A.on('pageerror', e => errs.push('A ' + e.message));
    await boot(A, 'Nova');
    await A.evaluate(() => { __sc.S.dust = 100; __sc.save(); });
    // A1: another tab wrote the SAME version number (a near-simultaneous save). A must not overwrite it, and must not lose its own change.
    await A.evaluate(() => { const id = __sc.PID; const st = JSON.parse(localStorage.getItem('sqc2.p.' + id)); st.dust = 5555; st.w = 'other-tab'; localStorage.setItem('sqc2.p.' + id, JSON.stringify(st)); __sc.S.dust = 1; __sc.save(); });
    await sleep(200);
    const a1 = { stored: (await stored(A, 'Nova')).dust, kept: await A.evaluate(() => JSON.parse(localStorage.getItem('sqc2.rec.' + __sc.PID) || '[]').map(c => JSON.parse(c.json).dust)), paused: await A.evaluate(() => !!__sc.PAUSED[__sc.PID]) };
    check('A1 same version number written by another tab: not overwritten; this tab keeps its own change and pauses', a1.stored === 5555 && a1.kept[0] === 1 && a1.paused, a1);
    await A.evaluate(() => document.querySelector('[data-act=cfload]').click()); await sleep(150);

    // A2: two windows save at the same moment (forced with a lock barrier): the first is kept exactly, the second is kept as an unsaved copy.
    const B = await ctx.newPage(); B.on('pageerror', e => errs.push('B ' + e.message));
    const L = await ctx.newPage(); await L.goto(URL); await sleep(300);
    await open(B, 'Nova');
    await hold(L);
    await A.evaluate(() => { __sc.S.dust = 1001; __sc.save(); }); await B.evaluate(() => { __sc.S.dust = 2002; __sc.save(); });
    await release(L); await A.evaluate(() => __sc.flushSaves()); await B.evaluate(() => __sc.flushSaves()); await sleep(200);
    // whichever window gets the save lock first is "first" (lock order is up to the browser): its save is kept exactly,
    // the other window's change is kept as an unsaved copy and that window pauses. Nothing is merged.
    const copies = P => P.evaluate(() => JSON.parse(localStorage.getItem('sqc2.rec.' + __sc.PID) || '[]').map(c => JSON.parse(c.json).dust));
    const a2 = { stored: (await stored(A, 'Nova')).dust, keptA: await copies(A), keptB: await copies(B), pausedA: await A.evaluate(() => !!__sc.PAUSED[__sc.PID]), pausedB: await B.evaluate(() => !!__sc.PAUSED[__sc.PID]) };
    // Three outcomes are correct, depending on timing the test can't control: A's save first (B keeps a copy and pauses),
    // B's first (A keeps a copy and pauses), or A had already been paused by B's use (v6.2: only the window used last
    // saves), so only B's save is written. In every case the stored progress is exactly one window's, never a merge.
    const aFirst = a2.stored === 1001 && a2.keptB.includes(2002) && a2.pausedB && !a2.pausedA, bFirst = a2.stored === 2002 && a2.keptA.includes(1001) && a2.pausedA && !a2.pausedB;
    const aPassive = a2.stored === 2002 && a2.pausedA && !a2.pausedB;
    check('A2 two windows saving at the same moment: the first save is kept exactly; the second is kept as an unsaved copy, not merged', aFirst || bFirst || aPassive, a2);
    // start A3 from a clean state: both windows reopen the player (B last, so B is the window in use)
    await A.reload(); await open(A, 'Nova'); await B.reload(); await open(B, 'Nova'); await sleep(200);
    await L.close();

    // A3: only the tab being used saves. Using tab B pauses tab A.
    await B.bringToFront(); await B.mouse.click(5, 300); await sleep(300);
    const paused = await has(A, 'PASSIVE') ? await A.evaluate(() => !!__sc.PASSIVE && !!document.getElementById('passiveBar')) : false;
    const before3 = (await stored(A, 'Nova')).dust;
    await A.evaluate(() => { __sc.S.dust = 42; __sc.save(); });
    check('A3 using one window pauses the other: it shows a bar and saves nothing', paused && (await stored(A, 'Nova')).dust === before3, { paused });
    await A.evaluate(v => { __sc.S.dust = v; }, before3);   // undo the unsaved test change (a real paused window does not change progress)
    await B.evaluate(async () => { __sc.S.dust = 7000; __sc.save(); await __sc.flushSaves(); });
    await A.bringToFront(); const t3 = Date.now(); if (await A.$('#passiveBar')) await A.click('#passiveBar');
    // A tab that was in the background may run its timers up to about 1 s late (browser throttling), so wait for the load.
    const resumed = await A.waitForFunction(() => __sc.S.dust === 7000 && !document.getElementById('passiveBar'), null, { timeout: 8000 }).then(() => true, () => false);
    check('   tapping the bar resumes there with the newest progress', resumed, { ms: Date.now() - t3, dust: await A.evaluate(() => __sc.S.dust) });

    // A4: reset in one window while the other is open on the same player.
    await A.evaluate(() => document.querySelector('[data-tab=settings]').click()); await sleep(150);
    await A.click('[data-act=reset]'); await sleep(100); await A.click('[data-act=resetyes]'); await sleep(400);
    const b4 = await B.evaluate(() => ({ onboarded: __sc.S.onboarded, welcome: !!document.querySelector('#ob-name'), dust: __sc.S.dust }));
    check('A4 reset in another window: this window shows the reset (welcome screen), not stale progress', !b4.onboarded && b4.welcome, b4);
    await ctx.close();
  }
  if (!only || only === 'A') {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    const A = await ctx.newPage(), B = await ctx.newPage();
    A.on('pageerror', e => errs.push('A ' + e.message)); B.on('pageerror', e => errs.push('B ' + e.message));
    await boot(A, 'Keep'); await boot(B, 'Gone');
    await open(A, 'Gone');
    await A.evaluate(() => document.querySelector('[data-tab=settings]').click()); await sleep(150);
    await A.click('[data-act=delp]'); await A.click('[data-act=delyes]');
    await A.waitForFunction(() => !JSON.parse(localStorage.getItem('sqc2.reg') || '{"players":[]}').players.some(x => x.name === 'Gone'));
    await B.evaluate(() => { __sc.S.dust = 123; __sc.save(); }); await sleep(300);
    await B.evaluate(() => __sc.flushSaves()); await sleep(100);
    const names = await B.evaluate(() => JSON.parse(localStorage.getItem('sqc2.reg') || '{"players":[]}').players.map(x => x.name));
    check('A5 a player deleted in another window is not brought back by this window saving', !names.includes('Gone'), names);
    await ctx.close();
  }

  // ---------------- B. interrupted Egg Exams ----------------
  if (!only || only === 'B') {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    // The galaxy's stardust orbs drift to the player and add 1-3 stardust at random moments while the world
    // screen is showing between reloads. Switch them off here, so only Egg Exam payments and refunds change the total.
    await ctx.addInitScript(() => addEventListener('DOMContentLoaded', () => { try { Object.defineProperty(window.__sc.G, 'orbs', { get: () => [], set: () => {} }); } catch (e) {} }));
    const P = await ctx.newPage(); P.on('pageerror', e => errs.push('P ' + e.message));
    await boot(P, 'Eggy');
    const total = () => P.evaluate(() => ({ free: __sc.S.free.solar || 0, dust: __sc.S.dust, pets: __sc.S.pets.length, pend: !!__sc.S.pendEgg }));
    await P.evaluate(async () => { __sc.S.free.solar = 2; __sc.S.dust = 500; __sc.save(); await __sc.flushSaves(); });
    const start = await total();
    await P.evaluate(() => document.querySelector('[data-tab=eggs]').click()); await sleep(200);
    await P.click('[data-act=hatch][data-egg=solar][data-free="1"]'); await sleep(450);
    await P.click('[data-act=exans][data-i="0"]'); await P.evaluate(() => __sc.flushSaves());
    for (let k = 0; k < 3; k++) await open(P, 'Eggy');
    await P.evaluate(() => __sc.flushSaves());
    const b1 = await total();
    check('B1 Egg Exam left part-way, then 3 reloads: the free egg comes back exactly once', b1.free === start.free && b1.pets === start.pets && !b1.pend, { start, after: b1 });
    await P.evaluate(() => document.querySelector('[data-tab=eggs]').click()); await sleep(200);
    await P.click('[data-act=hatch][data-egg=solar]:not([data-free])'); await sleep(450);
    while (await P.evaluate(() => __sc.EX && __sc.EX.i < __sc.EX.qs.length)) { await sleep(420); await P.click('[data-act=exans][data-i="0"]'); await P.click('[data-act=exnext]'); }
    await P.evaluate(() => __sc.flushSaves());
    for (let k = 0; k < 2; k++) await open(P, 'Eggy');
    const b2 = await total();
    check('B2 reloads on the score screen: hatched once with that score, paid once (100 stardust)', b2.pets === start.pets + 1 && b2.dust === start.dust - 100 && !b2.pend && b2.free === start.free, b2);
    await open(P, 'Eggy');
    const b3 = await total();
    check('B3 another reload after hatching changes nothing', JSON.stringify(b3) === JSON.stringify(b2), b3);
    // B4: a Save Code made in the middle of an Egg Exam, restored in Settings, then reloaded 3 times:
    // the restored player gets that egg back exactly once (restoring always makes a separate player).
    await P.evaluate(async () => { __sc.S.free.solar = 2; __sc.S.dust = 500; __sc.save(); await __sc.flushSaves(); });
    await P.evaluate(() => document.querySelector('[data-tab=eggs]').click()); await sleep(200);
    await P.click('[data-act=hatch][data-egg=solar][data-free="1"]'); await sleep(450);
    await P.click('[data-act=exans][data-i="0"]'); await sleep(100);
    const code = await P.evaluate(() => { const o = JSON.parse(JSON.stringify(__sc.S)); o.name = 'Eggcode'; o.pin = ''; return btoa(unescape(encodeURIComponent(JSON.stringify(o)))); });
    await open(P, 'Eggy');
    await P.evaluate(() => document.querySelector('[data-tab=settings]').click()); await sleep(200);
    await P.fill('#loadcode', code); await P.evaluate(() => document.querySelector('[data-act=import]').click()); await sleep(300);
    const imp = await total();
    for (let k = 0; k < 3; k++) await open(P, 'Eggcode');
    const b4 = await total(), st4 = await stored(P, 'Eggcode');
    check('B4 Save Code made mid-exam, restored, then 3 reloads: the restored player gets the egg back exactly once', imp.free === 1 && imp.pend && b4.free === 2 && b4.dust === 500 && !b4.pend && b4.pets === imp.pets && st4.free.solar === 2 && !st4.pendEgg, { imported: imp, after: b4 });
    await ctx.close();
  }

  // ---------------- D. deliberate rapid taps ----------------
  if (!only || only === 'D') {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const P = await ctx.newPage(); P.on('pageerror', e => errs.push('D ' + e.message));
    await boot(P, 'Fast');
    await P.evaluate(() => { __sc.S.free.solar = 3; document.querySelector('[data-tab=eggs]').click(); }); await sleep(200);
    await P.click('[data-act=hatch][data-egg=solar][data-free="1"]'); await P.evaluate(() => document.querySelector('[data-act=exans]').click()); await sleep(100);
    check('D1 Hatch, then a second tap on an answer within 0.1 s: exam question 1 is not answered', await P.evaluate(() => __sc.EX && __sc.EX.pick === null));
    await P.evaluate(() => document.querySelector('[data-tab=missions]') && document.querySelector('[data-tab=missions]').click()).catch(() => {});
    await open(P, 'Fast');
    await P.evaluate(() => document.querySelector('[data-tab=missions]').click()); await sleep(200);
    // The second tap lands on an answer that has just appeared under the finger (the accidental case).
    const rapidSecondTap = async () => { const t0 = Date.now(); await P.evaluate(() => document.querySelector('[data-act=ans]').click()); return Date.now() - t0; };
    await P.click('[data-act=mission][data-o="1"]'); const gap2 = await rapidSecondTap(); await sleep(100);
    check('D2 Start mission, then a second tap on an answer within 0.1 s: question 1 is not answered', await P.evaluate(() => __sc.R && !__sc.R.answered), { secondTapAfterMs: gap2 });
    await sleep(420); await P.click(`[data-act=ans][data-i="${await P.evaluate(() => __sc.R.opts.indexOf(__sc.R.cur.a))}"]`); await sleep(100);
    await P.click('[data-act=next]'); const gap3 = await rapidSecondTap(); await sleep(100);
    check('D3 Next question, then a second tap on an answer within 0.1 s: question 2 is not answered', await P.evaluate(() => __sc.R && __sc.R.i === 1 && !__sc.R.answered), { secondTapAfterMs: gap3 });
    await sleep(450);
    await P.click(`[data-act=ans][data-i="0"]`); await sleep(100);
    check('D4 an ordinary tap 0.45 s after the question appears is accepted', await P.evaluate(() => __sc.R && __sc.R.answered));
    await ctx.close();
  }

  check('no page errors', errs.length === 0, errs);
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})();
