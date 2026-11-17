#!/usr/bin/env node
// WORLDv9 E5 bridge: copies the original game's lesson pictures, diagrams and 2D labs into the 3D world, verbatim.
// Source: squish-cosmos-site/play/index.html. Copied unchanged:
//   - the scene kit and the Orbit 1-3 lessons ("LEARN ZONE: animated lesson scenes" .. const LESSON=...);
//   - the probe launch model, the pilot lesson O4-L3, the lab engine, the Orbit 4 scenes and lessons
//     ("PROBE LAUNCH MODEL" .. up to "v7.0: THE COMPLETE CURRICULUM");
//   - v7.0: lesson data, narration (speakClean), the K7 kit, the extra task kinds, V7LAB and V7SLIDES for Orbits 1-8
//     (up to the v7Build(); call, which the wrapper makes);
//   - the game's esc, the lesson player's lpParams, and the narrator's speakChunks.
// Their styles are copied too (the lesson player and lab rules), scoped under .lessonart so they can't change the world's look.
// The code runs inside SQC_LESSONART(host): the host supplies only sfx, buzz, shuffle, the save and renderLP (esc is the game's own).
// One redirect, outside the copied code: the world's reader box (#lxBox) stands in for the game's #overlay scroller.
// Outputs: prototype/world/lessons.js (loaded when a lesson is first read) and prototype/world/speech.js (narration only,
// loaded at start: speakClean + speakChunks). `--check` fails if either is out of date.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = path.join(__dirname, '..'), SRC = path.join(R, 'squish-cosmos-site/play/index.html');
const OUT = path.join(R, 'prototype/world/lessons.js'), OUT2 = path.join(R, 'prototype/world/speech.js');
const src = fs.readFileSync(SRC, 'utf8'), lines = src.split('\n'), SHA = crypto.createHash('sha256').update(src).digest('hex');
const fail = (m) => { console.error('FAIL', m); process.exit(1); };
const idx = (re, from = 0) => { for (let i = from; i < lines.length; i++) if (re.test(lines[i])) return i; fail('not found: ' + re); };
function block(startRe) {
  const s = idx(startRe); let depth = 0, seen = false; const out = [];
  for (let i = s; i < lines.length; i++) { const L = lines[i]; out.push(L); let q = null;
    for (let k = 0; k < L.length; k++) { const c = L[k];
      if (q) { if (c === '\\') { k++; continue; } if (c === q) q = null; continue; }
      if (c === '"' || c === "'" || c === '`') { q = c; continue; }
      if (c === '{') { depth++; seen = true; } else if (c === '}') depth--; }
    if (seen && depth <= 0) return out.join('\n'); }
  fail('unbalanced: ' + startRe);
}
// ranges (by the game's own section markers)
const a0 = idx(/^\/\* =+ LEARN ZONE: animated lesson scenes/), a1 = idx(/^const LESSON=Object\.create\(null\);LESSONS\.forEach/, a0);
const c0 = idx(/^\/\* =+ PROBE LAUNCH MODEL/), d0 = idx(/^\/\* =+ v7\.0: THE COMPLETE CURRICULUM/, c0);
const e0 = idx(/^\/\* V7-O8:END \*\//, d0), vb = idx(/^v7Build\(\);$/, e0), ar = idx(/^\/\* =+ 3D FIRST-PERSON BOSS ARENA/, vb);
if (vb - e0 > 3 || ar - vb > 2) fail('unexpected code between V7-O8:END, v7Build() and the arena block');
const partA = lines.slice(a0, a1 + 1).join('\n'), partC = lines.slice(c0, d0).join('\n'), partD = lines.slice(d0, e0 + 1).join('\n');
const extra = [lines[idx(/^const esc=s=>String\(s\)\.replace/)], block(/^function speakChunks\(/), block(/^function lpParams\(/)].join('\n');
const n0 = idx(/^\/\* -+ narration: read symbols and formulas aloud/, d0), n1 = idx(/^\/\* -+ scene kit: shared drawing pieces/, n0);
const narration = lines.slice(n0, n1).join('\n');
for (const [re, what] of [[/function renderScene\(/, 'renderScene'], [/const LABS=Object\.create/, 'LABS'], [/function labPanelHTML\(/, 'labPanelHTML'], [/function probeMount\(/, 'probeMount'],
  [/const V7LAB=Object\.create/, 'V7LAB'], [/const V7SLIDES=Object\.create/, 'V7SLIDES'], [/function v7Build\(/, 'v7Build'], [/\/\* V7-O1:BEGIN/, 'V7-O1 region'], [/function speakClean\(/, 'speakClean'], [/const K7=\{/, 'K7']])
  if (!re.test(partA + partC + partD)) fail('missing in the copy: ' + what);
if (!/function speakClean\(/.test(narration)) fail('narration block has no speakClean');
// CSS: the root colours and fonts on .lessonart; every lesson-player, lab, scene and shared UI rule scoped under .lessonart
const cssEnd = idx(/^<\/style>/), root = block(/^:root\{/).replace(/^:root\{/, '.lessonart{');
const WANT = /prefers-reduced-motion|lp-|lab-|lab\b|k7|\.scn|probe-cv|\.fact|\.event|\.speech|whynot|wrongpick|^\s*\.(muted|small|eyebrow|row|btn|sronly)\b/;
function scope(css) {   // prefixes every selector (also inside @media) with .lessonart; #overlay (the game's popup) becomes .lessonart
  let out = '', i = 0, depth = 0, at = [];
  while (i < css.length) {
    const j = css.indexOf('{', i), k = css.indexOf('}', i);
    if (k !== -1 && (j === -1 || k < j)) { out += css.slice(i, k + 1); i = k + 1; depth--; at.pop(); continue; }
    if (j === -1) { out += css.slice(i); break; }
    const pre = css.slice(i, j), t = pre.trim();
    if (t.startsWith('@')) { out += pre + '{'; at.push('@'); }
    else { out += pre.replace(t, t.split(',').map((x) => { x = x.trim(); return x.startsWith('#overlay') ? x.replace(/^#overlay\b/, '.lessonart') : x.startsWith('.lessonart') ? x : '.lessonart ' + x; }).join(',')) + '{'; at.push('r'); }
    depth++; i = j + 1;
  }
  return out;
}
const rules = lines.slice(0, cssEnd).filter((L, i) => i > idx(/^<style>/) && WANT.test(L) && !/^\s*(:root|body|html)\b/.test(L));
const css = [root, scope(rules.join('\n'))].join('\n');
// privacy: the copied lesson code must not carry family or child names (the arena's family models are not part of it)
const all = partA + partC + partD + extra;
for (const bad of [/penny/i, /jason/i, /humanSVG/, /pennySpec/, /HUMANS\b/]) if (bad.test(all)) fail('privacy: lesson code contains ' + bad);
const head = `/* GENERATED by tools/build-world-lessons.js from squish-cosmos-site/play/index.html (sha256 ${SHA}).`;
const js = `${head}
   The original lesson pictures, diagrams and 2D labs (scene kit, K7, V7SLIDES, V7LAB, lab engine, probe, Orbit 1-8 lessons),
   copied unchanged. Do not edit: change the game and rebuild. The world calls SQC_LESSONART(host) once, on the first lesson read. */
window.SQC_LESSONS_CSS=${JSON.stringify(css)};
window.SQC_LESSONART=function(H){
const {sfx,buzz,shuffle,save,learnClear1,renderLP,ALLQ}=H;let S=H.S;const PID=null,PASSIVE=null;let LP=null;
// the world's reader box stands in for the game's #overlay (the lab scrolls it to show the next step); nothing else changes
const document=new Proxy(window.document,{get(t,k){if(k==='getElementById')return id=>t.getElementById(id==='overlay'?H.scroller:id);const v=t[k];return typeof v==='function'?v.bind(t):v;}});
${partA}
${extra}
${partC}
${partD}
v7Build();
return {LESSON,LESSONS,LABS,LABK,renderScene,lpParams,labOf,labState,labViewHTML,labPanelHTML,lpAltHTML,labAct,labInput,lpProbeHTML,lpProbeMount,lpProbeAct,probeMount,speakClean,speakChunks,kbNav,k7fbFor,k7fbList,
 get SCN_ALT(){return SCN_ALT;},get LP(){return LP;},set LP(v){LP=v;}};
};
`;
const js2 = `${head}
   Narration only: the original speakClean (formulas, units, powers of ten, roots, subscripts and Greek letters read as words)
   and speakChunks (sentence pieces of about 160 characters), copied unchanged. Do not edit: rebuild. */
window.SQC_SPEECH=(function(){
${narration}
${block(/^function speakChunks\(/)}
return {speakClean,speakChunks};})();
`;
if (process.argv.includes('--check')) {
  for (const [f, t] of [[OUT, js], [OUT2, js2]]) if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== t) fail(path.relative(R, f) + ' is out of date; run node tools/build-world-lessons.js');
  console.log(`OK: lessons.js and speech.js match the game's lessons (${(all.length / 1024).toFixed(0)} KB of code, ${(css.length / 1024).toFixed(0)} KB of styles)`);
} else {
  fs.writeFileSync(OUT, js); fs.writeFileSync(OUT2, js2);
  console.log(`wrote prototype/world/lessons.js ${(js.length / 1024).toFixed(0)} KB and speech.js ${(js2.length / 1024).toFixed(1)} KB (code ${(all.length / 1024).toFixed(0)} KB, css ${(css.length / 1024).toFixed(0)} KB)`);
}
