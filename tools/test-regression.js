const { chromium, devices } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const URL = 'file://'+require('path').resolve(__dirname,'../squish-cosmos-site/play/index.html')+'#sctest';
const OUT = require('path').join(__dirname,'out')+'/';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 900, height: 1000 } });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  pg.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text()); });
  await pg.goto(URL); await pg.waitForTimeout(600);
  // onboard with PIN
  await pg.fill('#ob-name', 'Tester'); await pg.fill('#ob-pin', '1234');
  await pg.click('[data-act=onboardgo]'); await pg.waitForTimeout(400);
  // lessons sanity
  const ls = await pg.evaluate(() => __sc.LESSONS.map(L => [L.id, (L.qids || L.terms).length, L.qs.length, L.slides.length]));   // v7 lessons list their questions as qids
  const bad = ls.filter(x => x[1] !== x[2]); console.log('lessons', ls.length, 'slides', ls.reduce((a, x) => a + x[3], 0), 'term mismatches', JSON.stringify(bad));
  const cover = await pg.evaluate(() => { const out = {}; [1, 2, 3].forEach(o => { const ids = new Set(__sc.LESSONS.filter(L => L.o === o).flatMap(L => L.qs.map(q => q.id))); out[o] = [ids.size, __sc.ALLQ[o].length]; }); return out; });
  console.log('coverage', JSON.stringify(cover));
  // scene contact sheets
  const n = await pg.evaluate(() => { const all = []; __sc.LESSONS.forEach(L => L.slides.forEach((s, i) => { const p = Object.assign({}, s[1]); if (s[3]) p[s[3].k] = s[3].v; all.push([L.id + ':' + i, s[0], p]); })); window.__all = all; return all.length; });
  for (let page = 0; page * 24 < n; page++) {
    await pg.evaluate((page) => { const d = document.createElement('div'); d.id = 'sheet'; d.style.cssText = 'position:fixed;inset:0;z-index:999;background:#000;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:4px;overflow:hidden'; d.innerHTML = window.__all.slice(page * 24, page * 24 + 24).map(([id, k, p]) => `<div style="position:relative"><div style="aspect-ratio:16/10">${__sc.renderScene(k, p)}</div><span style="position:absolute;left:2px;top:0;color:#0f0;font:10px monospace">${id} ${k}</span></div>`).join(''); const old = document.getElementById('sheet'); if (old) old.remove(); document.body.appendChild(d); d.querySelectorAll('svg').forEach(s => { s.style.width = '100%'; s.style.height = '100%'; }); }, page);
    await pg.waitForTimeout(1500);
    await pg.screenshot({ path: OUT + `sheet${page}.png` });
  }
  await pg.evaluate(() => document.getElementById('sheet').remove());
  // Learn tab + lesson flow
  await pg.click('#tabs [data-tab=learn]'); await pg.waitForTimeout(300);
  await pg.screenshot({ path: OUT + 'learn.png', fullPage: false });
  await pg.click('[data-act=lesson][data-c="o1-gravity"]'); await pg.waitForTimeout(300);
  // v7 lessons have more slides: move on until the "Try it" slider shows, then on to the finish screen
  for (let i = 0; i < 12 && !(await pg.$('#lpRange')); i++) { await pg.click('[data-act=lpnext]'); await pg.waitForTimeout(200); }
  await pg.$eval('#lpRange', el => { el.value = 90; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await pg.waitForTimeout(300); await pg.screenshot({ path: OUT + 'lesson_try.png' });
  for (let i = 0; i < 16 && !(await pg.$('[data-act=lcheck]')); i++) { await pg.click('[data-act=lpnext]'); await pg.waitForTimeout(200); }
  await pg.screenshot({ path: OUT + 'lesson_end.png' });
  await pg.click('[data-act=lcheck]');
  for (let k = 0; k < 3; k++) { await pg.waitForTimeout(150); const ok = await pg.evaluate(() => { const L = __sc.LQ; const q = L.qs[L.i].q; return L.opts.indexOf(q.a); }); await pg.waitForTimeout(420); await pg.click(`[data-act=lqans][data-i="${ok}"]`); await pg.click('[data-act=lqnext]'); }
  await pg.waitForTimeout(300); await pg.screenshot({ path: OUT + 'check_done.png' });
  console.log('learn state', JSON.stringify(await pg.evaluate(() => [__sc.S.learn, __sc.S.lum, __sc.S.dust])));
  // test out of orbit 1 with all right
  await pg.click('[data-act=ldone]'); await pg.waitForTimeout(200);
  await pg.click('[data-act=ltestorbit][data-o="1"]');
  while (await pg.evaluate(() => !!__sc.LQ)) { const ok = await pg.evaluate(() => { const L = __sc.LQ; return L.opts.indexOf(L.qs[L.i].q.a); }); await pg.waitForTimeout(420); await pg.click(`[data-act=lqans][data-i="${ok}"]`); await pg.click('[data-act=lqnext]'); }
  await pg.waitForTimeout(300); await pg.screenshot({ path: OUT + 'testout_done.png' });
  console.log('orbit1 clear', await pg.evaluate(() => __sc.LESSONS.filter(L => L.o === 1).map(L => (__sc.S.learn[L.id] || {}).s).join(',')));
  // lum card
  await pg.click('[data-act=lumnew]').catch(() => { });
  await pg.waitForTimeout(200); await pg.screenshot({ path: OUT + 'lumcard.png' });
  await pg.evaluate(() => { document.querySelector('[data-act=close]')?.click(); });
  // test out orbit 2 with failures on first concept
  await pg.click('#tabs [data-tab=learn]'); await pg.waitForTimeout(200);
  await pg.click('[data-act=ltestorbit][data-o="2"]');
  let first = true;
  while (await pg.evaluate(() => !!__sc.LQ)) { const r = await pg.evaluate(() => { const L = __sc.LQ; const it = L.qs[L.i]; return [L.opts.indexOf(it.q.a), it.cid]; }); const pick = r[1] === 'o2-shine' ? (r[0] + 1) % 4 : r[0]; await pg.waitForTimeout(420); await pg.click(`[data-act=lqans][data-i="${pick}"]`); await pg.click('[data-act=lqnext]'); }
  console.log('orbit2', await pg.evaluate(() => __sc.LESSONS.filter(L => L.o === 2).map(L => L.id + '=' + (__sc.S.learn[L.id] || {}).s).join(',')));
  await pg.evaluate(() => { document.querySelector('[data-act=ldone]')?.click(); });
  // Pet + outfits + unequip
  await pg.evaluate(() => { const S = __sc.S; S.dust = 5000; S.pets.push({ u: S.nu++, id: 'moon', sh: false, age: 3, xp: 30, nova: 0, nm: '', needs: [] }); S.active = S.pets[S.pets.length - 1].u; });
  await pg.click('#tabs [data-tab=pets]'); await pg.waitForTimeout(200);
  await pg.click('[data-act=outfits]'); await pg.waitForTimeout(300);
  await pg.click('[data-act=fitbuy][data-f=bow]'); await pg.waitForTimeout(150);
  await pg.click('[data-act=fitbuy][data-f=shades]'); await pg.waitForTimeout(150);
  await pg.click('[data-act=fitbuy][data-f=scarf]'); await pg.waitForTimeout(250);
  await pg.screenshot({ path: OUT + 'outfits.png' });
  await pg.click('[data-act=close]');
  await pg.click('#tabs [data-tab=world]'); await pg.waitForTimeout(900);
  await pg.evaluate(() => { const G = __sc.G; if (G.crit[0]) { G.chat = { k: G.crit[0], a: 'Omgomgomggg! You wanna learn some cool things?', b: 'Bestie, the Sun is literally 99.8% of the solar system\'s mass. Main character energy fr.', t: 3 }; G.crit[0].x = G.petx + 140; G.crit[0].y = G.pety; G.crit[0].tx = G.crit[0].x; G.crit[0].ty = G.crit[0].y; } });
  await pg.waitForTimeout(400); await pg.screenshot({ path: OUT + 'world_chat.png' });
  await pg.click('#tabs [data-tab=pets]'); await pg.click('[data-act=unequip]'); await pg.waitForTimeout(200);
  console.log('active after unequip', await pg.evaluate(() => [__sc.S.active, __sc.S.petHome]));
  // music
  await pg.evaluate(() => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  await pg.waitForTimeout(500);
  console.log('music timer', await pg.evaluate(() => !!__sc.MUS.timer), 'track', await pg.evaluate(() => __sc.MUS.trk));
  await pg.click('#tabs [data-tab=settings]'); await pg.waitForTimeout(200); await pg.screenshot({ path: OUT + 'settings.png', fullPage: true });
  // second player + pin gate
  await pg.click('[data-act=newp]'); await pg.waitForTimeout(200);
  await pg.fill('#ob-name', 'tester'); await pg.click('[data-act=onboardgo]'); await pg.waitForTimeout(200);
  console.log('dup name blocked', await pg.evaluate(() => !__sc.S.onboarded));
  await pg.fill('#ob-name', 'Friend'); await pg.click('[data-act=onboardgo]'); await pg.waitForTimeout(300);
  await pg.reload(); await pg.waitForTimeout(600);
  await pg.screenshot({ path: OUT + 'picker.png' });
  const lockId = await pg.evaluate(() => JSON.parse(localStorage.getItem('sqc2.reg')).players.find(x => x.lock).id);
  await pg.click(`[data-act=pickp][data-id="${lockId}"]`); await pg.waitForTimeout(200);
  await pg.fill('#pin-in', '9999'); await pg.click('#pin-go'); await pg.waitForTimeout(200);
  console.log('wrong pin msg', await pg.textContent('#pin-err'));
  await pg.fill('#pin-in', '1234'); await pg.press('#pin-in', 'Enter'); await pg.waitForTimeout(400);
  console.log('entered as', await pg.evaluate(() => __sc.S.name), 'petHome persisted', await pg.evaluate(() => [__sc.S.active, __sc.S.petHome, __sc.S.pets.length]));
  console.log('ERRORS', errs.length, errs.slice(0, 20).join('\n'));
  await b.close();
})();
