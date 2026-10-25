// Egg reveal drama, sound/haptics hooks and the streak meter, on an iPhone-sized screen.
const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const URL = 'file://'+require('path').resolve(__dirname,'../squish-cosmos-site/play/index.html')+'#sctest';
const OUT = require('path').join(__dirname,'out')+'/';
let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; }; });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await pg.goto(URL); await pg.waitForTimeout(600);
  await pg.fill('#ob-name', 'Tester'); await pg.fill('#ob-pin', '1234');
  await pg.click('[data-act=onboardgo]'); await pg.waitForTimeout(400);
  await pg.addStyleTag({ content: '#toasts{display:none!important}' });

  // streak tier maths
  const tiers = await pg.evaluate(() => [1,2,3,4,5,8,12,16].map(n => [n, __sc.stkReward(n), __sc.stkPct(n)]));
  check('streak rewards at 3/5/8 and every 4 after', JSON.stringify(tiers.map(x => x[1] && x[1].b)) === JSON.stringify([null,null,1,null,2,3,3,3]), tiers);
  check('haptic on by default', await pg.evaluate(() => __sc.S.set.haptic === true));

  // mission: 5 right then 1 wrong
  await pg.click('#tabs [data-tab=missions]'); await pg.waitForTimeout(200);
  await pg.click('[data-act=mission][data-o="1"]'); await pg.waitForTimeout(200);
  const right = () => pg.evaluate(() => __sc.R.opts.indexOf(__sc.R.cur.a));
  for (let k = 1; k <= 5; k++) {
    await pg.waitForTimeout(420); await pg.click(`[data-act=ans][data-i="${await right()}"]`); await pg.waitForTimeout(120);
    if (k === 3) { await pg.screenshot({ path: OUT + 'juice-streak3.png' }); check('tier-up shows at 3', await pg.evaluate(() => !!document.querySelector('.streak.s2.tierup') && /Hot streak/.test(document.querySelector('.event.stk').textContent))); }
    if (k === 5) await pg.screenshot({ path: OUT + 'juice-streak5.png' });
    await pg.click('[data-act=next]'); await pg.waitForTimeout(80);
  }
  check('meter calm on next question', await pg.evaluate(() => { const e = document.querySelector('.streak'); return e.classList.contains('s3') && !e.classList.contains('tierup') && !document.querySelector('.event.stk'); }));
  const wrong = (await right() + 1) % 4;
  await pg.waitForTimeout(420); await pg.click(`[data-act=ans][data-i="${wrong}"]`); await pg.waitForTimeout(120);
  await pg.screenshot({ path: OUT + 'juice-streak-broke.png' });
  const st = await pg.evaluate(() => ({ hb: __sc.R.hBonus, best: __sc.S.stats.bestStreak, broke: !!document.querySelector('.streak.s0.broke'), end: (document.querySelector('.stkend') || {}).textContent }));
  check('bonus hydrogen 1+2 (plus any random +3 comet bonus), best 5, gentle end message', st.hb >= 3 && (st.hb - 3) % 3 === 0 && st.best === 5 && st.broke && /5-answer streak ended/.test(st.end || ''), st);
  check('haptics fired for answers and tier-ups', await pg.evaluate(() => { const v = JSON.stringify(window.__vib); return v.includes('[15]') && v.includes('[20,40,20,40,60]') && v.includes('[35,50,35]'); }));

  // personal best callout
  await pg.click('[data-act=quit]').catch(() => {}); await pg.waitForTimeout(150);
  await pg.click('#tabs [data-tab=missions]'); await pg.waitForTimeout(150);
  await pg.click('[data-act=mission][data-o="1"]'); await pg.waitForTimeout(150);
  for (let k = 1; k <= 6; k++) { await pg.waitForTimeout(420); await pg.click(`[data-act=ans][data-i="${await right()}"]`); await pg.waitForTimeout(60); if (k < 6) { await pg.click('[data-act=next]'); await pg.waitForTimeout(60); } }
  check('new personal best at 6', await pg.evaluate(() => /New personal best: 6/.test(document.querySelector('.fb').textContent)));

  // classic boss quiz shows the meter
  await pg.evaluate(() => { __sc.S.set.explorer = true; });
  await pg.click('[data-act=quit]').catch(() => {}); await pg.waitForTimeout(150);
  await pg.click('#tabs [data-tab=missions]'); await pg.waitForTimeout(150);
  await pg.evaluate(() => document.querySelector('[data-act=boss][data-o="1"]').click()); await pg.waitForTimeout(150);
  await pg.click('[data-act=bossclassic]'); await pg.waitForTimeout(150);
  await pg.waitForTimeout(420); await pg.click(`[data-act=ans][data-i="${await right()}"]`); await pg.waitForTimeout(120);
  await pg.screenshot({ path: OUT + 'juice-boss.png' });
  check('classic boss battle shows the streak meter', await pg.evaluate(() => !!document.querySelector('.panel.boss .streak.s1')));
  await pg.click('[data-act=quit]'); await pg.waitForTimeout(150);
  // egg reveal: force a legendary result to see the big version
  await pg.evaluate(() => { __sc.S.free.solar = 3; });
  await pg.evaluate(() => document.querySelector('[data-tab=eggs]').click()); await pg.waitForTimeout(200);
  await pg.click('[data-act=hatch][data-egg=solar][data-free="1"]'); await pg.waitForTimeout(150);
  while (await pg.evaluate(() => __sc.EX && __sc.EX.i < __sc.EX.qs.length)) {
    const i = await pg.evaluate(() => __sc.EX.opts.indexOf(__sc.EX.qs[__sc.EX.i].a));
    await pg.waitForTimeout(420); await pg.click(`[data-act=exans][data-i="${i}"]`); await pg.click('[data-act=exnext]'); await pg.waitForTimeout(40);
  }
  await pg.click('[data-act=exhatch]'); await pg.waitForTimeout(150);
  await pg.evaluate(() => { const leg = __sc.ALLC[Object.keys(__sc.ALLC).find(k => __sc.ALLC[k].rar === 'legendary')]; __sc.HX.res.c = leg; __sc.HX.res.shiny = false; });
  await pg.click('#eggstage'); await pg.waitForTimeout(150);
  await pg.click('#eggstage'); await pg.waitForTimeout(450);
  await pg.screenshot({ path: OUT + 'juice-egg-glow.png' });
  check('egg glows in rarity colour on tap 2', await pg.evaluate(() => { const e = document.querySelector('#eggstage'); return e.classList.contains('hl2') && /ffd04a/i.test(e.style.cssText); }));
  await pg.click('#eggstage'); await pg.waitForTimeout(700);
  await pg.screenshot({ path: OUT + 'juice-egg-charge.png' });
  check('charge phase for a legendary lasts 1.8s', await pg.evaluate(() => __sc.HX.phase === 'charge' && __sc.HX.dur === 1800 && !!document.querySelector('.eggstage.charge.big .rays')));
  await pg.waitForTimeout(1250);
  await pg.screenshot({ path: OUT + 'juice-egg-reveal.png' });
  check('reveal with particles, banner slam and screen flash', await pg.evaluate(() => __sc.HX.phase === 'reveal' && document.querySelectorAll('.reveal .burst i').length === 28 && !!document.querySelector('.banner.slam')));
  check('big reveal buzz', await pg.evaluate(() => JSON.stringify(window.__vib).includes('[80,60,120,60,220]')));
  await pg.evaluate(() => { const x = document.createElement('button'); x.dataset.act = 'equip'; x.dataset.u = __sc.HX.res.u; document.querySelector('.modal').appendChild(x); x.click(); }); await pg.waitForTimeout(100);
  check('re-render after Equip does not replay the burst', await pg.evaluate(() => !document.querySelector('.reveal .burst') && !document.querySelector('.banner.slam')));

  // skip the charge with a tap (common pet)
  await pg.click('.modal [data-act=hatch][data-egg=solar]'); await pg.waitForTimeout(150);
  while (await pg.evaluate(() => __sc.EX && __sc.EX.i < __sc.EX.qs.length)) {
    await pg.waitForTimeout(420); await pg.click('[data-act=exans][data-i="0"]'); await pg.click('[data-act=exnext]'); await pg.waitForTimeout(40);
  }
  await pg.click('[data-act=exhatch]'); await pg.waitForTimeout(150);
  await pg.evaluate(() => { const u = __sc.ALLC[Object.keys(__sc.ALLC).find(k => __sc.ALLC[k].rar === 'ultra')]; __sc.HX.res.c = u; });
  for (let k = 0; k < 3; k++) { await pg.click('#eggstage'); await pg.waitForTimeout(60); }
  await pg.evaluate(() => document.querySelector('[data-act=eggskip]').click()); await pg.waitForTimeout(50);
  check('a mash-tap right after the 3rd tap does not skip the build-up', await pg.evaluate(() => __sc.HX && __sc.HX.phase === 'charge'));
  await pg.waitForTimeout(500);
  const before = await pg.evaluate(() => { const ms = performance.now() - __sc.HX.t0; document.querySelector('[data-act=eggskip]').click(); return ms; });
  check('a deliberate tap skips the charge', before < 1700 && await pg.evaluate(() => __sc.HX && __sc.HX.phase === 'reveal'), { tappedAtMs: Math.round(before) });
  check('reveal buttons are locked for a moment so mashing cannot buy another egg', await pg.evaluate(() => [...document.querySelectorAll('.modal button')].every(b => b.disabled)));
  await pg.waitForTimeout(750);
  check('then they unlock', await pg.evaluate(() => [...document.querySelectorAll('.modal button')].every(b => !b.disabled)));
  await pg.click('[data-act=closehatch]'); await pg.waitForTimeout(100);

  // settings toggle
  await pg.click('#tabs [data-tab=settings]').catch(async () => { await pg.evaluate(() => document.querySelector('[data-tab=settings]').click()); });
  await pg.waitForTimeout(150);
  await pg.click('[data-act=toggle][data-k=haptic]'); await pg.waitForTimeout(100);
  await pg.screenshot({ path: OUT + 'juice-settings.png', fullPage: true });
  check('Vibration toggle turns haptics off', await pg.evaluate(() => __sc.S.set.haptic === false && !document.querySelector('[data-k=haptic]').classList.contains('on')));

  check('no page errors', errs.length === 0, errs);
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
  await b.close();
  process.exit(fails ? 1 : 0);
})();
