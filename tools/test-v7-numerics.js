// v7 numerics (Part 13.5 item 4): every keypad answer is recomputed here from its stated formula and inputs, independently of
// the game and of the packet's own math report, and compared with what the game accepts:
//  - the game's answer equals the recomputed value (rounded as the packet states it);
//  - the game's accepted range is exactly the packet's stated range ("exact" = one value);
//  - the recomputed value with precise constants (c = 299,792.458 km/s, 1 pc = 3.2616 ly, 0 °C = 273.15 K,
//    Wien b = 2,897.8 µm·K) also lies inside the accepted range, so the packet's rounding never marks a careful answer wrong;
//  - zero, negative, empty and non-number entries are refused by every step.
// Usage: node test-v7-numerics.js
const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../squish-cosmos-site/play/index.html') + '#sctest';
let fails = 0, passes = 0;
const check = (name, ok, extra) => { if (ok) passes++; else fails++; if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra).slice(0, 500) : '')); };
const C = 299792.458, LYPC = 3.2616, K0 = 273.15, WIEN = 2897.8;
// [lesson, task (1-based), step (1-based), packet value, packet range [lo, hi], precise value, how]
const T = [
  ['o6-ladder', 2, 1, 1 / 0.25, [4, 4], 1 / 0.25, 'd = 1 / p = 1 / 0.25 pc'],
  ['o6-ladder', 2, 2, Math.round(1 / 0.25 * 3.26), [12.8, 13.2], 1 / 0.25 * LYPC, '4 pc x 3.26 ly/pc'],
  ['o7-light', 1, 1, +(384000 / 300000).toFixed(2), [1.2, 1.4], 384000 / C, 't = 384,000 km / 300,000 km/s'],
  ['o7-light', 2, 1, 225e6 / 3e5 / 60, [12, 13], 225e6 / C / 60, 't = 225,000,000 km / 300,000 km/s / 60 s/min'],
  ['o7-orbitmath', 1, 1, 9 ** 3, [729, 729], 9 ** 3, 'a^3 = 9^3'],
  ['o7-orbitmath', 1, 2, Math.sqrt(729), [27, 27], Math.sqrt(9 ** 3), 'P = sqrt(a^3)'],
  ['o7-orbitmath', 2, 1, Math.cbrt(8 ** 2), [4, 4], Math.cbrt(64), 'a = cbrt(P^2) = cbrt(64)'],
  ['o7-orbitmath', 3, 1, 1 / 0.2, [5, 5], 1 / 0.2, 'd = 1 / 0.2 pc'],
  ['o7-orbitmath', 3, 2, +(5 * 3.26).toFixed(1), [16, 16.5], 5 * LYPC, '5 pc x 3.26 ly/pc'],
  ['o7-starlight', 5, 1, 27 + 273, [299, 301], 27 + K0, 'T = 27 + 273 K'],
  ['o7-starlight', 5, 2, +(2900 / 300).toFixed(1), [9.5, 9.9], WIEN / (27 + K0), 'peak = 2,900 / 300 um'],
  ['o7-scales', 1, 1, 300 - 273, [26, 28], 300 - K0, 'C = 300 - 273'],
  ['o7-scales', 2, 1, -196 + 273, [76, 78], -196 + K0, 'K = -196 + 273'],
  ['o7-redshift', 3, 1, Math.round(300000 * 6.6 / 656 / 100) * 100, [2900, 3100], C * 6.6 / 656, 'v = 300,000 x 6.6 / 656 km/s'],
  ['o7-redshift', 4, 1, Math.round(3000 / 70), [42, 44], 3000 / 70, 'd = 3,000 / 70 Mpc'],
  ['o8-balance', 3, 1, 10 / 4000 * 10000, [23, 27], 10 / 4000 * 10000, 'life = 10 / 4,000 x 10,000 million years'],
  ['o8-exoplanets', 2, 1, 4.2, [4.1, 4.3], 4.2, 'period = one repeat of the velocity curve'],
];
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(URL); await pg.waitForTimeout(500);
  const G = await pg.evaluate(rows => rows.map(([cid, t, s]) => {
    const L = __sc.LESSON[cid], sl = L && L.slides.find(x => x[3] && x[3].lab), lab = sl && __sc.LABS[sl[3].lab], task = lab && lab.tasks[t - 1], st = task && task.keypad && task.keypad[s - 1];
    if (!st) return null;
    const probe = v => { try { return !!st.accept(v); } catch (e) { return 'error: ' + e.message; } };
    return { answer: st.answer, lo: st.lo, hi: st.hi, probe: { zero: probe(0), neg: probe(-Math.abs(st.answer || 1)), nan: probe(NaN), lo: probe(st.lo), hi: probe(st.hi) }, kind: task.kind };
  }), T.map(r => [r[0], r[1], r[2]]));
  T.forEach(([cid, t, s, v, [lo, hi], precise, how], i) => {
    const g = G[i], w = `${cid} task ${t} step ${s} (${how})`;
    if (!g) return check(`${w}: the keypad step exists in the game`, false);
    check(`${w}: the game's answer ${g.answer} equals the recomputed ${+v.toFixed(4)}`, Math.abs(g.answer - v) < 1e-9 * Math.max(1, Math.abs(v)), { game: g.answer, recomputed: v });
    check(`${w}: accepted range ${g.lo}..${g.hi} is the stated ${lo}..${hi}`, g.lo === lo && g.hi === hi, { game: [g.lo, g.hi] });
    check(`${w}: the value with precise constants (${+precise.toFixed(4)}) is accepted`, precise >= g.lo - 1e-9 && precise <= g.hi + 1e-9 && g.probe.lo === true && g.probe.hi === true, { precise, range: [g.lo, g.hi] });
    check(`${w}: zero, negative and NaN entries are refused`, g.probe.zero === false && g.probe.neg === false && g.probe.nan === false, g.probe);
  });
  const all = await pg.evaluate(() => { const o = []; Object.values(__sc.LABS).forEach(lab => (lab.tasks || []).forEach((t, k) => { if (t.keypad) t.keypad.forEach((s, j) => o.push(`${lab.id}:${k + 1}:${j + 1}`)); })); return o; });
  check(`every keypad step in the game is in this table (${all.length} in the game, ${T.length} here)`, all.length === T.length, all);
  check('no page errors', errs.length === 0, errs.slice(0, 4));
  console.log(`${passes} passed, ${fails} failed | ${fails ? 'FAILED' : 'ALL PASSED'}`);
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
