// Save safety (v5, updated for the v6.2 save design): old tabs can't overwrite newer progress, Settings restore never replaces a player,
// an unfinished Egg Exam is refunded, reset still works, restored names stay unique, blocked saves warn.
const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const URL = 'file://'+require('path').resolve(__dirname,'../squish-cosmos-site/play/index.html')+'#sctest';
let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails++; };
const toasts = pg => pg.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | '));
async function boot(pg, name, pin) { await pg.goto(URL); await pg.waitForTimeout(500); if (!(await pg.$('#ob-name'))) { await pg.click('.modal [data-act=newp]'); await pg.waitForTimeout(300); } await pg.fill('#ob-name', name); await pg.fill('#ob-pin', pin); await pg.click('[data-act=onboardgo]'); await pg.waitForTimeout(300); }
async function pick(pg, name, pin) {
  if (pg.url() === URL) await pg.reload(); else await pg.goto(URL);
  await pg.waitForTimeout(500);
  await pg.evaluate(n => { const b = [...document.querySelectorAll('[data-act=pickp]')].find(x => x.querySelector('.nm').textContent.replace('🔒 ', '') === n); if (b) b.click(); }, name);
  await pg.waitForTimeout(150); if (await pg.$('#pin-in')) { await pg.fill('#pin-in', pin); await pg.click('#pin-go'); } await pg.waitForTimeout(300);
}
const stored = async (pg, nm) => { await pg.evaluate(() => __sc.flushSaves()); return pg.evaluate(n => { const r = JSON.parse(localStorage.getItem('sqc2.reg') || '{"players":[]}'); const m = r.players.find(x => x.name === n); return m ? JSON.parse(localStorage.getItem('sqc2.p.' + m.id)) : null; }, nm); };
const names = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('sqc2.reg')).players.map(x => x.name).sort());
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  // galaxy stardust orbs add stardust at random moments; switch them off so balances are exact
  await ctx.addInitScript(() => addEventListener('DOMContentLoaded', () => { try { Object.defineProperty(window.__sc.G, 'orbs', { get: () => [], set: () => {} }); } catch (e) {} }));
  const errs = [];
  const A = await ctx.newPage(); A.on('pageerror', e => errs.push('A ' + e.message));
  await boot(A, 'Penny', '1234');
  await A.evaluate(() => { __sc.S.dust = 150; __sc.save(); });

  // 1. another tab saves newer progress; this tab must load it, not overwrite it
  const B = await ctx.newPage(); B.on('pageerror', e => errs.push('B ' + e.message));
  await pick(B, 'Penny', '1234');
  await B.evaluate(() => { const S = __sc.S; S.dust = 7777; S.pets.push({ u: S.nu++, id: 'cuddlefox', sh: false, age: 0, xp: 0, nova: 0, nm: '', needs: [] }); __sc.save(); });
  await A.waitForTimeout(400);
  const a1 = await A.evaluate(() => ({ dust: __sc.S.dust, fox: __sc.S.pets.some(p => p.id === 'cuddlefox') }));
  check('open tab picks up progress saved in another tab', a1.dust >= 7777 && a1.fox, a1);
  await B.close();
  await A.evaluate(() => __sc.save());
  await A.waitForTimeout(200);
  const s1 = await stored(A, 'Penny');
  check('nothing overwrote the newer save', s1.dust >= 7777 && s1.pets.some(p => p.id === 'cuddlefox'), { dust: s1.dust });
  // a tab that missed the event (e.g. iPhone suspended it) still refuses to overwrite on its next save
  await A.evaluate(() => { const id = __sc.PID; const st = JSON.parse(localStorage.getItem('sqc2.p.' + id)); st.dust = 9999; st.rev = (st.rev || 0) + 5; localStorage.setItem('sqc2.p.' + id, JSON.stringify(st)); __sc.S.dust = 1; __sc.save(); });
  await A.waitForTimeout(300);
  const st1 = await A.evaluate(() => ({ kept: JSON.parse(localStorage.getItem('sqc2.rec.' + __sc.PID) || '[]').map(c => JSON.parse(c.json).dust), paused: !!__sc.PAUSED[__sc.PID], modal: /Changed in another window/.test(document.querySelector('#overlay').textContent) }));
  check('stale tab does not save over newer progress; its unsaved change is kept and saving pauses visibly', (await stored(A, 'Penny')).dust === 9999 && st1.kept[0] === 1 && st1.paused && st1.modal, st1);
  await A.evaluate(() => document.querySelector('[data-act=cfload]').click()); await A.waitForTimeout(200);
  check('   "Load the saved progress" then loads the newer copy', await A.evaluate(() => __sc.S.dust === 9999));

  // 2. Settings restore adds a separate player
  const code = await A.evaluate(() => { const o = JSON.parse(JSON.stringify(__sc.S)); o.name = 'Penny'; o.dust = 4321; o.pin = ''; return btoa(unescape(encodeURIComponent(JSON.stringify(o)))); });
  await A.evaluate(() => document.querySelector('[data-tab=settings]').click()); await A.waitForTimeout(200);
  await A.fill('#loadcode', code.slice(0, 40) + ' ' + code.slice(40)); // Read the restored player in the same step as the Restore tap, before any animation frame can run
  // (on the Galaxy the captain can pick up stray stardust a moment later), so the balance must be exact.
  const restored = await A.evaluate(() => { document.querySelector('[data-act=import]').click(); return { name: __sc.S.name, dust: __sc.S.dust }; });
  restored.saved = (await stored(A, restored.name) || {}).dust;
  await A.waitForTimeout(300);
  const nm2 = await names(A);
  const orig = await stored(A, 'Penny');
  check('Settings restore keeps the current player and adds the code as "Penny 2"', JSON.stringify(nm2) === '["Penny","Penny 2"]' && orig.dust === 9999 && restored.name === 'Penny 2' && restored.dust === 4321 && restored.saved === 4321, { restored, nm2, origDust: orig.dust, cur: await A.evaluate(() => [__sc.S.name, __sc.S.dust]), t: await toasts(A) });
  await A.evaluate(() => document.querySelector('[data-tab=settings]').click()); await A.waitForTimeout(150);
  await A.fill('#loadcode', code); await A.click('[data-act=import]'); await A.waitForTimeout(300);
  await A.evaluate(() => __sc.flushSaves());
  check('restoring again gives "Penny 3", never two players with the same name', JSON.stringify(await names(A)) === '["Penny","Penny 2","Penny 3"]');

  // 3. leaving an Egg Exam part-way refunds it
  await pick(A, 'Penny', '1234');
  await A.waitForTimeout(4500);
  const before = await A.evaluate(() => ({ free: __sc.S.free.solar || 0, dust: __sc.S.dust }));
  await A.evaluate(() => { __sc.S.free.solar = (__sc.S.free.solar || 0) + 1; __sc.save(); document.querySelector('[data-tab=eggs]').click(); });
  await A.waitForTimeout(200);
  await A.click('[data-act=hatch][data-egg=solar][data-free="1"]'); await A.waitForTimeout(150);
  await A.waitForTimeout(420); await A.click('[data-act=exans][data-i="0"]'); await A.waitForTimeout(100);
  const mid = await stored(A, 'Penny');
  await pick(A, 'Penny', '1234');
  await A.waitForTimeout(4700);
  const after = await A.evaluate(() => ({ free: __sc.S.free.solar || 0, pend: !!__sc.S.pendEgg }));
  check('unfinished Egg Exam: free egg comes back after a reload', !!mid.pendEgg && after.free === before.free + 1 && !after.pend && /refunded/.test(await toasts(A)), { before, after });
  await A.evaluate(() => { __sc.S.dust = 500; __sc.save(); document.querySelector('[data-tab=eggs]').click(); }); await A.waitForTimeout(150);
  await A.click('[data-act=hatch][data-egg=solar]:not([data-free])'); await A.waitForTimeout(150);
  while (await A.evaluate(() => __sc.EX && __sc.EX.i < __sc.EX.qs.length)) { await A.waitForTimeout(420); await A.click('[data-act=exans][data-i="0"]'); await A.click('[data-act=exnext]'); await A.waitForTimeout(30); }
  await A.click('[data-act=exhatch]'); await A.waitForTimeout(100);
  const done = await stored(A, 'Penny');
  check('finished Egg Exam: no refund owed, egg paid for once', !done.pendEgg && done.dust === 400, { dust: done.dust });
  for (let k = 0; k < 3; k++) { await A.click('#eggstage'); await A.waitForTimeout(80); }
  await A.waitForFunction(() => __sc.HX && __sc.HX.phase === 'reveal', null, { timeout: 5000 }); await A.waitForTimeout(800);
  await A.click('[data-act=closehatch]'); await A.waitForTimeout(150);

  // 4. Reset player still works (the new save counter must not undo it)
  await A.evaluate(() => document.querySelector('[data-tab=settings]').click()); await A.waitForTimeout(150);
  await A.click('[data-act=reset]'); await A.waitForTimeout(100); await A.click('[data-act=resetyes]'); await A.waitForTimeout(300);
  const rs = await stored(A, 'Penny').catch(() => null);
  const rlist = await names(A);
  check('Reset player starts fresh and stays reset', await A.evaluate(() => !__sc.S.onboarded && __sc.S.pets.length === 0) && !/another window/.test(await toasts(A)), { rlist });

  // 5. blocked storage warns instead of failing silently
  const C = await ctx.newPage(); C.on('pageerror', e => errs.push('C ' + e.message));
  await boot(C, 'Blocked', '');
  await C.evaluate(() => { Storage.prototype.setItem = function () { throw new Error('QuotaExceededError'); }; __sc.S.dust++; __sc.save(); });
  await C.waitForTimeout(300);
  check('a failed save shows a warning toast', /isn't saving/.test(await toasts(C)));

  check('no page errors', errs.length === 0, errs);
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})();
