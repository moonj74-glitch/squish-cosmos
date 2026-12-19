// v7 emulated device matrix (Part 11.3 / 13.5 item 8) for ALL 55 lessons, keyboard-only play, and screenshots for visual review.
// EMULATED ONLY: desktop Chromium 141 with Playwright device profiles (screen size, touch, iPhone/iPad user agent).
// This is not Safari/WebKit and not a real device. WebKit is not installed in this build container, so Safari is never marked passed.
//  Part 1 (each device): every slide of every lesson fits (no sideways scroll, caption not cut off), lesson buttons are at least
//    44 px on touch screens, every lab is played to the end by TAPPING (all task kinds), each next step comes into view by itself,
//    the finish screen (results, limits, sources) and the quick check fit; rotation and background/resume keep the slide.
//  Part 2 (desktop, keyboard only): Tab / Enter / Space / arrow keys / typing play one whole lesson per orbit with its lab and quick check.
//  Part 3 (SHOTS=1): iPhone SE screenshots of every slide and every lab task of every lesson, plus contact sheets, in tools/out/v7shots/.
// Usage: node test-v7-devices.js [orbit numbers or lesson ids]   (default: all 55; SHOTS=1 adds Part 3, SHOTS_ONLY=1 runs only Part 3)
const { chromium, devices } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const path = require('path'), fs = require('fs');
const URL = require('node:url').pathToFileURL(path.resolve(__dirname, '../squish-cosmos-site/play/index.html')).href + '#sctest';
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'v7-content.json'), 'utf8'));
const OUT = path.join(__dirname, 'out') + '/', SHOTS = OUT + 'v7shots/';
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra).slice(0, 700) : '')); if (!ok) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const args = process.argv.slice(2);
const IDS = FIX.lessons.filter(L => !args.length || args.some(a => a === L.id || a === String(L.o))).map(L => L.id);
const DEVICES = [
  ['iPhone SE (Safari, toolbars showing)', { ...devices['iPhone 8'], viewport: { width: 375, height: 553 } }],
  ['iPhone 13 portrait', devices['iPhone 13']],
  ['iPhone 13 landscape', devices['iPhone 13 landscape']],
  ['iPad mini portrait', devices['iPad Mini']],
  ['iPad mini landscape', devices['iPad Mini landscape']],
  ['Desktop 1280x800', { viewport: { width: 1280, height: 800 } }],
];
async function boot(pg) {
  await pg.goto(URL);
  const welcome = pg.locator('#ob-name');
  const newPlayer = pg.locator('#overlay:not([hidden]) [data-act=newp]');
  await welcome.or(newPlayer).first().waitFor({state: 'visible'});
  if (!(await welcome.isVisible())) {
    await newPlayer.click();
    await welcome.waitFor({state: 'visible'});
  }
  await welcome.fill('Device');
  await pg.locator('#overlay:not([hidden]) [data-act=onboardgo]').click();
  await pg.waitForFunction(() => __sc.PID && __sc.S.onboarded && __sc.S.name === 'Device');
  await pg.addStyleTag({ content: '#toasts{display:none!important}' });
  await pg.evaluate(async () => { __sc.S.set.voice = false; __sc.S.set.music = false; Object.defineProperty(__sc.G, 'orbs', { get: () => [], set: () => {} }); __sc.save(); await __sc.flushSaves(); });
}
const closeAll = pg => pg.evaluate(() => { const x = document.querySelector('#overlay:not([hidden]) [data-act=lpclose], #overlay:not([hidden]) [data-act=ldone], #overlay:not([hidden]) [data-act=close]'); if (x) x.click(); document.querySelector('[data-tab=learn]').click(); });
const layout = pg => pg.evaluate(() => {
  const W = innerWidth, de = document.documentElement, ov = document.querySelector('#overlay .modal') || document.querySelector('#overlay');
  const cap = document.querySelector('.lp-cap'), r = cap && cap.getBoundingClientRect();
  const btns = [...document.querySelectorAll('#overlay button')].filter(b => b.offsetParent && !b.closest('.lp-src'));
  const small = btns.map(b => ({ t: (b.textContent || '').trim().slice(0, 18), h: b.offsetHeight, w: b.offsetWidth })).filter(x => x.h < 44 || x.w < 44);
  // any text-bearing element in the popup that is cut off on the right or overflows its own box sideways
  const clipped = [...document.querySelectorAll('#overlay p, #overlay b, #overlay span, #overlay li, #overlay button, #overlay label')].filter(e => e.offsetParent && e.getClientRects().length)
    .filter(e => { const q = e.getBoundingClientRect(); return q.width && (q.right > W + 1 || q.left < -1); }).map(e => (e.textContent || '').trim().slice(0, 30));
  return { sideways: de.scrollWidth > W + 1 || (ov && ov.scrollWidth > ov.clientWidth + 1), capCut: !!cap && (cap.scrollWidth > cap.clientWidth + 1 || r.left < -1 || r.right > W + 1), small, clipped };
});

// What the current lab task needs, worked out from the game's own task logic (always the right answer).
const plan = pg => pg.evaluate(() => {
  const lab = __sc.LABS[__sc.LP.L.slides[__sc.LP.i][3].lab], ls = __sc.LP.labs[lab.id]; if (!ls || ls.t >= lab.tasks.length) return null;
  const t = lab.tasks[ls.t], ok = (t.choices || []).findIndex(c => c.ok);
  const p = { i: ls.t, kind: t.kind, pre: t.pre ? ok : null, pick: t.ungraded ? 0 : ok, controls: null, items: (t.items || []).map(x => x.to), order: t.order || (t.items || []).map((_, i) => i),
    keypad: t.keypad ? t.keypad.map(s => s.answer) : null, est: t.estimate ? t.estimate.key : null, reveal: t.kind === 'predict' && !(t.controls && t.controls.length) };
  if ((t.kind === 'predict' || t.kind === 'build') && t.controls && t.controls.length) {
    const ids = t.controls, vals = ids.map(id => { const c = lab.controls[id]; if (c.opts) return c.opts.map(o => o[0]); const a = []; for (let v = c.min; v <= c.max + 1e-9; v += c.step) a.push(+v.toFixed(4)); return a; });
    const good = st => t.kind === 'build' ? t.check(st).ok : t.need(st);
    const rec = (k, st) => { if (k === ids.length) return good(st) ? st : null; for (const v of vals[k]) { const r = rec(k + 1, Object.assign({}, st, { [ids[k]]: v })); if (r) return r; } return null; };
    const st = rec(0, Object.assign({}, ls.st)); p.controls = st && ids.map(id => [id, st[id], lab.controls[id].type === 'range']);
  }
  return p; });
// Play the current lab to the end. `act(sel, key)` presses a control (tap or keyboard); `range(sel, v)` sets a slider; `type(v)` enters a keypad value.
async function playLab(pg, io, onTask) {
  const log = [];
  for (let guard = 0; guard < 14; guard++) {
    const p = await plan(pg); if (!p) break;
    // the lab scrolls smoothly to the new task: wait until the scrolling has stopped before checking what is on screen
    await pg.waitForFunction(() => { const o = document.getElementById('overlay'), v = o.scrollTop; return new Promise(r => setTimeout(() => r(o.scrollTop === v), 120)); }, null, { timeout: 2000 }).catch(() => {});
    const firstInView = await pg.evaluate(() => { const e = document.querySelector('#lpLab [data-act=labpick], #lpLab input[type=range], #lpLab [data-act=labset], #lpLab [data-act=k7item], #lpLab [data-act=k7pick], #lpLab #k7in, #lpLab [data-act=k7est], #lpLab [data-act=k7pre]'); if (!e) return true; const r = e.getBoundingClientRect(); return r.top >= -1 && r.bottom <= innerHeight + 1; });
    const miss = [];
    const act = async (sel, key) => { if (!(await io.act(sel, key))) miss.push(sel); };
    if (p.pre != null) await act(`#lpLab [data-act=k7pre][data-i="${p.pre}"]`);
    if (p.kind === 'choose' || p.kind === 'predict') await act(`#lpLab [data-act=labpick][data-i="${p.pick}"]`);
    if (p.controls) for (const [id, v, isRange] of p.controls) {
      if (isRange) { if (!(await io.range(`#labr-${id}`, v))) miss.push('#labr-' + id); }
      else if (await pg.$(`#lpLab [data-act=labset][data-k="${id}"][data-v="${v}"]`)) await act(`#lpLab [data-act=labset][data-k="${id}"][data-v="${v}"]`);
    }
    const stageVisible = await pg.evaluate(() => { const s = document.querySelector('#lpStage'), r = s.getBoundingClientRect(); return innerHeight < 520 || (r.bottom > 40 && r.top < innerHeight - 40); });
    if (p.kind === 'predict') await act('#labMeasure');
    if (p.kind === 'build') await act('#labTest');
    if (p.kind === 'sort' || p.kind === 'match' || (p.pre != null && p.items.length)) for (let i = 0; i < p.items.length; i++) { await act(`#lpLab [data-act=k7item][data-i="${i}"]`); await act(`#lpLab [data-act=k7bin][data-b="${p.items[i].replace(/"/g, '\\"')}"]`); }
    if (p.kind === 'order') { for (const i of p.order) await act(`#lpLab [data-act=k7pick][data-i="${i}"]`); await act('#k7check'); }
    if (p.kind === 'keypad') { if (p.est != null) await act(`#lpLab [data-act=k7est][data-i="${p.est}"]`); for (const v of p.keypad) if (!(await io.type(v))) miss.push('#k7in'); }
    const done = !!(await pg.$('#lpLab [data-act=labnext]'));
    if (onTask) await onTask(p);
    log.push({ task: p.i + 1, kind: p.kind, firstInView, stageVisible, done, miss });
    if (!done) break;
    if (!(await io.act('#lpLab [data-act=labnext]'))) { log[log.length - 1].miss.push('labnext'); break; }
  }
  return log;
}
const tapIO = pg => ({
  act: async sel => { const e = await pg.$(sel); if (!e) return false; await e.click(); await sleep(90); return true; },
  range: async (sel, v) => { await pg.$eval(sel, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, v); await sleep(90); return true; },
  type: async v => { await pg.fill('#k7in', String(v)); await pg.click('#k7enter'); await sleep(90); return true; },
});
const keyIO = pg => {
  const focusIs = sel => pg.evaluate(s => !!document.activeElement && document.activeElement.matches(s), sel);
  const reach = async sel => { for (const dir of ['Tab', 'Shift+Tab']) for (let k = 0; k < 160; k++) { if (await focusIs(sel)) return true; await pg.keyboard.press(dir); } return false; };
  return {
    act: async (sel, key = 'Enter') => { if (!(await reach(sel))) return false; await pg.keyboard.press(key); await sleep(160); return true; },
    range: async (sel, v) => { if (!(await reach(sel))) return false; for (let k = 0; k < 400; k++) { const cur = await pg.$eval(sel, e => +e.value), step = await pg.$eval(sel, e => +e.step || 1); if (Math.abs(cur - v) < step / 2) return true; await pg.keyboard.press(cur < v ? 'ArrowRight' : 'ArrowLeft'); } return false; },
    type: async v => { if (!(await reach('#k7in'))) return false; await pg.keyboard.press('Control+A'); await pg.keyboard.press('Backspace'); await pg.keyboard.type(String(v), { delay: 15 }); await pg.keyboard.press('Enter'); await sleep(160); return true; },
  };
};

(async () => {
  const b = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE}); const errs = [];
  check(`browser: Chromium ${b.version()} with device emulation; WebKit not available in this container (Safari not tested)`, true);
  // ---------- Part 1: device matrix, every lesson ----------   (SHOTS_ONLY=1 skips Parts 1 and 2)
  for (const [name, opt] of process.env.SHOTS_ONLY ? [] : DEVICES) {
    const ctx = await b.newContext(opt); const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(name + ': ' + e.message));
    await boot(pg); const io = tapIO(pg);
    const bad = [], small = new Map(), clip = new Set(); let labs = 0; const labBad = [];
    for (const cid of IDS) {
      console.log("DEVICE", name, cid);
      await closeAll(pg); await sleep(150);
      await pg.click(`[data-act=lesson][data-c="${cid}"]`); await sleep(200);
      const n = await pg.evaluate(() => __sc.LP.L.slides.length);
      for (let i = 0; i < n; i++) {
        const L = await layout(pg); if (L.sideways || L.capCut) bad.push(`${cid} slide ${i + 1}: ${L.sideways ? 'sideways scroll ' : ''}${L.capCut ? 'caption cut off' : ''}`);
        L.clipped.forEach(c => clip.add(`${cid} slide ${i + 1}: ${c}`)); if (opt.hasTouch) L.small.forEach(s => small.set(s.t, { ...s, at: `${cid} ${i + 1}` }));
        if (await pg.evaluate(() => { const s = __sc.LP.L.slides[__sc.LP.i]; return !!(s[3] && s[3].lab); })) {
          const log = await playLab(pg, io, async () => { const L2 = await layout(pg); if (L2.sideways) bad.push(`${cid} lab: sideways scroll`); L2.clipped.forEach(c => clip.add(`${cid} lab: ${c}`)); if (opt.hasTouch) L2.small.forEach(s => small.set(s.t, { ...s, at: `${cid} lab` })); });
          labs++;
          log.filter(x => !x.done || x.miss.length || (x.task > 1 && !x.firstInView) || !x.stageVisible).forEach(x => labBad.push(`${cid} task ${x.task} (${x.kind}): ${!x.done ? 'not finished ' : ''}${x.miss.length ? 'missing ' + x.miss.join(',') + ' ' : ''}${x.task > 1 && !x.firstInView ? 'next step not in view ' : ''}${x.stageVisible ? '' : 'model off screen'}`));
        }
        if (i < n - 1) { await pg.click('[data-act=lpnext]'); await sleep(110); }
      }
      await pg.click('[data-act=lpnext]'); await sleep(220);
      for (const where of ['finish screen', 'quick check']) {
        const L = await layout(pg); if (L.sideways) bad.push(`${cid} ${where}: sideways scroll`); L.clipped.forEach(c => clip.add(`${cid} ${where}: ${c}`)); if (opt.hasTouch) L.small.forEach(s => small.set(s.t, { ...s, at: `${cid} ${where}` }));
        if (where === 'finish screen') { await pg.click('[data-act=lcheck]'); await sleep(220); }
      }
      // results screen with limits and sources
      for (let k = 0; k < 3; k++) { await sleep(430); const i = await pg.evaluate(() => __sc.LQ.opts.indexOf(__sc.LQ.qs[__sc.LQ.i].q.a)); await pg.click(`[data-act=lqans][data-i="${i}"]`); await sleep(60); await pg.click('[data-act=lqnext]'); await sleep(90); }
      const R = await layout(pg); if (R.sideways) bad.push(`${cid} results: sideways scroll`); R.clipped.forEach(c => clip.add(`${cid} results: ${c}`)); if (opt.hasTouch) R.small.forEach(s => small.set(s.t, { ...s, at: `${cid} results` }));
    }
    check(`D ${name}: ${IDS.length} lessons: every slide, finish, quick check and results screen fits (no sideways scroll, captions not cut off)`, bad.length === 0, bad.slice(0, 8));
    check(`   ${name}: no text in the lesson popups is cut off at the screen edge`, clip.size === 0, [...clip].slice(0, 8));
    check(`   ${name}: all ${labs} labs played to the end by tapping; each next step came into view by itself; model stayed on screen`, labBad.length === 0 && labs >= IDS.length - 1, { labs, bad: labBad.slice(0, 8) });
    if (opt.hasTouch) check(`   ${name}: lesson buttons are at least 44 px in both directions`, small.size === 0, [...small.values()].slice(0, 8));
    // rotation and background/resume on a v7 lesson slide
    await closeAll(pg); await sleep(150);
    const rcid = IDS.includes('o6-cmb') ? 'o6-cmb' : IDS[0];
    await pg.click(`[data-act=lesson][data-c="${rcid}"]`); await sleep(200); await pg.click('[data-act=lpnext]'); await sleep(120); await pg.click('[data-act=lpnext]'); await sleep(120);
    const i0 = await pg.evaluate(() => __sc.LP.i);
    if (opt.hasTouch) {
      const v = pg.viewportSize(); await pg.setViewportSize({ width: v.height, height: v.width }); await sleep(300);
      const L = await layout(pg), i1 = await pg.evaluate(() => __sc.LP.i);
      await pg.setViewportSize(v); await sleep(300); const L2 = await layout(pg), i2 = await pg.evaluate(() => __sc.LP.i);
      check(`   ${name}: rotating and rotating back keeps the slide and still fits`, i1 === i0 && i2 === i0 && !L.sideways && !L.capCut && !L2.sideways && !L2.capCut, { i0, i1, i2 });
    }
    await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(300);
    const bg = await pg.evaluate(() => ({ i: __sc.LP.i, paused: __sc.LP.paused }));
    await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(300);
    const fg = await pg.evaluate(() => ({ i: __sc.LP.i, paused: __sc.LP.paused }));
    check(`   ${name}: background pauses the lesson on the same slide; coming back resumes it`, bg.i === i0 && bg.paused === true && fg.i === i0 && !fg.paused, { bg, fg });
    await pg.screenshot({ path: `${OUT}V7D_${name.replace(/\W+/g, '_')}_slide.png` });
    await ctx.close();
  }

  // ---------- Part 2: keyboard only, one whole lesson per orbit ----------
  if (!process.env.SHOTS_ONLY) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push('keyboard: ' + e.message));
    await boot(pg); const io = keyIO(pg);
    const per = {}; FIX.lessons.forEach(L => { if (!IDS.includes(L.id)) return; const kinds = new Set((L.labs[0] || { tasks: [] }).tasks.map(t => t.kind)); const sc = kinds.size; if (!per[L.o] || sc > per[L.o].sc) per[L.o] = { id: L.id, sc }; });
    for (const o of Object.keys(per)) {
      const cid = per[o].id, missing = [];
      if (!(await io.act('[data-tab=learn]'))) missing.push('learn tab');
      if (!(await io.act(`[data-act=lesson][data-c="${cid}"]`))) missing.push('lesson');
      const n = await pg.evaluate(() => __sc.LP && __sc.LP.L.slides.length);
      let lablog = [];
      for (let i = 0; i < n; i++) {
        if (await pg.evaluate(() => { const s = __sc.LP.L.slides[__sc.LP.i]; return !!(s[3] && s[3].lab); })) lablog = await playLab(pg, io);
        if (!(await io.act('[data-act=lpnext]'))) missing.push('next ' + i);
      }
      if (!(await io.act('[data-act=lcheck]'))) missing.push('check');
      for (let k = 0; k < 3; k++) { await sleep(450); const i = await pg.evaluate(() => __sc.LQ ? __sc.LQ.opts.indexOf(__sc.LQ.qs[__sc.LQ.i].q.a) : -1); if (!(await io.act(`[data-act=lqans][data-i="${i}"]`))) missing.push('answer'); if (!(await io.act('[data-act=lqnext]'))) missing.push('qnext'); }
      const st = await pg.evaluate(c => __sc.S.learn[c] || {}, cid);
      const lm = lablog.filter(x => !x.done || x.miss.length);
      check(`K keyboard only: Orbit ${o} ${cid} (${[...new Set(lablog.map(x => x.kind))].join(', ')}): lesson, lab and quick check completed with Tab/Enter/Space/arrows/typing`, st.s === 'learned' && st.lab === 1 && !missing.length && !lm.length, { st, missing: missing.slice(0, 5), lab: lm.slice(0, 3) });
      await io.act('[data-act=ldone]');
    }
    const ring = await pg.evaluate(() => { const b = document.querySelector('[data-act=lesson]'); b.focus(); return { outline: getComputedStyle(b).outlineStyle, w: getComputedStyle(b).outlineWidth }; });
    check('K focused buttons show a visible focus ring', ring.outline !== 'none' && ring.w !== '0px', ring);
    await ctx.close();
  }

  // ---------- Part 3: screenshots of every slide and lab task (iPhone SE), and contact sheets ----------
  if (process.env.SHOTS || process.env.SHOTS_ONLY) {
    fs.rmSync(SHOTS, { recursive: true, force: true }); fs.mkdirSync(SHOTS, { recursive: true });
    const ctx = await b.newContext(DEVICES[0][1]); const pg = await ctx.newPage(); await boot(pg); const io = tapIO(pg); const files = [];
    for (const cid of IDS) {
      console.log("DEVICE", name, cid);
      await closeAll(pg); await sleep(150); await pg.click(`[data-act=lesson][data-c="${cid}"]`); await sleep(200);
      const n = await pg.evaluate(() => __sc.LP.L.slides.length);
      for (let i = 0; i < n; i++) {
        const f = `${SHOTS}${cid}-s${String(i + 1).padStart(2, '0')}.png`; await pg.screenshot({ path: f, fullPage: false }); files.push(f);
        if (await pg.evaluate(() => { const s = __sc.LP.L.slides[__sc.LP.i]; return !!(s[3] && s[3].lab); }))
          await playLab(pg, io, async p => { const g = `${SHOTS}${cid}-s${String(i + 1).padStart(2, '0')}-t${p.i + 1}.png`; await pg.evaluate(() => { const e = document.querySelector('#lpLab .lp-res, #lpLab [data-act=labnext]'); if (e) e.scrollIntoView({ block: 'center' }); }); await pg.screenshot({ path: g }); files.push(g); });
        if (i < n - 1) { await pg.click('[data-act=lpnext]'); await sleep(110); }
      }
      await pg.click('[data-act=lpnext]'); await sleep(220); const f = `${SHOTS}${cid}-zfinish.png`; await pg.screenshot({ path: f, fullPage: false }); files.push(f);
    }
    await ctx.close();
    // contact sheets: 12 screenshots per sheet, named by lesson
    const sh = await b.newPage({ viewport: { width: 1540, height: 1200 } }); let k = 0;   // 4 per row at the phone's own width, so text stays legible
    for (const cid of IDS) {
      console.log("DEVICE", name, cid);
      const mine = files.filter(f => path.basename(f).startsWith(cid + '-'));
      for (let j = 0; j < mine.length; j += 12) {
        const part = mine.slice(j, j + 12), html = `<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(4,375px);gap:6px;font:13px sans-serif;color:#fff">${part.map(f => `<div><img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}" style="width:375px;display:block"><div>${path.basename(f, '.png')}</div></div>`).join('')}</body>`;
        await sh.setContent(html); await sleep(150); await sh.screenshot({ path: `${SHOTS}sheet-${cid}-${j / 12 + 1}.png`, fullPage: true }); k++;
      }
    }
    check(`shots: ${files.length} screenshots and ${k} contact sheets in tools/out/v7shots/ for the visual review`, files.length > 0);
  }
  check('no page errors', errs.length === 0, errs.slice(0, 6));
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
