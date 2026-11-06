// First minutes on a phone and answer feedback (Nov 2026): the "No pet yet!" card no longer squeezes its text
// into a one-word column and hides the galaxy; after a miss the right answer is said in words; the feedback and
// its Next button scroll into view above the tab bar and take keyboard focus; a held Enter/Space cannot skip
// feedback; question and creature ids are exactly those of main 7304ce7 (tools/fixtures/ids-7304ce7.json).
// Second pass: welcome toast, place card, Egg Exam tip/lesson pointer/marks, first hatch to the Galaxy, lesson stardust,
// pet-quiz guard. Emulated devices in Chromium only (not Safari, not a real phone).
const { chromium, devices } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '../squish-cosmos-site/play/index.html') + '#sctest';
const IDS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/ids-7304ce7.json'), 'utf8'));
let pass = 0, fail = 0;
const check = (name, ok, extra) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || extra === undefined ? '' : '  :: ' + JSON.stringify(extra))); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  for (const dev of ['iPhone 13', 'iPhone SE', 'iPad Mini']) {
    const ctx = await b.newContext({ ...devices[dev] }); const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await pg.goto(URL); await sleep(700);
    if (dev === 'iPhone 13') {
      const ids = await pg.evaluate(() => ({ q: Object.values(__sc.ALLQ).flat().map((q) => q.id), c: Object.keys(__sc.ALLC) }));
      check('Question ids and their order are unchanged from main (' + IDS.q.length + ')', JSON.stringify(ids.q) === JSON.stringify(IDS.q));
      check('Creature ids are unchanged from main (' + IDS.c.length + ')', JSON.stringify(ids.c) === JSON.stringify(IDS.c));
    }
    await pg.fill('#ob-name', 'Tess'); await pg.click('[data-act=onboardgo]'); await sleep(600);
    const card = await pg.evaluate(() => { const c = document.querySelector('.petbar.empty'), i = c.querySelector('.info'), w = document.querySelector('#view canvas');
      const r = c.getBoundingClientRect(), ir = i.getBoundingClientRect(), wr = w ? w.getBoundingClientRect() : { top: innerHeight, bottom: innerHeight };
      return { h: r.height, vh: innerHeight, textShare: ir.width / r.width, textW: ir.width, cardW: r.width, worldShown: Math.max(0, Math.min(innerHeight, wr.bottom) - Math.max(0, wr.top)) }; });
    // On a phone the button goes under the text; on a tablet text and button share one row. Either way the text column
    // is wide (it was about 85 px on a phone) and the card stays compact.
    check(dev + ': the "No pet yet!" card gives its text a wide column and stays compact', card.textW >= Math.min(card.cardW * 0.6, 280) && card.h < card.vh * 0.42, card);
    check(dev + ': the galaxy is visible on the first screen', card.worldShown > card.vh * 0.35, card);
    // Arriving at the Galaxy from a scrolled-down screen: Jump stays above the tab bar (it used to slip behind it).
    await pg.evaluate(() => { const S = __sc.S; S.pets.push({ u: S.nu++, id: 'moon', sh: false, age: 4, xp: 15, nova: 0, nm: 'Moony', needs: ['hungry', 'sleepy'] }); S.active = S.pets[S.pets.length - 1].u; });
    await pg.click('#tabs [data-tab=learn]'); await sleep(300);
    await pg.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await sleep(200);
    await pg.click('#tabs [data-tab=world]'); await sleep(400);
    const hud = await pg.evaluate(() => ({ tb: document.getElementById('tabs').getBoundingClientRect().top, hud: [...document.querySelectorAll('#hud button')].map((x) => x.getBoundingClientRect().bottom) }));
    check(dev + ': coming back to the Galaxy from a scrolled screen keeps Jump above the tab bar', hud.hud.length > 0 && hud.hud.every((y) => y <= hud.tb), hud);
    // A mission: one miss, then one right answer.
    await pg.click('#tabs [data-tab=missions]'); await sleep(250);
    await pg.click('[data-act=mission][data-o="1"]'); await sleep(450);
    const wrong = await pg.evaluate(() => __sc.R.opts.findIndex((o) => o !== __sc.R.cur.a));
    await pg.click(`[data-act=ans][data-i="${wrong}"]`); await sleep(900);
    const m = await pg.evaluate(() => { const n = document.querySelector('.fb [data-act=next]'), r = n.getBoundingClientRect(), nav = document.getElementById('tabs').getBoundingClientRect();
      return { next: [r.top, r.bottom], navTop: nav.top, focused: document.activeElement === n, verdict: document.querySelector('.fb .verdict').textContent, right: (document.querySelector('.fb .rightans') || {}).textContent, want: 'The right answer: ' + __sc.R.cur.a, hint: (document.querySelector('.learnhint') || {}).textContent || '' }; });
    check(dev + ': after a miss the right answer is said in words', m.right === m.want, m);
    check(dev + ': a miss is "Not quite." or "Good try!" (never "Close one!")', ['Not quite.', 'Good try!'].includes(m.verdict), m.verdict);
    check(dev + ': Next is on screen above the tab bar and has keyboard focus', m.next[0] >= 0 && m.next[1] <= m.navTop && m.focused, m);
    check(dev + ': the lesson line says where the lesson is', !m.hint || /^📘 Learn more in the Learn Zone lesson “.+” \(Learn tab\)\.$/.test(m.hint), m.hint);
    const i0 = await pg.evaluate(() => __sc.R.i);
    await pg.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true })));
    await pg.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat: true, bubbles: true, cancelable: true })));
    check(dev + ': a held Enter or Space (key repeat) does not skip the feedback', await pg.evaluate((i) => __sc.R.i === i && __sc.R.answered, i0));
    await pg.keyboard.press('Enter'); await sleep(450);
    check(dev + ': one Enter press goes to the next question', await pg.evaluate((i) => __sc.R.i === i + 1 && !__sc.R.answered, i0));
    const right = await pg.evaluate(() => __sc.R.opts.indexOf(__sc.R.cur.a));
    await pg.click(`[data-act=ans][data-i="${right}"]`); await sleep(500);
    check(dev + ': a right answer shows no "right answer" line', await pg.evaluate(() => !document.querySelector('.fb .rightans') && document.querySelector('.fb.ok')));
    // Feedback taller than the free space (question 4-7 is one of the longest): Next stays pinned above the tab bar.
    await pg.evaluate(() => { const R = __sc.R; R.list.splice(R.i + 1, 0, __sc.ALLQ[4].find((q) => q.id === '4-7')); document.querySelector('[data-act=next]').click(); }); await sleep(450);
    const lw = await pg.evaluate(() => __sc.R.opts.findIndex((o) => o !== __sc.R.cur.a));
    await pg.click(`[data-act=ans][data-i="${lw}"]`); await sleep(900);
    const lm = await pg.evaluate(() => { const n = document.querySelector('.fb [data-act=next]'), r = n.getBoundingClientRect(); return { id: __sc.R.cur.id, next: [Math.round(r.top), Math.round(r.bottom)], navTop: Math.round(document.getElementById('tabs').getBoundingClientRect().top), focused: document.activeElement === n }; });
    check(dev + ': long feedback (4-7): Next is on screen above the tab bar and has focus', lm.id === '4-7' && lm.next[0] >= 0 && lm.next[1] <= lm.navTop && lm.focused, lm);
    await pg.click('[data-act=quit]'); await sleep(300);
    // Egg Exam in the pop-up: miss question 1.
    await pg.click('#tabs [data-tab=eggs]'); await sleep(300);
    await pg.click('[data-act=hatch][data-egg=solar][data-free="1"]'); await sleep(500);
    const ew = await pg.evaluate(() => __sc.EX.opts.findIndex((o) => o !== __sc.EX.qs[__sc.EX.i].a));
    await pg.click(`[data-act=exans][data-i="${ew}"]`); await sleep(900);
    const e = await pg.evaluate(() => { const n = document.querySelector('#overlay [data-act=exnext]'), r = n.getBoundingClientRect(); return { next: [r.top, r.bottom], vh: innerHeight, focused: document.activeElement === n, right: (document.querySelector('#overlay .rightans') || {}).textContent, want: 'The right answer: ' + __sc.EX.qs[__sc.EX.i].a }; });
    check(dev + ': Egg Exam miss says the right answer, and Next is on screen with focus', e.right === e.want && e.next[0] >= 0 && e.next[1] <= e.vh && e.focused, e);
    await pg.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true })));
    check(dev + ': Egg Exam: a key repeat does not move on', await pg.evaluate(() => __sc.EX && __sc.EX.i === 0 && __sc.EX.pick !== null));
    check(dev + ': no page errors', errs.length === 0, errs);
    await ctx.close();
  }

  // ---- First ten minutes, second pass (Nov 2026, on top of v7.1) ----
  // The welcome toast no longer repeats the card; the place card's action button is visible without scrolling the card
  // (and clear of Jump and the tab bar, also on a phone held sideways after scrolling); the Egg Exam tip shows once;
  // an exam miss points to its lesson; each next question starts at the top; answered buttons carry a mark and
  // spoken text; the first hatch leads to the Galaxy; lesson rows show their stardust; the pet quiz has the 400 ms guard.
  for (const dev of ['iPhone SE', 'iPhone 13', 'iPhone 13 landscape', 'iPad Mini']) {
    const ctx = await b.newContext({ ...devices[dev] }); const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await pg.goto(URL); await sleep(700);
    await pg.fill('#ob-name', 'Tess'); await pg.click('[data-act=onboardgo]'); await sleep(250);
    const toasts = await pg.evaluate(() => [...document.querySelectorAll('.toast')].map((t) => t.textContent));
    check(dev + ': the welcome toast greets the captain and does not repeat the card', toasts.includes('Welcome aboard, Captain Tess!') && !toasts.some((t) => /Star Nursery/.test(t)), toasts);
    await pg.click('[data-act=loc][data-loc=nursery]');
    await pg.waitForFunction(() => { const c = document.getElementById('loccard'); return c && !c.hidden && /Star Nursery/.test(c.textContent) && c.querySelector('button'); }, null, { timeout: 30000 });
    await pg.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await sleep(400);
    const lc = await pg.evaluate(() => { const c = document.getElementById('loccard'), bt = c.querySelector('button'), r = bt.getBoundingClientRect(), cr = c.getBoundingClientRect(), j = document.querySelector('#hud .jump').getBoundingClientRect(), tb = document.getElementById('tabs').getBoundingClientRect();
      return { label: bt.textContent, btn: [r.top, r.bottom], card: [cr.top, cr.bottom], cardRight: cr.right, jumpLeft: j.left, jumpBottom: j.bottom, tabTop: tb.top, scroll: c.scrollTop }; });
    check(dev + ': at the Star Nursery the "Hatch your free egg" button shows in full, and the card clears Jump and the tab bar',
      lc.label === 'Hatch your free egg' && lc.btn[0] >= lc.card[0] && lc.btn[1] <= lc.card[1] - 2 && lc.scroll === 0 && lc.cardRight <= lc.jumpLeft && lc.card[1] <= lc.tabTop && lc.jumpBottom <= lc.tabTop, lc);
    if (dev !== 'iPhone 13') { check(dev + ': no page errors (place card)', errs.length === 0, errs); await ctx.close(); continue; }
    // iPhone 13: Egg Exam, hatch, Learn Zone, pet quiz
    await pg.click('#loccard button'); await sleep(300);
    await pg.click('[data-act=hatch][data-egg=solar][data-free="1"]');
    for (let i = 0; i < 5; i++) {
      await sleep(450);
      const tip = await pg.evaluate(() => /better your chance at a super rare pet/.test(document.getElementById('overlay').textContent));
      if (i < 2) check(`iPhone 13: Egg Exam tip ${i === 0 ? 'shows on question 1' : 'is not repeated on question 2'}`, i === 0 ? tip : !tip);
      const k = await pg.evaluate((miss) => { const E = __sc.EX, a = E.opts.indexOf(E.qs[E.i].a); return miss ? (a + 1) % E.opts.length : a; }, i === 0);
      await pg.click(`#overlay [data-act=exans][data-i="${k}"]`); await sleep(700);
      if (i === 0) {
        const f = await pg.evaluate(() => { const o = document.getElementById('overlay'); return { hint: (o.querySelector('.learnhint') || {}).textContent || '', lesson: !!(__sc.LESSON && Object.keys(__sc.LESSON).length),
          sr: [...o.querySelectorAll('.ans .sronly')].map((x) => x.textContent.trim()).sort(), mark: [getComputedStyle(o.querySelector('.ans.right .key'), '::after').content, getComputedStyle(o.querySelector('.ans.wrong .key'), '::after').content] }; });
        check('iPhone 13: an Egg Exam miss points to its Learn Zone lesson', /^📘 Learn more in the Learn Zone lesson “.+” \(Learn tab\)\.$/.test(f.hint), f);
        check('iPhone 13: answered buttons are marked ✓ / ✗ and say so to a screen reader', f.mark[0] === '"✓"' && f.mark[1] === '"✗"' && JSON.stringify(f.sr) === JSON.stringify(['(correct answer)', '(your answer, not correct)']), f);
      }
      await pg.click('#overlay [data-act=exnext]'); await sleep(150);
      if (i < 4) { const top = await pg.evaluate(() => document.getElementById('overlay').scrollTop); if (i === 0) check('iPhone 13: the next Egg Exam question starts at the top of the pop-up', top === 0, top); }
    }
    await pg.click('#overlay [data-act=exhatch]');
    for (let t = 0; t < 3; t++) { await sleep(t === 2 ? 600 : 300); await pg.click('#overlay [data-act=eggtap]').catch(() => {}); }
    await pg.waitForSelector('#overlay [data-act=hatchworld]', { timeout: 20000 }); await sleep(800);
    check('iPhone 13: the first hatch offers "Go to the Galaxy ▶"', (await pg.textContent('#overlay [data-act=hatchworld]')) === 'Go to the Galaxy ▶');
    await pg.click('#overlay [data-act=hatchworld]'); await sleep(500);
    check('iPhone 13: it closes the reveal and opens the Galaxy', await pg.evaluate(() => document.getElementById('overlay').hidden && !!document.querySelector('.world')));
    await pg.click('#tabs [data-tab=learn]'); await sleep(300);
    const lz = await pg.evaluate(() => { const rows = [...document.querySelectorAll('.lrow')]; return { first: rows[0] && rows[0].textContent, orbitTest: (document.querySelector('[data-act=ltestorbit]') || {}).className }; });
    check('iPhone 13: lesson rows show their first-clear stardust, and orbit test-out is a secondary button', /\+60 ✦/.test(lz.first || '') && /\bghost\b/.test(lz.orbitTest || ''), lz);
    // pet quiz (Star School): a tap within 400 ms of the question appearing is ignored, like the other quizzes
    await pg.evaluate(() => { const S = __sc.S, p = S.pets.find((x) => x.u === S.active); p.needs = ['curious']; __sc.save(); });
    await pg.click('#tabs [data-tab=world]'); await sleep(300); await pg.click('[data-act=need][data-n=curious]');
    await pg.waitForFunction(() => __sc.PQ && !document.getElementById('overlay').hidden, null, { timeout: 30000 });
    await pg.evaluate(() => document.querySelector('#overlay [data-act=pqans]').click());
    const early = await pg.evaluate(() => __sc.PQ.pick);
    await sleep(450); const pw = await pg.evaluate(() => __sc.PQ.opts.findIndex((o) => o !== __sc.PQ.q.a));
    await pg.click(`#overlay [data-act=pqans][data-i="${pw}"]`); await sleep(700);
    const pq = await pg.evaluate(() => { const o = document.getElementById('overlay'), n = o.querySelector('[data-act=pqdone]').getBoundingClientRect(); return { pick: __sc.PQ.pick, right: (o.querySelector('.rightans') || {}).textContent, want: 'The right answer: ' + __sc.PQ.q.a, next: n.bottom, vh: innerHeight, focused: document.activeElement === o.querySelector('[data-act=pqdone]') }; });
    check('iPhone 13: Star School ignores a tap in the first 400 ms, then a miss says the right answer with Continue on screen', early === null && pq.pick === pw && pq.right === pq.want && pq.next <= pq.vh && pq.focused, { early, ...pq });
    check('iPhone 13: no page errors (first ten minutes)', errs.length === 0, errs);
    await ctx.close();
  }
  await b.close();
  console.log(`${pass} passed, ${fail} failed (Chromium device emulation; not Safari or a real phone)`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('FAIL ' + e.message); process.exit(1); });
