// v7: the game's lesson data against the normalized fixture (tools/v7-content.json), plus coverage and narration (Part 11.1, 1-5).
// The fixture is built from the packet (tools/packet-to-fixture.js), never from the game, so this is an independent check.
const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '../squish-cosmos-site/play/index.html') + '#sctest';
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'v7-content.json'), 'utf8'));
let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra).slice(0, 700) : '')); if (!ok) fails++; };

// Expected spoken output for every distinct formula form (13.5.2): multiplication as "times", grouped denominators, powers, roots,
// scientific notation, subscripts, Greek letters and units.
const SPOKEN = [
  ['F = G·m₁·m₂ / r²', 'F equals G times m one times m two, divided by r squared'],
  ['v = √(2GM ÷ r)', 'v equals the square root of the quantity 2 times G times M, divided by r'],
  ['r = 2GM ÷ c²', 'r equals 2 times G times M, divided by c squared'],
  ['L ∝ R²T⁴', 'L is proportional to R squared times T to the fourth'],
  ['E = mc²', 'E equals m times c squared'],
  ['E = h × f', 'E equals h times f'],
  ['P² = a³', 'P squared equals a cubed'],
  ['v = H₀ × d', 'v equals H nought times d'],
  ['d = v ÷ H₀', 'd equals v divided by H nought'],
  ['v ≈ c × Δλ ÷ λ', 'v is about c times delta lambda divided by lambda'],
  ['G = 6.674 × 10⁻¹¹', 'G equals 6.674 times ten to the minus eleventh'],
  ['about 10¹⁶ meters', 'about ten to the sixteenth meters'],
  ['the square root of 729, √729', 'the square root of 729, the square root of 729'],
  ['∛64 = 4', 'the cube root of 64 equals 4'],
  ['about 2.7 K', 'about 2.7 kelvins'],
  ['5,800 K', '5,800 kelvins'],
  ['300,000 km/s', '300,000 kilometers per second'],
  ['70 km/s per Mpc', '70 kilometers per second per megaparsec'],
  ['500 nm', '500 nanometers'],
  ['0.5 µm', '0.5 micrometers'],
  ['100 Mpc', '100 megaparsecs'],
  ['Sagittarius A*', 'Sagittarius A star'],
  ['67.4 ± 0.5', '67.4 plus or minus 0.5'],
  ['1 AU', '1 A.U.'],
  ['−270 °C', 'minus 270 degrees Celsius'],
  ['parallax 0.5″', 'parallax 0.5 arcseconds'],
  ['brightness ∝ 1 ÷ distance²', 'brightness is proportional to 1 divided by distance squared'],
  ['3² = 9', '3 squared equals 9'],
];
const RAW = /[²³⁴⁰¹⁵⁶⁷⁸⁹⁻₀₁₂√∛∝÷×≈±·Δλ″°☉µ=→]|km\/s|\bMpc\b|\bnm\b|\bAU\b|H₀|A\*/;

(async () => {
  const b = await chromium.launch(); const pg = await b.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(URL); await pg.waitForTimeout(600);
  const G = await pg.evaluate(() => ({
    lessons: __sc.LESSONS.map(L => ({ id: L.id, o: L.o, title: L.title, qs: L.qs.map(q => q.id), objective: L.objective, ref: L.prereq && L.prereq.text, slides: L.slides.map(s => s[2]),
      checks: (L.check || []).map(c => ({ id: c.id, q: c.q, a: c.a, w: c.w, fb: c.fb, ex: c.ex, tc: c.tc })), limits: L.limits, sources: L.sources, testout: L.testout,
      labs: L.slides.filter(s => s[3] && s[3].lab).map(s => { const lab = __sc.LABS[s[3].lab]; return { id: lab.id, title: lab.title, wrap: lab.wrap, tasks: lab.tasks.map(t => ({ kind: t.kind, tag: t.tag, prompt: t.prompt, choices: (t.choices || []).map(c => ({ t: c.t, ok: !!c.ok, fb: c.fb || null })), items: (t.items || []).map(i => ({ t: i.t, to: i.to })), f: t.f || null })) }; }) })),
    bank: Object.values(__sc.ALLQ).flat().map(q => ({ id: q.id, t: q.t, q: q.q, a: q.a, w: q.w, ex: q.ex })),
    xq: Object.keys(__sc.XQ), sxq: __sc.S.xq ? Object.keys(__sc.S.xq).length : 0,
  }));
  const FL = FIX.lessons, GL = Object.fromEntries(G.lessons.map(L => [L.id, L]));

  // 1. lesson count and order
  check('1 the Learn Zone has all 55 lessons in the Part 3 order with the Part 3 ids', G.lessons.length === 55 && G.lessons.map(L => L.id).join() === FL.map(L => L.id).join(), G.lessons.length);
  // 2. mission coverage
  const all = G.lessons.flatMap(L => L.qs);
  check('2 every one of the 244 mission ids belongs to exactly one lesson', all.length === 244 && new Set(all).size === 244);
  check('2 each lesson\'s mission questions equal its Part 3 row', FL.every(L => GL[L.id] && GL[L.id].qs.join() === L.qs.join()), FL.filter(L => !GL[L.id] || GL[L.id].qs.join() !== L.qs.join()).map(L => L.id));
  const bankOk = G.bank.length === 244 && G.bank.map(q => q.id).join() === FIX.bank.map(q => q.id).join() && G.bank.every((q, i) => q.a === FIX.bank[i].a && q.q === FIX.bank[i].q && JSON.stringify(q.w) === JSON.stringify(FIX.bank[i].w) && q.ex === FIX.bank[i].ex);
  check('2 the mission bank: ids, order, stems, keyed answers, wrong options and explanations match the fixture (baseline + recorded 13.3 edits)', bankOk);
  // 3. transfer checks
  const xids = G.lessons.flatMap(L => L.checks.map(c => c.id));
  check('3 165 transfer checks, unique ids, all in the content registry XQ', xids.length === 165 && new Set(xids).size === 165 && G.xq.length === 165 && xids.every(id => G.xq.includes(id)));
  check('3 per-orbit counts: 18 for Orbit 4, 69 for Orbits 1-3, 78 for Orbits 5-8', xids.filter(x => /^x-o4/.test(x)).length === 18 && xids.filter(x => /^x-o[123]/.test(x)).length === 69 && xids.filter(x => /^x-o[5-8]/.test(x)).length === 78);
  check('3 a new player\'s S.xq is not prefilled', G.sxq === 0, G.sxq);
  const badCk = [];
  FL.forEach(L => { const g = GL[L.id]; L.checks.forEach(c => { const x = g.checks.find(y => y.id === c.id);
    if (!x) return badCk.push(c.id + ' missing');
    if (x.q !== c.q || x.a !== c.a || JSON.stringify(x.w) !== JSON.stringify(c.w) || x.ex !== c.ex || c.w.some(w => x.fb[w] !== c.fb[w])) badCk.push(c.id + ' text');
    if (!x.tc || x.tc.join() !== c.teaches.join()) badCk.push(c.id + ' Teaches');
    if (new Set([x.a, ...x.w]).size !== 4 || x.w.some(w => !x.fb[w])) badCk.push(c.id + ' options'); }); });
  check('3 every check has 4 options, one key, the packet\'s per-option feedback and explanation, and its Teaches slide', badCk.length === 0, badCk.slice(0, 10));
  // 4. exact text
  const bad = [];
  FL.forEach(L => { const g = GL[L.id]; if (!g) return;
    if (g.slides.length !== L.slides.length) bad.push(`${L.id}: ${g.slides.length} slides vs ${L.slides.length}`);
    L.slides.forEach((s, i) => { if (g.slides[i] !== s.cap) bad.push(`${L.id} slide ${i + 1} caption`); });
    if (L.o === 4) return;
    if (g.objective !== L.objective) bad.push(`${L.id} objective`); if (g.ref !== L.refresher) bad.push(`${L.id} refresher`);
    if (JSON.stringify(g.limits) !== JSON.stringify(L.limits)) bad.push(`${L.id} limits`);
    if (JSON.stringify(g.testout) !== JSON.stringify(L.testout)) bad.push(`${L.id} test-out groups`);
    if (g.sources.length !== L.sources.length || L.sources.some((s, i) => g.sources[i].t !== s.t || (g.sources[i].u || null) !== (s.u || null) || g.sources[i].tag !== s.tag)) bad.push(`${L.id} sources`);
    const fl = L.labs[0], gl = g.labs[0]; if (!gl) { bad.push(`${L.id} lab missing`); return; }
    if (gl.tasks.length !== fl.tasks.length) bad.push(`${L.id} lab: ${gl.tasks.length} tasks vs ${fl.tasks.length}`);
    if ((fl.end || '') !== (gl.wrap || '')) bad.push(`${L.id} lab end`);
    fl.tasks.forEach((t, k) => { const x = gl.tasks[k]; if (!x) return;
      if (x.prompt !== t.prompt) bad.push(`${L.id} task ${k + 1} prompt`); if (x.tag !== t.tag) bad.push(`${L.id} task ${k + 1} tag`);
      if (JSON.stringify(x.choices.map(c => [c.t, c.ok, c.fb || null])) !== JSON.stringify(t.choices.map(c => [c.t, !!c.ok, c.fb || null]))) bad.push(`${L.id} task ${k + 1} options/feedback`);
      if (JSON.stringify(x.items) !== JSON.stringify((t.items || []).map(i => ({ t: i.t, to: i.to })))) bad.push(`${L.id} task ${k + 1} items`);
      if (JSON.stringify(x.f || {}) !== JSON.stringify(t.fields || {})) bad.push(`${L.id} task ${k + 1} fields (success, feedback lists)`); }); });
  check('4 captions, objectives, refreshers, lab prompts, options, feedback, success texts, limits, groups and sources match the fixture word for word', bad.length === 0, bad.slice(0, 12));
  // 5. narration
  const long = []; G.lessons.forEach(L => L.slides.forEach((c, i) => c.split(/(?<=[.!?])\s+(?=[A-Z0-9“"(])/).forEach(s => { if (s.length >= 200) long.push(`${L.id} slide ${i + 1}: ${s.length}`); })));
  check('5 every caption sentence is under 200 characters', long.length === 0, long);
  const spoken = await pg.evaluate(caps => caps.map(c => __sc.speakClean(c)), G.lessons.flatMap(L => L.slides));
  const raw = spoken.map((s, i) => [s, i]).filter(([s]) => RAW.test(s)).map(([s]) => s.match(RAW)[0] + ' in: ' + s.slice(Math.max(0, s.search(RAW) - 40), s.search(RAW) + 30));
  check('5 speakClean leaves no raw symbols in any caption of the 55 lessons', raw.length === 0, raw.slice(0, 8));
  const sp = await pg.evaluate(rows => rows.map(([a]) => __sc.speakClean(a)), SPOKEN);
  const spBad = SPOKEN.map(([a, want], i) => [a, want, sp[i]]).filter(([, want, got]) => got !== want);
  check(`5 expected spoken output for ${SPOKEN.length} formula and unit forms`, spBad.length === 0, spBad.slice(0, 6));
  check('no page errors', errs.length === 0, errs.slice(0, 4));
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
