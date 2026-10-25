// v6: the six Orbit 4 lessons. Content integrity (coverage map, question keys, feedback, sources, limits),
// a full play-through of every lesson and lab at a realistic pace, quick check -> learned, the visible
// auto-next control, the way back to gameplay, and boss access for saves made before v6.
const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const path = require('path'), fs = require('fs');
const URL = 'file://' + (process.env.GAME ? path.resolve(process.env.GAME) : path.resolve(__dirname, '../squish-cosmos-site/play/index.html')) + '#sctest';
const OUT = path.resolve(__dirname, 'out') + '/'; fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const O4 = ['o4-gravity', 'o4-orbits', 'o4-falling', 'o4-tides', 'o4-routes', 'o4-relativity'];
const MAP = { 'o4-gravity': ['4-0', '4-1', '4-2', '4-16', '4-18'], 'o4-orbits': ['4-3', '4-4', '4-5', '4-6', '4-24'], 'o4-falling': ['4-7', '4-8', '4-9', '4-17'],
  'o4-tides': ['4-10', '4-11', '4-12', '4-23'], 'o4-routes': ['4-13', '4-14', '4-15', '4-25'], 'o4-relativity': ['4-19', '4-20', '4-21', '4-22'] };
const TERMS = ["Newton's law of gravity", 'Inverse-square law', 'Mass vs. weight', "Kepler's first law", "Kepler's second law", "Kepler's third law", 'Perihelion', 'Escape velocity', 'Orbital motion', 'Weightlessness', 'Tides', 'Tidal locking', 'Barycenter', 'Gravity assist', 'Lagrange points', 'Geostationary orbit', 'Gravitational constant', 'Free fall', 'Gravitational acceleration', 'General relativity', 'Gravitational lensing', 'Gravitational waves', 'Time dilation', 'Roche limit', 'Orbital period', 'Space debris'];

async function boot(pg, name) {
  await pg.goto(URL); await sleep(500);
  if (!(await pg.$('#ob-name'))) { await pg.evaluate(() => document.querySelector('[data-tab=settings]').click()); await sleep(200); await pg.click('[data-act=newp]'); await sleep(300); }
  await pg.fill('#ob-name', name); await pg.click('[data-act=onboardgo]'); await sleep(300);
  await pg.addStyleTag({ content: '#toasts{display:none!important}' });
}
const click = async (pg, sel, wait = 220) => { await pg.click(sel); await sleep(wait); };

// Work through the lab on the current slide using the real buttons and sliders.
// For each task the first answer tried is a wrong one where possible, so the feedback path is exercised too.
async function doLab(pg, cid, shots) {
  const log = [];
  for (let guard = 0; guard < 12; guard++) {
    const t = await pg.evaluate(() => { const lab = __sc.LABS[__sc.LP.L.slides[__sc.LP.i][3].lab], ls = __sc.LP.labs[lab.id]; if (ls.t >= lab.tasks.length) return null;
      const task = lab.tasks[ls.t]; return { i: ls.t, n: lab.tasks.length, kind: task.kind, choices: (task.choices || []).map(c => ({ t: c.t, ok: !!c.ok, fb: c.fb || '' })), controls: task.controls || [] }; });
    if (!t) break;
    const stage0 = await pg.$eval('#lpStage', e => e.textContent);
    if (shots) await pg.screenshot({ path: `${OUT}V6L_${cid}_task${t.i + 1}_start.png` });
    const okIdx = t.choices.findIndex(c => c.ok), wrongIdx = t.choices.findIndex(c => !c.ok);
    if (t.kind === 'choose') {
      await click(pg, `#lpLab [data-act=labpick][data-i="${wrongIdx}"]`);
      const fbShown = await pg.$eval('#lpLab', (e, fb) => e.textContent.includes(fb), t.choices[wrongIdx].fb);
      const next0 = !!(await pg.$('#lpLab [data-act=labnext]'));
      await click(pg, `#lpLab [data-act=labpick][data-i="${okIdx}"]`);
      log.push({ task: t.i + 1, kind: 'choose', wrongFeedbackShown: fbShown, nextHiddenAfterWrong: !next0 });
    } else {
      const pickWrong = t.kind === 'predict' && t.i === 0;   // first predict task: deliberately wrong prediction
      if (t.kind === 'predict') await click(pg, `#lpLab [data-act=labpick][data-i="${pickWrong ? wrongIdx : okIdx}"]`);
      // find control values that satisfy the task (need for predict, check().ok for build), then set them through the UI
      const target = await pg.evaluate(() => { const lab = __sc.LABS[__sc.LP.L.slides[__sc.LP.i][3].lab], ls = __sc.LP.labs[lab.id], task = lab.tasks[ls.t];
        const ids = task.controls, vals = ids.map(id => { const c = lab.controls[id]; if (c.opts) return c.opts.map(o => o[0]); const a = []; for (let v = c.min; v <= c.max + 1e-9; v += c.step) a.push(+v.toFixed(4)); return a; });
        const ok = st => task.kind === 'build' ? task.check(st).ok : task.need(st);
        const rec = (k, st) => { if (k === ids.length) return ok(st) ? st : null; for (const v of vals[k]) { const r = rec(k + 1, Object.assign({}, st, { [ids[k]]: v })); if (r) return r; } return null; };
        const st = rec(0, Object.assign({}, ls.st)); return st && ids.map(id => [id, st[id], lab.controls[id].type === 'range']); });
      const measureDisabledBefore = t.kind === 'predict' ? await pg.$eval('#labMeasure', b => b.disabled).catch(() => null) : null;
      for (const [id, v, range] of target) {
        if (range) { await pg.$eval(`#labr-${id}`, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, v); await sleep(150); }
        else { const sel = `#lpLab [data-act=labset][data-k="${id}"][data-v="${v}"]`; if (await pg.$(sel)) await click(pg, sel, 150); }
      }
      if (t.kind === 'predict') {
        await click(pg, '#labMeasure');
        const txt = await pg.$eval('#lpLab', e => e.textContent);
        log.push({ task: t.i + 1, kind: 'predict', measureLockedUntilChange: measureDisabledBefore === true || measureDisabledBefore === null, verdict: pickWrong ? txt.includes('The measurement disagrees') && txt.includes(t.choices[wrongIdx].fb) : txt.includes('matched the measurement') });
      } else {
        await click(pg, '#labTest');
        log.push({ task: t.i + 1, kind: 'build', passed: (await pg.$eval('#lpLab', e => e.textContent)).includes('Geostationary!') });
      }
    }
    const stage1 = await pg.$eval('#lpStage', e => e.textContent);
    log[log.length - 1].stageChanged = stage0 !== stage1; log[log.length - 1].outcome = (stage1.match(/[✓✗][^✓✗]{0,60}/) || [''])[0];
    if (shots) await pg.screenshot({ path: `${OUT}V6L_${cid}_task${t.i + 1}_done.png` });
    await click(pg, '#lpLab [data-act=labnext]', 250);
  }
  return log;
}

(async () => {
  const b = await chromium.launch();
  const errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: false });
  const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message));
  await boot(pg, 'Lessons');
  await pg.evaluate(() => { __sc.S.set.voice = false; __sc.S.set.music = false; __sc.save(); });

  // ---------- 1. content integrity ----------
  const C = await pg.evaluate(([O4, MAP, TERMS]) => {
    const r = {}; const Ls = __sc.LESSONS.filter(L => L.o === 4);
    r.order = Ls.map(L => L.id);
    r.bank = __sc.ALLQ[4].map(q => q.id + '|' + q.t).join(';') === TERMS.map((t, i) => `4-${i}|${t}`).join(';');
    const where = {}; Ls.forEach(L => L.qs.forEach(q => (where[q.id] = where[q.id] || []).push(L.id)));
    r.coverage = TERMS.every((t, i) => (where['4-' + i] || []).length === 1);
    r.map = Object.entries(MAP).every(([id, qs]) => JSON.stringify(__sc.LESSON[id].qs.map(q => q.id)) === JSON.stringify(qs));
    const allCheckIds = __sc.LESSONS.flatMap(L => (L.check || []).map(q => q.id));
    r.idsUnique = new Set(allCheckIds).size === allCheckIds.length;
    r.problems = []; r.len = [];
    Ls.forEach((L, n) => {
      const p = m => r.problems.push(L.id + ': ' + m);
      if (!L.objective || !L.prereq || !L.guided) p('objective/prereq/guided missing');
      if (!/^Today's goal: /.test(L.slides[0][2])) p('first slide is not the goal');
      if (L.id !== 'o4-falling') {
        const obj = L.objective.replace(/^I can /, '').replace(/[.:]/g, '').toLowerCase().split(/\W+/).filter(w => w.length > 3), cap = L.slides[0][2].toLowerCase();
        if (obj.filter(w => !cap.includes(w)).length > 1) p('goal narration does not match the objective');
        if (!L.slides.some(s => s[3] && s[3].lab && __sc.LABS[s[3].lab])) p('no lab slide');
        if (!/^Assumptions and limits: /.test(L.slides[L.slides.length - 1][2])) p('no limits slide at the end');
      }
      if (!L.limits || !L.limits.length) p('no limits list');
      if (!L.sources || !L.sources.length || !L.sources.every(s => s.t && /^https:\/\//.test(s.u))) p('sources need titles and https URLs');
      if (!L.checked) p('no check date');
      L.slides.forEach((s, i) => { if (!s[2] || s[2].length < 20) p('slide ' + i + ' caption missing'); __sc.speakChunks(s[2]).forEach(c => { if (c.length > 200) p('narration chunk too long on slide ' + i); }); });
      if (!L.check || L.check.length !== 3) p('needs exactly 3 checkpoint questions');
      (L.check || []).forEach((q, k) => {
        const want = `x-o4l${O4.indexOf(L.id) + 1}-${'abc'[k]}`;
        if (q.id !== want) p(`question id ${q.id} should be ${want}`);
        if (q.w.length !== 3 || new Set([q.a, ...q.w]).size !== 4) p(q.id + ' needs 4 different options');
        if (!q.fb || Object.keys(q.fb).sort().join('|') !== q.w.slice().sort().join('|') || q.w.some(w => !q.fb[w] || q.fb[w].length < 15)) p(q.id + ' needs feedback for every wrong option');
        if (!q.ex) p(q.id + ' has no explanation');
        const lens = [q.a, ...q.w].map(x => x.length), maxW = Math.max(...q.w.map(x => x.length));
        r.len.push({ id: q.id, a: q.a.length, maxWrong: maxW, longest: q.a.length > maxW });
      });
    });
    // lab tasks: exactly one right option, feedback on every wrong one (Orbit 4's v6 labs; the v7 lab kinds of the other
    // orbits, such as reveal-only and ungraded predictions, sort, order and keypad, are checked by test-v7-lessons.js)
    const o4labs = new Set(__sc.LESSONS.filter(L => L.o === 4).flatMap(L => L.slides.filter(s => s[3] && s[3].lab).map(s => s[3].lab)));
    Object.values(__sc.LABS).filter(lab => o4labs.has(lab.id)).forEach(lab => lab.tasks.forEach((t, i) => {
      if (t.choices) { if (t.choices.filter(c => c.ok).length !== 1) r.problems.push(`${lab.id} task ${i + 1}: needs exactly one right option`); if (t.choices.some(c => !c.ok && !c.fb)) r.problems.push(`${lab.id} task ${i + 1}: wrong option without feedback`); }
      if (t.kind === 'predict' && !(t.need && t.result && t.need_text)) r.problems.push(`${lab.id} task ${i + 1}: predict task incomplete`);
      if (t.kind === 'build' && !t.check) r.problems.push(`${lab.id} task ${i + 1}: build task has no check`);
    }));
    r.newTasks = Object.values(__sc.LABS).map(lab => [lab.id, lab.tasks.filter(t => t.tag === 'New situation').length]);
    return r;
  }, [O4, MAP, TERMS]);
  check('1a Orbit 4 lessons in order L1..L6', JSON.stringify(C.order) === JSON.stringify(O4), C.order);
  check('1b bank question ids, order and terms unchanged (4-0 .. 4-25)', C.bank);
  check('1c coverage map: every Orbit 4 bank question is in exactly one lesson', C.coverage);
  check('1d coverage map matches the brief, lesson by lesson', C.map);
  check('1e checkpoint question ids are unique across all lessons', C.idsUnique);
  check('1f every lesson: goal, refresher, guided practice, lab, 3 questions with feedback for each wrong option, limits, sources with URLs and check date', C.problems.length === 0, C.problems);
  const longest = C.len.filter(x => x.longest).length, worst = Math.max(...C.len.map(x => x.a / x.maxWrong));
  check(`1g answer length gives no clue: right answer is the longest option in ${longest} of ${C.len.length} new questions; longest ratio ${worst.toFixed(2)}`, longest <= Math.floor(C.len.length / 3) && worst <= 1.2, C.len.filter(x => x.longest).map(x => x.id));
  check('1h every lab has at least one "new situation" task besides guided practice', C.newTasks.every(([id, n]) => n >= 1), C.newTasks);

  // ---------- 2. play every lesson, its lab and its quick check ----------
  for (const cid of O4) {
    if (await pg.$('#overlay:not([hidden]) [data-act=ldone]')) await click(pg, '#overlay [data-act=ldone]', 300);
    else { await pg.evaluate(() => { document.querySelector('[data-tab=learn]').click(); }); await sleep(250); }
    await click(pg, `[data-act=lesson][data-c="${cid}"]`, 300);
    const n = await pg.evaluate(() => __sc.LP.L.slides.length);
    let lab = null, moreOK = true;
    for (let i = 0; i < n; i++) {
      const sl = await pg.evaluate(() => { const s = __sc.LP.L.slides[__sc.LP.i]; return { i: __sc.LP.i, cap: document.querySelector('.lp-cap').textContent, narr: s[2], lab: !!(s[3] && s[3].lab), more: !!(s[1] && s[1].more), moreShown: !!document.querySelector('.lp-more') }; });
      if (sl.cap !== sl.narr) check(`2 ${cid} slide ${i}: on-screen caption equals the narration`, false);
      if (sl.more !== sl.moreShown) moreOK = false;
      if (i === 0 || sl.lab) await pg.screenshot({ path: `${OUT}V6L_${cid}_slide${i}.png` });
      if (sl.lab) lab = await doLab(pg, cid, true);
      if (i < n - 1) { await sleep(300); await click(pg, '[data-act=lpnext]', 300); }
    }
    if (cid !== 'o4-falling') {
      check(`2 ${cid}: lab played through (wrong answers get their feedback; right answers move on; the model changes)`, !!lab && lab.every(x => (x.kind !== 'choose' || (x.wrongFeedbackShown && x.nextHiddenAfterWrong)) && (x.kind !== 'predict' || x.verdict) && (x.kind !== 'build' || x.passed)), lab);
      if (cid === 'o4-routes') check('2 o4-routes: every successful plan visibly changes the outcome shown on the model', lab.every(x => x.stageChanged), lab.map(x => x.outcome));
      check(`2 ${cid}: lab completion recorded`, await pg.evaluate(c => (__sc.S.learn[c] || {}).lab === 1, cid));
    }
    check(`2 ${cid}: optional-math boxes appear exactly on their slides`, moreOK);
    await sleep(300); await click(pg, '[data-act=lpnext]', 400);          // Finish
    const fin = await pg.evaluate(() => ({ watched: Object.assign({}, __sc.S.learn[__sc.LESSONS.find(L => L.id === document.querySelector('[data-act=lcheck]').dataset.c).id]), src: [...document.querySelectorAll('.lp-src a')].length, lim: !!document.querySelector('.lp-lim') }));
    check(`2 ${cid}: finish screen shows assumptions/limits and source links; lesson marked watched`, fin.src >= 3 && fin.lim && fin.watched.s === 'needs', fin);
    await click(pg, '[data-act=lcheck]', 300);
    const wrongFirst = cid === 'o4-tides';   // one lesson: miss twice first, check the per-option feedback and the retry
    if (wrongFirst) {
      const shown = [];
      for (let k = 0; k < 3; k++) {
        await sleep(420);
        const pick = await pg.evaluate(k => { const it = __sc.LQ.qs[__sc.LQ.i]; const i = k < 2 ? __sc.LQ.opts.findIndex(o => o !== it.q.a) : __sc.LQ.opts.indexOf(it.q.a); return { i, fb: k < 2 ? it.q.fb[__sc.LQ.opts[i]] : null }; }, k);
        await click(pg, `[data-act=lqans][data-i="${pick.i}"]`, 250);
        if (pick.fb) shown.push(await pg.$eval('.whynot', (e, fb) => e.textContent.includes(fb), pick.fb));
        await click(pg, '[data-act=lqnext]', 300);
      }
      const st = await pg.evaluate(c => __sc.S.learn[c].s, cid);
      check('2 o4-tides: 1 of 3 right is not enough; each wrong choice showed its own feedback', st === 'needs' && shown.every(Boolean), { st, shown });
      await click(pg, '[data-act=lretry]', 300);   // v7 retry screen: "Try the checks again" (Part 2.2)
    }
    const dust0 = await pg.evaluate(() => __sc.S.dust);
    for (let k = 0; k < 3; k++) {
      await sleep(420);
      const i = await pg.evaluate(() => __sc.LQ.opts.indexOf(__sc.LQ.qs[__sc.LQ.i].q.a));
      await click(pg, `[data-act=lqans][data-i="${i}"]`, 250); await click(pg, '[data-act=lqnext]', 300);
    }
    const res = await pg.evaluate(c => ({ s: __sc.S.learn[c].s, lab: __sc.S.learn[c].lab, dust: __sc.S.dust, xq: Object.keys(__sc.S.xq || {}).filter(k => k.startsWith('x-o4')).length, back: !!document.querySelector('[data-act=tab][data-tab=missions]') }), cid);
    check(`2 ${cid}: quick check 3/3 -> learned, +60 stardust, way back to gameplay offered`, res.s === 'learned' && res.dust === dust0 + 60 && res.back, res);
  }
  await click(pg, '#overlay [data-act=tab][data-tab=missions]', 300);
  check('2 "Play a mission" returns to the Missions screen', await pg.evaluate(() => !!document.querySelector('[data-act=mission][data-o="4"]') || !!document.querySelector('[data-act=mission]')));
  check('2 Learn Zone shows Orbit 4 as 6 / 6 cleared', await pg.evaluate(() => { document.querySelector('[data-tab=learn]').click(); return document.body.innerText.includes('6 / 6 cleared'); }));

  // ---------- 3. visible auto-next ----------
  await pg.evaluate(() => { document.querySelector('[data-tab=learn]').click(); }); await sleep(200);
  await click(pg, '[data-act=lesson][data-c="o4-orbits"]', 200);
  // v6.2: auto-next is OFF unless the player switches it on; the switch and a hint are always visible.
  const a0 = await pg.evaluate(() => ({ btn: document.querySelector('[data-act=lpauto]').textContent, hint: (document.querySelector('.lp-autohint') || {}).textContent || '', bar: !!document.getElementById('lpAutoBar'), set: __sc.S.set.lpAuto }));
  await sleep(16000);
  check('3a auto-next starts OFF: says "Tap Next ▶ when you’re ready", no bar, and the slide waits', /Auto-next: off/.test(a0.btn) && /Tap Next/.test(a0.hint) && !a0.bar && a0.set !== true && await pg.evaluate(() => __sc.LP.i) === 0, a0);
  await click(pg, '[data-act=lpauto]', 200);
  const on = await pg.evaluate(() => ({ btn: document.querySelector('[data-act=lpauto]').textContent, bar: document.getElementById('lpAutoBar')?.style.width, tr: document.getElementById('lpAutoBar')?.style.transition, set: __sc.S.set.lpAuto }));
  await pg.waitForFunction(() => __sc.LP && __sc.LP.i === 1, null, { timeout: 20000 }).catch(() => {});
  check('3b switched ON (kept as the player\'s choice): labelled, the bar fills, then the lesson moves on by itself', /Auto-next: on/.test(on.btn) && on.bar === '100%' && /linear/.test(on.tr || '') && on.set === true && await pg.evaluate(() => __sc.LP.i) === 1, on);
  await click(pg, '[data-act=lpauto]', 200);
  await sleep(14000);
  check('   switched OFF again: the explicit choice is kept and the slide stays put', await pg.evaluate(() => __sc.S.set.lpAuto === false && __sc.LP.i === 1));
  await click(pg, '[data-act=lpauto]', 200);
  const labIdx = await pg.evaluate(() => __sc.LP.L.slides.findIndex(s => s[3] && s[3].lab));
  await pg.evaluate(i => { __sc.LP.i = i - 1; }, labIdx); await click(pg, '[data-act=lpnext]', 300);
  const labAuto = await pg.evaluate(() => document.querySelector('[data-act=lpauto]').textContent);
  await sleep(12000);
  check('3c activity slides never move on by themselves, and say so', await pg.evaluate(i => __sc.LP.i === i, labIdx) && /waits here/.test(labAuto), labAuto);
  await click(pg, '[data-act=lpclose]', 200);

  // ---------- 4. boss access for saves made before v6 ----------
  const mk = (gate6, pilot) => pg.evaluate(([gate6, pilot]) => {
    const st = JSON.parse(JSON.stringify(__sc.S)); delete st.gate6; delete st.bossKeep;
    st.name = 'Old' + Math.random().toString(36).slice(2, 6); st.beaten = [1, 2, 3]; st.learn = { 'o1-sun': { s: 'tested' }, 'o2-shine': { s: 'learned', w: 2 }, 'o3-waves': { s: 'needs', w: 1 } };
    if (pilot) st.learn['o4-falling'] = { s: 'learned', w: 1 };
    st.q = {}; for (let i = 0; i < 17; i++) st.q['4-' + i] = { b: 2 }; st.q['1-0'] = { b: 5 };
    if (gate6) st.gate6 = true;
    const id = 'p' + Math.random().toString(36).slice(2, 9); st.rev = 1; st.w = 'old';
    st.gen = 0; localStorage.setItem('sqc2.p.' + id, JSON.stringify(st));
    const r = JSON.parse(localStorage.getItem('sqc2.reg')); r.players.push({ id, name: st.name, color: st.color, rev: 1, gen: 0 }); localStorage.setItem('sqc2.reg', JSON.stringify(r));
    return { name: st.name, learn: st.learn, q: st.q };
  }, [gate6, pilot]);
  const openP = async name => { await pg.reload(); await sleep(500); await pg.evaluate(n => { const x = [...document.querySelectorAll('[data-act=pickp]')].find(b => b.textContent.includes(n)); x.click(); }, name); await sleep(400); };
  const before = await mk(false, true);
  await openP(before.name);
  const g1 = await pg.evaluate(() => ({ open: __sc.bossOpen(4), keep: (__sc.S.bossKeep || {})[4], gate6: __sc.S.gate6, learn: __sc.S.learn, q: __sc.S.q, cleared: __sc.learnClear(4) }));
  await pg.evaluate(() => document.querySelector('[data-tab=missions]').click()); await sleep(200);
  const btn = await pg.evaluate(() => [...document.querySelectorAll('[data-act=boss][data-o="4"]')].map(b => b.textContent));
  check('4a save from before v6 with the Orbit 4 boss already open keeps it open (new lessons not yet cleared)', g1.open && g1.keep === 1 && !g1.cleared && btn.length === 1, { g1: { open: g1.open, keep: g1.keep, cleared: g1.cleared }, btn });
  check('4b its lesson states and mastery levels are unchanged', JSON.stringify(g1.learn) === JSON.stringify(before.learn) && JSON.stringify(g1.q) === JSON.stringify(before.q));
  await openP(before.name);
  check('4c still open after another reload (kept in the save)', await pg.evaluate(() => __sc.bossOpen(4) && __sc.S.gate6 === true));
  const v6 = await mk(true, true); await openP(v6.name);
  const g2 = await pg.evaluate(() => ({ open: __sc.bossOpen(4), keep: __sc.S.bossKeep }));
  await pg.evaluate(() => document.querySelector('[data-tab=missions]').click()); await sleep(200);
  const lockTxt = await pg.evaluate(() => document.body.innerText.includes('Boss: clear the Learn Zone first'));
  check('4d a v6 save needs all six Orbit 4 lessons: same progress does not open the boss', !g2.open && !(g2.keep && g2.keep[4]) && lockTxt, g2);
  const noPilot = await mk(false, false); await openP(noPilot.name);
  check('4e save from before v6 whose boss was still locked is not unlocked by the update', await pg.evaluate(() => !__sc.bossOpen(4) && !(__sc.S.bossKeep || {})[4]));

  check('no page errors', errs.length === 0, errs);
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})();
