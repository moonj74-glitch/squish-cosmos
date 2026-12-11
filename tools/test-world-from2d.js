// Dec 11, 2026: bringing a player's progress from the 2D game into the 3D world (prototype/world/from2d.js).
// Jason chose the 3D world as the main game, with players' progress copied over. These checks prove the copy-over is safe:
// the 2D game's sqc2.* saves are only read, never changed; a PIN is asked for; the old world save is kept for Undo; family
// names, the player name, the PIN and pet names never enter the world save.
//   node tools/test-world-from2d.js          (Chromium; needs `npx playwright install chromium`)
//   node tools/test-world-from2d.js --jsdom  (no browser; needs jsdom: menus and saves only, no drawing)
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../prototype/world'), FILE = 'file://' + path.join(ROOT, 'index.html');
const GAME2D = path.resolve(__dirname, '../squish-cosmos-site/play/index.html');
const JSDOM_MODE = process.argv.includes('--jsdom');
const F = require(path.join(ROOT, 'from2d.js'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined && !ok ? ' ' + JSON.stringify(extra).slice(0, 900) : '')); ok ? pass++ : fail++; };
async function waitFor(pg, fn, arg, ms = 10000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sleep(100); } return false; }
const ready = (pg) => waitFor(pg, () => !!(window.__w && window.__w.SAVE), undefined, 20000);
const lxClick = (pg, sel) => pg.evaluate((s) => { const b = document.querySelector('#lxBox ' + s); if (b) b.click(); return !!b; }, sel);
const boxText = (pg) => pg.evaluate(() => document.querySelector('#lxBox').textContent);
const code2d = (o) => Buffer.from(unescape(encodeURIComponent(JSON.stringify(o))), 'binary').toString('base64');   // the 2D game's encodeSaveFile

// real ids from the world's generated data (the same data the 2D game uses)
const W = {}; { const ctx = { window: W }; vm.createContext(ctx); for (const f of ['curriculum.js', 'legacy.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx); }
const C = W.SQC_CURRICULUM, L = W.SQC_LEGACY, L1 = C.lessons[0], L2 = C.lessons[1], L3 = C.lessons[2];

// a 2D game player, shaped like the 2D game's defaultState() after some play
function player2d(over) {
  return Object.assign({ v: 1, onboarded: true, name: 'Test Pilot', color: 'lavender', crew: { dad: 'CrewA', mom: 'CrewB', bro: 'CrewC' }, dust: 815,
    el: { H: 40, He: 3, C: 1, O: 0, Si: 0, Fe: 0, NS: 0, Au: 0 }, elSeen: { H: 1, He: 1 },
    cr: { moon: { n: 2, s: 1, showShiny: true }, mars: { n: 1, s: 0 }, dad: { n: 1, s: 0 } }, q: { [C.bank[0].id]: { b: 3, r: 4, w: 1 }, [C.bank[1].id]: { b: 1, r: 1, w: 2 } },
    beaten: [1, 2], mods: ['solar', null, null, null, null, null, null, null, null],
    set: { diff: 'normal', sound: true, haptic: false, explorer: false, music: true, vol: 5, voice: true, track: 'canon', ar: { sens: 7, inv: true, calm: false } },
    stats: { rounds: 12, correct: 50, answered: 60, hatched: 4, shinies: 1, bestStreak: 9, fusions: 2 },
    free: { solar: 0, star: 2, light: 1, gravity: 0, galaxy: 0, cosmos: 0, formula: 0, phd: 0 }, lastDaily: '2026-12-10', squad: ['captain'], tip: 3,
    pets: [{ u: 1, id: 'moon', sh: true, age: 2, xp: 30, nova: 0, nm: 'Moony', needs: ['hungry'], fit: { head: 'sweatband' } }, { u: 2, id: 'moon', sh: false, age: 0, xp: 0, nova: 0, nm: '', needs: [] },
      { u: 3, id: 'mars', sh: false, age: 1, xp: 5, nova: 1, nm: '', needs: [] }, { u: 4, id: 'dad', sh: false, age: 0, xp: 0, nova: 0, nm: '', needs: [] }],
    active: 1, nu: 5, loc: 'home', migrated: true, gear: { board: true, saddle: false }, style: 'squish', styleSet: true, pin: '', petHome: false,
    learn: { [L1.id]: { s: 'learned', at: 1765000000000, first: 't', last: 'pass', lab: 1, w: 0 }, [L2.id]: { s: 'needs', at: 1765000001000, last: 'fail', first: 'n', w: 1 }, [L3.id]: { s: 'new', at: 0, w: 0 } },
    lum: { [L.lums[0].id]: 1765000000000 }, fits: { sweatband: 1 }, gate6: 1, gate7: 1,
    xq: { [L1.checks[0].id]: { r: 2, w: 0 }, [L1.checks[1].id]: { r: 0, w: 1 } }, att: ['a1', 'a2'], bk: 1765000002000, rev: 9, gen: 0, w: 'tab1' }, over || {});
}
const REG = (ids) => JSON.stringify({ v: 2, players: ids.map((id) => ({ id, name: 'x' })), dead: {}, legacy: null });

let browser = null;
async function page() {
  let pg;
  if (JSDOM_MODE) pg = require('./world-jsdom-page.js').newPage();
  else { if (!browser) { const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })(); browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); }
    const ctx = await browser.newContext({ viewport: { width: 960, height: 600 } }); pg = await ctx.newPage(); }
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.errs = errs; return pg;
}
const snap2d = (pg) => pg.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('sqc2.') || k.startsWith('squishCosmos.')).sort().map((k) => k + '=' + localStorage.getItem(k)).join('\n'));

(async () => {
  { // 0. The module alone (no page)
    const html = fs.readFileSync(GAME2D, 'utf8'), m = html.match(/function pinHash\(v\)\{.*?toString\(36\);\}/);
    const pin2d = m ? new Function(m[0] + ';return pinHash;')() : null;
    check('the PIN check matches the 2D game\'s own pinHash for several PINs', !!pin2d && ['0000', '1234', '9876', '4321'].every((p) => pin2d(p) === F.pinHash(p)), m && m[0].slice(0, 80));
    const st = player2d(), w = F.toWorld(st, 1765000009000);
    check('the world copy carries no player name, PIN, family crew names, pet names, station modules or map spot',
      !('name' in w) && !('pin' in w) && !('crew' in w) && !('mods' in w) && !('loc' in w) && !JSON.stringify(w).includes('CrewA') && !JSON.stringify(w).includes('Moony') && !JSON.stringify(w).includes('Test Pilot'), Object.keys(w));
    check('lesson states map across ("new" becomes not started) and cards become a list',
      w.learn[L1.id].s === 'learned' && w.learn[L1.id].lab === 1 && w.learn[L2.id].s === 'needs' && !w.learn[L3.id] && w.lum.length === 1 && w.lum[0] === L.lums[0].id, { learn: w.learn, lum: w.lum });
    check('transfer checks: right-or-wrong counts become answered right / not right', w.xq[L1.checks[0].id].ok === true && w.xq[L1.checks[1].id].ok === false, w.xq);
    check('settings: vibration off, arena settings and the chosen music track come along', w.hapOff === 1 && w.arSet.sens === 7 && w.arSet.inv === true && w.music === 'canon', { h: w.hapOff, a: w.arSet, m: w.music });
    check('the module never writes or removes storage', !/setItem|removeItem|clear\(\)/.test(fs.readFileSync(path.join(ROOT, 'from2d.js'), 'utf8')));
    const fake = { d: { 'sqc2.reg': REG(['p1', 'gone', 'bad id']), 'sqc2.p.p1': JSON.stringify(player2d({ pin: F.pinHash('2468') })), 'sqc2.p.gone': 'not json' }, getItem(k) { return k in this.d ? this.d[k] : null; } };
    const ps = F.listPlayers(fake);
    check('the 2D player list skips unreadable records and bad ids, and knows which player has a PIN', ps.length === 1 && ps[0].id === 'p1' && ps[0].hasPin && ps[0].name === 'Test Pilot', ps.map((p) => [p.id, p.hasPin]));
    check('the PIN is checked: wrong and badly formed PINs fail, the right one passes', !F.pinOk(ps[0], '1111') && !F.pinOk(ps[0], '24680') && !F.pinOk(ps[0], '') && F.pinOk(ps[0], '2468'));
    check('a 2D backup code decodes; a world code, junk and a non-save do not', !!F.decodeCode(code2d(st)) && !F.decodeCode('SQW1:' + code2d(st)) && !F.decodeCode('hello') && !F.decodeCode(code2d({ a: 1 })));
  }
  { // 1. Same browser: pick the 2D player, check, bring it over; 2D saves untouched; Undo works
    const pg = await page(); await pg.goto(FILE + '#wtest'); await ready(pg);
    await pg.evaluate(([reg, st]) => { localStorage.setItem('sqc2.reg', reg); localStorage.setItem('sqc2.p.p1', st); localStorage.setItem('squishCosmos.save.v1', '{"old":1}');
      __w.SAVE.dust = 7; localStorage.setItem('sqcw1.proto', JSON.stringify(__w.SAVE)); }, [REG(['p1']), JSON.stringify(player2d())]);
    const before = await snap2d(pg);
    await pg.click('#bSet'); await waitFor(pg, () => __w.lx && __w.lx.view === 'settings');
    const t0 = await boxText(pg);
    check('Settings shows "Bring your progress from the 2D game" with a button for the player saved in this browser', /Bring your progress from the 2D game/.test(t0) && /Bring over Test Pilot/.test(t0), t0.slice(0, 400));
    await lxClick(pg, '[data-lx=f2d]');
    const t1 = await boxText(pg);
    check('checking shows what will come over (crew pet left out) and what stays behind, before anything changes',
      /815 ✦, 3 pets, 2 lessons started, 2 bosses beaten \(from the 2D game\)/.test(t1) && /left out/.test(t1) && /station modules/.test(t1) && /pet names/.test(t1) && /player name and PIN/.test(t1) && /Yes, restore it/.test(t1), t1.slice(-500));
    check('nothing is written by checking', (await pg.evaluate(() => JSON.parse(localStorage.getItem('sqcw1.proto')).dust)) === 7);
    await lxClick(pg, '[data-lx=restore]'); await sleep(400); if (!JSDOM_MODE) await pg.waitForLoadState('load').catch(() => {}); await ready(pg);
    const got = await pg.evaluate(() => ({ S: __w.SAVE, bak: JSON.parse(localStorage.getItem('sqcw1.proto.bak')), stored: JSON.parse(localStorage.getItem('sqcw1.proto')) }));
    const S = got.S;
    check('after bringing it over, the world has the 2D stardust, pets (shiny kept, outfit kept), bosses, cards, lessons, eggs and elements',
      S.dust === 815 && S.pets.length === 3 && S.pets[0].sh === 1 && S.pets[0].fit.head === 'sweatband' && S.active === 1 && S.nu === 5 && S.beaten.join() === '1,2' && S.lum.length === 1 &&
      S.learn[L1.id].s === 'learned' && S.learn[L2.id].s === 'needs' && S.free.star === 2 && S.el.H === 40 && S.cr.moon.n === 2 && !S.cr.dad && S.q[C.bank[0].id].b === 3 && S.from2d > 0, JSON.stringify(S).slice(0, 600));
    check('the family crew pet and all names stay out of the world save', !S.pets.some((p) => p.id === 'dad') && !JSON.stringify(got.stored).includes('Test Pilot') && !JSON.stringify(got.stored).includes('Moony') && !JSON.stringify(got.stored).includes('CrewA'));
    check('the world\'s own first quest is not skipped (the Starling egg still waits)', S.hatched === false);
    check('the earlier world save is kept as a backup', got.bak && got.bak.dust === 7, got.bak && got.bak.dust);
    check('the 2D game\'s saves are exactly as they were (no key added, changed or removed)', (await snap2d(pg)) === before);
    await pg.click('#bSet'); await waitFor(pg, () => __w.lx && __w.lx.view === 'settings');
    check('Settings says when the 2D progress was brought in', /2D game progress was brought into this world on/.test(await boxText(pg)));
    await lxClick(pg, '[data-lx=undorestore]'); await sleep(400); if (!JSDOM_MODE) await pg.waitForLoadState('load').catch(() => {}); await ready(pg);
    check('Undo the last restore puts the earlier world progress back', (await pg.evaluate(() => __w.SAVE.dust)) === 7 && (await snap2d(pg)) === before);
    check('same browser: no page errors', pg.errs.length === 0, pg.errs); await pg.close();
  }
  { // 2. A player with a PIN
    const pg = await page(); await pg.goto(FILE + '#wtest'); await ready(pg);
    await pg.evaluate(([reg, st]) => { localStorage.setItem('sqc2.reg', reg); localStorage.setItem('sqc2.p.pk', st); }, [REG(['pk']), JSON.stringify(player2d({ name: 'Locked One', pin: F.pinHash('2468') }))]);
    await pg.click('#bSet'); await waitFor(pg, () => __w.lx && __w.lx.view === 'settings');
    await lxClick(pg, '[data-lx=f2d]');
    const t1 = await boxText(pg), ask = await pg.evaluate(() => !!document.querySelector('#f2dPin') && !(__w.lx.set && __w.lx.set.obj));
    check('a player with a PIN is asked for it before anything is shown', /4-number PIN/.test(t1) && ask && !/815 ✦/.test(t1), t1.slice(-300));
    await pg.fill('#f2dPin', '1111'); await lxClick(pg, '[data-lx=f2dpin]');
    const t2 = await boxText(pg);
    const o2 = await pg.evaluate(() => ({ lx: !!__w.lx, view: __w.lx && __w.lx.view, obj: !!(__w.lx && __w.lx.set && __w.lx.set.obj) }));
    check('a wrong PIN shows nothing and offers no restore', /doesn't match/.test(t2) && !/Yes, restore it/.test(t2) && !o2.obj, { t2: t2.slice(-200), o2 });
    for (let i = 0; i < 4; i++) { await pg.fill('#f2dPin', '000' + i); await lxClick(pg, '[data-lx=f2dpin]'); }
    await pg.fill('#f2dPin', '2468'); await lxClick(pg, '[data-lx=f2dpin]');
    check('after five wrong PINs, even the right one waits a minute', /Too many wrong PINs/.test(await boxText(pg)));
    await pg.evaluate(() => { /* time travel past the wait */ const n = Date.now; Date.now = () => n() + 61000; });
    await pg.fill('#f2dPin', '2468'); await lxClick(pg, '[data-lx=f2dpin]');
    const t3 = await boxText(pg);
    check('the right PIN shows the summary and the restore button', /815 ✦, 3 pets/.test(t3) && /Yes, restore it/.test(t3), t3.slice(-300));
    check('PIN: no page errors', pg.errs.length === 0, pg.errs); await pg.close();
  }
  { // 3. Another browser or the Home Screen app: paste the 2D game's Save Code / backup text
    const pg = await page(); await pg.goto(FILE + '#wtest'); await ready(pg);
    await pg.click('#bSet'); await waitFor(pg, () => __w.lx && __w.lx.view === 'settings');
    const t0 = await boxText(pg);
    check('with no 2D progress in this browser, Settings says how to bring a 2D backup', /no 2D game progress in this browser/.test(t0) && /Choose a 2D backup file/.test(t0), t0.slice(0, 500));
    await pg.fill('#pasteCode', code2d(player2d({ dust: 321 }))); await lxClick(pg, '[data-lx=chkcode]');
    const t1 = await boxText(pg);
    check('a pasted 2D Save Code is recognised and summarised (the world\'s own SQW1 codes still work as before)', /321 ✦, 3 pets/.test(t1) && /from the 2D game/.test(t1) && /Yes, restore it/.test(t1), t1.slice(-300));
    await pg.fill('#pasteCode', 'not a code at all'); await lxClick(pg, '[data-lx=chkcode]');
    const t2 = await boxText(pg);
    check('junk text gives the old error and no restore', /should start with SQW1/.test(t2) && !/Yes, restore it/.test(t2), t2.slice(-200));
    const odd = await pg.evaluate((c) => __w.readSaveCode(c), code2d(player2d({ pets: [{ u: 1, id: 'no-such-creature', sh: false, age: 0, xp: 0, nova: 0, nm: '', needs: [] }], active: 1, nu: 2 })));
    check('a 2D code with creatures the world doesn\'t know keeps the rest and says some parts will be left out', odd.clean && odd.clean.pets.length === 0 && odd.clean.active === null && odd.left === true, odd.sum);
    check('paste: no page errors', pg.errs.length === 0, pg.errs); await pg.close();
  }
  { // 4. Static: offline cache lists the new file; the world still has no other way to touch the 2D saves
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    check('the offline cache includes from2d.js and its version moved on', sw.includes("'from2d.js'") && !sw.includes("'sqc-world-v12-2'"));
    check('the world page never writes or removes a 2D game key', !/(setItem|removeItem)\(\s*['"`](sqc2\.|squishCosmos\.)/.test(html) && !/RKEY|pk2\(/.test(html));
  }
  if (browser) await browser.close();
  console.log(`\n${pass} passed, ${fail} failed (${JSDOM_MODE ? 'jsdom with a three.js stand-in: menus, keys and saves only' : 'Chromium emulation; not Safari or a real phone'})`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
