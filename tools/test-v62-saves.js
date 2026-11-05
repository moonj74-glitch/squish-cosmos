// Historical gameplay fixture; portable-save validation is security-hardened. Original archives remain unchanged.
// v6.2 save safety on the real persistence path (localhost, Web Locks, localStorage), with deterministic
// barriers: a third tab holds the save lock while the others queue writes, so races are forced, not hoped for.
// Also runs the v6.1 compatibility game page (tools/fixtures/v6.1-play-index.html, original archive SHA-256 a72f3c8a..., before save-boundary hardening) next to v6.2.
const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const http = require('http'), fs = require('fs'), path = require('path');
const { requestPath, staticFile } = require('./safe-test-path');
const SITE = process.env.SITE ? path.resolve(process.env.SITE) : path.resolve(__dirname, '../squish-cosmos-site');
const OLD = path.resolve(__dirname, 'fixtures/v6.1-play-index.html');
let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((req, res) => {
  const p = requestPath(req.url);
  if (p === '/old/play/' || p === '/old/play/index.html') { res.writeHead(200, { 'Content-Type': TYPES['.html'] }); return res.end(fs.readFileSync(OLD)); }
  const f = staticFile(SITE, p); if (!f) { res.writeHead(404); return res.end('nope'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let BASE;
const flush = pg => pg.evaluate(() => window.__sc ? __sc.flushSaves() : null);
const reg = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('sqc2.reg') || 'null'));
const rec = (pg, name) => pg.evaluate(n => { const r = JSON.parse(localStorage.getItem('sqc2.reg') || 'null'); const m = r && r.players.find(x => x.name === n); return m ? JSON.parse(localStorage.getItem('sqc2.p.' + m.id)) : null; }, name);
const recs = (pg, id) => pg.evaluate(id => JSON.parse(localStorage.getItem('sqc2.rec.' + id) || '[]'), id);
async function boot(pg, name) {
  if (pg.url() === BASE + '/play/#sctest') await pg.reload(); else await pg.goto(BASE + '/play/#sctest'); await sleep(500);
  if (!(await pg.$('#ob-name'))) { await pg.evaluate(() => { const b = document.querySelector('.modal [data-act=newp]'); if (b) b.click(); else document.querySelector('[data-tab=settings]').click(); }); await sleep(250); if (!(await pg.$('#ob-name'))) { await pg.evaluate(() => document.querySelector('[data-act=newp]').click()); await sleep(250); } }
  await pg.fill('#ob-name', name); await pg.evaluate(() => document.querySelector('[data-act=onboardgo]').click()); await sleep(300); await flush(pg);
  await pg.addStyleTag({ content: '#toasts{display:none!important}' }).catch(() => {});
}
async function open(pg, name) {
  if (pg.url() === BASE + '/play/#sctest') await pg.reload(); else await pg.goto(BASE + '/play/#sctest'); await sleep(500);
  await pg.evaluate(n => { const b = [...document.querySelectorAll('[data-act=pickp]')].find(x => x.querySelector('.nm').textContent.replace('🔒 ', '') === n); if (b) b.click(); }, name);
  await sleep(300); await flush(pg); await pg.addStyleTag({ content: '#toasts{display:none!important}' }).catch(() => {});
}
// Barrier: tab L holds the save lock until released.
async function hold(L) { await L.evaluate(() => { window.__held = new Promise(ok => navigator.locks.request('sqc2.write', () => { ok(); return new Promise(r => { window.__rel = r; }); })); return window.__held; }); }
const release = L => L.evaluate(() => window.__rel());
// The galaxy's stardust orbs add stardust at random moments; switch them off so balances are exact.
const noOrbs = ctx => ctx.addInitScript(() => addEventListener('DOMContentLoaded', () => { try { Object.defineProperty(window.__sc.G, 'orbs', { get: () => [], set: () => {} }); } catch (e) {} }));

(async () => {
  await new Promise(r => srv.listen(0, 'localhost', r)); BASE = `http://localhost:${srv.address().port}`;
  const b = await chromium.launch(); const errs = [];
  const newCtx = async () => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await noOrbs(c); return c; };
  const page = async (ctx, tag) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(tag + ' ' + e.message)); return p; };

  // S1. Two windows change different things on one player at the same moment.
  {
    const ctx = await newCtx(); const A = await page(ctx, 'A'), B = await page(ctx, 'B'), L = await page(ctx, 'L');
    await boot(A, 'Nova'); await A.evaluate(() => { __sc.S.dust = 100; __sc.save(); }); await flush(A);
    await open(B, 'Nova'); await L.goto(BASE + '/play/#sctest'); await sleep(300);
    const id = await A.evaluate(() => __sc.PID);
    await hold(L);
    await A.evaluate(() => { __sc.S.dust = 175; __sc.save(); });                         // A: +75 stardust
    await B.evaluate(() => { __sc.S.name = 'Nova'; __sc.S.free.star = (__sc.S.free.star || 0) + 1; __sc.save(); });   // B: +1 star egg
    await release(L); await flush(A); await flush(B); await sleep(200);
    const st = await rec(A, 'Nova'), kept = await recs(A, id);
    const bState = await B.evaluate(() => ({ paused: !!__sc.PAUSED[__sc.PID], modal: /Changed in another window/.test(document.querySelector('#overlay').textContent), egg: __sc.S.free.star || 0 }));
    check('S1 first save of two at the same moment is kept exactly (A: 175 stardust)', st.dust === 175 && (st.free.star || 0) === 0, { dust: st.dust, star: st.free.star });
    check('   the second window did not overwrite it; its change is kept as an unsaved copy', kept.length === 1 && JSON.parse(kept[0].json).free.star === 1 && JSON.parse(kept[0].json).dust === 100, kept.map(k => JSON.parse(k.json).free.star));
    check('   that window shows the conflict and pauses saving', bState.paused && bState.modal, bState);
    await B.evaluate(() => { __sc.S.dust = 9999; __sc.save(); }); await flush(B);
    check('   while paused it writes nothing', (await rec(A, 'Nova')).dust === 175);
    await B.evaluate(() => document.querySelector('[data-act=cfload]').click()); await sleep(200);
    check('   "Load the saved progress" loads the stored copy', await B.evaluate(() => __sc.S.dust === 175 && !__sc.PAUSED[__sc.PID]));
    await B.evaluate(() => { __sc.S.dust = 180; __sc.save(); }); await flush(B); await sleep(150);
    check('   later saves work normally again (B 180, and A picks it up)', (await rec(A, 'Nova')).dust === 180 && await A.evaluate(() => __sc.S.dust) === 180);
    // Recovery: Settings → Unsaved copies → Add as a separate player
    await B.evaluate(() => document.querySelector('[data-tab=settings]').click()); await sleep(200);
    const listed = await B.evaluate(() => document.body.innerText.includes('Unsaved copies'));
    await B.evaluate(() => document.querySelector('[data-act=recplayer]').click()); await sleep(300);
    const added = await reg(B);
    const copy = added.players.find(x => x.name === 'Nova 2');
    const copyRec = copy && await B.evaluate(id => JSON.parse(localStorage.getItem('sqc2.p.' + id)), copy.id);
    check('S1 recovery: the kept copy is listed in Settings and can become a separate player', listed && !!copyRec && copyRec.free.star === 1, { names: added.players.map(x => x.name) });
    const code = await B.evaluate(() => { document.querySelector('[data-act=reccode]').click(); return document.querySelector('#reccodeta').value; });
    check('   and exported as a Save Code that decodes', await B.evaluate(c => !!__sc.decodeSave(c) && __sc.decodeSave(c).free.star === 1, code));
    await ctx.close();
  }

  // S2. Two players on the same device save at the same moment: the shared player list keeps both updates.
  {
    const ctx = await newCtx(); const A = await page(ctx, 'A'), B = await page(ctx, 'B'), L = await page(ctx, 'L');
    await boot(A, 'One'); await boot(B, 'Two'); await open(A, 'One'); await L.goto(BASE + '/play/#sctest'); await sleep(300);
    await hold(L);
    await A.evaluate(() => { __sc.S.pets.push({ u: __sc.S.nu++, id: 'moon', sh: false, age: 0, xp: 0, nova: 0, nm: '', needs: [] }); __sc.save(); });
    await B.evaluate(() => { for (let k = 0; k < 2; k++) __sc.S.pets.push({ u: __sc.S.nu++, id: 'sun', sh: false, age: 0, xp: 0, nova: 0, nm: '', needs: [] }); __sc.save(); });
    await release(L); await flush(A); await flush(B);
    // Another tab's write reaches this tab's storage view a moment later (separate processes); wait up to 2 s for it.
    let one, two, t = 0; for (; t < 20; t++) { const r = await reg(A); one = r.players.find(x => x.name === 'One'); two = r.players.find(x => x.name === 'Two'); if (one.pets === 1 && two.pets === 2) break; await sleep(100); }
    check('S2 two players saving at once: both records and both list entries are updated', one.pets === 1 && two.pets === 2 && (await rec(A, 'One')).pets.length === 1 && (await rec(A, 'Two')).pets.length === 2, { one: one.pets, two: two.pets, waitedMs: t * 100 });
    await ctx.close();
  }

  // S3. A stale window after a reset elsewhere cannot undo the reset.
  {
    const ctx = await newCtx(); const A = await page(ctx, 'A'), B = await page(ctx, 'B'), L = await page(ctx, 'L');
    await boot(A, 'Reset'); await A.evaluate(() => { __sc.S.dust = 900; __sc.save(); }); await flush(A);
    await open(B, 'Reset'); await L.goto(BASE + '/play/#sctest'); await sleep(300);
    const id = await A.evaluate(() => __sc.PID);
    await A.evaluate(() => document.querySelector('[data-tab=settings]').click()); await sleep(150);
    await A.evaluate(() => document.querySelector('[data-act=reset]').click()); await sleep(100);
    await hold(L);
    await A.evaluate(() => document.querySelector('[data-act=resetyes]').click());           // reset queued first
    await B.evaluate(() => { __sc.S.dust = 950; __sc.save(); });                          // stale write queued second
    await release(L); await flush(A); await flush(B); await sleep(200);
    const st = await A.evaluate(id => JSON.parse(localStorage.getItem('sqc2.p.' + id)), id), kept = await recs(A, id);
    check('S3 reset stays reset: the stale window\'s write is refused', !st.onboarded && st.dust === 150 && st.gen === 1, { onboarded: st.onboarded, dust: st.dust, gen: st.gen });
    check('   its unsaved change (950) is kept for recovery', kept.length === 1 && JSON.parse(kept[0].json).dust === 950);
    await ctx.close();
  }

  // S4. A deleted player cannot come back: not by a stale save, not by repairing the list.
  {
    const ctx = await newCtx(); const A = await page(ctx, 'A'), B = await page(ctx, 'B'), L = await page(ctx, 'L');
    await boot(A, 'Keep'); await boot(B, 'Gone'); await open(A, 'Gone'); await L.goto(BASE + '/play/#sctest'); await sleep(300);
    const id = await A.evaluate(() => __sc.PID);
    await A.evaluate(() => document.querySelector('[data-tab=settings]').click()); await sleep(150);
    await A.evaluate(() => document.querySelector('[data-act=delp]').click()); await sleep(100);
    await hold(L);
    await A.evaluate(() => document.querySelector('[data-act=delyes]').click());
    await B.evaluate(() => { __sc.S.dust = 123; __sc.save(); });
    await release(L); await flush(A); await flush(B); await sleep(200);
    let r = await reg(A);
    check('S4 deleted player stays deleted after a stale save (tombstone)', !r.players.some(x => x.name === 'Gone') && !!r.dead[id] && !(await A.evaluate(id => localStorage.getItem('sqc2.p.' + id), id)), { names: r.players.map(x => x.name) });
    // simulate an orphan record appearing (e.g. a crashed write) and reload: repair must not re-list a tombstoned player
    await A.evaluate(id => localStorage.setItem('sqc2.p.' + id, JSON.stringify({ v: 1, onboarded: true, name: 'Gone', rev: 9, gen: 0 })), id);
    await A.reload(); await sleep(600);
    r = await reg(A);
    check('   list repair does not resurrect it', !r.players.some(x => x.name === 'Gone'));
    await ctx.close();
  }

  // S5. Queued writes across a player switch go to the right player.
  {
    const ctx = await newCtx(); const A = await page(ctx, 'A'), L = await page(ctx, 'L');
    await boot(A, 'First'); await L.goto(BASE + '/play/#sctest'); await sleep(300);
    const p1 = await A.evaluate(() => __sc.PID);
    await hold(L);
    await A.evaluate(() => { __sc.S.dust = 111; __sc.save(); document.querySelector('[data-tab=settings]').click(); });
    await sleep(100); await A.evaluate(() => document.querySelector('[data-act=newp]').click()); await sleep(150);
    // Since GitHub #15, New player first writes the queued save (switchPlayer → flushSaves), so the welcome screen
    // waits for the save lock. Check that, then release the lock and create the second player.
    const early = !!(await A.$('#ob-name'));
    await release(L); await A.waitForSelector('#ob-name', { timeout: 5000 });
    await A.fill('#ob-name', 'Second'); await A.evaluate(() => document.querySelector('[data-act=onboardgo]').click()); await sleep(100);
    await flush(A); await sleep(150);
    const r1 = await A.evaluate(id => JSON.parse(localStorage.getItem('sqc2.p.' + id)), p1), r2 = await rec(A, 'Second');
    check('S5 a write queued before switching players lands on the old player only', !early && r1.dust === 111 && r1.name === 'First' && r2.dust === 150 && r2.name === 'Second', { switchWaitedForSave: !early, first: r1.dust, second: r2.dust });
    await ctx.close();
  }

  // S6. Settings restore and welcome restore never overwrite another player; a stale window cannot undo a welcome restore.
  {
    const ctx = await newCtx(); const A = await page(ctx, 'A'), B = await page(ctx, 'B');
    await boot(A, 'Home'); await A.evaluate(() => { __sc.S.dust = 300; __sc.save(); }); await flush(A);
    const code = await A.evaluate(() => { const o = JSON.parse(JSON.stringify(__sc.S)); o.dust = 4321; o.name = 'Coded'; return btoa(unescape(encodeURIComponent(JSON.stringify(o)))); });
    await A.evaluate(() => document.querySelector('[data-tab=settings]').click()); await sleep(150);
    await A.fill('#loadcode', code); await A.evaluate(() => document.querySelector('[data-act=import]').click()); await flush(A); await sleep(150);
    check('S6 Settings restore adds a separate player and leaves the others alone', (await rec(A, 'Home')).dust === 300 && (await rec(A, 'Coded')).dust === 4321);
    await open(A, 'Home'); await open(B, 'Home'); await B.evaluate(() => { __sc.S.dust = 301; }); // B now has an unsaved change
    await A.evaluate(() => document.querySelector('[data-tab=settings]').click()); await sleep(100);
    await A.evaluate(() => document.querySelector('[data-act=reset]').click()); await sleep(80); await A.evaluate(() => document.querySelector('[data-act=resetyes]').click()); await flush(A); await sleep(150);
    // A now restores a code onto the reset player from the welcome screen
    await A.evaluate(() => document.querySelector('[data-act=obrestore]').click()); await sleep(100);
    await A.fill('#obcode', code); await A.evaluate(() => document.querySelector('[data-act=obrestorego]').click()); await flush(A); await sleep(200);
    await B.evaluate(() => __sc.save()); await flush(B); await sleep(150);
    const home = await A.evaluate(() => JSON.parse(localStorage.getItem('sqc2.p.' + __sc.PID)));
    check('   welcome restore replaces the player deliberately; the stale window cannot write over it', home.dust === 4321 && await B.evaluate(() => !!__sc.PAUSED[__sc.PID] || __sc.S.dust === 4321), { stored: home.dust });
    await ctx.close();
  }

  // S7. The real v6.1 page next to v6.2 on the same device.
  {
    const ctx = await newCtx(); const O = await page(ctx, 'old'), N = await page(ctx, 'new');
    await O.goto(BASE + '/old/play/#sctest'); await sleep(500);
    await O.fill('#ob-name', 'Legacy'); await O.click('[data-act=onboardgo]'); await sleep(300);
    await O.evaluate(() => { __sc.S.dust = 640; __sc.save(); });
    await N.goto(BASE + '/play/#sctest'); await sleep(700);
    const imp = await N.evaluate(() => ({ name: __sc.S.name, dust: __sc.S.dust, reg: JSON.parse(localStorage.getItem('sqc2.reg')) }));
    check('S7 first v6.2 start imports the v6.1 save once (same stardust)', imp.name === 'Legacy' && imp.dust === 640 && imp.reg.legacy && imp.reg.players.length === 1, { name: imp.name, dust: imp.dust });
    await N.evaluate(() => { __sc.S.dust = 700; __sc.save(); }); await flush(N);
    await O.evaluate(() => { __sc.S.dust = 655; __sc.S.free.star = 2; __sc.save(); });   // the old tab keeps playing
    await sleep(1300);
    const after = await N.evaluate(() => ({ mem: __sc.S.dust, stored: JSON.parse(localStorage.getItem('sqc2.p.' + __sc.PID)).dust }));
    check('   the old tab cannot overwrite v6.2 progress', after.mem === 700 && after.stored === 700, after);
    const asked = await N.evaluate(() => !document.querySelector('#overlay').hidden && /Progress from an older copy/.test(document.querySelector('#overlay').textContent));
    check('   v6.2 tells the player that an older copy saved progress after the update', asked);
    await N.evaluate(() => document.querySelector('[data-act=legacykeep]').click()); await sleep(300);
    const r = await reg(N), kept = r.players.find(x => x.name === 'Legacy 2');
    const kr = kept && await N.evaluate(id => JSON.parse(localStorage.getItem('sqc2.p.' + id)), kept.id);
    check('   "Add it as a separate player" keeps the old tab\'s progress without merging', !!kr && kr.dust === 655 && kr.free.star === 2 && (await rec(N, 'Legacy')).dust === 700, { names: r.players.map(x => x.name) });
    await N.reload(); await sleep(700);
    check('   it is not asked again, and the import does not run again', await N.evaluate(() => !/Progress from an older copy/.test(document.querySelector('#overlay').textContent) && JSON.parse(localStorage.getItem('sqc2.reg')).players.length === 2));
    await O.reload(); await sleep(600);
    check('   the old page still opens its own saves (rollback keeps working)', await O.evaluate(() => __sc.S.name === 'Legacy' && __sc.S.dust === 655));
    await ctx.close();
  }

  // S11. Boss access survives the move to v6.2: a v6.1 save with the Orbit 4 boss kept open, a save from before v6 whose old
  // gate was open, and a v6.1 Save Code. A new v6.2 player still has the intended gate: all six Orbit 4 lessons.
  {
    const ctx = await newCtx(); const O = await page(ctx, 'old'), N = await page(ctx, 'new');
    await O.goto(BASE + '/old/play/#sctest'); await sleep(500);
    await O.fill('#ob-name', 'Kept'); await O.click('[data-act=onboardgo]'); await sleep(300);
    const prog = st => { st.q = st.q || {}; for (let i = 0; i < 17; i++) st.q['4-' + i] = { b: 2 }; st.learn = Object.assign(st.learn || {}, { 'o4-falling': { s: 'learned', w: 1 } }); };
    await O.evaluate(p => { const S = __sc.S; (new Function('st', p))(S); S.gate6 = true; S.bossKeep = { 4: 1 }; __sc.save(); }, `(${prog})(st)`);
    // a save from before v6 (no gate6 flag): written in the old format the way v5 left it
    await O.evaluate(p => { const st = JSON.parse(JSON.stringify(__sc.S)); delete st.gate6; delete st.bossKeep; st.name = 'Older'; (new Function('st', p))(st);
      const id = 'pold' + Math.random().toString(36).slice(2, 7); localStorage.setItem('squishCosmos.player.' + id, JSON.stringify(st));
      const l = JSON.parse(localStorage.getItem('squishCosmos.players')); l.push({ id, name: 'Older', color: st.color, pets: 0, last: Date.now() }); localStorage.setItem('squishCosmos.players', JSON.stringify(l)); }, `(${prog})(st)`);
    // a v6.1 Save Code from before v6 (no gate6)
    const code = await O.evaluate(p => { const st = JSON.parse(JSON.stringify(__sc.S)); delete st.gate6; delete st.bossKeep; st.name = 'Coded'; (new Function('st', p))(st); return btoa(unescape(encodeURIComponent(JSON.stringify(st)))); }, `(${prog})(st)`);
    await O.close();
    await N.goto(BASE + '/play/#sctest'); await sleep(800);
    const gate = async name => { await N.evaluate(n => { const x = [...document.querySelectorAll('[data-act=pickp]')].find(b => b.querySelector('.nm').textContent.replace('🔒 ', '') === n); if (x) x.click(); }, name); await sleep(400);
      return N.evaluate(() => ({ name: __sc.S.name, open: __sc.bossOpen(4), keep: (__sc.S.bossKeep || {})[4] || 0, gate6: !!__sc.S.gate6 })); };
    const toPicker = async () => { await N.reload(); await sleep(800); };
    const k = await gate('Kept'); await toPicker(); const o = await gate('Older');
    check('S11 after the move to v6.2, the v6.1 save keeps its open Orbit 4 boss, and so does the pre-v6 save whose old gate was open', k.open && k.keep === 1 && o.open && o.keep === 1 && o.gate6, { k, o });
    await N.evaluate(() => document.querySelector('[data-tab=settings]').click()); await sleep(150);
    await N.fill('#loadcode', code); await N.evaluate(() => document.querySelector('[data-act=import]').click()); await flush(N); await toPicker();
    const c = await gate('Coded');
    check('   an old Save Code restored in v6.2 keeps boss access too', c.open && c.keep === 1, c);
    await N.evaluate(() => document.querySelector('[data-tab=settings]').click()); await sleep(150);
    await N.evaluate(() => document.querySelector('[data-act=newp]').click()); await sleep(200);
    await N.fill('#ob-name', 'Fresh'); await N.evaluate(() => document.querySelector('[data-act=onboardgo]').click()); await sleep(300);
    const f = await N.evaluate(p => { const S = __sc.S; (new Function('st', p))(S); return { open: __sc.bossOpen(4), gate6: !!S.gate6 }; }, `(${prog})(st)`);
    const f2 = await N.evaluate(() => { ['o4-gravity', 'o4-orbits', 'o4-tides', 'o4-routes', 'o4-relativity'].forEach(c => __sc.S.learn[c] = { s: 'learned', w: 1 }); return __sc.bossOpen(4); });
    check('   a new v6.2 player with the same progress still needs all six Orbit 4 lessons, and then the boss opens', f.gate6 && !f.open && f2, { f, allSix: f2 });
    await ctx.close();
  }

  // S8. No Web Locks: nothing is written, the player is told, and the Save Code still works.
  {
    const ctx = await newCtx(); await ctx.addInitScript(() => { try { Object.defineProperty(Navigator.prototype, 'locks', { get: () => undefined }); } catch (e) {} });
    const A = await page(ctx, 'nolock'); await A.goto(BASE + '/play/#sctest'); await sleep(900);
    await A.fill('#ob-name', 'NoLock'); await A.evaluate(() => document.querySelector('[data-act=onboardgo]').click()); await sleep(300);
    const st = await A.evaluate(() => ({ keys: Object.keys(localStorage).filter(k => k.startsWith('sqc2.')), bar: (document.getElementById('unsafeBar') || {}).textContent || '' }));
    await A.evaluate(() => document.querySelector('[data-tab=settings]').click()); await sleep(150);
    const code = await A.evaluate(() => { document.querySelector('[data-act=makecode]').click(); return document.querySelector('#savecode').value; });
    check('S8 without Web Locks no save data is written and a bar explains it', st.keys.length === 0 && /can't save safely/.test(st.bar), st);
    check('   the Save Code still works', await A.evaluate(c => !!__sc.decodeSave(c) && __sc.decodeSave(c).name === 'NoLock', code));
    await ctx.close();
  }

  // S9. Storage throws: a warning appears, the game keeps running, the Save Code still works.
  {
    const ctx = await newCtx(); const A = await page(ctx, 'quota');
    await boot(A, 'Quota');
    await A.evaluate(() => { Storage.prototype.setItem = function () { throw new Error('QuotaExceededError'); }; __sc.S.dust = 777; __sc.save(); }); await flush(A); await sleep(200);
    const t = await A.evaluate(() => [...document.querySelectorAll('.toast')].map(x => x.textContent).join(' '));
    await A.evaluate(() => document.querySelector('[data-tab=settings]').click()); await sleep(150);
    const code = await A.evaluate(() => { document.querySelector('[data-act=makecode]').click(); return document.querySelector('#savecode').value; });
    check('S9 a storage failure shows a warning and the Save Code still holds the latest progress', /isn't saving/.test(t) && await A.evaluate(c => __sc.decodeSave(c).dust === 777, code));
    await ctx.close();
  }

  // S10. A window closes before its locked write runs: the write-ahead journal is replayed at the next start.
  {
    const ctx = await newCtx(); const A = await page(ctx, 'A'), L = await page(ctx, 'L');
    await boot(A, 'Journal'); await L.goto(BASE + '/play/#sctest'); await sleep(300);
    const id = await A.evaluate(() => __sc.PID);
    await hold(L);
    await A.evaluate(() => { __sc.S.dust = 4444; __sc.save(); });     // queued behind the barrier, journaled at once
    await A.close();                                                  // the window goes away before writing
    await release(L); await sleep(200);
    const before = await L.evaluate(id => JSON.parse(localStorage.getItem('sqc2.p.' + id)).dust, id);
    const C = await page(ctx, 'C'); await C.goto(BASE + '/play/#sctest'); await sleep(700);
    const after = await C.evaluate(id => ({ stored: JSON.parse(localStorage.getItem('sqc2.p.' + id)).dust, mem: __sc.S.dust, journals: Object.keys(localStorage).filter(k => k.startsWith('sqc2.j.')).length }), id);
    check('S10 a change made just before a window closed is not lost: the next start replays it', before === 150 && after.stored === 4444 && after.mem === 4444, { before, ...after });
    await ctx.close();
  }
  {
    const ctx = await newCtx(); const A = await page(ctx, 'A'), B = await page(ctx, 'B'), L = await page(ctx, 'L');
    await boot(A, 'Journal2'); await open(B, 'Journal2'); await L.goto(BASE + '/play/#sctest'); await sleep(300);
    const id = await A.evaluate(() => __sc.PID);
    await hold(L);
    await A.evaluate(() => { __sc.S.dust = 111; __sc.save(); }); await A.close();
    await B.evaluate(() => { __sc.S.dust = 222; __sc.save(); });
    await release(L); await B.evaluate(() => __sc.flushSaves()); await sleep(200);
    const C = await page(ctx, 'C'); await C.goto(BASE + '/play/#sctest'); await sleep(700);
    const r = await C.evaluate(id => ({ stored: JSON.parse(localStorage.getItem('sqc2.p.' + id)).dust, kept: JSON.parse(localStorage.getItem('sqc2.rec.' + id) || '[]').map(c => JSON.parse(c.json).dust) }), id);
    check('   if another window saved first, the replayed change does not overwrite it; it is kept as an unsaved copy', r.stored === 222 && r.kept.includes(111), r);
    await ctx.close();
  }

  check('no page errors', errs.length === 0, errs);
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
