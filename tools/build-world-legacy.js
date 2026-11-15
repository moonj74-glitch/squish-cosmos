#!/usr/bin/env node
// WORLDv6 bridge #2: copies the original game's collection data into the 3D world, unchanged.
// It opens the real game (squish-cosmos-site/play/index.html, served on 127.0.0.1) with its own test hook and reads the
// values the game itself uses at run time: creatures (with each one's original artwork pre-rendered by the game's own
// squish() as SVG), eggs (with egg art), rarity tiers and labels, Egg Exam odds by score, shiny odds, the creature
// facts (ABOUT), bosses, orbits, scientist cards and the public-domain music. Output: prototype/world/legacy.js.
// Privacy: crew (family) entries and their art are left out, and the output is checked for family/child names.
// `--check` rebuilds in memory and compares everything except the SVG ids (the art is regenerated each run).
const fs = require('fs'), path = require('path'), http = require('http'), crypto = require('crypto');
const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/npm-tools/node_modules/playwright'); } })();
const R = path.join(__dirname, '..'), SITE = path.join(R, 'squish-cosmos-site'), OUT = path.join(R, 'prototype/world/legacy.js');
const src = fs.readFileSync(path.join(SITE, 'play/index.html')), SHA = crypto.createHash('sha256').update(src).digest('hex');
const fail = (m) => { console.error('FAIL', m); process.exit(1); };
function serve() { return new Promise((res) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(SITE, path.normalize(u === '/' ? '/index.html' : u));
  if (!f.startsWith(SITE + path.sep)) { r.writeHead(403); return r.end(); } fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); }
    // in this in-memory copy only, the test hook also hands out the game's own data tables (the file on disk is not changed)
    if (f.endsWith(path.join('play', 'index.html'))) { const t = d.toString('utf8'), k = 'window.__sc={'; if (t.split(k).length !== 2) return fail('test hook not found'); d = Buffer.from(t.replace(k, k + 'D_EGGS:EGGS,D_ODDS:ODDS_BY_SCORE,D_TIERS:TIERS,D_RAR:RAR,D_ABOUT:ABOUT,D_BOSSES:BOSSES,D_ORBITS:ORBITS,D_MUSIC:MUSIC_TRACKS,D_CR:CR,D_SHINY:shinyOdds,D_LUMBOSS:LUM_BOSS,D_ELEMENTS:ELEMENTS,D_RECIPES:RECIPES,D_NEEDS:NEEDS,D_AGES:AGES,D_AGE_AT:AGE_AT,D_STK:STK,D_STK_AGAIN:STK_AGAIN,D_LUMART:lumArt,D_LUMINIT:lumInit,D_SLANG_OPEN:SLANG_OPEN,D_SLANG_FACT:SLANG_FACT,D_HAP:HAP,')); }
    r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  s.listen(0, '127.0.0.1', () => res(s)); }); }
(async () => {
  const srv = await serve(), b = await chromium.launch(), pg = await b.newPage();
  await pg.goto(`http://127.0.0.1:${srv.address().port}/play/index.html#sctest`); await pg.waitForFunction(() => window.__sc && window.__sc.D_CR, null, { timeout: 30000 });
  const D = await pg.evaluate(() => {
    const X = window.__sc, CR = X.D_CR, HUMANS = X.HUMANS, ABOUT = X.D_ABOUT, EGGS = X.D_EGGS, squish = X.squish, eggSVG = X.eggSVG, MUSIC_TRACKS = X.D_MUSIC, TIERS = X.D_TIERS, RAR = X.D_RAR, ODDS_BY_SCORE = X.D_ODDS, BOSSES = X.D_BOSSES, ORBITS = X.D_ORBITS, LUMS = X.LUMS, shinyOdds = X.D_SHINY, LUM_BOSS = X.D_LUMBOSS, ELEMENTS = X.D_ELEMENTS, RECIPES = X.D_RECIPES;
    const strip = (o) => JSON.parse(JSON.stringify(o));
    const creatures = CR.filter((c) => c.cat !== 'crew' && !HUMANS[c.id]).map((c) => Object.assign(strip(c), { about: ABOUT[c.id] || null, svg: squish(c, { size: 120 }) }));
    const eggs = Object.fromEntries(Object.entries(EGGS).map(([k, e]) => [k, Object.assign(strip(e), { svg: eggSVG(k), svgs: [0, 1, 2].map((c) => eggSVG(k, c)) })]));
    const music = Object.fromEntries(Object.entries(MUSIC_TRACKS).map(([k, t]) => { const r = t.build(); return [k, { name: t.name, by: t.by, len: r.len, ev: r.ev.map((e) => [+e.t.toFixed(3), +e.f.toFixed(2), +e.d.toFixed(3), e.w, e.v, e.a]) }]; }));
    return { creatures, eggs, tiers: TIERS, rar: strip(RAR), odds: ODDS_BY_SCORE, shinyOdds: typeof shinyOdds === 'function' ? shinyOdds() : null,
      bosses: strip(BOSSES), orbits: strip(ORBITS), lums: LUMS.map((l) => Object.assign(strip(l), { init: X.D_LUMINIT(l), svg: X.D_LUMART(l, 150), svgLocked: X.D_LUMART(l, 150, true) })), lumBoss: strip(LUM_BOSS), music,
      elements: ELEMENTS.map((e) => Object.assign(strip(e), { svg: squish(e, { size: 120 }) })), recipes: strip(RECIPES), needs: strip(X.D_NEEDS), ages: strip(X.D_AGES), ageAt: strip(X.D_AGE_AT), stk: strip(X.D_STK), stkAgain: X.D_STK_AGAIN, chat: { open: strip(X.D_SLANG_OPEN), fact: strip(X.D_SLANG_FACT) }, hap: strip(X.D_HAP),
      fits: X.FITS.map((f) => Object.assign(strip(f), { svg: squish(CR.find((c) => c.id === 'moon'), { size: 120, fit: { [f.slot]: f.id } }) })) };
  });
  await b.close(); srv.close();
  // the contract: what the original game has, all of it
  const nC = D.creatures.length, eggKeys = Object.keys(D.eggs);
  if (eggKeys.join() !== 'solar,star,light,gravity,galaxy,cosmos,formula,phd') fail('eggs ' + eggKeys);
  if (!D.creatures.find((c) => c.id === 'cuddlefox' && c.rar === 'cosmic')) fail('Cuddle Fox missing');
  for (const k of eggKeys) for (const t of D.tiers.slice(0, 5)) if (!D.creatures.some((c) => c.egg === k && c.rar === t)) fail(`egg ${k} has no ${t} creature`);
  if (D.odds.length !== 6 || D.odds.some((r) => Math.abs(r.reduce((a, x) => a + x, 0) - 100) > 1e-6)) fail('odds rows must sum to 100');
  if (Object.keys(D.bosses).length !== 8) fail('bosses ' + Object.keys(D.bosses).length);
  if (D.elements.map((e) => e.k).join() !== 'H,He,C,O,Si,Fe,NS,Au') fail('elements ' + D.elements.map((e) => e.k));
  if (D.recipes.length !== 7 || D.recipes.some((r) => !D.elements.find((e) => e.k === r.to))) fail('recipes');
  if (D.fits.length !== 12 || D.fits.some((f) => !['head', 'face', 'neck'].includes(f.slot) || !(f.cost > 0))) fail('outfits');
  if (D.lums.length !== 22 || D.lums.some((l) => !/^<svg/.test(l.svg) || !/^<svg/.test(l.svgLocked) || !l.init)) fail('scientist cards');
  if (!(D.chat.open.length >= 5) || !(D.chat.fact.length >= 10) || [...D.chat.open, ...D.chat.fact].some((t) => typeof t !== 'string' || !t.trim())) fail('creature chat lines');
  if (!D.hap || !Array.isArray(D.hap.good)) fail('haptic patterns');
  if (D.ages.length !== 6 || D.ageAt.length !== 6 || Object.keys(D.needs).length !== 8) fail('ages/needs');
  // privacy: no family or child names, no crew art
  const txt = JSON.stringify(D);
  for (const bad of [/penny/i, /jason/i, /\{me\}/, /\{dad\}/, /\{mom\}/, /\{bro\}/, /humanSVG/]) if (bad.test(txt)) fail('privacy: output contains ' + bad);
  const data = Object.assign({ sourceSha256: SHA, counts: { creatures: nC, eggs: eggKeys.length, bosses: 8, lums: D.lums.length, music: Object.keys(D.music).length, elements: 8, recipes: 7 } }, D);
  const js = `/* GENERATED by tools/build-world-legacy.js from squish-cosmos-site/play/index.html (sha256 ${SHA}).
   The original game's own run-time values: ${nC} creatures (crew/family left out) with their original art, 8 eggs, odds, bosses,
   scientist cards and music. Do not edit: rebuild. */
window.SQC_LEGACY=${JSON.stringify(data)};\n`;
  const noSvg = (s) => s.replace(/"(svg[A-Za-z]*)":"(?:[^"\\]|\\.)*"/g, '"$1":""');
  if (process.argv.includes('--check')) {
    const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''; if (noSvg(cur) !== noSvg(js)) fail('prototype/world/legacy.js is out of date; run node tools/build-world-legacy.js');
    console.log(`OK: legacy.js matches the game (${nC} creatures, 8 eggs, 8 bosses, ${D.lums.length} scientist cards, ${Object.keys(D.music).length} music tracks)`);
  } else { fs.writeFileSync(OUT, js); console.log(`wrote prototype/world/legacy.js ${(js.length / 1024).toFixed(0)} KB: ${nC} creatures, 8 eggs, 8 bosses, ${D.lums.length} scientist cards, ${Object.keys(D.music).length} music tracks`); }
})().catch((e) => fail(e.message));
