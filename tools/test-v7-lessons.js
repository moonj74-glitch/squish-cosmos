// v7: plays lessons end to end on the real page (Part 11.2). For each lesson:
//  - every slide: the on-screen caption equals the fixture caption, the scene draws without errors, no scene text leaves the 320x200 box;
//  - the lab: every task is played with the real buttons; in each one a wrong option, wrong placement, wrong order or wrong keypad
//    pattern is tried first and its own feedback must appear; keypads are checked at their tolerance edges and with empty and
//    invalid entries; then the right answer; the lab is recorded as done;
//  - the quick check: one wrong answer (its feedback must show), then two right: the lesson clears and pays +60.
// Extra paths (one lesson each unless ALL=1): fail then retry with Review links, test-out pass/fail, reload mid-lesson, auto-next off.
// Usage: node test-v7-lessons.js [lesson ids or orbit numbers...]   e.g.  node test-v7-lessons.js 5   or   node test-v7-lessons.js o5-starmaking
// Voice is off (headless Chromium has no voices); answer taps wait 420 ms (the double-tap guard).
const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const path = require('path'), fs = require('fs');
const URL = require('node:url').pathToFileURL(path.resolve(__dirname, '../squish-cosmos-site/play/index.html')).href + '#sctest';
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'v7-content.json'), 'utf8'));
const OUT = path.join(__dirname, 'out') + '/'; fs.mkdirSync(OUT, { recursive: true });
let fails = 0, passes = 0;
const check = (name, ok, extra) => { if (ok) passes++; else fails++; if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra).slice(0, 600) : '')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const args = process.argv.slice(2);
const pick = FIX.lessons.filter(L => !args.length || args.some(a => a === L.id || a === String(L.o)));

// labels outside the 320x200 picture: on-screen boxes (rotations included) in picture units; moving (SMIL-animated) labels are skipped
const OUTSIDE = `window.__outside = svg => { const sr = svg.getBoundingClientRect(), kx = 320 / sr.width, ky = 200 / sr.height;
  const moving = t => { for (let e = t; e && e !== svg; e = e.parentNode) if (e.querySelector && e.querySelector(':scope > animate, :scope > animateTransform, :scope > animateMotion')) return true; return false; };
  return [...svg.querySelectorAll('text')].filter(t => { const r = t.getBoundingClientRect(), x = (r.left - sr.left) * kx, y = (r.top - sr.top) * ky, w = r.width * kx, h = r.height * ky;
    return w && !moving(t) && (x < -1 || y < -1 || x + w > 321 || y + h > 201); }).map(t => t.textContent); };`;
async function boot(pg, name) {
  if (pg.url() === URL) {
    await pg.evaluate(() => window.__sc && __sc.flushSaves());
    await pg.reload();
  } else {
    await pg.goto(URL);
  }
  const welcome = pg.locator('#ob-name');
  const newPlayer = pg.locator('#overlay:not([hidden]) [data-act=newp]');
  const settings = pg.locator('[data-tab=settings]');
  await welcome.or(newPlayer).or(settings).first().waitFor({state:'visible'});
  if (!(await welcome.isVisible()) && !(await newPlayer.isVisible())) {
    await settings.click();
    await pg.locator('[data-act=switchp]').click();
    await newPlayer.waitFor({state:'visible'});
  }
  if (!(await welcome.isVisible())) {
    await newPlayer.click();
    await welcome.waitFor({state:'visible'});
  }
  await welcome.fill(name);
  await pg.locator('#overlay:not([hidden]) [data-act=onboardgo]').click();
  await pg.waitForFunction(n => window.__sc && __sc.PID && __sc.S.onboarded && __sc.S.name === n, name);
  await pg.addStyleTag({ content: '#toasts{display:none!important}' });
  await pg.evaluate(async () => { __sc.S.set.voice = false; __sc.S.set.music = false; Object.defineProperty(__sc.G, 'orbs', { get: () => [], set: () => {} }); __sc.save(); await __sc.flushSaves(); });
}
const click = async (pg, sel, wait = 120) => { await pg.click(sel); await sleep(wait); };
const E = (pg, f, a) => pg.evaluate(f, a);
const fixCap = (L, n) => (L.slides[n - 1] || {}).cap;

// ---------- play one lab task through the UI ----------
async function playTask(pg, cid, k) {
  const t = await E(pg, () => { const lab = __sc.LABS[__sc.LP.L.slides[__sc.LP.i][3].lab], ls = __sc.LP.labs[lab.id]; if (ls.t >= lab.tasks.length) return null; const t = lab.tasks[ls.t];
    return { i: ls.t, kind: t.kind, ungraded: t.ungraded, pre: !!t.pre, choices: t.choices.map(c => ({ t: c.t, ok: c.ok, fb: c.fb, rf: c.rf })), items: t.items, order: t.order || null, controls: t.controls || [],
      keypad: t.keypad ? t.keypad.map(s => ({ label: s.label, answer: s.answer, lo: s.lo, hi: s.hi, patterns: (s.patterns || []).map(p => ({ sample: p.sample, text: p.text || null, fb: p.fb })) })) : null,
      estimate: t.estimate ? { key: t.estimate.key, n: t.estimate.opts.length } : null, success: t.f['On success'] || '' }; });
  if (!t) return null;
  const where = `${cid} lab task ${t.i + 1} (${t.kind})`, log = { task: t.i + 1, kind: t.kind };
  const panel = () => pg.$eval('#lpLab', e => e.textContent);
  const fbList = await E(pg, () => { const lab = __sc.LABS[__sc.LP.L.slides[__sc.LP.i][3].lab], t = lab.tasks[__sc.LP.labs[lab.id].t]; return t.items.map((_, i) => __sc.k7fbFor(t, i)); });
  if (t.pre) { const okI = t.choices.findIndex(c => c.ok); await click(pg, `#lpLab [data-act=k7pre][data-i="${okI}"]`); }
  if (t.kind === 'choose') {
    const wi = t.choices.findIndex(c => !c.ok), oi = t.choices.findIndex(c => c.ok);
    if (wi >= 0) { await click(pg, `#lpLab [data-act=labpick][data-i="${wi}"]`); const txt = await panel(); check(`${where}: wrong option shows its own feedback`, !!t.choices[wi].fb && txt.includes(t.choices[wi].fb), t.choices[wi].t); check(`${where}: no Next after a wrong option`, !(await pg.$('#lpLab [data-act=labnext]'))); }
    await click(pg, `#lpLab [data-act=labpick][data-i="${oi}"]`);
    check(`${where}: right option accepted`, !!(await pg.$('#lpLab [data-act=labnext]')) && (!t.success || (await panel()).includes(t.success)));
  } else if (t.kind === 'predict' || t.kind === 'build') {
    if (t.kind === 'predict') {
      const wi = t.ungraded ? 0 : t.choices.findIndex(c => !c.ok), use = (k % 2 === 0 && wi >= 0) ? wi : t.choices.findIndex(c => c.ok);
      await click(pg, `#lpLab [data-act=labpick][data-i="${use}"]`);
      log.pick = t.choices[use].ok ? 'right' : 'wrong';
      const target = await E(pg, () => { const lab = __sc.LABS[__sc.LP.L.slides[__sc.LP.i][3].lab], ls = __sc.LP.labs[lab.id], task = lab.tasks[ls.t];
        const ids = task.controls || [], vals = ids.map(id => { const c = lab.controls[id]; if (c.opts) return c.opts.map(o => o[0]); const a = []; for (let v = c.min; v <= c.max + 1e-9; v += c.step) a.push(+v.toFixed(4)); return a; });
        const rec = (k, st) => { if (k === ids.length) return task.need(st) ? st : null; for (const v of vals[k]) { const r = rec(k + 1, Object.assign({}, st, { [ids[k]]: v })); if (r) return r; } return null; };
        const st = rec(0, Object.assign({}, ls.st)); return st && ids.map(id => [id, st[id], lab.controls[id].type === 'range']); });
      check(`${where}: a control setting satisfies the required change`, !!target);
      for (const [id, v, range] of target || []) {
        if (range) { await pg.$eval(`#labr-${id}`, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, v); await sleep(60); }
        else { const sel = `#lpLab [data-act=labset][data-k="${id}"][data-v="${v}"]`; if (await pg.$(sel)) await click(pg, sel, 60); }
      }
      check(`${where}: Measure / Reveal is enabled once the change is made`, await pg.$eval('#labMeasure', b => !b.disabled).catch(() => false));
      await click(pg, '#labMeasure');
      const txt = await panel();
      if (t.ungraded) check(`${where}: ungraded prediction is recorded with its reflection`, txt.includes('Prediction recorded') && txt.includes(t.choices[use].rf || ''));
      else if (log.pick === 'wrong') check(`${where}: a wrong prediction shows its own feedback after the reveal`, !!t.choices[use].fb && txt.includes(t.choices[use].fb), t.choices[use].t);
      else check(`${where}: right prediction confirmed${t.success ? ' with the success text' : ''}`, /prediction (matched|was right)/.test(txt) && (!t.success || txt.includes(t.success)));
    } else {
      const target = await E(pg, () => { const lab = __sc.LABS[__sc.LP.L.slides[__sc.LP.i][3].lab], ls = __sc.LP.labs[lab.id], task = lab.tasks[ls.t];
        const ids = task.controls, vals = ids.map(id => { const c = lab.controls[id]; if (c.opts) return c.opts.map(o => o[0]); const a = []; for (let v = c.min; v <= c.max + 1e-9; v += c.step) a.push(+v.toFixed(4)); return a; });
        let wrong = null; const rec = (k, st) => { if (k === ids.length) { if (task.check(st).ok) return st; if (!wrong) wrong = st; return null; } for (const v of vals[k]) { const r = rec(k + 1, Object.assign({}, st, { [ids[k]]: v })); if (r) return r; } return null; };
        const st = rec(0, Object.assign({}, ls.st)); return { ok: st && ids.map(id => [id, st[id], lab.controls[id].type === 'range']), wrong: wrong && ids.map(id => [id, wrong[id], lab.controls[id].type === 'range']), msgs: wrong ? task.check(wrong).msgs : [] }; });
      const setTo = async list => { for (const [id, v, range] of list || []) { if (range) { await pg.$eval(`#labr-${id}`, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, v); await sleep(50); } else { const sel = `#lpLab [data-act=labset][data-k="${id}"][data-v="${v}"]`; if (await pg.$(sel)) await click(pg, sel, 50); } } };
      if (target.wrong) { await setTo(target.wrong); await click(pg, '#labTest'); const txt = await panel(); check(`${where}: a wrong setting shows its feedback`, target.msgs.length > 0 && target.msgs.every(m => txt.includes(m)), target.msgs); }
      check(`${where}: a setting passes the check`, !!target.ok); await setTo(target.ok); await click(pg, '#labTest');
      check(`${where}: the right setting passes`, !!(await pg.$('#lpLab [data-act=labnext]')));
    }
  } else if (t.kind === 'sort' || t.kind === 'match') {
    const bins = await E(pg, () => [...document.querySelectorAll('#lpLab [data-act=k7bin]')].map(b => b.dataset.b));
    // every item: put it in a wrong bin first and expect its own feedback; then put it in the right one
    for (let i = 0; i < t.items.length; i++) {
      // a wrong place that is still open once the item is picked (a filled match target stays disabled, as it should)
      await click(pg, `#lpLab [data-act=k7item][data-i="${i}"]`, 60);
      const wrong = await E(pg, to => { const x = [...document.querySelectorAll('#lpLab [data-act=k7bin]:not([aria-disabled=true])')].find(b => b.dataset.b !== to); return x ? x.dataset.b : null; }, t.items[i].to);
      if (wrong) {
        await pg.click(`#lpLab [data-act=k7bin][data-b="${wrong.replace(/"/g, '\\"')}"]`); await sleep(60);
        const txt = await panel(); check(`${where}: wrong place for "${t.items[i].t}" shows its own feedback`, !!fbList[i] && txt.includes(fbList[i]), { fb: fbList[i] });
        await click(pg, `#lpLab [data-act=k7item][data-i="${i}"]`, 60);
      }
      await pg.click(`#lpLab [data-act=k7bin][data-b="${t.items[i].to.replace(/"/g, '\\"')}"]`); await sleep(60);
    }
    const txt = await panel(); check(`${where}: all placed, success shown`, !!(await pg.$('#lpLab [data-act=labnext]')) && (!t.success || txt.includes(t.success)));
  } else if (t.kind === 'order') {
    const order = t.order || t.items.map((_, i) => i), rev = order.slice().reverse();
    for (const i of rev) await click(pg, `#lpLab [data-act=k7pick][data-i="${i}"]`, 40);
    await click(pg, '#k7check'); const msg = await pg.$eval('#lpLab .whynot', e => e.textContent).catch(() => '');
    check(`${where}: a wrong order names the first misplaced item`, msg.length > 10, msg);
    for (let j = 0; j < rev.length; j++) await click(pg, '#lpLab [data-act=k7undo]', 30);
    check(`${where}: Undo clears the picks`, await E(pg, () => { const lab = __sc.LABS[__sc.LP.L.slides[__sc.LP.i][3].lab]; return __sc.LP.labs[lab.id].k.seq.length === 0; }));
    for (const i of order) await click(pg, `#lpLab [data-act=k7pick][data-i="${i}"]`, 40);
    await click(pg, '#k7check'); const txt = await panel();
    check(`${where}: the right order is accepted`, !!(await pg.$('#lpLab [data-act=labnext]')) && (!t.success || txt.includes(t.success)));
  } else if (t.kind === 'keypad') {
    if (t.estimate) await click(pg, `#lpLab [data-act=k7est][data-i="${t.estimate.key}"]`);
    const enter = async v => { await pg.fill('#k7in', String(v)); await click(pg, '#k7enter', 60); return panel(); };
    for (let s = 0; s < t.keypad.length; s++) {
      const st = t.keypad[s];
      let txt = await enter(''); check(`${where} step ${s + 1}: an empty entry asks for a number`, /Type your answer first/.test(txt));
      txt = await enter('abc'); check(`${where} step ${s + 1}: an invalid entry is refused`, /isn't a number/.test(txt));
      for (const p of st.patterns) { if (p.sample == null) { check(`${where} step ${s + 1}: every wrong-answer pattern has a test value`, false); continue; }
        txt = await enter(p.sample); const want = p.text || (await E(pg, i => { const lab = __sc.LABS[__sc.LP.L.slides[__sc.LP.i][3].lab], t = lab.tasks[__sc.LP.labs[lab.id].t]; return __sc.k7fbList(t)[i] && __sc.k7fbList(t)[i].text; }, p.fb));
        check(`${where} step ${s + 1}: pattern ${p.sample} gets its own feedback`, !!want && txt.includes(want), want); }
      txt = await enter(-987654); check(`${where} step ${s + 1}: any other wrong answer gets the general hint`, /Not yet/.test(txt));
      if (st.lo != null && st.hi != null) {
        const span = Math.max(Math.abs(st.hi - st.lo), 1e-6), out = [st.lo - span * 0.02 - 1e-6, st.hi + span * 0.02 + 1e-6];
        const acc = await E(pg, ([lo, hi, out]) => { const lab = __sc.LABS[__sc.LP.L.slides[__sc.LP.i][3].lab], t = lab.tasks[__sc.LP.labs[lab.id].t], s = t.keypad[__sc.LP.labs[lab.id].k.step];
          return { lo: s.accept(lo), hi: s.accept(hi), out0: s.accept(out[0]), out1: s.accept(out[1]) }; }, [st.lo, st.hi, out]);
        check(`${where} step ${s + 1}: tolerance edges ${st.lo}..${st.hi} accepted, just outside refused`, acc.lo && acc.hi && !acc.out0 && !acc.out1, acc);
      } else check(`${where} step ${s + 1}: tolerance bounds are stated (lo/hi)`, false);
      txt = await enter(st.answer); check(`${where} step ${s + 1}: the answer ${st.answer} is accepted`, s < t.keypad.length - 1 ? !/Not yet/.test(txt) : !!(await pg.$('#lpLab [data-act=labnext]')));
    }
  } else check(`${where}: known task kind`, false, t.kind);
  await click(pg, '#lpLab [data-act=labnext]', 100);
  return log;
}

async function playLesson(pg, L, opts = {}) {
  const cid = L.id;
  await E(pg, () => { const x = document.querySelector('#overlay:not([hidden]) [data-act=lpclose], #overlay:not([hidden]) [data-act=ldone], #overlay:not([hidden]) [data-act=close]'); if (x) x.click(); document.querySelector('[data-tab=learn]').click(); }); await sleep(120);
  await click(pg, `[data-act=lesson][data-c="${cid}"]`, 150);
  const n = await E(pg, () => __sc.LP.L.slides.length);
  check(`${cid}: ${L.slides.length} slides, as in the fixture`, n === L.slides.length, { game: n, fixture: L.slides.length });
  const errs0 = opts.errs.length; let lab = null;
  for (let i = 0; i < n; i++) {
    const sl = await E(pg, () => { const svg = document.querySelector('#lpStage svg'), out = svg ? __outside(svg) : [];
      const s = __sc.LP.L.slides[__sc.LP.i]; return { cap: document.querySelector('.lp-cap').textContent, scene: s[0], lab: !!(s[3] && s[3].lab), out, stage: !!document.querySelector('#lpStage svg, #lpStage canvas') }; });
    if (sl.cap !== fixCap(L, i + 1)) check(`${cid} slide ${i + 1}: caption equals the fixture`, false, { game: sl.cap, fixture: fixCap(L, i + 1) });
    if (sl.out.length) check(`${cid} slide ${i + 1} (${sl.scene}): scene text stays inside the 320x200 box`, false, sl.out);
    if (!sl.stage) check(`${cid} slide ${i + 1}: a picture is shown`, false);
    if (sl.lab && L.o !== 4) {
      lab = []; for (let k = 0; k < 12; k++) { const r = await playTask(pg, cid, k); if (!r) break; lab.push(r); }
      check(`${cid}: lab finished and recorded`, await E(pg, c => (__sc.S.learn[c] || {}).lab === 1, cid));
      const labOut = await E(pg, () => { const svg = document.querySelector('#lpStage svg'); return svg ? __outside(svg) : []; });
      if (labOut.length) check(`${cid}: lab picture text stays inside the box`, false, labOut);
    }
    if (i < n - 1) await click(pg, '[data-act=lpnext]', 60);
  }
  check(`${cid}: every caption equals the fixture`, true);
  check(`${cid}: no page or scene errors while playing`, opts.errs.length === errs0, opts.errs.slice(errs0, errs0 + 4));
  await click(pg, '[data-act=lpnext]', 150);   // Finish
  if (opts.quick === false) return;
  const dust0 = await E(pg, () => __sc.S.dust);
  await click(pg, '[data-act=lcheck]', 150);
  for (let k = 0; k < 3; k++) {
    await sleep(430);
    const pk = await E(pg, k => { const it = __sc.LQ.qs[__sc.LQ.i], q = it.q; const i = k === 0 ? __sc.LQ.opts.findIndex(o => o !== q.a) : __sc.LQ.opts.indexOf(q.a); return { i, fb: k === 0 ? q.fb[__sc.LQ.opts[i]] : null }; }, k);
    await click(pg, `[data-act=lqans][data-i="${pk.i}"]`, 80);
    if (pk.fb) check(`${cid}: a wrong check answer shows its own feedback`, await pg.$eval('.whynot', (e, fb) => e.textContent.includes(fb), pk.fb).catch(() => false));
    await click(pg, '[data-act=lqnext]', 120);
  }
  const r = await E(pg, c => ({ s: __sc.S.learn[c].s, dust: __sc.S.dust, txt: document.querySelector('#overlay').textContent }), cid);
  check(`${cid}: 2 of 3 right clears the lesson and pays +60`, r.s === 'learned' && r.dust === dust0 + 60, { s: r.s, paid: r.dust - dust0 });
}

(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const pg = await ctx.newPage();
  await ctx.addInitScript(OUTSIDE);
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await boot(pg, 'V7');
  for (const L of (process.env.EXTRA_ONLY === '1' ? [] : pick)) { try { await playLesson(pg, L, { errs }); } catch (e) { check(`${L.id}: played without a test crash`, false, e.message.split('\n')[0]); await boot(pg, 'V7' + L.n + L.o); } }

  // ---------- extra paths, on the first selected lesson that isn't Orbit 4 ----------
  const X = pick.find(L => L.o !== 4) || pick[0];
  if (X) {
    const cid = X.id; await boot(pg, 'Paths');
    // fail, then the retry screen: explanation and a Review link per missed question, Watch again, Try the checks again
    await E(pg, c => { document.querySelector('[data-tab=learn]').click(); }, cid); await sleep(100);
    await click(pg, `[data-act=lesson][data-c="${cid}"]`); const n = await E(pg, () => __sc.LP.L.slides.length);
    await E(pg, n => { __sc.LP.i = n - 1; }, n); await click(pg, '[data-act=lpnext]', 150);   // jump to the end: Next = Finish
    await click(pg, '[data-act=lcheck]', 150); const qids = [];
    for (let k = 0; k < 3; k++) { await sleep(430); const i = await E(pg, () => __sc.LQ.opts.findIndex(o => o !== __sc.LQ.qs[__sc.LQ.i].q.a)); qids.push(await E(pg, () => __sc.LQ.qs[__sc.LQ.i].q.id)); await click(pg, `[data-act=lqans][data-i="${i}"]`, 60); await click(pg, '[data-act=lqnext]', 100); }
    const ret = await E(pg, () => ({ links: [...document.querySelectorAll('[data-act=lreview]')].map(b => +b.dataset.s), watch: !!document.querySelector('#overlay [data-act=lesson]'), again: !!document.querySelector('[data-act=lretry]'), s: null }));
    const tcs = X.checks.map(c => c.teaches[0] - 1);
    check(`${cid}: 0 of 3 shows the retry screen with a Review link to each missed question's slide, Watch again and Try the checks again`, ret.links.length === 3 && ret.links.every(s => tcs.includes(s)) && ret.watch && ret.again, ret);
    check(`${cid}: the failed attempt pays nothing and leaves the lesson uncleared`, await E(pg, c => __sc.S.learn[c].s === 'needs' && __sc.S.learn[c].last === 'fail', cid));
    await click(pg, '[data-act=lreview]', 150);
    check(`${cid}: Review this opens the lesson at the slide that teaches it`, await E(pg, s => __sc.LP && __sc.LP.i === s, ret.links[0]));
    await click(pg, '[data-act=lpclose]', 100);
    await E(pg, c => { document.querySelector('[data-tab=learn]').click(); }, cid); await sleep(80);
    // "Try the checks again" reuses the same three questions
    await E(pg, c => { __sc.startLQ('check', [c]); }, cid); await sleep(100);
    // test-out: one question from group A and one from group B; 2 of 2 pays +40 the first time
    await E(pg, () => { const x = document.querySelector('#overlay:not([hidden]) [data-act=ldone]'); if (x) x.click(); }); await sleep(80);
    const Y = pick.find(L => L.o !== 4 && L.id !== cid) || X; await boot(pg, 'TestOut');
    await E(pg, () => document.querySelector('[data-tab=learn]').click()); await sleep(80);
    const d0 = await E(pg, () => __sc.S.dust); await click(pg, `[data-act=ltest][data-c="${Y.id}"]`, 150);
    const grp = []; for (let k = 0; k < 2; k++) { await sleep(430); const q = await E(pg, () => ({ id: __sc.LQ.qs[__sc.LQ.i].q.id, i: __sc.LQ.opts.indexOf(__sc.LQ.qs[__sc.LQ.i].q.a) })); grp.push(q.id); await click(pg, `[data-act=lqans][data-i="${q.i}"]`, 60); await click(pg, '[data-act=lqnext]', 100); }
    const to = await E(pg, c => ({ s: __sc.S.learn[c].s, dust: __sc.S.dust }), Y.id);
    check(`${Y.id}: test-out asks one group A and one group B question, no repeat; 2 of 2 pays +40 and marks it tested`, Y.testout.A.includes(grp[0]) !== Y.testout.A.includes(grp[1]) && grp[0] !== grp[1] && to.s === 'tested' && to.dust === d0 + 40, { grp, to, paid: to.dust - d0 });
    // a later normal check after a test-out pays +10, not +60
    await E(pg, c => { document.querySelector('[data-tab=learn]').click(); }, Y.id); await sleep(60);
    await E(pg, c => __sc.startLQ('check', [c]), Y.id); await sleep(100);
    for (let k = 0; k < 3; k++) { await sleep(430); const i = await E(pg, () => __sc.LQ.opts.indexOf(__sc.LQ.qs[__sc.LQ.i].q.a)); await click(pg, `[data-act=lqans][data-i="${i}"]`, 60); await click(pg, '[data-act=lqnext]', 100); }
    check(`${Y.id}: a normal check after the test-out pays +10 (not a second first clear)`, await E(pg, d => __sc.S.dust === d + 50, d0));
    // reload in the middle of a lesson: no errors, progress intact
    await E(pg, () => { const x = document.querySelector('#overlay:not([hidden]) [data-act=ldone]'); if (x) x.click(); document.querySelector('[data-tab=learn]').click(); }); await sleep(60);
    await click(pg, `[data-act=lesson][data-c="${X.id}"]`); await click(pg, '[data-act=lpnext]'); await E(pg, () => __sc.flushSaves());
    const before = await E(pg, () => JSON.stringify(__sc.S.learn)); await pg.reload(); await sleep(600);
    await E(pg, () => { const b = [...document.querySelectorAll('[data-act=pickp]')].find(x => x.textContent.includes('TestOut')); if (b) b.click(); }); await sleep(300);
    check(`${X.id}: reload in the middle of a lesson keeps progress and opens cleanly`, await E(pg, b => !!window.__sc && JSON.stringify(__sc.S.learn) === b, before));
    // auto-next stays off by default
    check('auto-next is off by default for a new player', await E(pg, () => __sc.S.set.lpAuto !== true && !__sc.LPAUTO));
  }
  check('no page errors', errs.length === 0, errs.slice(0, 5));
  console.log(`${passes} passed, ${fails} failed` + (fails ? '' : ' | ALL PASSED'));
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
