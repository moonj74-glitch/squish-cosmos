// Dec 6, 2026 repairs (the five review repairs: typing, Egg Exam, Save Codes, unreadable saves, failed saving).
// Runs in Chromium through Playwright like the other world suites. With --jsdom it runs the same checks in jsdom with a
// stand-in for three.js (tools/world-jsdom-page.js): that mode checks menus, keys and saves only, never drawing or layout.
//   node tools/test-world-repairs.js          (Chromium; needs `npx playwright install chromium`)
//   node tools/test-world-repairs.js --jsdom  (no browser; needs jsdom)
const path = require('path');
const ROOT = path.resolve(__dirname, '../prototype/world'), FILE = 'file://' + path.join(ROOT, 'index.html');
const JSDOM_MODE = process.argv.includes('--jsdom');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined && !ok ? ' ' + JSON.stringify(extra).slice(0, 900) : '')); ok ? pass++ : fail++; };
async function waitFor(pg, fn, arg, ms = 10000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sleep(100); } return false; }
const ready = (pg) => waitFor(pg, () => !!(window.__w && window.__w.SAVE), undefined, 20000);
const lxClick = (pg, sel) => pg.evaluate((s) => { const b = document.querySelector('#lxBox ' + s); if (b) b.click(); return !!b; }, sel);
const toastText = (pg) => pg.evaluate(() => document.querySelector('#toast').textContent);
const code = (o) => 'SQW1:' + Buffer.from(unescape(encodeURIComponent(JSON.stringify(o))), 'binary').toString('base64');

let browser = null;
async function page(storageMode) {
  let pg;
  if (JSDOM_MODE) pg = require('./world-jsdom-page.js').newPage();
  else { if (!browser) { const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })(); browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); }
    const ctx = await browser.newContext({ viewport: { width: 960, height: 600 } }); pg = await ctx.newPage(); }
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.errs = errs;
  if (storageMode === 'quota') await pg.addInitScript(() => { const orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (window.__full !== false) throw new DOMException('full', 'QuotaExceededError'); return orig.call(this, k, v); }; });
  if (storageMode === 'blocked') await pg.addInitScript(() => { Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('denied', 'SecurityError'); } }); });
  return pg;
}

(async () => {
  { // 1. Typing in the Save Code box: no game key acts; Escape only leaves the box
    const pg = await page(); await pg.goto(FILE + '#wtest-fresh'); await ready(pg);
    await pg.click('#bSet'); await waitFor(pg, () => __w.lx && __w.lx.view === 'settings');
    const before = await pg.evaluate(() => ({ cam: __w.cam.mode, ride: !!__w.ride, help: document.querySelector('#help').classList.contains('on') }));
    await pg.focus('#pasteCode');
    for (const k of ['KeyB', 'KeyL', 'KeyC', 'KeyR', 'KeyH', 'KeyE', 'Enter', 'Space', 'Shift+Slash']) await pg.keyboard.press(k);
    const after = await pg.evaluate(() => ({ view: __w.lx && __w.lx.view, cam: __w.cam.mode, ride: !!__w.ride, help: document.querySelector('#help').classList.contains('on'), ek: window.__ek || 0 }));
    check('typing B, L, C, R, H, E, Enter, Space or ? in the Save Code box changes nothing in the game (panel stays, camera, ride and help unchanged)',
      after.view === 'settings' && after.cam === before.cam && after.ride === before.ride && after.help === before.help && after.ek === 0, { before, after });
    await pg.keyboard.press('Escape');
    const esc1 = await pg.evaluate(() => ({ view: __w.lx && __w.lx.view, focus: document.activeElement && document.activeElement.id }));
    check('Escape in the Save Code box only leaves the box; the settings panel stays open', esc1.view === 'settings' && esc1.focus !== 'pasteCode', esc1);
    await pg.keyboard.press('Escape');
    check('a second Escape (outside the box) still closes the panel as before', await pg.evaluate(() => !__w.lx));
    // Ctrl/Cmd shortcuts belong to the browser
    const c0 = await pg.evaluate(() => __w.cam.mode);
    await pg.keyboard.press('Control+KeyC'); await pg.keyboard.press('Meta+KeyL'); await pg.keyboard.press('Control+KeyB');
    const m = await pg.evaluate(() => ({ cam: __w.cam.mode, lx: !!__w.lx }));
    check('Ctrl+C, Cmd+L and Ctrl+B are left to the browser (no camera change, no panel)', m.cam === c0 && !m.lx, m);
    await pg.keyboard.press('KeyC');
    check('plain C still changes the camera', (await pg.evaluate(() => __w.cam.mode)) !== c0);
    // what is typed in the box survives a redraw of the panel; changing a checked code clears the old check
    await pg.click('#bSet'); await waitFor(pg, () => __w.lx && __w.lx.view === 'settings');
    await pg.fill('#pasteCode', 'SQW1:half-typed'); await lxClick(pg, '[data-lx=mkcode]');
    const kept = await pg.evaluate(() => document.querySelector('#pasteCode').value);
    check('a half-typed code stays in the box when "Make a Save Code" redraws the panel', kept === 'SQW1:half-typed', kept);
    const good = code({ dust: 55, beaten: [1] });
    await pg.fill('#pasteCode', good); await lxClick(pg, '[data-lx=chkcode]');
    const t1 = await pg.evaluate(() => document.querySelector('#lxBox').textContent);
    await pg.fill('#pasteCode', good + 'x');
    const t2 = await pg.evaluate(() => ({ text: document.querySelector('#lxBox').textContent, obj: !!(__w.lx.set && __w.lx.set.obj), box: document.querySelector('#pasteCode').value }));
    check('after a code is checked, editing it removes "Yes, restore it" until it is checked again (the edit stays in the box)',
      /Yes, restore it/.test(t1) && !/Yes, restore it/.test(t2.text) && !t2.obj && t2.box === good + 'x', { t1: t1.slice(-160), t2 });
    check('typing: no page errors', pg.errs.length === 0, pg.errs); await pg.close();
  }
  { // 2. Egg Exam: other panels can't replace it; ✕ still stops it and refunds the egg
    const pg = await page(); await pg.goto(FILE + '#wtest-fresh'); await ready(pg);
    const started = await pg.evaluate(() => { __w.SAVE.free.solar = 1; return __w.startExam('solar'); });
    await pg.keyboard.press('KeyB'); await pg.keyboard.press('KeyL');
    for (const b of ['#bPets', '#bAtlas', '#bSet', '#needChip']) await pg.evaluate((s) => document.querySelector(s).click(), b);
    const st = await pg.evaluate(() => ({ view: __w.lx && __w.lx.view, pend: !!__w.SAVE.pendEgg, free: __w.SAVE.free.solar }));
    const tt = await toastText(pg);
    check('during an Egg Exam, B, L and the 🐾 📘 ⚙ buttons don\'t replace it; a message says how to stop it', started && st.view === 'exam' && st.pend && st.free === 0 && /Finish your Egg Exam/.test(tt), { started, st, tt });
    await lxClick(pg, '[data-lx=close]');
    const st2 = await pg.evaluate(() => ({ lx: !!__w.lx, pend: !!__w.SAVE.pendEgg, free: __w.SAVE.free.solar, again: __w.startExam('solar'), view: __w.lx && __w.lx.view }));
    check('✕ stops the exam and refunds the egg, and a new exam can start straight away', !st2.pend && st2.free === 1 && st2.again === true && st2.view === 'exam', st2);
    // a mission's Hydrogen is banked when another panel is opened over it
    const mOk = await pg.evaluate(() => { __w.lxClose(); __w.lxOpen(__w.CUR.lessons[0].id, 'home'); const ok = __w.startMission(1); if (ok) __w.mission.hq = 3; return ok; });
    const h0 = await pg.evaluate(() => __w.SAVE.el.H || 0);
    await pg.evaluate(() => document.querySelector('#bPets').click());
    const h1 = await pg.evaluate(() => ({ H: __w.SAVE.el.H || 0, view: __w.lx && __w.lx.view }));
    check('opening the Pet Book over a mission banks that round\'s Hydrogen first', mOk && h1.H === h0 + 3 && h1.view === 'book', { mOk, h0, h1 });
    check('exam: no page errors', pg.errs.length === 0, pg.errs); await pg.close();
  }
  { // 3. Save Codes are cleaned by the load rules before anything is shown or restored
    const pg = await page(); await pg.goto(FILE + '#wtest'); await ready(pg);
    await pg.evaluate(() => { __w.SAVE.dust = 7; localStorage.setItem('sqcw1.proto', JSON.stringify(__w.SAVE)); });
    const odd = code({ dust: 5e9, beaten: [1, 1, 9, 'x'], pets: [{ u: 1, id: 'not-a-creature' }, null], learn: { 'no-such-lesson': { s: 'learned' } }, music: '<b>', starlingColor: 'red;}' });
    await pg.click('#bSet'); await waitFor(pg, () => __w.lx && __w.lx.view === 'settings');
    await pg.fill('#pasteCode', odd); await lxClick(pg, '[data-lx=chkcode]');
    const t = await pg.evaluate(() => document.querySelector('#lxBox').textContent);
    check('a code with out-of-range values shows only what will really be kept, and says some parts will be left out',
      /1000000 ✦, 0 pets, 0 lessons started, 1 bosses beaten/.test(t) && /left out/.test(t), t.slice(-260));
    await lxClick(pg, '[data-lx=restore]'); await sleep(300);
    const stored = await pg.evaluate(() => JSON.parse(localStorage.getItem('sqcw1.proto')));
    const bak = await pg.evaluate(() => JSON.parse(localStorage.getItem('sqcw1.proto.bak')));
    check('restoring writes the cleaned save (no unknown pets, lessons, music or colour) and keeps the old progress as a backup',
      stored.dust === 1e6 && stored.pets.length === 0 && Object.keys(stored.learn).length === 0 && stored.beaten.join() === '1' && stored.music === null && stored.starlingColor === null && bak.dust === 7, { stored: JSON.stringify(stored).slice(0, 300), bakDust: bak.dust });
    // a normal code still reads back exactly (as the settings suite checks), and an older save keeps loading
    const rt = await pg.evaluate(() => { __w.SAVE.dust = 1234; __w.SAVE.beaten = [1, 2]; const c = __w.makeSaveCode(); const r = __w.readSaveCode(c); return { same: JSON.stringify(r.o) === JSON.stringify(__w.SAVE), clean: JSON.stringify(r.clean) === JSON.stringify(__w.cleanSave(JSON.parse(JSON.stringify(__w.SAVE)))), left: r.left, sum: r.sum }; });
    check('a normal code still reads back exactly, with nothing "left out"', rt.same && rt.clean && !rt.left && /1234 ✦/.test(rt.sum), rt);
    check('codes: no page errors', pg.errs.length === 0, pg.errs); await pg.close();
  }
  { // 4. A stored save that can't be read is set aside, never overwritten
    const pg = await page(); await pg.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', 1); localStorage.setItem('sqcw1.proto', '{"dust":42,"pets":[{"u":1,'); } });
    await pg.goto(FILE + '#wtest'); await ready(pg);
    const s = await pg.evaluate(() => { __w.SAVE.dust = 3; __w.persist(); return { dmg: localStorage.getItem('sqcw1.proto.damaged'), st: __w.saveState, rep: __w.deviceReport().split('\n').find((l) => /^Saving/.test(l)) }; });
    check('an unreadable stored save is copied untouched to sqcw1.proto.damaged before anything is saved over it', s.dmg === '{"dust":42,"pets":[{"u":1,' && s.st.loadNote === 'damaged' && !s.st.saveOff, s);
    await sleep(1700);
    const tt = await toastText(pg);
    await pg.click('#bSet'); await waitFor(pg, () => __w.lx && __w.lx.view === 'settings');
    const t = await pg.evaluate(() => document.querySelector('#lxBox').textContent);
    check('the player is told once, Settings mentions the kept copy, and the device report says so', /couldn't be read/.test(tt) && /untouched copy/.test(t) && /unreadable earlier save was kept/.test(s.rep), { tt, rep: s.rep });
    check('damaged save: no page errors', pg.errs.length === 0, pg.errs); await pg.close();
  }
  { // 5. Saving that fails is no longer silent
    const pg = await page('quota'); await pg.goto(FILE + '#wtest-fresh'); await ready(pg);
    const r = await pg.evaluate(() => ({ ok: __w.persist(), st: __w.saveState }));
    await sleep(600);
    const tt = await toastText(pg);
    await pg.click('#bSet'); await waitFor(pg, () => __w.lx && __w.lx.view === 'settings');
    const t = await pg.evaluate(() => ({ text: document.querySelector('#lxBox').textContent, rep: __w.deviceReport().split('\n').find((l) => /^Saving/.test(l)) }));
    check('when the browser refuses to save (storage full), the player is told and Settings warns', r.ok === false && r.st.saveFailN >= 1 && /isn't saving/.test(tt) && /Saving isn't working/.test(t.text) && /failing/.test(t.rep), { r, tt, rep: t.rep });
    await lxClick(pg, '[data-lx=mkcode]');
    const sc = await pg.evaluate(() => (document.querySelector('#lxBox textarea.code[readonly]') || {}).value || '');
    check('the Save Code still works while saving fails', /^SQW1:/.test(sc));
    const r2 = await pg.evaluate(() => { window.__full = false; return { ok: __w.persist(), st: __w.saveState }; });
    check('once storage works again, saving recovers (the warning count clears)', r2.ok === true && r2.st.saveFailN === 0, r2);
    check('full storage: no page errors', pg.errs.length === 0, pg.errs); await pg.close();
  }
  { // 6. Storage blocked completely (for example strict privacy settings)
    const pg = await page('blocked'); await pg.goto(FILE + '#wtest'); await ready(pg);
    const r = await pg.evaluate(() => ({ ok: __w.persist(), st: __w.saveState, w: !!__w.SAVE }));
    await sleep(1700); const tt = await toastText(pg);
    check('with storage blocked the world still starts, saving is off and the player is told how to keep a copy', r.w && r.ok === false && r.st.saveOff && r.st.loadNote === 'blocked' && /blocking saves|isn't saving/.test(tt), { r, tt });
    check('blocked storage: no page errors', pg.errs.length === 0, pg.errs); await pg.close();
  }
  if (browser) await browser.close();
  console.log(`\n${pass} passed, ${fail} failed (${JSDOM_MODE ? 'jsdom with a three.js stand-in: menus, keys and saves only' : 'Chromium emulation; not Safari or a real phone'})`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
