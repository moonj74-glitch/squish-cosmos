// v6.2 emulated device matrix and keyboard-only play for the six Orbit 4 lessons.
// EMULATED ONLY: desktop Chromium with Playwright device profiles (screen size, touch, iPhone/iPad user agent).
// This is not Safari/WebKit and not a real device.
//  Part 1 (each device): every slide of every lesson fits the screen (no sideways scroll, caption not cut off),
//    lesson buttons are big enough to tap, every lab is played to the end with taps and each next step scrolls into view,
//    the model stays on screen while its controls are used, rotation keeps the slide, background/resume keeps the slide.
//  Part 2 (desktop, keyboard only): Tab / Enter / Space / arrow keys play a whole lesson, its lab and its quick check.
const { chromium, devices } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../squish-cosmos-site/play/index.html') + '#sctest';
const OUT = path.join(__dirname, 'out') + '/';
require('fs').mkdirSync(OUT, { recursive: true });
let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const O4 = ['o4-gravity', 'o4-orbits', 'o4-falling', 'o4-tides', 'o4-routes', 'o4-relativity'];
const DEVICES = [
  ['iPhone SE (Safari, toolbars showing)', { ...devices['iPhone 8'], viewport: { width: 375, height: 553 } }],
  ['iPhone 13 portrait', devices['iPhone 13']],
  ['iPhone 13 landscape', devices['iPhone 13 landscape']],
  ['iPad mini portrait', devices['iPad Mini']],
  ['iPad mini landscape', devices['iPad Mini landscape']],
  ['Desktop 1280x800', { viewport: { width: 1280, height: 800 } }],
];
async function boot(pg) {
  await pg.goto(URL); await sleep(500);
  await pg.fill('#ob-name', 'Device'); await pg.click('[data-act=onboardgo]'); await sleep(300);
  await pg.addStyleTag({ content: '#toasts{display:none!important}' });
  await pg.evaluate(() => { __sc.S.set.voice = false; __sc.S.set.music = false; __sc.save(); });
}
// layout facts for the current slide
const layout = pg => pg.evaluate(() => {
  const W = innerWidth, de = document.documentElement, ov = document.querySelector('#overlay .modal') || document.querySelector('#overlay');
  const cap = document.querySelector('.lp-cap'), r = cap && cap.getBoundingClientRect();
  const btns = [...document.querySelectorAll('#overlay button')].filter(b => b.offsetParent && !b.closest('.lp-src'));
  const small = btns.map(b => ({ t: (b.textContent || '').trim().slice(0, 18), h: b.offsetHeight, w: b.offsetWidth }))   // layout size: ignores the popup's brief 96% 'pop' entry scale
    .filter(x => x.h < 44 || x.w < 44);
  return { sideways: de.scrollWidth > W + 1 || (ov && ov.scrollWidth > ov.clientWidth + 1), capCut: !!cap && (cap.scrollWidth > cap.clientWidth + 1 || r.left < -1 || r.right > W + 1), small };
});
async function playLab(pg) {
  const log = [];
  for (let guard = 0; guard < 12; guard++) {
    const t = await pg.evaluate(() => { const lab = __sc.LABS[__sc.LP.L.slides[__sc.LP.i][3].lab], ls = __sc.LP.labs[lab.id]; if (ls.t >= lab.tasks.length) return null;
      const task = lab.tasks[ls.t]; return { i: ls.t, kind: task.kind, choices: (task.choices || []).map(c => !!c.ok) }; });
    if (!t) break;
    // the first control of the new task is on screen (labReveal scrolls it into view)
    const firstInView = await pg.evaluate(() => { const e = document.querySelector('#lpLab [data-act=labpick], #lpLab input[type=range], #lpLab [data-act=labset]'); if (!e) return true; const r = e.getBoundingClientRect(); return r.top >= -1 && r.bottom <= innerHeight + 1; });
    const okIdx = t.choices.indexOf(true);
    if (t.kind === 'choose' || t.kind === 'predict') await pg.click(`#lpLab [data-act=labpick][data-i="${okIdx}"]`);
    if (t.kind !== 'choose') {
      const target = await pg.evaluate(() => { const lab = __sc.LABS[__sc.LP.L.slides[__sc.LP.i][3].lab], ls = __sc.LP.labs[lab.id], task = lab.tasks[ls.t];
        const ids = task.controls, vals = ids.map(id => { const c = lab.controls[id]; if (c.opts) return c.opts.map(o => o[0]); const a = []; for (let v = c.min; v <= c.max + 1e-9; v += c.step) a.push(+v.toFixed(4)); return a; });
        const ok = st => task.kind === 'build' ? task.check(st).ok : task.need(st);
        const rec = (k, st) => { if (k === ids.length) return ok(st) ? st : null; for (const v of vals[k]) { const r = rec(k + 1, Object.assign({}, st, { [ids[k]]: v })); if (r) return r; } return null; };
        const st = rec(0, Object.assign({}, ls.st)); return st && ids.map(id => [id, st[id], lab.controls[id].type === 'range']); });
      for (const [id, v, range] of target) {
        if (range) { await pg.$eval(`#labr-${id}`, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, v); await sleep(120); }
        else { const sel = `#lpLab [data-act=labset][data-k="${id}"][data-v="${v}"]`; if (await pg.$(sel)) { await pg.click(sel); await sleep(120); } }
      }
      // while the controls are in use, the model (stage) is on screen too, on screens at least 520 px tall
      const stageVisible = await pg.evaluate(() => { const s = document.querySelector('#lpStage'), r = s.getBoundingClientRect(); return innerHeight < 520 || (r.bottom > 40 && r.top < innerHeight - 40); });
      await pg.click(t.kind === 'build' ? '#labTest' : '#labMeasure'); await sleep(150);
      log.push({ task: t.i + 1, firstInView, stageVisible });
    } else log.push({ task: t.i + 1, firstInView, stageVisible: true });
    await pg.click('#lpLab [data-act=labnext]'); await sleep(200);
  }
  return log;
}

(async () => {
  const b = await chromium.launch(); const errs = [];
  // ---------- Part 1: device matrix ----------
  for (const [name, opt] of DEVICES) {
    const ctx = await b.newContext(opt); const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(name + ': ' + e.message));
    await boot(pg);
    const bad = [], small = new Map(); let labs = 0, labBad = [];
    for (const cid of O4) {
      await pg.evaluate(() => { const x = document.querySelector('#overlay:not([hidden]) [data-act=lpclose], #overlay:not([hidden]) [data-act=ldone], #overlay:not([hidden]) [data-act=close]'); if (x) x.click(); document.querySelector('[data-tab=learn]').click(); }); await sleep(200);
      await pg.click(`[data-act=lesson][data-c="${cid}"]`); await sleep(250);
      const n = await pg.evaluate(() => __sc.LP.L.slides.length);
      for (let i = 0; i < n; i++) {
        const L = await layout(pg); if (L.sideways || L.capCut) bad.push(`${cid} slide ${i}: ${L.sideways ? 'sideways scroll ' : ''}${L.capCut ? 'caption cut off' : ''}`);
        if (opt.hasTouch) L.small.forEach(s => small.set(s.t, s));
        if (await pg.evaluate(() => { const s = __sc.LP.L.slides[__sc.LP.i]; return !!(s[3] && s[3].lab); })) {
          const log = await playLab(pg); labs++;
          log.filter(x => (x.task > 1 && !x.firstInView) || !x.stageVisible).forEach(x => labBad.push(`${cid} task ${x.task}: ${x.firstInView ? '' : 'next step not scrolled into view '}${x.stageVisible ? '' : 'model off screen while using its controls'}`));
          if (cid === 'o4-orbits') await pg.screenshot({ path: `${OUT}V62D_${name.replace(/\W+/g, '_')}_lab.png` });
          const L2 = await layout(pg); if (L2.sideways) bad.push(`${cid} lab end: sideways scroll`);
        }
        if (i < n - 1) { await pg.click('[data-act=lpnext]'); await sleep(150); }
      }
      // the finish screen and the first quick-check question fit too
      await pg.click('[data-act=lpnext]'); await sleep(250);
      for (const where of ['finish screen', 'quick check']) {
        const L = await layout(pg); if (L.sideways) bad.push(`${cid} ${where}: sideways scroll`); if (opt.hasTouch) L.small.forEach(s => small.set(s.t, s));
        if (where === 'finish screen') { await pg.click('[data-act=lcheck]'); await sleep(250); }
      }
    }
    check(`D ${name}: all ${O4.length} lessons: every slide, finish screen and quick check fits (no sideways scroll, captions not cut off)`, bad.length === 0, bad.slice(0, 6));
    check(`   ${name}: all ${labs} labs played to the end by tapping; each next step came into view by itself; model stayed on screen`, labs === 5 && labBad.length === 0, labBad.slice(0, 6));
    if (opt.hasTouch) check(`   ${name}: lesson buttons are at least 44 px in both directions`, small.size === 0, [...small.values()].slice(0, 8));
    // rotation (phones/tablets) and background/resume, on a lesson slide
    await pg.evaluate(() => { const x = document.querySelector('#overlay:not([hidden]) [data-act=lpclose], #overlay:not([hidden]) [data-act=ldone], #overlay:not([hidden]) [data-act=close]'); if (x) x.click(); document.querySelector('[data-tab=learn]').click(); }); await sleep(200);
    await pg.click('[data-act=lesson][data-c="o4-tides"]'); await sleep(200); await pg.click('[data-act=lpnext]'); await sleep(150); await pg.click('[data-act=lpnext]'); await sleep(150);
    const i0 = await pg.evaluate(() => __sc.LP.i);
    if (opt.hasTouch) {
      const v = pg.viewportSize(); await pg.setViewportSize({ width: v.height, height: v.width }); await sleep(300);
      const L = await layout(pg), i1 = await pg.evaluate(() => __sc.LP.i);
      await pg.setViewportSize(v); await sleep(300); const L2 = await layout(pg), i2 = await pg.evaluate(() => __sc.LP.i);
      check(`   ${name}: rotating and rotating back keeps the slide and still fits`, i1 === i0 && i2 === i0 && !L.sideways && !L.capCut && !L2.sideways && !L2.capCut, { i0, i1, i2, L, L2 });
    }
    await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(300);
    const bg = await pg.evaluate(() => ({ i: __sc.LP.i, paused: __sc.LP.paused }));
    await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(300);
    const fg = await pg.evaluate(() => ({ i: __sc.LP.i, paused: __sc.LP.paused }));
    check(`   ${name}: going to the background pauses the lesson on the same slide; coming back resumes it`, bg.i === i0 && bg.paused === true && fg.i === i0 && !fg.paused, { bg, fg });
    await pg.screenshot({ path: `${OUT}V62D_${name.replace(/\W+/g, '_')}_slide.png` });
    await ctx.close();
  }

  // ---------- Part 2: keyboard only (desktop) ----------
  {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push('keyboard: ' + e.message));
    await boot(pg);
    const focusIs = sel => pg.evaluate(s => !!document.activeElement && document.activeElement.matches(s), sel);
    // Tab (and Shift+Tab as a fallback) until the wanted control has focus; then press the key.
    async function kb(sel, key = 'Enter') {
      for (const dir of ['Tab', 'Shift+Tab']) for (let k = 0; k < 160; k++) { if (await focusIs(sel)) { await pg.keyboard.press(key); await sleep(180); return true; } await pg.keyboard.press(dir); }
      return false;
    }
    async function kbRange(sel, v) {
      if (!(await focusIs(sel))) { let found = false; for (let k = 0; k < 160 && !found; k++) { await pg.keyboard.press('Tab'); found = await focusIs(sel); } if (!found) return false; }
      for (let k = 0; k < 400; k++) { const cur = await pg.$eval(sel, e => +e.value); const step = await pg.$eval(sel, e => +e.step || 1); if (Math.abs(cur - v) < step / 2) return true; await pg.keyboard.press(cur < v ? 'ArrowRight' : 'ArrowLeft'); }
      return false;
    }
    const missing = [];
    const need = async (sel, key) => { if (!(await kb(sel, key))) missing.push(sel); };
    await need('[data-tab=learn]');
    for (const cid of ['o4-orbits', 'o4-routes']) {
      await need(`[data-act=lesson][data-c="${cid}"]`);
      const n = await pg.evaluate(() => __sc.LP && __sc.LP.L.slides.length);
      for (let i = 0; i < n; i++) {
        if (await pg.evaluate(() => { const s = __sc.LP.L.slides[__sc.LP.i]; return !!(s[3] && s[3].lab); })) {
          for (let guard = 0; guard < 12; guard++) {
            const t = await pg.evaluate(() => { const lab = __sc.LABS[__sc.LP.L.slides[__sc.LP.i][3].lab], ls = __sc.LP.labs[lab.id]; if (ls.t >= lab.tasks.length) return null; const task = lab.tasks[ls.t]; return { kind: task.kind, ok: (task.choices || []).findIndex(c => c.ok) }; });
            if (!t) break;
            if (t.kind !== 'build') await need(`#lpLab [data-act=labpick][data-i="${t.ok}"]`);
            if (t.kind !== 'choose') {
              const target = await pg.evaluate(() => { const lab = __sc.LABS[__sc.LP.L.slides[__sc.LP.i][3].lab], ls = __sc.LP.labs[lab.id], task = lab.tasks[ls.t];
                const ids = task.controls, vals = ids.map(id => { const c = lab.controls[id]; if (c.opts) return c.opts.map(o => o[0]); const a = []; for (let v = c.min; v <= c.max + 1e-9; v += c.step) a.push(+v.toFixed(4)); return a; });
                const ok = st => task.kind === 'build' ? task.check(st).ok : task.need(st);
                const rec = (k, st) => { if (k === ids.length) return ok(st) ? st : null; for (const v of vals[k]) { const r = rec(k + 1, Object.assign({}, st, { [ids[k]]: v })); if (r) return r; } return null; };
                const st = rec(0, Object.assign({}, ls.st)); return st && ids.map(id => [id, st[id], lab.controls[id].type === 'range']); });
              for (const [id, v, range] of target) {
                if (range) { if (!(await kbRange(`#labr-${id}`, v))) missing.push('#labr-' + id); }
                else if (await pg.$(`#lpLab [data-act=labset][data-k="${id}"][data-v="${v}"]`)) await need(`#lpLab [data-act=labset][data-k="${id}"][data-v="${v}"]`);
              }
              await need(t.kind === 'build' ? '#labTest' : '#labMeasure');
            }
            await need('#lpLab [data-act=labnext]');
          }
        }
        await need('[data-act=lpnext]');
      }
      await need('[data-act=lcheck]');
      for (let k = 0; k < 3; k++) { await sleep(450); const i = await pg.evaluate(() => __sc.LQ.opts.indexOf(__sc.LQ.qs[__sc.LQ.i].q.a)); await need(`[data-act=lqans][data-i="${i}"]`); await need('[data-act=lqnext]'); }
      const st = await pg.evaluate(c => __sc.S.learn[c] || {}, cid);
      check(`K keyboard only: ${cid} lesson, its lab and its quick check completed with Tab/Enter/arrow keys`, st.s === 'learned' && st.lab === 1 && missing.length === 0, { st, missing: missing.slice(0, 5) });
      missing.length = 0;
      await need('[data-act=ldone]'); if (missing.length) { missing.length = 0; await pg.keyboard.press('Escape'); await sleep(200); }
      if (!(await pg.evaluate(() => !!document.querySelector('[data-act=lesson]')))) await need('[data-tab=learn]');
    }
    const ring = await pg.evaluate(() => { const b = document.querySelector('[data-act=lesson]'); b.focus(); const cs = getComputedStyle(b, ':focus-visible'); return { outline: getComputedStyle(b).outlineStyle, w: getComputedStyle(b).outlineWidth }; });
    check('K focused buttons show a visible focus ring', ring.outline !== 'none' && ring.w !== '0px', ring);
    await ctx.close();
  }
  check('no page errors', errs.length === 0, errs.slice(0, 5));
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
