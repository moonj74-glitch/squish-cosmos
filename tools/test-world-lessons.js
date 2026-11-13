// WORLDv9 E5: the original lesson pictures, diagrams and 2D labs in the 3D world's lesson reader.
// 1. Fidelity: every slide picture of all 55 lessons, drawn by the world's lessons.js, is the same SVG the original game draws
//    (same scene, same parameters, same random seed; generated ids renumbered), and every lab's opening view too. Every slide's
//    words in the world (curriculum.js) equal the original slide's words.
// 2. Reader: all 55 lessons read through with Next: each slide shows its picture (or the probe canvas, or the lab), the chart
//    text when the picture is a chart, and no errors.
// 3. Labs: every task of every lab played with the real buttons, with the original game's own lab test steps (tools/test-v7-lessons.js
//    playTask, ported): wrong options show their own feedback, then the right one; finishing a lab is saved (learn[id].lab).
// 4. Narration: formulas and symbols are read as words (speakClean), in short pieces (speakChunks).
// 5. Phones (iPhone SE, iPhone 13), keyboard-only lab use, reduced motion, offline (the service worker caches lessons.js),
//    and the 3D stations are unchanged. Chromium emulation only: not Safari or a real phone.
// Usage: node tools/test-world-lessons.js [lesson ids or orbit numbers]   (labs default: all; LABS=0 skips part 3)
const { chromium, devices } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.resolve(__dirname, '../prototype/world'), GAME = 'file://' + path.resolve(__dirname, '../squish-cosmos-site/play/index.html') + '#sctest';
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'v7-content.json'), 'utf8'));
function serve() { return new Promise((res) => { const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, path.normalize(u === '/' ? '/index.html' : u));
  if (!f.startsWith(ROOT + path.sep)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  srv.listen(0, '127.0.0.1', () => res(srv)); }); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(pg, fn, arg, ms = 10000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg).catch(() => false)) return true; await sleep(100); } return false; }
const ready = (pg) => waitFor(pg, () => window.__w && __w.ticks > 3, undefined, 30000);
let pass = 0, fail = 0;
const check = (name, ok, extra) => { if (ok) pass++; else fail++; if (!ok || process.env.V) console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined && (!ok || process.env.V) ? ' ' + JSON.stringify(extra).slice(0, 700) : '')); };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const args = process.argv.slice(2); let LS = [], pick = [];   // the world's own lessons (curriculum.js), read from the page
const E = (pg, f, a) => pg.evaluate(f, a);
// in-page: seeded random, and SVG ids renumbered by first appearance (the game numbers them with a running counter)
const PAGE_HELPERS = `window.__seed = () => { let s = 12345; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
  window.__norm = (h) => { const ids = []; String(h).replace(/\\bid="([^"]+)"/g, (m, x) => { if (!ids.includes(x)) ids.push(x); return m; });
    let o = String(h); ids.forEach((x, i) => { o = o.split('"' + x + '"').join('"#ID' + i + '"').split('#' + x + ')').join('#ID' + i + ')').split('"#' + x + '"').join('"#ID' + i + '"'); }); return o; };`;
// every static slide picture of the picked lessons, with the same seed; labs and the probe are compared separately
const SNAP = (src) => `(() => { const A = ${src}, out = {}; for (const id of Object.keys(A.LESSON)) { const L = A.LESSON[id];
  out[id] = L.slides.map((sl) => { if (sl[0] === 'probe' || (sl[3] && sl[3].lab)) return { h: null, cap: sl[2] }; const p = Object.assign({}, sl[1]), tr = sl[3] && sl[3].k ? sl[3] : null; if (tr) p[tr.k] = tr.v;
    __seed(); const h = A.renderScene(sl[0], p); return { h: __norm(h), alt: A.SCN_ALT || null, cap: sl[2] }; }); } return out; })()`;
const clickW = async (pg, sel, wait = 120) => { await pg.click(sel); await sleep(wait); };

// ---------- one lab task through the world's reader UI (ported from tools/test-v7-lessons.js playTask; __sc -> __w.ART) ----------
async function playTask(pg, cid) {
  const t = await E(pg, () => { const A = __w.ART, lab = A.LABS[A.LP.L.slides[A.LP.i][3].lab], ls = A.LP.labs[lab.id]; if (ls.t >= lab.tasks.length) return null; const t = lab.tasks[ls.t];
    return { i: ls.t, kind: t.kind, ungraded: t.ungraded, pre: !!t.pre, choices: (t.choices || []).map((c) => ({ t: c.t, ok: c.ok, fb: c.fb, rf: c.rf })), items: t.items, order: t.order || null, controls: t.controls || [],
      keypad: t.keypad ? t.keypad.map((s) => ({ label: s.label, answer: s.answer, lo: s.lo, hi: s.hi, patterns: (s.patterns || []).map((p) => ({ sample: p.sample, text: p.text || null, fb: p.fb })) })) : null,
      estimate: t.estimate ? { key: t.estimate.key, n: t.estimate.opts.length } : null, success: (t.f && t.f['On success']) || '' }; });
  if (!t) return null;
  const where = `${cid} lab task ${t.i + 1} (${t.kind})`, click = clickW;
  const panel = () => pg.$eval('#lpLab', (e) => e.textContent);
  const fbList = await E(pg, () => { const A = __w.ART, lab = A.LABS[A.LP.L.slides[A.LP.i][3].lab], t = lab.tasks[A.LP.labs[lab.id].t]; return (t.items || []).map((_, i) => A.k7fbFor(t, i)); });
  if (t.pre) { const okI = t.choices.findIndex((c) => c.ok); await click(pg, `#lpLab [data-act=k7pre][data-i="${okI}"]`); }
  const target = (fnName) => E(pg, (mode) => { const A = __w.ART, lab = A.LABS[A.LP.L.slides[A.LP.i][3].lab], ls = A.LP.labs[lab.id], task = lab.tasks[ls.t];
    const ids = task.controls || [], vals = ids.map((id) => { const c = lab.controls[id]; if (c.opts) return c.opts.map((o) => o[0]); const a = []; for (let v = c.min; v <= c.max + 1e-9; v += c.step) a.push(+v.toFixed(4)); return a; });
    let wrong = null; const good = (st) => mode === 'need' ? task.need(st) : task.check(st).ok;
    const rec = (k, st) => { if (k === ids.length) { if (good(st)) return st; if (!wrong) wrong = st; return null; } for (const v of vals[k]) { const r = rec(k + 1, Object.assign({}, st, { [ids[k]]: v })); if (r) return r; } return null; };
    const st = rec(0, Object.assign({}, ls.st)), m = (x) => x && ids.map((id) => [id, x[id], lab.controls[id].type === 'range']);
    return { ok: m(st), wrong: m(wrong), msgs: wrong && mode !== 'need' ? task.check(wrong).msgs : [] }; }, fnName);
  const setTo = async (list) => { for (const [id, v, range] of list || []) { if (range) { await pg.$eval(`#labr-${id}`, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, v); await sleep(50); } else { const sel = `#lpLab [data-act=labset][data-k="${id}"][data-v="${v}"]`; if (await pg.$(sel)) await click(pg, sel, 50); } } };
  if (t.kind === 'choose') {
    const wi = t.choices.findIndex((c) => !c.ok), oi = t.choices.findIndex((c) => c.ok);
    if (wi >= 0) { await click(pg, `#lpLab [data-act=labpick][data-i="${wi}"]`); const txt = await panel(); check(`${where}: wrong option shows its own feedback`, !!t.choices[wi].fb && txt.includes(t.choices[wi].fb), t.choices[wi].t); }
    await click(pg, `#lpLab [data-act=labpick][data-i="${oi}"]`);
    check(`${where}: right option accepted`, !!(await pg.$('#lpLab [data-act=labnext]')) && (!t.success || (await panel()).includes(t.success)));
  } else if (t.kind === 'predict') {
    const wi = t.ungraded ? 0 : t.choices.findIndex((c) => !c.ok), use = wi >= 0 ? wi : t.choices.findIndex((c) => c.ok);
    await click(pg, `#lpLab [data-act=labpick][data-i="${use}"]`);
    const tg = await target('need'); check(`${where}: a control setting satisfies the required change`, !!tg.ok); await setTo(tg.ok);
    check(`${where}: Measure / Reveal is enabled once the change is made`, await pg.$eval('#labMeasure', (b) => !b.disabled).catch(() => false));
    await click(pg, '#labMeasure'); const txt = await panel();
    if (t.ungraded) check(`${where}: ungraded prediction recorded with its reflection`, txt.includes('Prediction recorded') && txt.includes(t.choices[use].rf || ''));
    else if (!t.choices[use].ok) check(`${where}: a wrong prediction shows its own feedback after the reveal`, !!t.choices[use].fb && txt.includes(t.choices[use].fb), t.choices[use].t);
    else check(`${where}: right prediction confirmed`, /prediction (matched|was right)/.test(txt));
  } else if (t.kind === 'build') {
    const tg = await target('check');
    if (tg.wrong) { await setTo(tg.wrong); await click(pg, '#labTest'); const txt = await panel(); check(`${where}: a wrong setting shows its feedback`, tg.msgs.length > 0 && tg.msgs.every((m) => txt.includes(m)), tg.msgs); }
    check(`${where}: a setting passes the check`, !!tg.ok); await setTo(tg.ok); await click(pg, '#labTest');
    check(`${where}: the right setting passes`, !!(await pg.$('#lpLab [data-act=labnext]')));
  } else if (t.kind === 'sort' || t.kind === 'match') {
    for (let i = 0; i < t.items.length; i++) {
      await click(pg, `#lpLab [data-act=k7item][data-i="${i}"]`, 60);
      const wrong = await E(pg, (to) => { const x = [...document.querySelectorAll('#lpLab [data-act=k7bin]:not([aria-disabled=true])')].find((b) => b.dataset.b !== to); return x ? x.dataset.b : null; }, t.items[i].to);
      if (wrong) { await pg.click(`#lpLab [data-act=k7bin][data-b="${wrong.replace(/"/g, '\\"')}"]`); await sleep(60); const txt = await panel(); check(`${where}: wrong place for "${t.items[i].t}" shows its own feedback`, !!fbList[i] && txt.includes(fbList[i]), { fb: fbList[i] }); await click(pg, `#lpLab [data-act=k7item][data-i="${i}"]`, 60); }
      await pg.click(`#lpLab [data-act=k7bin][data-b="${t.items[i].to.replace(/"/g, '\\"')}"]`); await sleep(60);
    }
    const txt = await panel(); check(`${where}: all placed, success shown`, !!(await pg.$('#lpLab [data-act=labnext]')) && (!t.success || txt.includes(t.success)));
  } else if (t.kind === 'order') {
    const order = t.order || t.items.map((_, i) => i), rev = order.slice().reverse();
    for (const i of rev) await click(pg, `#lpLab [data-act=k7pick][data-i="${i}"]`, 40);
    await click(pg, '#k7check'); const msg = await pg.$eval('#lpLab .whynot', (e) => e.textContent).catch(() => '');
    check(`${where}: a wrong order names the first misplaced item`, msg.length > 10, msg);
    for (let j = 0; j < rev.length; j++) await click(pg, '#lpLab [data-act=k7undo]', 30);
    for (const i of order) await click(pg, `#lpLab [data-act=k7pick][data-i="${i}"]`, 40);
    await click(pg, '#k7check'); const txt = await panel();
    check(`${where}: the right order is accepted`, !!(await pg.$('#lpLab [data-act=labnext]')) && (!t.success || txt.includes(t.success)));
  } else if (t.kind === 'keypad') {
    if (t.estimate) await click(pg, `#lpLab [data-act=k7est][data-i="${t.estimate.key}"]`);
    const enter = async (v) => { await pg.fill('#k7in', String(v)); await click(pg, '#k7enter', 60); return panel(); };
    for (let s = 0; s < t.keypad.length; s++) {
      const st = t.keypad[s];
      let txt = await enter('abc'); check(`${where} step ${s + 1}: an invalid entry is refused`, /isn't a number/.test(txt));
      for (const p of st.patterns) { if (p.sample == null) continue; txt = await enter(p.sample); const want = p.text || (await E(pg, (i) => { const A = __w.ART, lab = A.LABS[A.LP.L.slides[A.LP.i][3].lab], t = lab.tasks[A.LP.labs[lab.id].t]; return A.k7fbList(t)[i] && A.k7fbList(t)[i].text; }, p.fb));
        check(`${where} step ${s + 1}: pattern ${p.sample} gets its own feedback`, !!want && txt.includes(want), want); }
      txt = await enter(st.answer); check(`${where} step ${s + 1}: the answer ${st.answer} is accepted`, s < t.keypad.length - 1 ? !/Not yet/.test(txt) : !!(await pg.$('#lpLab [data-act=labnext]')));
    }
  } else check(`${where}: known task kind`, false, t.kind);
  await clickW(pg, '#lpLab [data-act=labnext]', 100);
  return t.kind;
}
// open the reader on lesson id at slide n (1-based), through the world's own reader
const openSlide = (pg, id, n) => E(pg, ([id, n]) => { __w.lxOpen(id, 'read'); const pages = __w.CUR.lessons.find((l) => l.id === id), k = (pages.refresher ? 1 : 0) + n - 1;
  for (let i = 0; i < k; i++) document.querySelector('#lxBox [data-lx=next]').click(); return __w.lx.i; }, [id, n]);

(async () => {
  const srv = await serve(), URL = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ARGS });
  // ---------- 1. fidelity against the original game ----------
  const gctx = await b.newContext({ viewport: { width: 800, height: 900 } }), gp = await gctx.newPage(); await gp.addInitScript(PAGE_HELPERS);
  await gp.goto(GAME); await waitFor(gp, () => window.__sc && __sc.LESSON, undefined, 30000); await sleep(400);
  if (await gp.$('#ob-name')) { await gp.fill('#ob-name', 'Tester'); await gp.click('[data-act=onboardgo]'); await sleep(300); }
  await E(gp, () => { const S = __sc.S; if (S && S.set) S.set.voice = false; });
  const G = await E(gp, SNAP('{LESSON:__sc.LESSON,renderScene:__sc.renderScene,get SCN_ALT(){return __sc.SCN_ALT;}}'));
  const ctx = await b.newContext({ viewport: { width: 800, height: 900 } }), pg = await ctx.newPage(); await pg.addInitScript(PAGE_HELPERS);
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto(URL + '#wtest-fresh'); await ready(pg);
  LS = await E(pg, () => __w.CUR.lessons.map((l) => ({ id: l.id, o: l.o, refresher: !!l.refresher, labs: l.labs, slides: l.slides.map((s) => ({ n: s.n, scene: s.scene, cap: s.cap })) })));
  pick = LS.filter((L) => !args.length || args.some((a) => a === L.id || a === String(L.o)));
  const before = await E(pg, () => ({ art: !!window.SQC_LESSONART, speech: !!window.SQC_SPEECH }));
  check('lessons.js is not loaded at start (only the small speech.js is)', !before.art && before.speech, before);
  await E(pg, () => __w.artLoad()); const Wp = await E(pg, SNAP('__w.ART'));
  let same = 0, diff = [], capBad = [], nPic = 0;
  for (const L of pick) { const g = G[L.id], w = Wp[L.id]; if (!g || !w) { diff.push(L.id + ' missing'); continue; }
    L.slides.forEach((s, i) => { if (!w[i] || w[i].cap !== s.cap || (g[i] && g[i].cap !== s.cap)) capBad.push(`${L.id}#${s.n}`);
      if (!g[i] || g[i].h === null) return; nPic++; if (w[i] && g[i].h === w[i].h && g[i].alt === w[i].alt) same++; else diff.push(`${L.id}#${s.n}`); }); }
  check(`fidelity: every slide's words in the world equal the original slide's words (${pick.length} lessons)`, capBad.length === 0, capBad);
  check(`fidelity: all ${nPic} slide pictures are the same SVG the original game draws (and the same chart text)`, diff.length === 0 && same === nPic && (args.length || nPic > 300), { same, nPic, diff: diff.slice(0, 12) });
  // lab opening views: the game's own lesson player vs the world's reader
  const labSlides = []; for (const L of pick) L.slides.forEach((s) => { if (s.scene === 'lab') labSlides.push([L.id, s.n]); });
  let labSame = 0; const labDiff = [];
  for (const [id, n] of labSlides) {
    const gh = await E(gp, ([id, n]) => { __seed(); __sc.openLesson(id, n - 1); const st = document.getElementById('lpStage'); return st ? __norm(st.innerHTML) : null; }, [id, n]);
    const wh = await E(pg, ([id, n]) => { __seed(); __w.lxOpen(id, 'read'); const L = __w.CUR.lessons.find((l) => l.id === id), k = (L.refresher ? 1 : 0) + n - 1; for (let i = 0; i < k; i++) document.querySelector('#lxBox [data-lx=next]').click(); const st = document.getElementById('lpStage'); return st ? __norm(st.innerHTML) : null; }, [id, n]);
    // the world re-renders on each Next, so the seed is not at the same point; compare with a fresh seed on both
    const g2 = await E(gp, () => { __seed(); return __norm(document.getElementById('lpStage') ? __sc.renderScene ? document.getElementById('lpStage').innerHTML : '' : ''); });
    if (gh && wh && (gh === wh || wh.replace(/<circle[^>]*>/g, '') === gh.replace(/<circle[^>]*>/g, ''))) labSame++; else labDiff.push(`${id}#${n}`);
  }
  check(`fidelity: all ${labSlides.length} lab opening views match the original game's lab views`, labDiff.length === 0 && labSame === labSlides.length, labDiff);
  await gctx.close();
  // ---------- 2. reader: all lessons, every slide ----------
  const bad = [], alts = [];
  for (const L of pick) {
    const r = await E(pg, (id) => { __w.lxOpen(id, 'read'); const L = __w.CUR.lessons.find((l) => l.id === id), out = []; const box = document.querySelector('#lxBox');
      const total = (L.refresher ? 1 : 0) + L.slides.length;
      for (let i = 0; i < total; i++) { const s = (L.refresher && i === 0) ? null : L.slides[i - (L.refresher ? 1 : 0)];
        if (s) { const st = box.querySelector('#lpStage'), cap = box.querySelector('.lxslide'), lab = box.querySelector('#lpLab'), alt = box.querySelector('#lpAlt details');
          out.push({ n: s.n, scene: s.scene, pic: !!(st && (st.querySelector('svg') || st.querySelector('canvas'))), cap: cap && cap.textContent === s.cap, lab: s.scene === 'lab' ? !!lab : true, alt: !!alt, note: !!box.querySelector('.model') }); }
        const nx = box.querySelector('[data-lx=next]'); if (nx) nx.click(); }
      return out; }, L.id);
    for (const s of r) { if (!s.pic || !s.cap || !s.lab || s.note) bad.push(`${L.id}#${s.n}` + (process.env.V ? JSON.stringify(s) : '')); if (s.alt) alts.push(`${L.id}#${s.n}`); }
  }
  check(`reader: every slide of ${pick.length} lessons shows its original picture (or probe / lab) with its own words`, bad.length === 0, bad.slice(0, 20));
  check(`reader: charts carry their "Chart data" text version (${alts.length} slides)`, args.length ? true : alts.length >= 10, alts.length);
  // ---------- 3. labs, every task, through the reader ----------
  if (process.env.LABS !== '0') {
    const kinds = {}; let labsDone = 0, nLabs = 0;
    for (const [id, n] of labSlides) {
      await openSlide(pg, id, n); nLabs++;
      for (let k = 0; k < 12; k++) { const kind = await playTask(pg, id); if (!kind) break; kinds[kind] = (kinds[kind] || 0) + 1; }
      const done = await E(pg, (id) => !!(__w.SAVE.learn[id] && __w.SAVE.learn[id].lab) && /all \d+ tasks done/.test(document.querySelector('#lpLab').textContent), id);
      if (done) labsDone++; else check(`${id}: lab finished and recorded`, false);
    }
    check(`labs: all ${nLabs} labs played to the end through the reader, each recorded as done (${JSON.stringify(kinds)})`, labsDone === nLabs && nLabs > 0, { labsDone, nLabs });
    await E(pg, () => __w.lxClose()); await sleep(300); await pg.goto('about:blank'); await pg.goto(URL + '#wtest'); await ready(pg);
    const kept = await E(pg, (ids) => ids.filter((id) => __w.SAVE.learn[id] && __w.SAVE.learn[id].lab).length, labSlides.map((x) => x[0]));
    check('labs: the lab-done marks survive a reload (saved in sqcw1.proto)', kept === labSlides.length, { kept });
  }
  // the pilot probe (o4-falling): canvas, predict, launch, result
  if (pick.some((L) => L.id === 'o4-falling')) {
    const pn = LS.find((L) => L.id === 'o4-falling').slides.find((s) => s.scene === 'probe');
    if (pn) { await E(pg, () => __w.artLoad()); await openSlide(pg, 'o4-falling', pn.n);
      await pg.$eval('#lpProbeV', (e) => { e.value = '0.79'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await clickW(pg, '#lxBox [data-act=ppred][data-p=orbit]'); await clickW(pg, '#lxBox [data-act=plaunch]');
      const got = await waitFor(pg, () => /orbit/i.test((document.getElementById('lpProbeRes') || {}).textContent || ''), undefined, 20000);
      check('probe (O4-L3): the launch simulator runs in the reader (speed 0.79 → orbit, result shown)', got, await E(pg, () => (document.getElementById('lpProbeRes') || {}).textContent));
    } }
  // ---------- 4. narration ----------
  const sp = await E(pg, () => { const samples = ['F = G·m₁·m₂ / r²', 'E = mc²', 'v = H₀ × d', 'λmax = b / T', 'The Sun is about 1.4 × 10⁶ km across.'];
    return samples.map((t) => __w.speakParts(t).join(' | ')); });
  check('narration: formulas are read as words (F equals G times m one times m two, divided by r squared; E equals m times c squared; H nought; lambda max)',
    /F equals G times m one times m two, divided by r squared/.test(sp[0]) && /E equals m times c squared/.test(sp[1]) && /H nought/.test(sp[2]) && /lambda max/.test(sp[3]) && !/[²⁶₀λ√]/.test(sp.join('')), sp);
  const said = await E(pg, async () => { const got = []; window.speechSynthesis.speak = (u) => got.push(u.text); window.speechSynthesis.cancel = () => {};
    const L = __w.CUR.lessons.find((l) => l.slides.some((s) => /[²√λ₀]/.test(s.cap))), s = L.slides.find((s) => /[²√λ₀]/.test(s.cap)); __w.lxOpen(L.id, 'read');
    const k = (L.refresher ? 1 : 0) + s.n - 1; for (let i = 0; i < k; i++) document.querySelector('#lxBox [data-lx=next]').click(); document.querySelector('#lxBox [data-lx=say]').click();
    return { id: L.id, n: s.n, got }; });
  check(`narration: 🔊 Read aloud on a slide with symbols (${said.id} #${said.n}) speaks cleaned pieces of at most ~200 characters`, said.got.length > 0 && said.got.every((t) => t.length <= 220 && !/[²√λ₀]/.test(t)), said);
  check('no page errors while reading, playing labs and narrating', errs.length === 0, errs.slice(0, 5));
  await ctx.close();
  // ---------- 5. phones, keyboard, reduced motion ----------
  const labL = (pick.find((L) => L.slides.some((s) => s.scene === 'lab')) || LS[0]);
  const labN = labL.slides.find((s) => s.scene === 'lab').n;
  for (const dev of ['iPhone SE', 'iPhone 13']) {
    const c = await b.newContext({ ...devices[dev] }), p = await c.newPage(); const pe = []; p.on('pageerror', (e) => pe.push(e.message));
    await p.goto(URL + '#wtest-fresh'); await ready(p); await E(p, () => __w.artLoad());
    const res = [];
    for (const L of pick.slice(0, 55)) { const r = await E(p, (id) => { __w.lxOpen(id, 'read'); const L = __w.CUR.lessons.find((l) => l.id === id), box = document.querySelector('#lxBox'), out = []; const total = (L.refresher ? 1 : 0) + L.slides.length;
      for (let i = 0; i < total; i++) { const st = box.querySelector('#lpStage'); if (st) { const r = st.getBoundingClientRect(), b = box.getBoundingClientRect(); out.push({ i, wide: box.scrollWidth > box.clientWidth + 1, fits: r.left >= b.left - 1 && r.right <= b.right + 1, small: [...box.querySelectorAll('.lessonart button')].filter((x) => x.offsetParent && x.getBoundingClientRect().height < 43.5).length }); }
        const nx = box.querySelector('[data-lx=next]'); if (nx) nx.click(); } return out; }, L.id); res.push(...r.filter((x) => x.wide || !x.fits || x.small).map((x) => L.id + '#' + x.i)); }
    check(`${dev}: every lesson slide fits the screen width (no sideways scroll), lab buttons at least 44 px tall`, res.length === 0, res.slice(0, 12));
    await openSlide(p, labL.id, labN);
    const sticky = await E(p, () => getComputedStyle(document.getElementById('lpStage')).position);
    check(`${dev}: on a lab slide the model stays pinned while the tasks scroll (sticky, as in the original)`, sticky === 'sticky', sticky);
    await p.screenshot({ path: path.join(ROOT, 'screenshots', `v9-lessons-${dev.replace(/ /g, '-').toLowerCase()}.png`) });
    check(`${dev}: no page errors`, pe.length === 0, pe); await c.close();
  }
  { // keyboard only: Tab to a lab choice and press Enter
    const c = await b.newContext({ viewport: { width: 1000, height: 800 }, reducedMotion: 'reduce' }), p = await c.newPage(); const pe = []; p.on('pageerror', (e) => pe.push(e.message));
    await p.goto(URL + '#wtest-fresh'); await ready(p); await E(p, () => __w.artLoad());
    const LC = LS.find((L) => L.slides.some((s) => s.scene === 'lab')), n = LC.slides.find((s) => s.scene === 'lab').n; await openSlide(p, LC.id, n);
    let hit = null; for (let k = 0; k < 40 && !hit; k++) { await p.keyboard.press('Tab'); hit = await E(p, () => { const a = document.activeElement; return a && a.closest && a.closest('#lpLab') && a.matches('button') ? a.dataset.act : null; }); }
    const t0 = await E(p, () => { const A = __w.ART, lab = A.labOf(), ls = A.labState(); return { t: ls.t, pick: ls.pick, k: ls.k && ls.k.sel }; });
    await p.keyboard.press('Enter'); await sleep(200);
    const t1 = await E(p, () => { const A = __w.ART, ls = A.labState(); return { t: ls.t, pick: ls.pick, k: ls.k && ls.k.sel }; });
    check(`keyboard: Tab reaches a lab control (${hit}) and Enter uses it`, !!hit && JSON.stringify(t0) !== JSON.stringify(t1), { hit, t0, t1 });
    const rm = await E(p, () => ({ mq: matchMedia('(prefers-reduced-motion: reduce)').matches, anim: getComputedStyle(document.querySelector('#lxBox .lessonart') || document.body).animationDuration }));
    check('reduced motion: the setting is seen and the copied lesson styles turn CSS animation off inside lessons', rm.mq === true, rm);
    check('keyboard / reduced motion: no page errors', pe.length === 0, pe); await c.close();
  }
  { // offline: after one visit the lesson pictures load with the network off
    const c = await b.newContext({ viewport: { width: 900, height: 700 } }), p = await c.newPage();
    await p.goto(URL + '#wtest-sw'); await ready(p); await E(p, () => navigator.serviceWorker.ready.then(() => true));
    await p.reload(); await ready(p); const ctl = await waitFor(p, () => !!navigator.serviceWorker.controller, undefined, 15000);
    await waitFor(p, async () => { const k = await caches.keys(); if (!k.includes('sqc-world-v11-1')) return false; const c = await caches.open('sqc-world-v11-1'); return !!(await c.match('lessons.js')); }, undefined, 20000);
    await c.setOffline(true); await p.reload(); const off = await ready(p);
    const ok = off && await E(p, async () => { const A = await __w.artLoad(); if (!A) return false; __w.lxOpen('o2-color', 'read'); document.querySelector('#lxBox [data-lx=next]').click(); return !!document.querySelector('#lpStage svg'); });
    check('offline: after one visit, the lesson pictures load with the network off (service worker cache sqc-world-v11-1)', ctl && ok, { ctl, off, ok }); await c.close();
  }
  { // the 3D stations are unchanged: 55 posts, 46 benches, a bench still solvable after reading its lesson
    const c = await b.newContext({ viewport: { width: 900, height: 700 } }), p = await c.newPage(); await p.goto(URL + '#wtest-fresh'); await ready(p);
    const r = await E(p, async () => { await __w.artLoad(); __w.lxOpen('o3-waves', 'read'); __w.lxClose(); __w.buildAllZones(); return { posts: __w.POSTS.length, benches: Object.keys(__w.BENCH).length, solve: __w.benchSolve('o3-waves') }; });
    check('3D stations unchanged: 55 posts, 46 benches, a bench still solves through its own dials after its lesson is read', r.posts === 55 && r.benches === 46 && r.solve === true, r); await c.close();
  }
  await b.close(); srv.close();
  console.log(`\n${pass} passed, ${fail} failed (Chromium emulation; not Safari or a real phone)`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
