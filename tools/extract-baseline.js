// Historical gameplay fixture; portable-save validation is security-hardened. Original archives remain unchanged.
// Extracts the retained baseline content from a frozen game page into JSON, for tools/packet-to-fixture.js.
// Usage: node extract-baseline.js <game page> <out.json>
// Default: the v6.2 compatibility page (tools/fixtures/v6.2-play-index.html) -> tools/fixtures/v6.2-baseline.json.
// It records the page's SHA-256, every lesson's slides (scene, parameters, caption) and terms, the Orbit 4 lesson
// standard fields (objective, refresher, labs, checks, limits, sources), and the whole mission bank.
const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const SRC = path.resolve(process.argv[2] || path.join(__dirname, 'fixtures/v6.2-play-index.html'));
const OUT = path.resolve(process.argv[3] || path.join(__dirname, 'fixtures/v6.2-baseline.json'));
(async () => {
  const sha = crypto.createHash('sha256').update(fs.readFileSync(SRC)).digest('hex');
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.goto('file://' + SRC + '#sctest'); await pg.waitForTimeout(600);
  const data = await pg.evaluate(() => {
    const plain = v => JSON.parse(JSON.stringify(v === undefined ? null : v));
    const lessons = __sc.LESSONS.map(L => {
      const o = { id: L.id, o: L.o, title: L.title, lum: L.lum || null, terms: L.terms.slice(), qs: L.qs.map(q => q.id),
        slides: L.slides.map(s => ({ scene: s[0], params: plain(s[1]), cap: s[2], extra: plain(s[3] || null) })) };
      ['objective', 'prereq', 'guided', 'limits', 'sources', 'checked'].forEach(k => { if (L[k] !== undefined) o[k] = plain(L[k]); });
      if (L.check) o.check = L.check.map(q => ({ id: q.id, t: q.t, q: q.q, a: q.a, w: q.w.slice(), fb: plain(q.fb), ex: q.ex }));
      const labIds = L.slides.filter(s => s[3] && s[3].lab).map(s => s[3].lab);
      o.labs = labIds.map(id => { const lb = __sc.LABS[id]; return { id, title: lb.title, wrap: lb.wrap || null,
        tasks: lb.tasks.map(t => ({ kind: t.kind, tag: t.tag || null, prompt: t.prompt, need_text: t.need_text || null, right: t.right || null,
          choices: (t.choices || []).map(c => ({ t: c.t, ok: !!c.ok, fb: c.fb || null })) })) }; });
      return o;
    });
    const bank = Object.values(__sc.ALLQ).flat().map(q => ({ id: q.id, t: q.t, q: q.q, a: q.a, w: q.w.slice(), ex: q.ex }));
    return { lessons, bank };
  });
  await b.close();
  const out = { source: path.relative(path.join(__dirname, '..'), SRC), sha256: sha, extracted: new Date().toISOString().slice(0, 10), ...data };
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  console.log(`baseline: ${out.lessons.length} lessons, ${out.bank.length} mission questions, source sha256 ${sha.slice(0, 12)}… -> ${path.relative(process.cwd(), OUT)}`);
})().catch(e => { console.error(e); process.exit(1); });
