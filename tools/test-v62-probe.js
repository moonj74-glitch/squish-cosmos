// Historical gameplay fixture; portable-save validation is security-hardened. Original archives remain unchanged.
// v6.2 probe timing: the launch probe (lesson "Falling Around a World" and the Orbit 4 arena launch pad) runs on elapsed time.
// A fake animation-frame clock drives the real page code at 30, 60 and 120 frames per second, and with uneven frames.
// Also runs the v6.1 compatibility page (tools/fixtures/v6.1-play-index.html) to show the old frame-rate dependence.
const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const http = require('http'), fs = require('fs'), path = require('path');
const SITE = process.env.SITE ? path.resolve(process.env.SITE) : path.resolve(__dirname, '../squish-cosmos-site');
const OLD = path.resolve(__dirname, 'fixtures/v6.1-play-index.html');
let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.startsWith('/old/play/')) { res.writeHead(200, { 'Content-Type': TYPES['.html'] }); return res.end(fs.readFileSync(OLD)); }
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(SITE, p); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); return res.end('nope'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let BASE;
// In-page helpers: a manual animation-frame clock, and a probe run on a fresh canvas.
const HELPERS = () => {
  if (window.__pump) return;
  const q = new Map(); let n = 0; window.__raf = { now: performance.now(), err: [] };
  window.requestAnimationFrame = cb => { q.set(++n, cb); return n; };
  window.cancelAnimationFrame = id => { q.delete(id); };
  window.__pump = ms => { __raf.now += ms; const cbs = [...q.values()]; q.clear(); for (const cb of cbs) { try { cb(__raf.now); } catch (e) { __raf.err.push(String(e)); } } };
  window.__mount = (mountFn) => { const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:300px;z-index:99999'; document.body.appendChild(cv);
    const m = mountFn(cv), rec = { ev: null, evT: null, evWall: null, wall: 0 };
    return { m, cv, rec, launch(v) { m.launch(v, e => { rec.ev = e; rec.evT = m.state ? m.state().t : null; rec.evWall = rec.wall; }); __pump(0); },
      frames(list) { for (const ms of list) { rec.wall += ms; __pump(ms); } }, done() { m.destroy(); cv.remove(); } };
  };
};
const ST = s => s && [s.x, s.y, s.vx, s.vy, s.t];
const maxDiff = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const frames = (fps, secs) => Array(Math.round(fps * secs)).fill(1000 / fps);

(async () => {
  await new Promise(r => srv.listen(0, 'localhost', r)); BASE = `http://localhost:${srv.address().port}`;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 560, height: 700 }, serviceWorkers: 'block' });
  const page = async tag => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(tag + ' ' + e.message)); return p; };
  const A = await page('A');
  await A.goto(BASE + '/play/#sctest'); await sleep(500);
  await A.fill('#ob-name', 'Pip'); await A.evaluate(() => document.querySelector('[data-act=onboardgo]').click()); await sleep(300);
  await A.addStyleTag({ content: '#toasts{display:none!important}' });
  await A.evaluate(HELPERS);
  // Leave the galaxy screen so its own animation (heavy on this software renderer) doesn't slow the frame pump.
  await A.evaluate(() => document.querySelector('[data-tab=learn]').click()); await sleep(150);

  // P1. Same elapsed time at 30, 60 and 120 fps gives the same probe state, for a crash, an orbit and an escape.
  const CASES = [[0.5, 'crash'], [0.79, 'orbit'], [1.25, 'escape']];
  const runAt = (v, list) => A.evaluate(([v, list]) => { const r = __mount(__sc.probeMount); r.launch(v); r.frames(list); const s = r.m.state(); r.done(); return s; }, [v, list]);
  let worst = 0;
  for (const [v] of CASES) {
    const s = {}; for (const fps of [30, 60, 120]) s[fps] = await runAt(v, frames(fps, 1.0));
    const d = Math.max(maxDiff(ST(s[30]), ST(s[60])), maxDiff(ST(s[120]), ST(s[60]))); worst = Math.max(worst, d);
    check(`P1 speed ${v}: after 1.0 s the state at 30, 60 and 120 fps matches (model time ${s[60].t.toFixed(4)})`, d < 1e-9 && s[60].t > 2, { maxDiff: d, t30: s[30].t, t60: s[60].t, t120: s[120].t });
  }
  // P2. Uneven frames (4-50 ms, as on a busy phone) over the same 1.0 s give the same state as 60 fps.
  {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const list = []; let tot = 0; while (tot < 1000 - 50) { const ms = 4 + rnd() * 46; list.push(ms); tot += ms; } list.push(1000 - tot);
    const j = await runAt(0.79, list), r = await runAt(0.79, frames(60, 1.0)), d = maxDiff(ST(j), ST(r));
    check(`P2 ${list.length} uneven frames over 1.0 s match the 60 fps state`, d < 1e-9, { maxDiff: d });
  }
  // P3. Each run ends with the outcome the analytic classifier gives, at the same moment at every frame rate.
  for (const [v, want] of CASES) {
    const out = {};
    for (const fps of [30, 60, 120]) out[fps] = await A.evaluate(([v, fps]) => { const r = __mount(__sc.probeMount); r.launch(v); let k = 0; while (!r.rec.ev && k++ < fps * 60) r.frames([1000 / fps]); const o = { ev: r.rec.ev, evT: r.rec.evT, wall: r.rec.evWall, cls: __sc.probeClassify(v) }; r.done(); return o; }, [v, fps]);
    const ok = [30, 60, 120].every(f => out[f].ev === want && out[f].cls === want) && Math.abs(out[30].evT - out[120].evT) < 1e-9 && Math.abs(out[30].wall - out[120].wall) <= 1000 / 30 + 1e-6;
    check(`P3 speed ${v}: "${want}" at 30, 60 and 120 fps, same model time; screen time within one frame`, ok, Object.fromEntries([30, 60, 120].map(f => [f, `${out[f].ev} model t ${out[f].evT.toFixed(4)} at ${(out[f].wall / 1000).toFixed(3)} s`])));
  }
  // P4. A sweep of speeds: the animation always ends the way the classifier says.
  {
    const vs = [0, 0.2, 0.45, 0.6, 0.65, 0.7, 0.79, 0.9, 1.0, 1.1, 1.13, 1.3, 1.4];
    const bad = await A.evaluate(vs => vs.map(v => { const r = __mount(__sc.probeMount); r.launch(v); let k = 0; while (!r.rec.ev && k++ < 60 * 120) r.frames([1000 / 60]); const o = [v, r.rec.ev, __sc.probeClassify(v)]; r.done(); return o; }).filter(([, a, c]) => a !== c), vs);
    check(`P4 ${vs.length} speeds from 0 to 1.4: every animated outcome equals the classifier`, bad.length === 0, bad);
  }
  // P5. No overshoot: the stepper carries the remainder, so splitting the same model time differently gives the same steps.
  {
    const r = await A.evaluate(() => { const one = __sc.probeState(0.79), many = __sc.probeState(0.79), odd = __sc.probeState(0.79);
      __sc.probeAdvance(one, 1.0); for (let k = 0; k < 1000; k++) __sc.probeAdvance(many, 0.001); for (let k = 0; k < 7; k++) __sc.probeAdvance(odd, 1 / 7);
      // the v6.1 stepper ran whole steps until it reached each requested time, so it overshot every call
      const oldAdvance = (st, T) => { const h = .0008; let t = 0; while (t < T) { __sc.probeAdvance(st, h); t += h; } };
      const legacy = __sc.probeState(0.79); for (let k = 0; k < 1000; k++) oldAdvance(legacy, 0.001);
      return { one: one.t, many: many.t, odd: odd.t, legacy: legacy.t }; });
    check('P5 1.0 model time in 1 step, 1000 steps or 7 steps advances the same (no overshoot)', Math.abs(r.one - r.many) < 1e-9 && Math.abs(r.one - r.odd) < 1e-9 && Math.abs(r.one - 1.0) < 0.0008, r);
    check('   (the v6.1 stepping would have run 1000 small requests to 1.6 instead of 1.0)', r.legacy > 1.5, { legacy: r.legacy });
  }
  // P6. Hidden window: nothing moves while hidden; coming back resumes with no catch-up jump.
  {
    const r = await A.evaluate(() => { const ref = __mount(__sc.probeMount); ref.launch(0.79); ref.frames(Array(60).fill(1000 / 60)); const want = ref.m.state(); ref.done();
      const p = __mount(__sc.probeMount); p.launch(0.79); p.frames(Array(30).fill(1000 / 60)); const s1 = p.m.state();
      Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange'));
      p.frames(Array(300).fill(1000 / 60)); const s2 = p.m.state();
      Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange'));
      p.frames([5000]); const s3 = p.m.state(); p.frames(Array(30).fill(1000 / 60)); const s4 = p.m.state(); p.done(); return { s1, s2, s3, s4, want }; });
    check('P6 hidden for 5 s: the probe does not move', maxDiff(ST(r.s1), ST(r.s2)) === 0, { t1: r.s1.t, t2: r.s2.t });
    check('   on return the first frame after a 5 s gap adds no time (no jump)', maxDiff(ST(r.s2), ST(r.s3)) === 0, { t3: r.s3.t });
    check('   then it carries on as if never paused (equals an unpaused 1.0 s run)', maxDiff(ST(r.s4), ST(r.want)) < 1e-9, { t4: r.s4.t, want: r.want.t });
  }
  // P7. A stall while visible: a 2 s frame gap restarts the clock; a 0.2 s gap is played in bounded 1/240 s substeps.
  {
    const r = await A.evaluate(() => { const p = __mount(__sc.probeMount); p.launch(0.79); p.frames(Array(30).fill(1000 / 60)); const a = p.m.state().t;
      p.frames([2000]); const b = p.m.state().t; p.frames([200]); const c = p.m.state().t; p.done(); return { a, b, c, rate: __sc.PROBE_RATE }; });
    check('P7 a 2 s stall adds no time; a 0.2 s slow frame adds 0.2 s of model time', r.b === r.a && Math.abs((r.c - r.b) - 0.2 * r.rate) < 0.002, r);
  }
  // P8. Another window takes over this player: the probe holds; tapping here again resumes with no jump.
  {
    const B = await page('B'); await B.goto(BASE + '/play/#sctest'); await sleep(500);
    await B.evaluate(() => { const b = [...document.querySelectorAll('[data-act=pickp]')].find(x => x.textContent.includes('Pip')); if (b) b.click(); }); await sleep(300);
    await A.evaluate(() => { window.__p8 = __mount(__sc.probeMount); __p8.launch(0.79); __p8.frames(Array(30).fill(1000 / 60)); window.__p8a = __p8.m.state(); });
    await B.evaluate(() => document.dispatchEvent(new PointerEvent('pointerdown'))); await A.waitForFunction(() => __sc.PASSIVE === __sc.PID, null, { timeout: 5000 }).catch(() => {});
    const r = await A.evaluate(() => { const passive = __sc.PASSIVE === __sc.PID; __p8.frames(Array(180).fill(1000 / 60)); const s2 = __p8.m.state();
      document.dispatchEvent(new PointerEvent('pointerdown')); const back = __sc.PASSIVE !== __sc.PID; __p8.frames([3000]); const s3 = __p8.m.state(); __p8.frames(Array(30).fill(1000 / 60)); const s4 = __p8.m.state(); __p8.done();
      const ref = __mount(__sc.probeMount); ref.launch(0.79); ref.frames(Array(60).fill(1000 / 60)); const want = ref.m.state(); ref.done(); return { passive, back, s1: __p8a, s2, s3, s4, want }; });
    check('P8 while another window plays this player, the probe holds still', r.passive && maxDiff(ST(r.s1), ST(r.s2)) === 0, { passive: r.passive, t1: r.s1.t, t2: r.s2.t });
    check('   taking the player back resumes with no jump and the same path', r.back && maxDiff(ST(r.s2), ST(r.s3)) === 0 && maxDiff(ST(r.s4), ST(r.want)) < 1e-9, { t3: r.s3.t, t4: r.s4.t, want: r.want.t });
    await B.close();
  }
  // P9. The real lesson slide: launch at 30 fps and at 120 fps; equal elapsed time gives the same state and the same result.
  {
    await A.evaluate(() => { document.dispatchEvent(new PointerEvent('pointerdown')); __sc.S.set.voice = false; document.querySelector('[data-tab=learn]').click(); }); await sleep(150);
    await A.click('[data-act=lesson][data-c="o4-falling"]'); await sleep(200);
    const at = await A.evaluate(() => __sc.LP.L.slides.findIndex(s => s[0] === 'probe'));
    for (let k = 0; k < at; k++) { await A.evaluate(() => document.querySelector('[data-act=lpnext]').click()); await A.evaluate(() => __pump(16)); await sleep(50); }
    const lessonRun = async fps => {
      await A.click('[data-act=psetv][data-v="0.79"]'); await A.click('[data-act=ppred][data-p=orbit]'); await A.click('[data-act=plaunch]');
      return A.evaluate(fps => { __pump(0); const half = []; for (let k = 0; k < fps * 1.0; k++) __pump(1000 / fps); half.push(__sc.LP.simM.state()); let k = 0; while (!document.querySelector('#lpProbeRes').textContent && k++ < fps * 30) __pump(1000 / fps);
        return { s: half[0], msg: document.querySelector('#lpProbeRes').textContent.slice(0, 40), end: __sc.LP.simM.state().ended }; }, fps);
    };
    const r30 = await lessonRun(30), r120 = await lessonRun(120);
    check('P9 lesson probe: 1.0 s at 30 fps and at 120 fps reach the same state, and both say "orbit"', maxDiff(ST(r30.s), ST(r120.s)) < 1e-9 && r30.end === 'orbit' && r120.end === 'orbit' && /right/.test(r30.msg) && /right/.test(r120.msg), { t30: r30.s.t, t120: r120.s.t, msg: r120.msg });
    await A.evaluate(() => document.querySelector('[data-act=lpclose]').click());
  }
  // P10. The Orbit 4 arena launch pad uses the same timing: 30 fps and 120 fps give the same state after 1.0 s.
  {
    await A.evaluate(() => { __sc.S.set.explorer = true; }); await A.click('#tabs [data-tab=missions]'); await A.click('[data-act=boss][data-o="4"]'); await A.click('[data-act=bossgo]');
    for (let k = 0; k < 400 && !(await A.evaluate(() => __sc.AR && __sc.AR.pause === null)); k++) { await A.evaluate(() => __pump(16)); await sleep(20); }
    await A.evaluate(() => { const a = __sc.AR; a.boss.t = 999; a.p.x = 13; a.p.z = 12.2; a.p.yaw = 0; __sc.arInteract(); }); await A.evaluate(() => __pump(16));
    const padRun = async fps => {
      await A.click('[data-arl=gpred][data-p=orbit]'); await A.$eval('#gateRange', el => { el.value = .79; el.dispatchEvent(new Event('input', { bubbles: true })); }); await A.click('[data-arl=glaunch]');
      return A.evaluate(fps => { __pump(0); for (let k = 0; k < fps * 1.0; k++) __pump(1000 / fps); return __sc.AR.panel.sim.state(); }, fps);
    };
    const g30 = await padRun(30); await A.evaluate(() => { __sc.AR.panel.sim.reset(); __sc.AR.panel.pred = null; }); await A.evaluate(() => { const r = document.querySelector('#gateRange'); r.dispatchEvent(new Event('input', { bubbles: true })); });
    const hasPred = await A.$('[data-arl=gpred][data-p=orbit]'); const g120 = hasPred ? await padRun(120) : null;
    check('P10 arena launch pad: 1.0 s at 30 fps and at 120 fps reach the same state', !!g120 && maxDiff(ST(g30), ST(g120)) < 1e-9, { t30: g30 && g30.t, t120: g120 && g120.t });
  }
  // P11. The same lesson slide on the v6.1 compatibility page and on v6.2: time from Launch to the "crash" result at 60 and 120 fps.
  {
    const crashMs = async (url, fps) => {
      const c = await b.newContext({ viewport: { width: 560, height: 700 }, serviceWorkers: 'block' }); const P = await c.newPage(); P.on('pageerror', e => errs.push('P11 ' + e.message));
      await P.goto(url); await sleep(500); await P.fill('#ob-name', 'Pip'); await P.evaluate(() => document.querySelector('[data-act=onboardgo]').click()); await sleep(300);
      await P.evaluate(() => { __sc.S.set.voice = false; __sc.S.set.lpAuto = false; document.querySelector('[data-tab=learn]').click(); }); await sleep(150);
      await P.evaluate(() => document.querySelector('[data-act=lesson][data-c="o4-falling"]').click()); await sleep(200);
      const at = await P.evaluate(() => __sc.LP.L.slides.findIndex(s => s[0] === 'probe'));
      for (let k = 0; k < at; k++) { await P.evaluate(() => document.querySelector('[data-act=lpnext]').click()); await sleep(100); }
      await P.evaluate(HELPERS);
      await P.evaluate(() => document.querySelector('[data-act="psetv"][data-v="0.5"]').click()); await P.evaluate(() => document.querySelector('[data-act=ppred][data-p=crash]').click()); await P.evaluate(() => document.querySelector('[data-act=plaunch]').click());
      const ms = await P.evaluate(fps => { __pump(0); let w = 0, k = 0; while (!document.querySelector('#lpProbeRes').textContent && k++ < fps * 30) { __pump(1000 / fps); w += 1000 / fps; } return Math.round(w); }, fps);
      await c.close(); return ms;
    };
    const old = { 60: await crashMs(BASE + '/old/play/#sctest', 60), 120: await crashMs(BASE + '/old/play/#sctest', 120) };
    const now = { 60: await crashMs(BASE + '/play/#sctest', 60), 120: await crashMs(BASE + '/play/#sctest', 120) };
    check('P11 v6.1 showed the crash in about half the time at 120 Hz (the defect); v6.2 takes the same time at both', old[120] < old[60] * 0.6 && Math.abs(now[120] - now[60]) <= 1000 / 60 + 1, { v61_ms: old, v62_ms: now });
  }
  const rafErr = await A.evaluate(() => __raf.err);
  check('no page errors and no frame-callback errors', errs.length === 0 && rafErr.length === 0, errs.concat(rafErr).slice(0, 5));
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
