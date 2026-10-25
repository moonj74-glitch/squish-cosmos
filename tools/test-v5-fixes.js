// v5 review fixes: music, lessons, Galaxy on an iPhone-size screen, eggs/Hydrogen/pets.
const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const URL = 'file://'+require('path').resolve(__dirname,'../squish-cosmos-site/play/index.html')+'#sctest';
const OUT = require('path').join(__dirname,'out')+'/';
let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails++; };
const E = (pg, f, a) => pg.evaluate(f, a);
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  // Safari on iPhone 13 with its toolbars showing: about 390 x 664 of visible page
  const ctx = await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true });
  await ctx.addInitScript(() => {
    // a voice that fails straight away (e.g. a flaky network voice)
    class U { constructor(t) { this.text = t; } }
    window.SpeechSynthesisUtterance = U;
    Object.defineProperty(window, 'speechSynthesis', { value: { speak(u) { setTimeout(() => u.onerror && u.onerror({ error: 'network' }), 20); }, cancel() {}, getVoices() { return []; }, addEventListener() {} }, configurable: true });
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(URL); await pg.waitForTimeout(500);
  await pg.fill('#ob-name', 'Tester'); await pg.fill('#ob-pin', '');
  await pg.click('[data-act=onboardgo]'); await pg.waitForTimeout(400);
  await pg.addStyleTag({ content: '#toasts{display:none!important}' });

  // ---------- music ----------
  await E(pg, () => document.querySelector('[data-tab=settings]').click()); await pg.waitForTimeout(150);
  await pg.click('[data-act=track][data-t=canon]'); await pg.waitForTimeout(400);
  const m0 = await E(pg, () => ({ base: __sc.MUS.base, i: __sc.MUS.i, sorted: __sc.MUS.ev.every((e, k, a) => !k || a[k - 1].t <= e.t) }));
  await pg.waitForTimeout(4000);
  const m1 = await E(pg, () => ({ base: __sc.MUS.base, i: __sc.MUS.i }));
  check('music plays on instead of restarting every second', m1.base === m0.base && m1.i > m0.i + 8, { m0, m1 });
  check('music notes are in time order, so bass lines play', m0.sorted);
  await E(pg, () => { __sc.S.set.music = false; });

  // ---------- lessons ----------
  await E(pg, () => { __sc.S.set.voice = true; document.querySelector('[data-tab=learn]').click(); }); await pg.waitForTimeout(200);
  await pg.click('[data-act=lesson][data-c="o1-gravity"]'); await pg.waitForTimeout(2000);
  check('a failing voice does not race through slides (still on slide 1 after 2 s)', await E(pg, () => __sc.LP && __sc.LP.i === 0));
  await E(pg, () => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  const paused = await E(pg, () => ({ i: __sc.LP.i, p: __sc.LP.paused }));
  await pg.waitForTimeout(6000);
  check('lesson pauses while the app is in the background', paused.p === true && await E(pg, () => __sc.LP.i) === paused.i);
  await E(pg, () => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  check('and picks up again on return', await E(pg, () => __sc.LP && !__sc.LP.paused));
  await pg.click('[data-act=lpclose]'); await pg.waitForTimeout(150);
  await E(pg, () => { __sc.S.set.voice = false; document.querySelector('[data-tab=learn]').click(); }); await pg.waitForTimeout(150);
  await pg.click('[data-act=lesson][data-c="o4-falling"]'); await pg.waitForTimeout(200);
  const probeAt = await E(pg, () => __sc.LP.L.slides.findIndex(s => s[0] === 'probe'));
  for (let k = 0; k < probeAt; k++) { await pg.click('[data-act=lpnext]'); await pg.waitForTimeout(800); }
  check('probe slide has no broken "Try it: undefined" slider', await E(pg, () => __sc.LP.i) === probeAt && !(await pg.$('#lpRange')) && !!(await pg.$('#lpProbe')));
  await pg.click('[data-act=psetv][data-v="0.79"]'); await pg.click('[data-act=ppred][data-p=orbit]'); await pg.click('[data-act=plaunch]'); await pg.waitForTimeout(300);
  await pg.$eval('#lpProbeV', el => { el.value = 1.1; el.dispatchEvent(new Event('input', { bubbles: true })); });
  check('moving the speed slider mid-flight leaves the buttons usable', await E(pg, () => [...document.querySelectorAll('[data-act=ppred],[data-act=psetv]')].every(x => !x.disabled)));
  await pg.click('[data-act=lpclose]'); await pg.waitForTimeout(150);

  // ---------- Galaxy on a phone ----------
  await E(pg, () => { const S = __sc.S; S.dust = 12345; S.pets.push({ u: S.nu++, id: 'moon', sh: false, age: 4, xp: 15, nova: 0, nm: 'Moony', needs: ['hungry', 'sleepy'] }); S.active = S.pets[S.pets.length - 1].u; __sc.save(); document.querySelector('[data-tab=world]').click(); });
  await pg.waitForTimeout(600);
  await pg.screenshot({ path: OUT + 'v5-galaxy-phone.png' });
  const lay = await E(pg, () => { const tb = document.getElementById('tabs').getBoundingClientRect().top; const hud = [...document.querySelectorAll('#hud button')].map(x => Math.round(x.getBoundingClientRect().bottom)); const lc = document.querySelector('#loccard:not([hidden]) button'); return { tb: Math.round(tb), hud, lc: lc ? Math.round(lc.getBoundingClientRect().bottom) : null }; });
  check('Jump/Board/Ride and the place button sit above the tab bar', lay.hud.length > 0 && lay.hud.every(y => y <= lay.tb) && (lay.lc === null || lay.lc <= lay.tb), lay);
  check('Save Code boxes are 16px so iPhone does not zoom in', await E(pg, () => { const t = document.createElement('textarea'); t.className = 't'; document.body.appendChild(t); const f = getComputedStyle(t).fontSize; t.remove(); return f === '16px'; }));
  const cv = await E(pg, () => { const r = __sc.G.c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const cdp = await ctx.newCDPSession(pg);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  await touch('touchStart', [{ x: cv.x, y: cv.y, id: 1 }]);
  await touch('touchMove', [{ x: cv.x - 60, y: cv.y, id: 1 }]); await pg.waitForTimeout(100);
  await touch('touchStart', [{ x: cv.x - 60, y: cv.y, id: 1 }, { x: cv.x + 80, y: cv.y - 40, id: 2 }]); await pg.waitForTimeout(50);
  const own = await E(pg, () => __sc.G.joy && __sc.G.joy.dx < -0.5);
  await touch('touchMove', [{ x: cv.x - 62, y: cv.y, id: 1 }]); await pg.waitForTimeout(50);
  const after = await E(pg, () => __sc.G.joy && { dx: __sc.G.joy.dx, id: __sc.G.joy.id });
  check('a second finger does not steal the joystick (steering continues after the tap lifts)', own && !!after && after.dx < -0.5, { own, after });
  await E(pg, () => { document.querySelector('[data-tab=world]').click(); });
  await touch('touchEnd', []); await pg.waitForTimeout(100);
  check('lifting the finger after the screen re-draws stops the captain', await E(pg, () => !__sc.G.joy));

  // ---------- eggs, Hydrogen, pets ----------
  // pet ages up while an Egg Exam is open: the exam must survive
  await E(pg, () => { __sc.S.free.solar = 2; document.querySelector('[data-tab=eggs]').click(); }); await pg.waitForTimeout(200);
  await pg.click('[data-act=hatch][data-egg=solar][data-free="1"]'); await pg.waitForTimeout(150);
  await E(pg, () => { const p = __sc.S.pets.find(x => x.u === __sc.S.active); p.xp = 19; p.needs = ['hungry']; __sc.completeNeed(p.u, 'hungry'); });
  await pg.waitForTimeout(150);
  check('pet growing up mid-exam does not replace the Egg Exam', await E(pg, () => !!__sc.EX && !!document.querySelector('[data-act=exans]')));
  while (await E(pg, () => __sc.EX && __sc.EX.i < __sc.EX.qs.length)) { await pg.waitForTimeout(420); await pg.click('[data-act=exans][data-i="0"]'); await pg.click('[data-act=exnext]'); }
  // reload on the score screen: the egg hatches with that score, no free retake
  const sc = await E(pg, () => __sc.EX.correct);
  await pg.reload(); await pg.waitForTimeout(800);
  if (await pg.$('[data-act=pickp]')) { await pg.click('[data-act=pickp]'); await pg.waitForTimeout(400); }
  check('reload on the score screen hatches with that score (no free retake)', await E(pg, s => __sc.HX && __sc.HX.res.score === s && !__sc.S.pendEgg, sc), { sc });
  for (let k = 0; k < 3; k++) { await pg.click('#eggstage'); await pg.waitForTimeout(80); }
  await pg.waitForFunction(() => __sc.HX && __sc.HX.phase === 'reveal', null, { timeout: 5000 }); await pg.waitForTimeout(800);
  await pg.click('[data-act=closehatch]'); await pg.waitForTimeout(150);
  await pg.addStyleTag({ content: '#toasts{display:none!important}' });
  // double-tap on Hatch must not answer question 1
  await E(pg, () => document.querySelector('[data-tab=eggs]').click()); await pg.waitForTimeout(200);
  await pg.dblclick('[data-act=hatch][data-egg=solar][data-free="1"]'); await pg.waitForTimeout(150);
  check('double-tapping Hatch does not answer question 1 blind', await E(pg, () => __sc.EX && __sc.EX.pick === null));
  await pg.reload(); await pg.waitForTimeout(800);
  if (await pg.$('[data-act=pickp]')) { await pg.click('[data-act=pickp]'); await pg.waitForTimeout(400); }
  await pg.addStyleTag({ content: '#toasts{display:none!important}' });
  // Nova keeps the shiny, named pet
  await E(pg, () => { const S = __sc.S; for (let k = 0; k < 5; k++) S.pets.push({ u: S.nu++, id: 'comet', sh: k === 0, age: 5, xp: 20, nova: 0, nm: k === 0 ? 'Sparkle' : '', needs: [] }); __sc.makeNova('comet|0'); });
  check('Nova Lab uses plain pets and keeps the shiny named one', await E(pg, () => __sc.S.pets.some(p => p.id === 'comet' && p.sh && p.nm === 'Sparkle' && !p.nova)));
  await E(pg, () => { document.querySelector('[data-act=close]') && document.querySelector('[data-act=close]').click(); });
  // leaving a mission keeps the Hydrogen earned
  await E(pg, () => document.querySelector('[data-tab=missions]').click()); await pg.waitForTimeout(150);
  await pg.click('[data-act=mission][data-o="1"]'); await pg.waitForTimeout(150);
  const H0 = await E(pg, () => __sc.S.el.H || 0);
  for (let k = 0; k < 2; k++) { await pg.waitForTimeout(420); await pg.click(`[data-act=ans][data-i="${await E(pg, () => __sc.R.opts.indexOf(__sc.R.cur.a))}"]`); await pg.click('[data-act=next]'); }
  const hq = await E(pg, () => __sc.R.hq + (__sc.R.hBonus || 0));
  await E(pg, () => document.querySelector('[data-tab=pets]').click()); await pg.waitForTimeout(150);
  const H1 = await E(pg, () => __sc.S.el.H || 0);
  check('tapping away mid-mission keeps the Hydrogen already earned', H1 - H0 >= hq && hq > 0, { H0, H1, hq });
  await E(pg, () => document.querySelector('[data-tab=missions]').click()); await pg.waitForTimeout(150);
  await pg.click('[data-act=mission][data-o="1"]'); await pg.waitForTimeout(150);
  await pg.click('[data-act=quit]'); await pg.waitForTimeout(150);
  check('quitting with nothing answered pays nothing (no free Hydrogen)', await E(pg, () => __sc.S.el.H || 0) === H1);
  // Daily Star when the app resumes the next day without reloading
  const f0 = await E(pg, () => Object.values(__sc.S.free).reduce((a, x) => a + x, 0));
  await E(pg, () => { __sc.S.lastDaily = '2000-01-01'; document.dispatchEvent(new Event('visibilitychange')); });
  check('Daily Star arrives when the app is resumed on a new day', await E(pg, () => Object.values(__sc.S.free).reduce((a, x) => a + x, 0)) === f0 + 1);

  check('no page errors', errs.length === 0, errs);
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})();
