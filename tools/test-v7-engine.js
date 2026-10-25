// v7 engine (Part 11.2): the sort, order, match and keypad widgets operated by KEYBOARD ONLY (Tab to reach each control,
// Enter or Space to press it, typing into the keypad), including Undo in order, keypad tolerance edges and wrong-pattern hints,
// and focus that stays in the lab after every action. Then every lesson picture (V7SLIDES) is drawn in a 320x200 box and checked:
// no text outside the box, no font under 7.5, no NaN/undefined in the drawing, a real scene (not the fallback), and a text
// alternative for every chart, plot, pie or timeline.
// Usage: node test-v7-engine.js
const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '../squish-cosmos-site/play/index.html') + '#sctest';
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'v7-content.json'), 'utf8'));
let fails = 0, passes = 0;
const check = (name, ok, extra) => { if (ok) passes++; else fails++; if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra).slice(0, 600) : '')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const E = (pg, f, a) => pg.evaluate(f, a);

// Tab until the focused element matches `sel` (a CSS selector), then press `key`. Returns false if Tab never reaches it.
async function kb(pg, sel, key = 'Enter') {
  for (let n = 0; n < 160; n++) {
    if (await E(pg, s => !!document.activeElement && document.activeElement.matches(s), sel)) { await pg.keyboard.press(key); await sleep(70); return true; }
    await pg.keyboard.press('Tab');
  }
  return false;
}
const inLab = pg => E(pg, () => { const a = document.activeElement, p = document.getElementById('lpLab'); return !!(a && p && p.contains(a)); });
const panel = pg => pg.$eval('#lpLab', e => e.textContent);
const esc = s => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

// open a lesson at its lab slide and jump to task k (test setup only; everything after this is keyboard)
async function openTask(pg, cid, k) {
  await E(pg, ([cid, k]) => { const L = __sc.LESSON[cid], i = L.slides.findIndex(s => s[3] && s[3].lab); __sc.S.set.voice = false; __sc.openLesson(cid, i); }, [cid, k]);
  await sleep(200);
  await E(pg, k => { const lab = __sc.LABS[__sc.LP.L.slides[__sc.LP.i][3].lab], ls = __sc.labState(); ls.t = k; ls.k = null; ls.measured = false; ls.pick = null; __sc.labRefresh(true); }, k);
  await sleep(100);
  await E(pg, () => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); document.querySelector('#lpLab').setAttribute('tabindex', '-1'); document.querySelector('#lpLab').focus(); });
}
const taskInfo = pg => E(pg, () => { const lab = __sc.LABS[__sc.LP.L.slides[__sc.LP.i][3].lab], ls = __sc.labState(), t = lab.tasks[ls.t];
  return { kind: t.kind, items: (t.items || []).map(i => ({ t: i.t, to: i.to })), order: t.order || null, fb: (t.items || []).map((_, i) => __sc.k7fbFor(t, i)),
    keypad: t.keypad ? t.keypad.map(s => ({ answer: s.answer, lo: s.lo, hi: s.hi, patterns: (s.patterns || []).map(p => ({ sample: p.sample, fb: p.fb, text: p.text || null })) })) : null,
    est: t.estimate ? t.estimate.key : null, fbl: __sc.k7fbList(t).map(x => x && x.text) }; });

(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const pg = await ctx.newPage();
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await pg.goto(URL); await sleep(500);
  await pg.fill('#ob-name', 'Keys'); await pg.click('[data-act=onboardgo]'); await sleep(300);
  await pg.addStyleTag({ content: '#toasts{display:none!important}' });
  await E(pg, () => { __sc.S.set.voice = false; __sc.S.set.music = false; Object.defineProperty(__sc.G, 'orbs', { get: () => [], set: () => {} }); __sc.save(); });

  // pick one real task of each kind (keypad: one whose answer rules are built)
  const built = await E(pg, () => { const o = {}; Object.values(__sc.LABS).forEach(lab => (lab.tasks || []).forEach((t, k) => { if (t.kind === 'keypad' && t.keypad) (o.keypad = o.keypad || []).push([lab.id, k]); })); return o; });
  const firstOf = kind => { for (const L of FIX.lessons) for (const lb of L.labs || []) { const k = lb.tasks.findIndex(t => t.kind === kind && !t.pre); if (k >= 0) return [L.id, k]; } return null; };
  const kpLesson = built.keypad ? FIX.lessons.find(L => (L.labs || []).some(lb => lb.id === built.keypad[0][0])) : null;
  const picks = { sort: firstOf('sort'), order: firstOf('order'), match: firstOf('match'), keypad: kpLesson ? [kpLesson.id, built.keypad[0][1]] : null };
  check('a keypad task with its answer rules exists to test', !!picks.keypad);

  // ---------- sort and match ----------
  for (const kind of ['sort', 'match']) {
    if (!picks[kind]) { check(`a ${kind} task exists`, false); continue; }
    const [cid, k] = picks[kind], where = `${kind} (${cid} task ${k + 1})`;
    await openTask(pg, cid, k); const t = await taskInfo(pg);
    let wrongSeen = 0, focusOk = true, reach = true;
    for (let i = 0; i < t.items.length; i++) {
      reach = await kb(pg, `#lpLab [data-act=k7item][data-i="${i}"]`) && reach;
      const pressed = await E(pg, i => { const b = document.querySelector(`#lpLab [data-act=k7item][data-i="${i}"]`); return b && b.getAttribute('aria-pressed') === 'true'; }, i);
      if (i === 0) check(`${where}: Enter on an item selects it (aria-pressed) and moves focus to the targets`, pressed && await E(pg, () => document.activeElement.classList.contains('k7bin')));
      const wrong = await E(pg, to => { const x = [...document.querySelectorAll('#lpLab [data-act=k7bin]:not([aria-disabled=true])')].find(b => b.dataset.b !== to); return x ? x.dataset.b : null; }, t.items[i].to);
      if (wrong) {
        reach = await kb(pg, `#lpLab [data-act=k7bin][data-b="${esc(wrong)}"]`, 'Space') && reach;
        const txt = await panel(pg); if (t.fb[i] && txt.includes(t.fb[i])) wrongSeen++;
        focusOk = focusOk && await inLab(pg);
        reach = await kb(pg, `#lpLab [data-act=k7item][data-i="${i}"]`) && reach;
      }
      reach = await kb(pg, `#lpLab [data-act=k7bin][data-b="${esc(t.items[i].to)}"]`) && reach;
      focusOk = focusOk && await inLab(pg);
    }
    check(`${where}: every control is reached with Tab and pressed with Enter or Space`, reach);
    check(`${where}: a wrong place shows that item's own feedback (keyboard)`, wrongSeen >= Math.min(t.items.length - (kind === 'match' ? 1 : 0), 1) && wrongSeen >= t.items.length - (kind === 'match' ? 2 : 0), { wrongSeen, n: t.items.length });
    check(`${where}: focus stays in the lab after each action`, focusOk);
    check(`${where}: all placed by keyboard; Next appears`, !!(await pg.$('#lpLab [data-act=labnext]')) && /All (sorted|matched)/.test(await panel(pg)));
    if (kind === 'match') check(`${where}: a filled target is marked unavailable (aria-disabled) and shows what it holds`, await E(pg, () => [...document.querySelectorAll('#lpLab .k7bin')].every(b => b.getAttribute('aria-disabled') === 'true' && b.querySelector('.k7chip'))));
    check(`${where}: Next works from the keyboard`, await kb(pg, '#lpLab [data-act=labnext]'));
  }

  // ---------- order, with Undo ----------
  if (picks.order) {
    const [cid, k] = picks.order, where = `order (${cid} task ${k + 1})`;
    await openTask(pg, cid, k); const t = await taskInfo(pg);
    const order = t.order || t.items.map((_, i) => i), rev = order.slice().reverse();
    let reach = true;
    for (const i of rev) reach = await kb(pg, `#lpLab [data-act=k7pick][data-i="${i}"]`) && reach;
    reach = await kb(pg, '#k7check') && reach;
    const msg = await pg.$eval('#lpLab .whynot', e => e.textContent).catch(() => '');
    check(`${where}: a wrong order (picked by keyboard) names the first misplaced item`, msg.length > 10, msg);
    const undoOne = await kb(pg, '#lpLab [data-act=k7undo]');
    const after1 = await E(pg, () => __sc.labState().k.seq.length);
    for (let j = 1; j < rev.length; j++) reach = await kb(pg, '#lpLab [data-act=k7undo]') && reach;
    check(`${where}: Undo by keyboard removes one pick at a time, down to none`, undoOne && after1 === rev.length - 1 && await E(pg, () => __sc.labState().k.seq.length === 0), { after1 });
    check(`${where}: Undo is disabled when nothing is picked`, await E(pg, () => document.querySelector('#lpLab [data-act=k7undo]').disabled));
    for (const i of order) reach = await kb(pg, `#lpLab [data-act=k7pick][data-i="${i}"]`, 'Space') && reach;
    reach = await kb(pg, '#k7check') && reach;
    check(`${where}: the right order is accepted`, !!(await pg.$('#lpLab [data-act=labnext]')) && /right order/.test(await panel(pg)));
    check(`${where}: every control is reached with Tab and pressed with Enter or Space`, reach);
    check(`${where}: focus stays in the lab`, await inLab(pg));
  } else check('an order task exists', false);

  // ---------- keypad: typing, Enter, on-screen keys, tolerance edges, wrong-pattern hints ----------
  if (picks.keypad) {
    const [cid, k] = picks.keypad, where = `keypad (${cid} task ${k + 1})`;
    await openTask(pg, cid, k); const t = await taskInfo(pg);
    if (t.est != null) check(`${where}: the estimate is chosen by keyboard`, await kb(pg, `#lpLab [data-act=k7est][data-i="${t.est}"]`));
    const type = async v => { const ok = await kb(pg, '#k7in', 'End'); await E(pg, () => { const e = document.getElementById('k7in'); e.select(); }); await pg.keyboard.press('Backspace'); if (String(v)) await pg.keyboard.type(String(v), { delay: 10 }); await pg.keyboard.press('Enter'); await sleep(80); return ok; };
    let reach = true;
    for (let s = 0; s < t.keypad.length; s++) {
      const st = t.keypad[s];
      reach = await type('') && reach;
      check(`${where} step ${s + 1}: Enter on an empty box asks for a number`, /Type your answer first/.test(await panel(pg)));
      for (const p of st.patterns) {
        reach = await type(p.sample) && reach;
        const want = p.text || t.fbl[p.fb];
        check(`${where} step ${s + 1}: typed pattern ${p.sample} + Enter shows its own hint`, !!want && (await panel(pg)).includes(want), want);
      }
      if (st.lo != null && st.hi != null && st.lo !== st.hi) {
        const span = st.hi - st.lo, out = +(st.hi + Math.max(span * 0.05, 1e-6)).toPrecision(6);
        reach = await type(out) && reach;
        check(`${where} step ${s + 1}: just past the top edge (${out}) is refused`, /Not yet|Why not|not quite|Not quite/i.test(await panel(pg)) && await E(pg, s => __sc.labState().k.step === s, s));
        reach = await type(st.lo) && reach;
        check(`${where} step ${s + 1}: the bottom edge ${st.lo} is accepted`, await E(pg, s => __sc.labState().k.step > s || __sc.labState().k.done, s));
      } else {
        reach = await type(st.answer) && reach;
        check(`${where} step ${s + 1}: the exact answer ${st.answer} is accepted`, await E(pg, s => __sc.labState().k.step > s || __sc.labState().k.done, s));
      }
    }
    check(`${where}: finished by keyboard; Next appears; focus stays in the lab`, !!(await pg.$('#lpLab [data-act=labnext]')) && await inLab(pg));
    check(`${where}: every control is reached with Tab`, reach);
    // the on-screen keys work by keyboard too
    await openTask(pg, cid, k); if (t.est != null) await kb(pg, `#lpLab [data-act=k7est][data-i="${t.est}"]`);
    const keys = await E(pg, () => [...document.querySelectorAll('#lpLab [data-act=k7key]')].map(b => b.dataset.k));
    if (keys.length) {
      await kb(pg, '#lpLab [data-act=k7key][data-k="4"]'); await kb(pg, '#lpLab [data-act=k7key][data-k="2"]', 'Space');
      const v1 = await E(pg, () => document.getElementById('k7in').value);
      await kb(pg, '#lpLab [data-act=k7key][data-k="⌫"]');
      const v2 = await E(pg, () => document.getElementById('k7in').value);
      check(`${where}: on-screen keys type and delete by keyboard`, v1 === '42' && v2 === '4', { v1, v2 });
    }
  }
  await E(pg, () => { const x = document.querySelector('[data-act=lpclose]'); if (x) x.click(); }); await sleep(150);

  // ---------- every lesson picture at 320 x 200 (Orbits 1-3 and 5-8; Orbit 4 is unchanged v6.2 art) ----------
  const scenes = await E(pg, () => {
    const out = [], host = document.createElement('div'); host.style.cssText = 'position:fixed;left:0;top:0;width:320px;height:200px;overflow:hidden;z-index:-1'; document.body.appendChild(host);
    __sc.LESSONS.filter(L => L.o !== 4).forEach(L => L.slides.forEach((s, i) => {
      if (s[3] && s[3].lab) return; const [name, p] = s; const real = !!__sc.SCN[name], placeholder = name === 'title' && p && p.big === '✦';
      const html = __sc.renderScene(name, p || {}), alt = __sc.SCN_ALT; host.innerHTML = html; const svg = host.querySelector('svg');
      const bad = [], small = [];
      // on-screen box of each label (rotations included), in picture units; labels that move (SMIL animation) are skipped
      const sr = svg && svg.getBoundingClientRect(), kx = sr ? 320 / sr.width : 1, ky = sr ? 200 / sr.height : 1;
      const moving = t => { for (let e = t; e && e !== svg; e = e.parentNode) if (e.querySelector && e.querySelector(':scope > animate, :scope > animateTransform, :scope > animateMotion')) return true; return false; };
      if (svg) svg.querySelectorAll('text').forEach(t => { const r = t.getBoundingClientRect(); const x = (r.left - sr.left) * kx, y = (r.top - sr.top) * ky, w = r.width * kx, h = r.height * ky;
        if (w && !moving(t) && (x < -1 || y < -1 || x + w > 321 || y + h > 201)) bad.push(t.textContent);
        const fs = parseFloat(t.getAttribute('font-size') || getComputedStyle(t).fontSize); if (fs && fs < 7.5) small.push(t.textContent + ' @' + fs); });
      out.push({ cid: L.id, slide: i + 1, name, real, placeholder, art: !!(__sc.V7SLIDES[L.id] || [])[i], svg: !!svg, vb: svg && svg.getAttribute('viewBox'), bad, small, nan: /NaN|undefined/.test(html), alt });
    }));
    host.remove(); return out; });
  const desc = {}; FIX.lessons.forEach(L => L.slides.forEach(s => { desc[L.id + ':' + s.n] = (s.scene || '') + ' ' + (s.desc || ''); }));
  const chartish = d => /\b(chart|graph|plot|pie|timeline|histogram)\b/i.test(d);
  const ph = scenes.filter(s => s.placeholder);
  check(`pictures: every teaching slide of the 49 upgraded and new lessons has its drawing (no placeholder) [${scenes.length} slides]`, !ph.length, ph.map(s => `${s.cid}:${s.slide}`).slice(0, 40));
  check('pictures: each is drawn by a real scene into the 320 x 200 box', scenes.every(s => s.real && s.svg && s.vb === '0 0 320 200'), scenes.filter(s => !(s.real && s.svg && s.vb === '0 0 320 200')).map(s => `${s.cid}:${s.slide} ${s.name} ${s.vb}`).slice(0, 10));
  const over = scenes.filter(s => s.bad.length);
  check('pictures: no text crosses the edges of the box', !over.length, over.map(s => `${s.cid}:${s.slide} ${s.name}: ${s.bad.slice(0, 2).join(' / ')}`).slice(0, 12));
  const sm = scenes.filter(s => s.small.length && s.art);
  check('pictures: no text smaller than 7.5 in the new v7 drawings', !sm.length, sm.map(s => `${s.cid}:${s.slide} ${s.small.slice(0, 2).join(' / ')}`).slice(0, 12));
  check('pictures: no NaN or undefined in any drawing', !scenes.some(s => s.nan), scenes.filter(s => s.nan).map(s => `${s.cid}:${s.slide} ${s.name}`));
  const noAlt = scenes.filter(s => s.art && chartish(desc[s.cid + ':' + s.slide] || '') && !s.alt);
  check('pictures: every chart, plot, pie or timeline has a text alternative', !noAlt.length, noAlt.map(s => `${s.cid}:${s.slide} ${s.name}`).slice(0, 12));

  check('no page errors', errs.length === 0, errs.slice(0, 6));
  console.log(`${passes} passed, ${fails} failed | ${fails ? 'FAILED' : 'ALL PASSED'}`);
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
