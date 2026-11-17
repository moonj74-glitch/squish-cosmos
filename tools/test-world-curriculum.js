// WORLDv5 checkpoint A+B: the original v7 curriculum inside the 3D world prototype.
// Checks that the world carries the fixture verbatim (55 lessons, 244 questions, 165 checks), that three lessons from
// three orbits are met at physical stations next to their 3D activities, and that reading, quick checks, test-out,
// rewards (the original 13.3 contract) and saving work by keyboard on desktop and by touch on an emulated iPhone 13.
// Every lesson in the Atlas is opened and compared with the fixture. Chromium emulation only: not Safari or a real phone.
const { chromium, devices } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const path = require('path'), fs = require('fs'), http = require('http'), { execFileSync } = require('child_process');
const NST = JSON.parse(fs.readFileSync(path.join(__dirname, 'world-stations.json'), 'utf8')).stations.length;
const ROOT = path.resolve(__dirname, '../prototype/world'), SHOTS = path.join(ROOT, 'screenshots');
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'v7-content.json'), 'utf8'));
const LES = Object.fromEntries(FIX.lessons.map((l) => [l.id, l])), QB = Object.fromEntries(FIX.bank.map((q) => [q.id, q]));
const refPage = (L) => { const r = L.refresher, t = typeof r === 'string' ? r : (r && r.text) || ''; return t ? [((r && typeof r === 'object' && r.title) || 'Quick refresher') + '\n' + t] : []; };
const XQ = Object.fromEntries(FIX.lessons.flatMap((l) => l.checks.map((c) => [c.id, c])));
function serve() { return new Promise((res) => { const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, path.normalize(u === '/' ? '/index.html' : u));
  if (!f.startsWith(ROOT + path.sep)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  srv.listen(0, '127.0.0.1', () => res(srv)); }); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined && !ok ? ' ' + JSON.stringify(extra).slice(0, 900) : '')); ok ? pass++ : fail++; };
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
async function waitFor(pg, fn, arg, ms = 10000) { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(fn, arg)) return true; await sleep(120); } return false; }
async function settle(pg, n = 4) { const t0 = await pg.evaluate(() => __w.ticks); await waitFor(pg, (t) => __w.ticks >= t, t0 + n, 5000); }
const lxText = (pg) => pg.evaluate(() => document.querySelector('#lx').classList.contains('on') ? document.querySelector('#lxBox').innerText : '');
const click = (pg, sel) => pg.evaluate((s) => { const b = document.querySelector('#lxBox ' + s); if (b) b.click(); return !!b; }, sel);
// the keyed answer (or a wrong one) of the question on screen, looked up in the fixture by its stable id
async function answer(pg, right, tap) {
  const st = await pg.evaluate(() => __w.lx.q); const id = st.ids[st.i], q = XQ[id] || QB[id]; const want = right ? q.a : q.w[0];
  await sleep(430); // the 400 ms double-tap guard
  const idx = await pg.evaluate((t) => [...document.querySelectorAll('#lxBox .ans')].findIndex((b) => b.querySelector('span:last-child').textContent === t), want);
  if (tap) await pg.tap(`#lxBox .ans[data-i="${idx}"]`); else await click(pg, `.ans[data-i="${idx}"]`);
  return { id, q, want, idx };
}
async function nextQ(pg, tap) { if (tap) await pg.tap('#lxBox [data-lx=qnext]'); else await click(pg, '[data-lx=qnext]'); await sleep(50); }

(async () => {
  const server = await serve(); const URL = `http://127.0.0.1:${server.address().port}/index.html`;
  const b = await chromium.launch({ args: ARGS, executablePath: process.env.SQUISH_CHROMIUM || undefined });
  // ---- 1. the bridge itself ----
  let built = true; try { execFileSync(process.execPath, [path.join(__dirname, 'build-world-curriculum.js'), '--check'], { stdio: 'pipe' }); } catch (e) { built = false; }
  check('A: tools/build-world-curriculum.js --check: the world\'s curriculum.js and ledger match tools/v7-content.json', built);
  {
    const ctx = await b.newContext({ viewport: { width: 960, height: 600 } });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(URL + '#wtest-fresh'); await waitFor(pg, () => window.__w && __w.ticks > 5); await pg.evaluate(() => __w.buildAllZones()); /* E4: zones build on first visit; this suite checks every station's post */
    const d = await pg.evaluate(() => ({ counts: __w.CUR.counts, lessons: JSON.stringify(__w.CUR.lessons), bank: JSON.stringify(__w.CUR.bank), n: __w.CUR.lessons.length, nb: __w.CUR.bank.length, nx: __w.CUR.lessons.reduce((a, l) => a + l.checks.length, 0) }));
    check('A: the page carries the original curriculum verbatim (lessons and question bank identical to the fixture)', d.lessons === JSON.stringify(FIX.lessons) && d.bank === JSON.stringify(FIX.bank), { len: [d.lessons.length, JSON.stringify(FIX.lessons).length] });
    check('A: 55 lessons, 244 mission questions, 165 transfer checks', d.n === 55 && d.nb === 244 && d.nx === 165 && d.counts.lessons === 55, d.counts);
    // Worldv5 original three stations plus the Solar Walk Orbit 1 expansion; no station may collide with another use item.
    const ps = await pg.evaluate(() => __w.POSTS.map((p) => ({ id: p.s.lesson, world: p.W.name, x: p.s.x, z: p.s.z, clash: p.W.items.filter((i) => i.id !== 'lesson-' + p.s.lesson && i.id !== 'pet' && !i.dyn && Math.hypot(i.x - p.s.x, i.z - p.s.z) < 1.6).map((i) => i.id) })));
    const original = ['o1-gravity@moon','o2-birth@nursery','o4-gravity@moon'];
    const solarIds = ['o1-sun','o1-rocky','o1-giants','o1-spin','o1-moon','o1-small'];
    check('B+C: original three stations preserved, six Solar Walk stations added, one post per station in world-stations.json, all posts clear of other use items',
      ps.length === NST && original.every(x => ps.some(p => p.id+'@'+p.world===x)) &&
      solarIds.every(id=>ps.some(p=>p.id===id&&p.world==='solar'))&&ps.every(p=>!p.clash.length),ps);
    // C: actually operate the six 3D models, rather than accepting the book entries alone.
    await pg.evaluate(() => __w.go('solar'));
    const solarEntered=await waitFor(pg,()=>__w.world==='solar'&&!__w.busy,undefined,6000);
    check('C: Solar Walk is a separate reachable 3D zone with six distinct apparatuses',solarEntered&&
      await pg.evaluate(()=>Object.keys(__w.WORLDS.solar.solarLabs).length===6));
    for(const [id,x,z] of [['sun',-12,14.8],['rocky',0,14.8],['giants',12,14.8],['spin',-12,-1.2],['moon',0,-1.2],['small',12,-1.2]]){
      await pg.evaluate(([x,z])=>__w.teleport(x,z,Math.PI),[x,z]);
      const nearby=await waitFor(pg,(want)=>__w.near===want,'solar-'+id,4000);
      await pg.keyboard.press('KeyE');
      const tried=await waitFor(pg,(lesson)=>(__w.SAVE.learn[lesson]||{}).act===1,'o1-'+id,4000);
      const result=await pg.evaluate(key=>({mode:__w.WORLDS.solar.solarLabs[key].mode,card:document.querySelector('#card').classList.contains('on'),atlas:document.querySelector('#lx').classList.contains('on')}),id);
      check('C: physically use '+id+' model, observe a state change and mark its original lesson tried without forcing a panel',
        nearby&&tried&&result.mode===0&&!result.card&&!result.atlas,result);
      if(id==='sun'){
        await sleep(1100);
        const observation=await pg.evaluate(()=>document.querySelector('#toast').textContent);
        check('C: an experiment observation stays visible long enough to read instead of being overwritten by the lesson notice',
          /probe is 1 unit away/.test(observation),observation);
      }
    }
    const solarSaved=await pg.evaluate(()=>{const s=JSON.parse(localStorage.getItem('sqcw1.proto'));return ['sun','rocky','giants','spin','moon','small'].every(x=>s.learn['o1-'+x].act===1) &&
      !Object.keys(localStorage).some(k=>k.startsWith('sqc2.')||k.startsWith('squishCosmos.'));});
    check('C: six experiments save only in the isolated world save; no real game keys touched',solarSaved);
    await pg.evaluate(()=>__w.go('outdoor'));await waitFor(pg,()=>__w.world==='outdoor'&&!__w.busy,undefined,6000);

    // ---- 2. Orbit 1 at the Moon's Drop Tower: do it, then read, then check ----
    await pg.evaluate(() => __w.travel('moon')); await waitFor(pg, () => __w.world === 'moon' && !__w.busy, undefined, 9000);
    await pg.evaluate(() => __w.teleport(-5, 8.4, Math.PI)); await waitFor(pg, () => __w.near === 'drop', undefined, 3000);
    check('B o1: before the drop the lesson is not marked as tried', await pg.evaluate(() => !(__w.SAVE.learn['o1-gravity'] || {}).act));
    await pg.keyboard.press('KeyE'); const tried = await waitFor(pg, () => (__w.SAVE.learn['o1-gravity'] || {}).act === 1, undefined, 9000);
    const t1 = await waitFor(pg, () => /Gravity and Orbits/.test(document.querySelector('#toast').innerText), undefined, 4000);
    check('B o1: releasing the hammer and feather marks the lesson as tried and points to its post (optional)', tried && t1);
    await pg.evaluate(() => __w.teleport(-1.4, 11.6, Math.PI)); const atPost = await waitFor(pg, () => __w.near === 'lesson-o1-gravity' && /Open the lesson/.test(document.querySelector('#prompt').innerText), undefined, 3000);
    const pr = await pg.evaluate(() => document.querySelector('#prompt').innerText);
    await pg.keyboard.press('KeyE'); const opened = await waitFor(pg, () => __w.lx && __w.lx.view === 'home', undefined, 3000); const home = await lxText(pg);
    check('B o1: walking up to the post shows its prompt; USE opens the lesson with its original goal', atPost && /Open the lesson "Gravity and Orbits"/.test(pr) && opened && home.includes(LES['o1-gravity'].objective) && /Tried it/.test(home), { pr, home: home.slice(0, 200) });
    const before = await pg.evaluate(() => ({ x: __w.P.x, z: __w.P.z })); await pg.keyboard.down('KeyW'); await sleep(500); await pg.keyboard.up('KeyW');
    const after = await pg.evaluate(() => ({ x: __w.P.x, z: __w.P.z }));
    check('B: while the lesson is open the world waits (walking keys do nothing)', Math.hypot(after.x - before.x, after.z - before.z) < .01);
    // read every page and compare with the fixture
    await click(pg, '[data-lx=read]'); const pages = [];
    for (let i = 0; i < 20; i++) { pages.push(await pg.evaluate(() => document.querySelector('#lxBox .lxslide').innerText)); if (!(await click(pg, '[data-lx=next]'))) break; }
    const L1 = LES['o1-gravity'], wantP = refPage(L1).concat(L1.slides.map((s) => s.cap));
    check('B o1: the reader shows the refresher and all 8 slides, word for word, with no auto-advance', pages.length === wantP.length && pages.every((p, i) => p.trim() === wantP[i].trim()), { got: pages.length, want: wantP.length, diff: pages.findIndex((p, i) => p.trim() !== (wantP[i] || '').trim()) });
    check('B o1: reaching the last slide marks it read (saved)', await pg.evaluate(() => JSON.parse(localStorage.getItem('sqcw1.proto')).learn['o1-gravity'].read === 1));
    // quick check: right, right, wrong -> cleared (+60)
    const dust0 = await pg.evaluate(() => __w.SAVE.dust);
    await click(pg, '[data-lx=check]'); const qa = await answer(pg, true); await nextQ(pg); await answer(pg, true); await nextQ(pg);
    const wr = await answer(pg, false); const fb = await lxText(pg);
    const fbOk = fb.includes('The right answer: ' + wr.q.a) && (!wr.q.fb || !wr.q.fb[wr.want] || fb.includes(wr.q.fb[wr.want])) && fb.includes(wr.q.ex) && (!(wr.q.teaches || []).length || /Review this \(slide \d+\)/.test(fb));
    check('B o1: a wrong answer shows the right answer, the original "why not", the explanation and a Review link', fbOk && /✗/.test(await pg.evaluate(() => getComputedStyle(document.querySelector('#lxBox .ans.wrong .key'), '::after').content)), fb.slice(0, 400));
    await pg.evaluate(() => { const b = document.querySelector('#lxBox [data-lx=qnext]'); b.click(); b.click(); }); // a double tap on "See results"
    await settle(pg, 2); const done = await lxText(pg);
    const st1 = await pg.evaluate(() => ({ L: __w.SAVE.learn['o1-gravity'], xq: Object.keys(__w.SAVE.xq), dust: __w.SAVE.dust, att: __w.SAVE.att.length }));
    check('B o1: 2 of 3 clears the lesson: +60 stardust once (a double tap pays once), saved as learned / first normal clear', /Lesson cleared/.test(done) && st1.dust - dust0 === 60 && st1.L.s === 'learned' && st1.L.first === 'n' && st1.att === 1, st1);
    check('B o1: each answered transfer check is stored by its original id (never prefilled)', st1.xq.length === 3 && st1.xq.every((id) => L1.checks.some((c) => c.id === id)), st1.xq);
    check('B o1: the results show the original limits and the sources with their links', L1.limits.every((x) => done.includes(x)) && (await pg.evaluate((u) => [...document.querySelectorAll('#lxBox .lxsrc a')].map((a) => a.href), null)).length === L1.sources.filter((s) => s.u).length);
    await click(pg, '[data-lx=home]'); await click(pg, '[data-lx=check]'); for (let i = 0; i < 3; i++) { await answer(pg, true); await nextQ(pg); }
    check('B o1: a later re-check pays +10 (original rule)', (await pg.evaluate(() => __w.SAVE.dust)) - dust0 === 70);
    await pg.keyboard.press('Escape'); await settle(pg, 2);
    check('B: Escape closes the lesson and play resumes', await pg.evaluate(() => !__w.lx && !document.querySelector('#lx').classList.contains('on')));

    // ---- 3. Orbit 4 at the Gravity Playground scale: weigh, then fail the check (nothing lost) ----
    await pg.evaluate(() => __w.teleport(13.4, 7.9, Math.PI)); await waitFor(pg, () => __w.near === 'apples', undefined, 3000); await pg.keyboard.press('KeyE');
    await waitFor(pg, () => __w.held && __w.held.kind === 'apple', undefined, 3000);
    await pg.evaluate(() => __w.teleport(13.8, 15.9, Math.PI)); await waitFor(pg, () => __w.near === 'scale', undefined, 3000); await pg.keyboard.press('KeyE');
    const w4 = await waitFor(pg, () => (__w.SAVE.learn['o4-gravity'] || {}).act === 1, undefined, 6000);
    check('B o4: putting an apple on the scale marks "Gravity Has Rules" as tried', w4);
    await pg.evaluate(() => __w.teleport(12, 18.6, Math.PI)); const at4 = await waitFor(pg, () => __w.near === 'lesson-o4-gravity', undefined, 3000); await pg.keyboard.press('KeyE');
    await waitFor(pg, () => __w.lx && __w.lx.view === 'home', undefined, 3000);
    const dust4 = await pg.evaluate(() => __w.SAVE.dust); await click(pg, '[data-lx=check]'); for (let i = 0; i < 3; i++) { await answer(pg, false); await nextQ(pg); }
    const d4 = await lxText(pg); const s4 = await pg.evaluate(() => ({ L: __w.SAVE.learn['o4-gravity'], dust: __w.SAVE.dust }));
    check('B o4: 0 of 3: not cleared, no stardust lost, explanations with Review links, Try again offered', at4 && /Not cleared yet/.test(d4) && /No stardust lost/.test(d4) && s4.dust === dust4 && s4.L.s === 'needs' && /Try the checks again/.test(d4) && /Review this \(slide/.test(d4), { d4: d4.slice(0, 300), s4 });
    const rv = await pg.evaluate(() => { const b = document.querySelector('#lxBox [data-lx=review]'); const n = +b.dataset.n; b.click(); return n; }); await sleep(100);
    const rvN = await pg.evaluate(() => +document.querySelector('#lxBox .lxslide').dataset.n);
    check('B o4: "Review this (slide N)" opens that very slide', rv > 0 && rvN === rv, { rv, rvN });
    await pg.keyboard.press('Escape');

    // ---- 4. Orbit 2 at the Star Forge: make a star, then test out (+40), again (+0), then a check (+10) ----
    await pg.evaluate(() => __w.travel('outdoor')); await waitFor(pg, () => __w.world === 'outdoor' && !__w.busy, undefined, 9000);
    await pg.evaluate(() => __w.go('nursery')); await waitFor(pg, () => __w.world === 'nursery' && !__w.busy, undefined, 6000);
    await pg.evaluate(() => __w.teleport(-6, -5, Math.PI)); await waitFor(pg, () => __w.near === 'tap-puff', undefined, 3000); await pg.keyboard.press('KeyE');
    await waitFor(pg, () => __w.forge.units > 0, undefined, 4000);
    await pg.evaluate(() => __w.teleport(1.9, 3.2, Math.PI)); await waitFor(pg, () => __w.near === 'lever', undefined, 3000); await pg.keyboard.press('KeyE');
    const w2 = await waitFor(pg, () => (__w.SAVE.learn['o2-birth'] || {}).act === 1, undefined, 15000);
    check('B o2: gravity squeezing a gas cloud into a star at the Forge marks "A Star Is Born" as tried', w2);
    await pg.evaluate(() => { const x = document.querySelector('#card [data-c=close]'); if (x) x.click(); });
    await pg.evaluate(() => __w.teleport(4.6, -2, Math.PI)); const at2 = await waitFor(pg, () => __w.near === 'lesson-o2-birth', undefined, 3000); await pg.keyboard.press('KeyE');
    await waitFor(pg, () => __w.lx && __w.lx.view === 'home', undefined, 3000);
    const dust2 = await pg.evaluate(() => __w.SAVE.dust); await click(pg, '[data-lx=test]');
    const tq = await pg.evaluate(() => __w.lx.q.ids); const L2 = LES['o2-birth'];
    await answer(pg, true); await nextQ(pg); await answer(pg, true); await nextQ(pg);
    const s2 = await pg.evaluate(() => ({ L: __w.SAVE.learn['o2-birth'], dust: __w.SAVE.dust, t: document.querySelector('#lxBox').innerText }));
    check('B o2: test-out asks one original question from group A and one from group B', at2 && tq.length === 2 && L2.testout.A.includes(tq[0]) && L2.testout.B.includes(tq[1]), tq);
    check('B o2: both right tests out: +40 once, saved as tested / first by test-out', /Tested out/.test(s2.t) && s2.dust - dust2 === 40 && s2.L.s === 'tested' && s2.L.first === 't', s2.L);
    await click(pg, '[data-lx=home]'); await click(pg, '[data-lx=test]'); await answer(pg, true); await nextQ(pg); await answer(pg, true); await nextQ(pg);
    const s2b = await pg.evaluate(() => __w.SAVE.dust); await click(pg, '[data-lx=home]'); await click(pg, '[data-lx=check]'); for (let i = 0; i < 3; i++) { await answer(pg, i < 2); await nextQ(pg); }
    const s2c = await pg.evaluate(() => ({ dust: __w.SAVE.dust, L: __w.SAVE.learn['o2-birth'] }));
    check('B o2: a later test-out pays 0; a later normal check pays +10 and records "learned" (first stays "t")', s2b - dust2 === 40 && s2c.dust - dust2 === 50 && s2c.L.s === 'learned' && s2c.L.first === 't', { s2b, s2c });
    await pg.keyboard.press('Escape');

    // ---- 5. the Learning Atlas: every lesson, every check, compared with the fixture ----
    await pg.keyboard.press('KeyL'); await waitFor(pg, () => __w.lx && __w.lx.view === 'atlas', undefined, 3000);
    const at = await pg.evaluate(() => ({ orbits: document.querySelectorAll('#lxBox details').length, rows: [...document.querySelectorAll('#lxBox .lxrow')].map((r) => r.dataset.id), here: document.querySelectorAll('#lxBox .here').length }));
    check('B+C Atlas: L opens all 8 orbits and all 55 original lessons; every station in world-stations.json is marked', at.orbits === 8 && at.rows.join() === FIX.lessons.map((l) => l.id).join() && at.here === NST, { orbits: at.orbits, rows: at.rows.length, here: at.here });
    await pg.screenshot({ path: path.join(SHOTS, 'v5-atlas-desktop.png') });
    const sweep = await pg.evaluate((fix) => { const bad = [];
      for (const L of fix) { __w.lxOpen(L.id, 'read'); const box = document.querySelector('#lxBox'); const got = [];
        for (let i = 0; i < 30; i++) { got.push(box.querySelector('.lxslide').innerText.trim()); const n = box.querySelector('[data-lx=next]'); if (!n) break; n.click(); }
        const r = L.refresher, rt = typeof r === 'string' ? r : (r && r.text) || ''; const want = (rt ? [((r && typeof r === 'object' && r.title) || 'Quick refresher') + '\n' + rt] : []).concat(L.slides.map((s) => s.cap)).map((s) => s.trim());
        if (got.length !== want.length || got.some((g, i) => g !== want[i])) bad.push(L.id + ' slides');
        box.querySelector('[data-lx=check]').click(); const q = __w.lx.q;
        if (q.ids.slice().sort().join() !== L.checks.map((c) => c.id).sort().join()) bad.push(L.id + ' checks');
        const opts = [...box.querySelectorAll('.ans span:last-child')].map((s) => s.textContent), c = L.checks.find((x) => x.id === q.ids[0]);
        if (opts.length !== 1 + c.w.length || !opts.includes(c.a)) bad.push(L.id + ' options');
        box.querySelector('[data-lx=home]') || 0; __w.lxOpen(L.id, 'home'); box.querySelector('[data-lx=test]').click(); const t = __w.lx.q.ids;
        if (t.length !== 2 || !t.every((id) => L.qs.includes(id))) bad.push(L.id + ' testout');
        __w.lxOpen(L.id, 'about'); const tx = box.innerText; if (!(L.limits || []).every((x) => tx.includes(x)) || !(L.sources || []).every((s) => tx.includes(s.t))) bad.push(L.id + ' limits/sources'); }
      __w.lxClose(); return bad; }, FIX.lessons);
    check('B Atlas: all 55 lessons open: every slide word for word, the 3 original checks with their options, a 2-question test-out from their own questions, limits and sources', sweep.length === 0, sweep.slice(0, 10));
    const dustSweep = await pg.evaluate(() => __w.SAVE.dust);

    // ---- 6. saved, reloaded, isolated ----
    await pg.goto('about:blank'); await pg.goto(URL + '#wtest'); await waitFor(pg, () => window.__w && __w.ticks > 5); await pg.evaluate(() => __w.buildAllZones()); /* E4: zones build on first visit; this suite checks every station's post */
    const rl = await pg.evaluate(() => ({ L: __w.SAVE.learn, xq: Object.keys(__w.SAVE.xq).length, att: __w.SAVE.att.length, dust: __w.SAVE.dust, keys: Object.keys(localStorage), gems: __w.POSTS.map((p) => p.s.lesson + ':' + p.gem.material.color.getHexString()) }));
    check('B save: lesson states, check results and attempts come back after a reload; stardust unchanged',
      rl.L['o1-gravity'].s === 'learned' && rl.L['o2-birth'].s === 'learned' && rl.L['o2-birth'].first === 't' && rl.L['o4-gravity'].s === 'needs' && rl.xq === 9 && rl.att === 6 && rl.dust === dustSweep, rl);
    const gemColors=Object.fromEntries(rl.gems.map(g=>g.split(':')));
    check('B+C save: original completed posts stay gold, original failed/review post stays non-gold, six tried-and-read Solar Walk posts show read (mint)',
      rl.gems.length===NST && gemColors['o1-gravity']==='ffd76a' && gemColors['o2-birth']==='ffd76a' &&
      ['45d6a6','5aaeff'].includes(gemColors['o4-gravity']) &&
      // the Atlas sweep above opened every lesson to its last slide, so these are "read" (mint), which outranks "tried" (blue)
      ['sun','rocky','giants','spin','moon','small'].every(x=>gemColors['o1-'+x]==='45d6a6'),rl.gems);
    check('B save: still only the prototype\'s own key (sqcw1.proto)', rl.keys.length === 1 && rl.keys[0] === 'sqcw1.proto', rl.keys);
    // a save with unknown lesson ids or values is cleaned on load
    await pg.evaluate(() => { const s = JSON.parse(localStorage.getItem('sqcw1.proto')); s.learn['zz-fake'] = { s: 'learned' }; s.learn['o1-sun'] = { s: 'hacked', act: 'yes' }; s.xq['x-fake'] = { ok: true }; localStorage.setItem('sqcw1.proto', JSON.stringify(s)); });
    await pg.goto('about:blank'); await pg.goto(URL + '#wtest'); await waitFor(pg, () => window.__w && __w.ticks > 5); await pg.evaluate(() => __w.buildAllZones()); /* E4: zones build on first visit; this suite checks every station's post */
    const cl = await pg.evaluate(() => ({ fake: 'zz-fake' in __w.SAVE.learn, sun: __w.SAVE.learn['o1-sun'], xf: 'x-fake' in __w.SAVE.xq }));
    check('B save: unknown lesson or check ids and unknown values are dropped on load', !cl.fake && !cl.xf && cl.sun && !cl.sun.s && cl.sun.act === 1, cl);
    check('desktop: no page errors', errs.length === 0, errs);
    await ctx.close();
  }
  // ---- 7. iPhone 13: by touch only ----
  {
    const ctx = await b.newContext({ ...devices['iPhone 13'] }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(URL + '#wtest-fresh'); await waitFor(pg, () => window.__w && __w.ticks > 5); await pg.evaluate(() => __w.buildAllZones()); /* E4: zones build on first visit; this suite checks every station's post */
    await pg.evaluate(() => __w.travel('moon')); await waitFor(pg, () => __w.world === 'moon' && !__w.busy, undefined, 9000);
    await pg.evaluate(() => __w.teleport(12, 18.6, Math.PI)); await waitFor(pg, () => __w.near === 'lesson-o4-gravity', undefined, 3000);
    await pg.tap('#bUse'); const op = await waitFor(pg, () => __w.lx && __w.lx.view === 'home', undefined, 3000);
    const lay = () => pg.evaluate(() => { const bx = document.querySelector('#lxBox').getBoundingClientRect(), small = [...document.querySelectorAll('#lxBox button')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.innerText.slice(0, 20));
      return { inside: bx.left >= 0 && bx.top >= 0 && bx.right <= innerWidth && bx.bottom <= innerHeight, hscroll: document.querySelector('#lxBox').scrollWidth > document.querySelector('#lxBox').clientWidth + 1, pageX: document.documentElement.scrollWidth > innerWidth, small }; });
    const l0 = await lay(); await pg.screenshot({ path: path.join(SHOTS, 'v5-iphone-lesson-home.png') });
    check('B iPhone: USE at the post opens the lesson; the panel fits the screen; every button is at least 44 px tall; no sideways scrolling', op && l0.inside && !l0.hscroll && !l0.pageX && !l0.small.length, l0);
    await pg.tap('#lxBox [data-lx=read]'); await pg.tap('#lxBox [data-lx=next]'); const l1 = await lay();
    await pg.screenshot({ path: path.join(SHOTS, 'v5-iphone-lesson-slide.png') });
    await pg.tap('#lxBox [data-lx=home]'); await pg.tap('#lxBox [data-lx=check]');
    const dust0 = await pg.evaluate(() => __w.SAVE.dust); for (let i = 0; i < 3; i++) { await answer(pg, true, true); if (i === 0) await pg.screenshot({ path: path.join(SHOTS, 'v5-iphone-check-feedback.png') }); const vis = await pg.evaluate(() => { const b = document.querySelector('#lxBox [data-lx=qnext]'); b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; }); if (!vis) console.log('NOTE next not visible'); await nextQ(pg, true); }
    const l2 = await lay(); const r = await pg.evaluate(() => ({ dust: __w.SAVE.dust, L: __w.SAVE.learn['o4-gravity'] }));
    check('B iPhone: the reader and quick check work by tap and still fit; 3 of 3 clears (+60)', l1.inside && !l1.small.length && l2.inside && r.dust - dust0 === 60 && r.L.s === 'learned', { l1, l2, r });
    await pg.tap('#lxBox .x'); await settle(pg, 2);
    check('B iPhone: ✕ closes it and the touch controls work again', await pg.evaluate(() => !__w.lx && getComputedStyle(document.querySelector('#tc')).display !== 'none'));
    await pg.tap('#bAtlas'); await waitFor(pg, () => __w.lx && __w.lx.view === 'atlas', undefined, 3000); const la = await lay();
    await pg.screenshot({ path: path.join(SHOTS, 'v5-iphone-atlas.png') });
    check('B iPhone: the 📘 button opens the Atlas, which fits the screen', la.inside && !la.hscroll && !la.small.length, la);
    check('iPhone: no page errors', errs.length === 0, errs);
    await ctx.close();
  }
  await b.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed (Chromium emulation; not Safari or a real phone)`);
  process.exit(fail ? 1 : 0);
})();
