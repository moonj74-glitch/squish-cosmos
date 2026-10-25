// Historical gameplay fixture; portable-save validation is security-hardened. Original archives remain unchanged.
// v7 progression and rewards on the real persistence path (localhost, Web Locks, localStorage). Part 11.2 / criteria 9-11, 13.
//  G. gate7 migration matrix: saves written by the v6.2 compatibility page (tools/fixtures/v6.2-play-index.html) with Orbit 5-8
//     boss gates open, closed, beaten, mixed; a new v7 save; Explorer mode; Orbit 1-3 lesson states and gates unchanged.
//  T. Orbit test-out for Orbits 5-8 through the Learn Zone (2 questions per uncleared lesson, one from group A and one from group B).
//  R. Reward conservation: +60 first clear, +10 re-check, +40 first test-out, 0 for a fail or a test-out of a cleared lesson;
//     repeated finish, two v7 windows racing, and cleared lessons in imported v6.1 and v6.2 Save Codes.
//  M. Mixed versions: a v6.2 tab next to a v7 tab on the same player; no acknowledged progress is lost, no reward is paid twice.
const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const http = require('http'), fs = require('fs'), path = require('path');
const SITE = process.env.SITE ? path.resolve(process.env.SITE) : path.resolve(__dirname, '../squish-cosmos-site');
const OLD = { '/old/play/': path.resolve(__dirname, 'fixtures/v6.2-play-index.html'), '/old61/play/': path.resolve(__dirname, 'fixtures/v6.1-play-index.html') };
let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra).slice(0, 700) : '')); if (!ok) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  for (const k of Object.keys(OLD)) if (p === k || p === k + 'index.html') { res.writeHead(200, { 'Content-Type': TYPES['.html'] }); return res.end(fs.readFileSync(OLD[k])); }
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(SITE, p); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); return res.end('nope'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let BASE;
const NEW = () => BASE + '/play/#sctest', V62 = () => BASE + '/old/play/#sctest', V61 = () => BASE + '/old61/play/#sctest';
const flush = pg => pg.evaluate(() => window.__sc && __sc.flushSaves ? __sc.flushSaves() : null);
const rec = (pg, name) => pg.evaluate(n => { const r = JSON.parse(localStorage.getItem('sqc2.reg') || 'null'); const m = r && r.players.find(x => x.name === n); return m ? JSON.parse(localStorage.getItem('sqc2.p.' + m.id)) : null; }, name);
const noOrbs = ctx => ctx.addInitScript(() => addEventListener('DOMContentLoaded', () => { try { Object.defineProperty(window.__sc.G, 'orbs', { get: () => [], set: () => {} }); } catch (e) {} }));
const quiet = pg => pg.addStyleTag({ content: '#toasts{display:none!important}' }).catch(() => {});
async function load(pg, url) { if (pg.url() === url) await pg.reload(); else await pg.goto(url); await sleep(600); }
async function create(pg, url, name) {
  await load(pg, url);
  if (!(await pg.$('#ob-name'))) { await pg.evaluate(() => { const b = document.querySelector('#overlay [data-act=newp]'); if (b) b.click(); else document.querySelector('[data-tab=settings]').click(); }); await sleep(250); if (!(await pg.$('#ob-name'))) { await pg.evaluate(() => document.querySelector('[data-act=newp]').click()); await sleep(250); } }
  await pg.fill('#ob-name', name); await pg.evaluate(() => document.querySelector('[data-act=onboardgo]').click()); await sleep(350);
  await pg.evaluate(() => { __sc.S.set.voice = false; __sc.S.set.music = false; __sc.save(); }); await flush(pg); await quiet(pg);
}
async function open(pg, url, name) {
  await load(pg, url);
  const ok = await pg.evaluate(n => { const b = [...document.querySelectorAll('[data-act=pickp]')].find(x => (x.querySelector('.nm') || x).textContent.replace('🔒 ', '').trim() === n); if (b) { b.click(); return true; } return false; }, name);
  await sleep(400); await flush(pg); await quiet(pg); return ok;
}
// progress written straight into the page's live state, then saved through the page's own save path
const setProg = (pg, f, arg) => pg.evaluate(([src, arg]) => { (new Function('S', 'arg', src))(__sc.S, arg); __sc.save(); return __sc.flushSaves(); }, [`(${f})(S, arg)`, arg]);
// fraction of an orbit's mission questions at box 2 (learned), counted against the page's own bank
const learnTo = (S, o, frac) => { const qs = __sc.ALLQ[o]; const n = Math.ceil(qs.length * frac - 1e-9); qs.forEach((q, i) => { if (i < n) S.q[q.id] = { b: 2 }; else delete S.q[q.id]; }); };
const gate = pg => pg.evaluate(() => ({ open: [1, 2, 3, 4, 5, 6, 7, 8].map(o => __sc.bossOpen(o)), keep: Object.assign({}, __sc.S.bossKeep || {}), gate7: __sc.S.gate7, clear: [1, 2, 3, 4, 5, 6, 7, 8].map(o => __sc.learnClear(o)), learn: __sc.S.learn, q: __sc.S.q, dust: __sc.S.dust }));
const st = (pg, f, a) => pg.evaluate(f, a);
const claim = pg => pg.evaluate(() => document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));

// Play a quick check or test-out through the overlay: `right` is an array of booleans (or a function of the question index).
async function playLQ(pg, start, right) {
  await pg.evaluate(start); await sleep(200);
  const n = await st(pg, () => __sc.LQ ? __sc.LQ.qs.length : 0); const ids = [];
  for (let k = 0; k < n; k++) {
    await sleep(430);
    const want = typeof right === 'function' ? right(k) : right[k];
    const q = await st(pg, w => { const L = __sc.LQ, a = L.qs[L.i].q.a; return { id: L.qs[L.i].q.id, cid: L.qs[L.i].cid, i: w ? L.opts.indexOf(a) : L.opts.findIndex(o => o !== a) }; }, want);
    ids.push(q); await pg.click(`[data-act=lqans][data-i="${q.i}"]`); await sleep(60);
    await pg.click('[data-act=lqnext]'); await sleep(60);
  }
  await sleep(150); return ids;
}
const runCheck = (pg, cid, right) => playLQ(pg, new Function(`__sc.startLQ('check',['${cid}'])`), right);
const runTest = (pg, cids, right) => playLQ(pg, new Function(`__sc.startLQ('test',${JSON.stringify(cids)})`), right);
const closeOv = pg => pg.evaluate(() => { const b = document.querySelector('#overlay [data-act=ldone]') || document.querySelector('#overlay [data-act=close]'); if (b) b.click(); });

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); BASE = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch(); const errs = [];
  const newCtx = async () => { const c = await b.newContext({ viewport: { width: 1000, height: 800 } }); await noOrbs(c); return c; };
  const page = async (ctx, tag) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(tag + ': ' + e.message)); return p; };

  // ---------------- G. gate7 migration matrix ----------------
  {
    const ctx = await newCtx(); const O = await page(ctx, 'v6.2'), N = await page(ctx, 'v7');
    const L13 = await (async () => { await load(N, NEW()); return st(N, () => __sc.LESSONS.filter(L => L.o <= 3).map(L => L.id)); })();
    const seeds = {
      Open58: (S, a) => { [5, 6, 7, 8].forEach(o => a.learnTo(S, o, 0.6)); S.beaten = [1, 2, 3, 4]; a.L13.forEach((c, i) => S.learn[c] = { s: i % 2 ? 'tested' : 'learned', at: 1, w: 1 }); },
      Closed58: (S, a) => { [5, 6, 7, 8].forEach(o => a.learnTo(S, o, 0.5)); S.beaten = [1, 2, 3, 4]; a.L13.forEach((c, i) => { if (i % 3) S.learn[c] = { s: i % 3 === 1 ? 'learned' : 'needs', at: 1 }; }); },
      Beaten: (S, a) => { [5, 6, 7, 8].forEach(o => a.learnTo(S, o, 0.7)); S.beaten = [1, 2, 3, 4, 5, 6, 7, 8]; },
      Mixed: (S, a) => { a.learnTo(S, 6, 0.9); a.learnTo(S, 7, 0.6); a.learnTo(S, 8, 0.55); S.beaten = [1, 2, 3, 4, 5, 6]; },
    };
    const before = {};
    for (const [name, f] of Object.entries(seeds)) {
      await create(O, V62(), name);
      await O.evaluate(([src, L13]) => { const learnTo = (S, o, frac) => { const qs = __sc.ALLQ[o]; const n = Math.ceil(qs.length * frac - 1e-9); qs.forEach((q, i) => { if (i < n) S.q[q.id] = { b: 2 }; else delete S.q[q.id]; }); };
        (new Function('S', 'a', `(${src})(S,a)`))(__sc.S, { learnTo, L13 }); __sc.save(); return __sc.flushSaves(); }, [f.toString(), L13]);
      before[name] = await gate(O);
    }
    check('G0 the v6.2 page writes the old saves: Orbit 5-8 gates open at 60% learned with no lessons to clear (old rule)',
      before.Open58.open.slice(4).every(Boolean) && !before.Closed58.open.slice(4).some(Boolean) && before.Mixed.open.slice(4).join() === 'true,true,true,false' && before.Open58.gate7 === undefined,
      { open58: before.Open58.open, closed58: before.Closed58.open, mixed: before.Mixed.open });
    await O.close();
    const after = {};
    for (const name of Object.keys(seeds)) { await open(N, NEW(), name); after[name] = await gate(N); after[name].rec = await rec(N, name); }
    const A = after.Open58;
    check('G1 old save with Orbit 5-8 gates open: all four bosses stay open (S.bossKeep), although their new lessons are not cleared',
      A.open.slice(4).every(Boolean) && [5, 6, 7, 8].every(o => A.keep[o] === 1) && !A.clear.slice(4).some(Boolean) && A.gate7 === 1, { open: A.open, keep: A.keep, clear: A.clear });
    check('G1 the migration is written through the protected save path (record has gate7 and bossKeep after flush)', A.rec && A.rec.gate7 === 1 && [5, 6, 7, 8].every(o => A.rec.bossKeep[o] === 1), A.rec && { gate7: A.rec.gate7, keep: A.rec.bossKeep, rev: A.rec.rev });
    await open(N, NEW(), 'Open58');
    check('G1 still open after a reload', await st(N, () => [5, 6, 7, 8].every(o => __sc.bossOpen(o))));
    const C = after.Closed58;
    check('G2 old save with the gates closed (50% learned): no boss is opened by the update', !C.open.slice(4).some(Boolean) && ![5, 6, 7, 8].some(o => C.keep[o]) && C.gate7 === 1, { open: C.open, keep: C.keep });
    await open(N, NEW(), 'Closed58');
    await setProg(N, (S, a) => { const qs = __sc.ALLQ[5]; qs.slice(0, Math.ceil(qs.length * 0.6)).forEach(q => S.q[q.id] = { b: 2 }); });
    const c60 = await st(N, () => __sc.bossOpen(5));
    await setProg(N, S => __sc.LESSONS.filter(L => L.o === 5).forEach(L => S.learn[L.id] = { s: 'learned', at: 1, first: 'n', last: 'pass' }));
    const cAll = await st(N, () => [__sc.bossOpen(5), __sc.bossOpen(6)]);
    check('G2 after the update that save follows the full rule: 60% learned alone does not open Orbit 5; 60% plus every Orbit 5 lesson does', !c60 && cAll[0] && !cAll[1], { at60: c60, afterLessons: cAll });
    const B = after.Beaten;
    check('G3 beaten bosses always allow rematches; no keep flag is needed for them', B.open.every(Boolean) && ![5, 6, 7, 8].some(o => B.keep[o]), { open: B.open, keep: B.keep });
    const M = after.Mixed;
    check('G4 mixed save: beaten Orbits 5-6 open, Orbit 7 (60%) kept open, Orbit 8 (55%) stays closed', M.open.slice(4).join() === 'true,true,true,false' && M.keep[7] === 1 && !M.keep[5] && !M.keep[6] && !M.keep[8], { open: M.open, keep: M.keep });
    const same = Object.keys(seeds).map(n => [n, JSON.stringify(after[n].learn) === JSON.stringify(before[n].learn), JSON.stringify(after[n].q) === JSON.stringify(before[n].q), after[n].clear.slice(0, 3).join() === before[n].clear.slice(0, 3).join(), after[n].open.slice(0, 4).join() === before[n].open.slice(0, 4).join(), after[n].dust === before[n].dust]);
    check('G5 Orbit 1-3 (and 4) lesson states, cleared orbits, boss gates, mastery boxes and stardust are exactly what the v6.2 page had', same.every(r => r.slice(1).every(Boolean)), same.filter(r => !r.slice(1).every(Boolean)));
    check('G5 the Orbit 1-3 lessons keep the v6.2 ids, so every cleared state still applies', await st(N, () => __sc.LESSONS.filter(L => L.o <= 3).length) === L13.length && L13.length === 23 && before.Open58.clear.slice(0, 3).every(Boolean), { n: L13.length });
    // new v7 save
    await create(N, NEW(), 'Fresh7');
    const f0 = await rec(N, 'Fresh7');
    await setProg(N, S => [5, 6, 7, 8].forEach(o => { const qs = __sc.ALLQ[o]; qs.slice(0, Math.ceil(qs.length * 0.6)).forEach(q => S.q[q.id] = { b: 2 }); }));
    const f1 = await gate(N);
    await setProg(N, S => __sc.LESSONS.filter(L => L.o === 6).forEach(L => S.learn[L.id] = { s: 'tested', at: 1, first: 't', last: 'pass' }));
    const f2 = await gate(N);
    check('G6 a new v7 save starts with gate7, and 60% learned does not open Orbits 5-8 until every lesson in that orbit is cleared',
      f0.gate7 === 1 && !f1.open.slice(4).some(Boolean) && f2.open.slice(4).join() === 'false,true,false,false' && !Object.keys(f2.keep).length, { gate7: f0.gate7, at60: f1.open, afterO6: f2.open, keep: f2.keep });
    await setProg(N, S => { S.set.explorer = true; });
    const ex = await st(N, () => [1, 2, 3, 4, 5, 6, 7, 8].map(o => __sc.bossOpen(o)));
    await setProg(N, S => { S.set.explorer = false; });
    check('G7 Explorer mode opens every boss', ex.every(Boolean), ex);
    // Learn Zone shows Orbits 5-8 as it shows Orbit 4
    await st(N, () => document.querySelector('[data-tab=learn]').click()); await sleep(250);
    const lz = await st(N, () => [...document.querySelectorAll('#app article.panel, main article.panel, article.panel')].map(a => ({ h: (a.querySelector('.num') || {}).textContent, rows: a.querySelectorAll('.lrow').length, test: !!a.querySelector('[data-act=ltestorbit]'), lesson: a.querySelectorAll('[data-act=lesson]').length })).filter(x => /Orbit/.test(x.h || '')));
    const want = await st(N, () => [1, 2, 3, 4, 5, 6, 7, 8].map(o => __sc.LESSONS.filter(L => L.o === o).length));
    check('G8 the Learn Zone lists all eight orbits with every lesson, each with a Lesson button (Orbits 5-8 shown like Orbit 4)', lz.length === 8 && lz.every((x, i) => x.h === 'Orbit ' + (i + 1) && x.rows === want[i] && x.lesson === want[i]), { lz, want });
    await ctx.close();
  }

  // ---------------- T. orbit test-out, Orbits 5-8 ----------------
  {
    const ctx = await newCtx(); const N = await page(ctx, 'v7');
    await create(N, NEW(), 'Tester');
    let dust = await st(N, () => __sc.S.dust);
    for (const o of [5, 6, 7, 8]) {
      await st(N, () => { document.querySelector('[data-tab=learn]').click(); }); await sleep(200);
      const has = await st(N, o => !!document.querySelector(`[data-act=ltestorbit][data-o="${o}"]`), o);
      const Ls = await st(N, o => __sc.LESSONS.filter(L => L.o === o).map(L => ({ id: L.id, A: (L.testout || {}).A, B: (L.testout || {}).B })), o);
      await st(N, o => document.querySelector(`[data-act=ltestorbit][data-o="${o}"]`).click(), o); await sleep(200);
      const qs = await st(N, () => __sc.LQ.qs.map(x => ({ id: x.q.id, cid: x.cid })));
      const per = Ls.map(L => { const mine = qs.filter(q => q.cid === L.id).map(q => q.id); return mine.length === 2 && mine.filter(id => L.A.includes(id)).length === 1 && mine.filter(id => L.B.includes(id)).length === 1; });
      check(`T${o} "Test out of Orbit ${o}" is offered and asks 2 questions per lesson, one from group A and one from group B, no repeats`, has && qs.length === 2 * Ls.length && new Set(qs.map(q => q.id)).size === qs.length && per.every(Boolean), { has, n: qs.length, lessons: Ls.length, per });
      const missLesson = o === 6 ? Ls[2].id : null;
      // answer: all right, except (Orbit 6) the first question that belongs to one lesson
      let missed = false; const n = qs.length;
      for (let k = 0; k < n; k++) {
        await sleep(430);
        const q = await st(N, () => { const L = __sc.LQ; return { cid: L.qs[L.i].cid, a: L.qs[L.i].q.a, opts: L.opts }; });
        const wrong = q.cid === missLesson && !missed; if (wrong) missed = true;
        const i = wrong ? q.opts.findIndex(x => x !== q.a) : q.opts.indexOf(q.a);
        await N.click(`[data-act=lqans][data-i="${i}"]`); await sleep(50); await N.click('[data-act=lqnext]'); await sleep(50);
      }
      await sleep(200);
      const after = await st(N, o => ({ s: __sc.LESSONS.filter(L => L.o === o).map(L => [L.id, (__sc.S.learn[L.id] || {}).s]), dust: __sc.S.dust, clear: __sc.learnClear(o), head: (document.querySelector('#overlay h2') || {}).textContent }), o);
      const good = Ls.length - (missLesson ? 1 : 0);
      const statesOk = after.s.every(([id, s]) => id === missLesson ? s === 'needs' : s === 'tested');
      check(`T${o} result: ${good} lessons tested out (+40 each = +${40 * good}), ${missLesson ? '1 missed lesson waits ("needs")' : 'orbit cleared'}`, statesOk && after.dust - dust === 40 * good && after.clear === !missLesson && after.head === `+${40 * good} ✦ stardust`, after);
      dust = after.dust; await closeOv(N); await sleep(150);
      if (missLesson) {
        await st(N, () => document.querySelector('[data-tab=learn]').click()); await sleep(150);
        await st(N, o => document.querySelector(`[data-act=ltestorbit][data-o="${o}"]`).click(), o); await sleep(200);
        const q2 = await st(N, () => __sc.LQ.qs.map(x => x.cid));
        check(`T${o} a second orbit test-out covers only the lesson still waiting`, q2.length === 2 && q2.every(c => c === missLesson), q2);
        await closeOv(N);
      }
    }
    await ctx.close();
  }

  // ---------------- R. reward conservation ----------------
  {
    const ctx = await newCtx(); const A = await page(ctx, 'v7 A'), B = await page(ctx, 'v7 B');
    await create(A, NEW(), 'Dust');
    let exp = await st(A, () => __sc.S.dust);
    const led = async (pg, label, add, extra) => { exp += add; await flush(pg); const r = await rec(pg, 'Dust'); const s = await st(pg, () => __sc.S.dust); check(`${label} (${add >= 0 ? '+' : ''}${add}): balance ${exp}`, s === exp && r.dust === exp && (!extra || extra(r)), { live: s, stored: r.dust, exp, learn: extra ? r.learn : undefined }); };
    await runCheck(A, 'o5-address', [true, true, true]);
    await led(A, 'R1 first clear by the quick check pays +60 and sets learned / first:n / last:pass', 60, r => { const x = r.learn['o5-address']; return x.s === 'learned' && x.first === 'n' && x.last === 'pass'; });
    await closeOv(A);
    await runCheck(A, 'o5-address', [false, false, false]);
    await led(A, 'R2 a failed re-check pays 0 and the lesson stays cleared (last:fail)', 0, r => { const x = r.learn['o5-address']; return x.s === 'learned' && x.last === 'fail'; });
    const retry = await st(A, () => !!document.querySelector('#overlay [data-act=lretry]') && document.querySelectorAll('#overlay [data-act=lreview]').length >= 1 && /stays cleared/.test(document.querySelector('#overlay').textContent));
    check('R2 the retry screen offers Review links and Try again, and says the lesson stays cleared', retry);
    await closeOv(A);
    await open(A, NEW(), 'Dust');
    await runCheck(A, 'o5-address', [true, false, true]);
    await led(A, 'R3 after a reload, a passing re-check (2 of 3) pays +10', 10);
    await closeOv(A);
    await runTest(A, ['o5-shapes'], [true, true]);
    await led(A, 'R4 first lesson test-out pays +40 (tested / first:t)', 40, r => { const x = r.learn['o5-shapes']; return x.s === 'tested' && x.first === 't'; });
    await closeOv(A);
    await runCheck(A, 'o5-shapes', [true, true, true]);
    await led(A, 'R4 then the quick check of that lesson is a re-check: +10, state learned, first stays t', 10, r => { const x = r.learn['o5-shapes']; return x.s === 'learned' && x.first === 't'; });
    await closeOv(A);
    await runTest(A, ['o5-address'], [true, true]);
    await led(A, 'R5 a test-out of a lesson already cleared pays 0 and keeps it learned', 0, r => r.learn['o5-address'].s === 'learned');
    await closeOv(A);
    await runTest(A, ['o5-starmaking'], [true, false]);
    await led(A, 'R5 a failed test-out pays 0 and leaves the lesson waiting (needs)', 0, r => r.learn['o5-starmaking'].s === 'needs');
    const offer = await st(A, () => !!document.querySelector('#overlay [data-act=lesson][data-c="o5-starmaking"]'));
    check('R5 the failed test-out offers the lesson', offer);
    await closeOv(A);
    // repeated finish: a double tap on "See results"
    await A.evaluate(() => __sc.startLQ('check', ['o6-cmb'])); await sleep(150);
    for (let k = 0; k < 3; k++) { await sleep(430); const i = await st(A, () => __sc.LQ.opts.indexOf(__sc.LQ.qs[__sc.LQ.i].q.a)); await A.click(`[data-act=lqans][data-i="${i}"]`); await sleep(40); if (k < 2) { await A.click('[data-act=lqnext]'); await sleep(40); } }
    await A.evaluate(() => { const b = document.querySelector('[data-act=lqnext]'); b.click(); b.click(); }); await sleep(100);
    await A.evaluate(() => { const b = document.querySelector('[data-act=lqnext]'); if (b) b.click(); }); await sleep(150);
    await led(A, 'R6 a double tap on "See results" pays once', 60);
    const att = await st(A, () => (__sc.S.att || []).length);
    await closeOv(A);
    // two v7 windows on the same player: B is mid-check when A clears the same lesson
    await open(B, NEW(), 'Dust'); await claim(B);
    await B.evaluate(() => __sc.startLQ('check', ['o6-redshift'])); await sleep(150);
    for (let k = 0; k < 2; k++) { await sleep(430); const i = await st(B, () => __sc.LQ.opts.indexOf(__sc.LQ.qs[__sc.LQ.i].q.a)); await B.click(`[data-act=lqans][data-i="${i}"]`); await sleep(40); await B.click('[data-act=lqnext]'); await sleep(40); }
    await A.bringToFront(); await claim(A); await sleep(300);
    await runCheck(A, 'o6-redshift', [true, true, true]);
    await led(A, 'R7 window A clears the lesson while window B is part-way through the same check', 60);
    await closeOv(A);
    await B.bringToFront(); await sleep(200);
    const i3 = await st(B, () => __sc.LQ ? __sc.LQ.opts.indexOf(__sc.LQ.qs[__sc.LQ.i].q.a) : -1);
    if (i3 >= 0 && await B.$(`[data-act=lqans][data-i="${i3}"]`)) { await B.click(`[data-act=lqans][data-i="${i3}"]`); await sleep(150); const nx = await B.$('[data-act=lqnext]'); if (nx) { await nx.click(); await sleep(150); } }
    await flush(B); await sleep(200);
    const rB = await rec(B, 'Dust'), sB = await st(B, () => ({ dust: __sc.S.dust, conflict: /Saving paused/.test((document.querySelector('#overlay') || {}).textContent || ''), lq: !!__sc.LQ }));
    check('R7 window B cannot pay the first clear a second time: the stored balance is unchanged and the lesson shows first:n once', rB.dust === exp && rB.learn['o6-redshift'].first === 'n', { stored: rB.dust, exp, B: sB });
    if (sB.conflict) { await B.click('[data-act=cfload]'); await sleep(200); }
    else await open(B, NEW(), 'Dust');
    await claim(B);
    check('R7 window B then shows the stored progress', await st(B, () => __sc.S.dust) === exp && await st(B, () => (__sc.S.learn['o6-redshift'] || {}).s) === 'learned');
    await runCheck(B, 'o6-redshift', [true, true, false]);
    await led(B, 'R7 a check in window B after loading is a re-check', 10);
    await closeOv(B); await B.close();
    // imported cleared saves: v6.2 and v6.1 Save Codes whose Orbit 1-2 lessons are cleared
    const mkCode = async (url, nm) => { const O = await page(ctx, nm); await create(O, url, nm);
      const code = await O.evaluate(nm => { const S = __sc.S; S.learn = { 'o1-sun': { s: 'learned', at: 5, w: 2 }, 'o2-shine': { s: 'tested', at: 6 }, 'o1-rocky': { s: 'needs', at: 7 } }; S.dust = 500; __sc.save();
        return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }, nm); await O.close(); return code; };
    for (const [ver, url] of [['v6.2', V62()], ['v6.1', V61()]]) {
      const nm = 'Code' + ver.replace('.', '');
      const code = await mkCode(url, nm);
      await A.bringToFront(); await claim(A);
      await st(A, () => document.querySelector('[data-tab=settings]').click()); await sleep(200);
      await A.fill('#loadcode', code); await st(A, () => document.querySelector('[data-act=import]').click()); await sleep(400); await flush(A);
      const g = await st(A, () => ({ name: __sc.S.name, dust: __sc.S.dust, learn: JSON.parse(JSON.stringify(__sc.S.learn)) }));
      const lsOk = g.learn['o1-sun'].s === 'learned' && g.learn['o2-shine'].s === 'tested' && g.learn['o1-rocky'].s === 'needs';
      check(`R8 a ${ver} Save Code imports with its lesson states and stardust unchanged`, /Code/.test(g.name) && g.dust === 500 && lsOk, g);
      await runCheck(A, 'o1-sun', [true, true, true]);
      const d1 = await st(A, () => __sc.S.dust); await closeOv(A);
      await runTest(A, ['o2-shine'], [true, true]);
      const d2 = await st(A, () => __sc.S.dust); await closeOv(A);
      await runCheck(A, 'o1-rocky', [true, true, true]);
      const d3 = await st(A, () => __sc.S.dust); await closeOv(A);
      check(`R8 ${ver} import: a cleared lesson's check pays only +10, a test-out of a tested lesson pays 0, a "needs" lesson pays the first +60`, d1 === 510 && d2 === 510 && d3 === 570, { d1, d2, d3 });
    }
    await ctx.close();
  }

  // ---------------- M. a v6.2 tab next to a v7 tab ----------------
  {
    const ctx = await newCtx(); const O = await page(ctx, 'v6.2'), N = await page(ctx, 'v7');
    await create(O, V62(), 'Shared');
    await O.evaluate(() => { const qs = __sc.ALLQ[5]; qs.slice(0, Math.ceil(qs.length * 0.6)).forEach(q => __sc.S.q[q.id] = { b: 2 }); __sc.save(); return __sc.flushSaves(); });
    let exp = await st(O, () => __sc.S.dust);
    await open(N, NEW(), 'Shared'); await claim(N); await flush(N);
    const m1 = await rec(N, 'Shared');
    check('M1 the v7 tab migrates the v6.2 save (gate7, Orbit 5 boss kept open) and stores it', !!m1.gate7 && m1.bossKeep[5] === 1 && await st(N, () => __sc.bossOpen(5)), { gate7: m1.gate7, keep: m1.bossKeep });
    await O.bringToFront(); await claim(O); await sleep(300);
    await O.evaluate(() => { __sc.S.dust += 25; __sc.save(); return __sc.flushSaves(); }); exp += 25;
    await N.bringToFront(); await claim(N); await sleep(300);
    const m2 = await st(N, () => ({ dust: __sc.S.dust, gate7: __sc.S.gate7, keep: __sc.S.bossKeep, open: __sc.bossOpen(5) }));
    check('M2 progress made in the v6.2 tab reaches the v7 tab, and the v6.2 write keeps gate7 and the kept boss', m2.dust === exp && !!m2.gate7 && m2.keep[5] === 1 && m2.open, m2);
    await runCheck(N, 'o5-darkmatter', [true, true, true]); exp += 60; await flush(N); await closeOv(N);
    const xq = await st(N, () => Object.keys(__sc.S.xq || {}).length);
    await O.bringToFront(); await claim(O); await sleep(300);
    const o3 = await st(O, () => ({ dust: __sc.S.dust, learn: __sc.S.learn['o5-darkmatter'] }));
    await O.evaluate(() => { __sc.S.dust += 5; __sc.save(); return __sc.flushSaves(); }); exp += 5;
    await N.bringToFront(); await claim(N); await sleep(300);
    const m3 = await rec(N, 'Shared');
    check('M3 a v7 lesson clear (+60) is seen by the v6.2 tab, and a later v6.2 write keeps the v7 fields (first, last, attempt ids, transfer-check records)',
      o3.dust === exp - 5 && o3.learn && o3.learn.s === 'learned' && m3.dust === exp && m3.learn['o5-darkmatter'].first === 'n' && m3.learn['o5-darkmatter'].last === 'pass' && (m3.att || []).length >= 1 && Object.keys(m3.xq || {}).length === xq && xq === 3,
      { o3, stored: { dust: m3.dust, learn: m3.learn['o5-darkmatter'], att: (m3.att || []).length, xq: Object.keys(m3.xq || {}).length }, exp });
    // race: the v7 tab is part-way through a check (unsaved answers) when the v6.2 tab writes
    await N.evaluate(() => __sc.startLQ('check', ['o5-centers'])); await sleep(150);
    for (let k = 0; k < 2; k++) { await sleep(430); const i = await st(N, () => __sc.LQ.opts.indexOf(__sc.LQ.qs[__sc.LQ.i].q.a)); await N.click(`[data-act=lqans][data-i="${i}"]`); await sleep(40); await N.click('[data-act=lqnext]'); await sleep(40); }
    await O.bringToFront(); await claim(O); await sleep(300);
    await O.evaluate(() => { __sc.S.dust += 7; __sc.save(); return __sc.flushSaves(); }); exp += 7;
    await N.bringToFront(); await sleep(200);
    const i3 = await st(N, () => __sc.LQ ? __sc.LQ.opts.indexOf(__sc.LQ.qs[__sc.LQ.i].q.a) : -1);
    if (i3 >= 0 && await N.$(`[data-act=lqans][data-i="${i3}"]`)) { await N.click(`[data-act=lqans][data-i="${i3}"]`); await sleep(150); const nx = await N.$('[data-act=lqnext]'); if (nx) { await nx.click(); await sleep(150); } }
    await flush(N); await sleep(200);
    const m4 = await rec(N, 'Shared');
    check('M4 the v6.2 write is never overwritten by the v7 tab\'s older copy, and no clear is paid from a stale copy', m4.dust === exp || m4.dust === exp + 60 && m4.learn['o5-centers'] && m4.learn['o5-centers'].first === 'n', { stored: m4.dust, exp, learn: m4.learn['o5-centers'] });
    const conflict = await st(N, () => /Saving paused/.test((document.querySelector('#overlay') || {}).textContent || ''));
    if (conflict) { await N.click('[data-act=cfload]'); await sleep(200); }
    const paid = (m4.learn['o5-centers'] || {}).first === 'n';
    if (!paid) { await claim(N); await runCheck(N, 'o5-centers', [true, true, true]); await flush(N); await closeOv(N); }
    const m5 = await rec(N, 'Shared');
    check('M4 after the conflict the lesson can be cleared once: final balance = every acknowledged reward exactly once', m5.dust === exp + 60 && m5.learn['o5-centers'].first === 'n', { stored: m5.dust, want: exp + 60 });
    await O.reload(); await sleep(600);
    check('M5 the v6.2 page still opens the shared player after all this (rollback keeps working)', await st(O, () => __sc.S.name === 'Shared' && __sc.S.dust > 0) || await open(O, V62(), 'Shared') && await st(O, () => __sc.S.name === 'Shared'));
    await ctx.close();
  }

  check('no page errors', errs.length === 0, errs.slice(0, 6));
  await b.close(); srv.close();
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
