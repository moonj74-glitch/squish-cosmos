// Builds the normalized v7 content fixture, tools/v7-content.json, from:
//   1. the retained baseline: lessons, labs, checks and the mission bank of the frozen v6.2 game page
//      (tools/fixtures/v6.2-baseline.json, made by tools/extract-baseline.js; its SHA-256 is recorded);
//   2. the design packet docs/v7-design-packet.md: Part 3 map, Part 4 upgrades (Orbits 1-3), Part 6 (O5 L1-L2,
//      GPT's verbatim text), Parts 7-9 (Orbits 5-8);
//   3. Part 13's binding corrections and the build's documented additions (tools/v7-overrides.js), each with provenance.
// Every line of every lesson section must be consumed by the parser. Anything it cannot represent is reported and the
// script exits 1 (Part 13.3: "a parser unable to represent a section must fail visibly").
// Usage: node packet-to-fixture.js [--check]   (--check: build in memory and compare with the committed fixture)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const {safeCurriculumId,validateCurriculumIds} = require('./curriculum-ids');
const {validateSourceURLs} = require('./source-url');
const ROOT = path.resolve(__dirname, '..');
const PKT = path.join(ROOT, 'docs/v7-design-packet.md');
const BASE = path.join(__dirname, 'fixtures/v6.2-baseline.json');
const OUT = path.join(__dirname, 'v7-content.json');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const packetBuf = fs.readFileSync(PKT), base = JSON.parse(fs.readFileSync(BASE, 'utf8'));
const L = packetBuf.toString('utf8').split('\n');
const problems = [];
const fail = (where, msg) => problems.push(`${where}: ${msg}`);

// ---------- generic helpers ----------
const lineOf = s => L.findIndex(x => x.startsWith(s));
const partStart = n => lineOf(`## Part ${n}.`);
// indentation-aware list tree for a block of lines; paragraph lines become top-level nodes
function tree(lines, where) {
  const root = { ind: -1, kids: [] }, stack = [root];
  lines.forEach(({ s, n }) => {
    if (!s.trim()) return;
    const m = s.match(/^(\s*)(?:([-*])|(\d+)\.)\s+(.*)$/);
    const node = m ? { ind: m[1].length, num: m[3] ? +m[3] : null, text: m[4], kids: [], n } : { ind: s.match(/^\s*/)[0].length, para: true, text: s.trim(), kids: [], n };
    if (node.para && node.ind > 0) { // continuation line of the previous item
      const prev = stack[stack.length - 1]; if (prev === root) return fail(where, `line ${n + 1}: stray text "${s.trim().slice(0, 60)}"`);
      prev.text += ' ' + node.text; return;
    }
    while (stack.length > 1 && stack[stack.length - 1].ind >= node.ind) stack.pop();
    stack[stack.length - 1].kids.push(node); stack.push(node);
  });
  return root.kids;
}
const field = t => { const m = t.match(/^\*\*([^*]+?):?\*\*:?\s*(.*)$/); return m ? { label: m[1].replace(/:$/, '').trim(), text: m[2] } : null; };
function choice(t) {
  const m = t.match(/^([✓✗])\s+(.*)$/); if (!m) return null;
  const i = m[2].indexOf(' — ');
  return i < 0 ? { t: m[2].trim(), ok: m[1] === '✓', fb: null } : { t: m[2].slice(0, i).trim(), ok: m[1] === '✓', fb: m[2].slice(i + 3).trim() };
}
const unq = s => s.replace(/^[“"](.*)[”"]$/, '$1');
const ids = s => (s.match(/\d-\d+/g) || []);
const slidesOf = s => { const out = []; (s.match(/\d+(?:\s*[–-]\s*\d+)?/g) || []).forEach(p => { const [a, b] = p.split(/\s*[–-]\s*/).map(Number); for (let k = a; k <= (b || a); k++) out.push(k); }); return out; };
function sources(nodes, where) {
  return nodes.map(nd => {
    const t = nd.text, m = t.match(/^(.*?)(?::\s+(https?:\/\/\S+))?\s*\[([PSKG])(?::\s*([^\]]*))?\]\s*(?:\((.*)\))?$/);
    if (!m) { fail(where, `source not understood: "${t.slice(0, 80)}"`); return { raw: t }; }
    return { t: m[1].trim(), u: m[2] || null, tag: m[3], tagNote: m[4] || null, note: m[5] || null };
  });
}

// ---------- Part 3: the map ----------
const MAP = [];
{
  const a = partStart(3), b = partStart(4);
  for (let i = a; i < b; i++) {
    const m = L[i].match(/^\| L(\d+) \| (.+?) \| (o\d-[a-z]+) \| ([\d\-, ]+) \|$/);
    if (m) { const o = +m[3][1]; MAP.push({ o, n: +m[1], title: m[2].replace(/ \((GPT)\)$/, ''), id: m[3], qs: ids(m[4]) }); }
  }
  if (MAP.length !== 55) fail('Part 3', `expected 55 lessons in the map, found ${MAP.length}`);
}

// ---------- task parsing (Parts 4, 7-9) ----------
function task(nd, where) {
  let m = nd.text.match(/^\*\*\[([^\]]+)\]\*\*\s*(.*)$/) || nd.text.match(/^\[([^\]]+)\]\s*(.*)$/);
  if (!m) { fail(where, `task header not understood: "${nd.text.slice(0, 80)}"`); return null; }
  const tags = m[1].split(',').map(s => s.trim());
  const T = { tag: /^New/.test(tags[0]) ? 'New situation' : 'Guided practice', kindRaw: tags.slice(1).join(', '), kind: tags[1].split(' ')[0], steps: null, prompt: m[2], scene: null, choices: [], items: [], fields: Object.create(null) };
  if (/2 steps/.test(m[1])) T.steps = 2;
  const sm = T.prompt.match(/^\(scene `([^`]+)`\)\s*(.*)$/); if (sm) { T.scene = sm[1]; T.prompt = sm[2]; }
  nd.kids.forEach(k => {
    const c = choice(k.text); if (c) { if (k.kids.length) fail(where, 'choice with sub-items'); T.choices.push(c); return; }
    const f = field(k.text);
    if (f) { T.fields[f.label] = k.kids.length ? { text: f.text, sub: k.kids.map(x => { const mm = x.text.match(/^([^:"“]+?):\s*[“"](.*)[”"]$/); return mm ? { key: mm[1].trim(), text: mm[2] } : { text: unq(x.text) }; }) } : f.text; return; }
    const it = k.text.match(/^[“"]?(.+?)[”"]?\s+→\s+(.+)$/);
    if (it) { T.items.push({ t: it[1], to: it[2] }); return; }
    fail(where, `task line not understood: "${k.text.slice(0, 80)}"`);
  });
  return T;
}

// ---------- Parts 7-9: new lessons ----------
function newLesson(sec, where) {
  const nodes = tree(sec, where);
  const X = { slides: [], lab: null, checks: [], limits: [], testout: null, sources: [], fields: Object.create(null) };
  let block = 'head';
  nodes.forEach(nd => {
    if (nd.para) {
      const t = nd.text;
      if (/^\*\*Slides\*\*/.test(t)) { block = 'slides'; return; }
      if (/^\*\*Transfer checks\*\*/.test(t)) { block = 'checks'; return; }
      if (/^\*\*Assumptions and limits\*\*/.test(t)) { block = 'limits'; return; }
      if (/^\*\*Sources\*\*/.test(t)) { block = 'sources'; return; }
      let m = t.match(/^\*\*Test-out groups:?\*\*:?\s*(.*)$/);
      if (m) { const g = m[1].match(/A \{([^}]*)\},\s*B \{([^}]*)\}/); if (!g) fail(where, 'test-out groups not understood'); else X.testout = { A: ids(g[1]), B: ids(g[2]) }; block = 'none'; return; }
      m = t.match(/^\*\*(.+?)\*\* \(`([^`]+)`\)$/);
      if (m) { X.lab = { title: m[1], id: safeCurriculumId(m[2],'lab'), tasks: [], end: null }; block = 'lab'; return; }
      fail(where, `paragraph not understood: "${t.slice(0, 80)}"`); return;
    }
    if (block === 'head') {
      const f = field(nd.text); if (!f) return fail(where, `header line not understood: "${nd.text.slice(0, 60)}"`);
      if (f.label === 'Teaches') { X.teaches = Object.create(null); nd.kids.forEach(k => { const m = k.text.match(/^([\d\-, ]+):\s*slides?\s+(.*)$/); if (!m) return fail(where, `teaches line: ${k.text}`); ids(m[1]).forEach(id => X.teaches[id] = { slides: slidesOf(m[2]), text: m[2] }); }); }
      else { if (nd.kids.length) fail(where, `unexpected sub-items under ${f.label}`); X.fields[f.label] = f.text; }
      return;
    }
    if (block === 'slides') {
      const m = nd.text.match(/^`([^`]+)`(.*)$/); if (!m || !nd.num) return fail(where, `slide line: "${nd.text.slice(0, 60)}"`);
      const s = { n: nd.num, scene: m[1], desc: null, cap: null };
      let rest = m[2];
      if (/^:\s/.test(rest)) s.cap = rest.replace(/^:\s*/, ''); else s.desc = rest.replace(/^\s*(?:—\s*)?/, '').trim() || null;
      nd.kids.forEach(k => { const f = field(k.text) || (k.text.match(/^Caption:\s*(.*)$/) && { label: 'Caption', text: k.text.replace(/^Caption:\s*/, '') }); if (f && f.label === 'Caption') s.cap = f.text; else fail(where, `slide ${nd.num} line: "${k.text.slice(0, 60)}"`); });
      if (!s.cap) fail(where, `slide ${nd.num} has no caption`);
      if (s.n !== X.slides.length + 1) fail(where, `slide numbering jumps at ${s.n}`);
      X.slides.push(s); return;
    }
    if (block === 'lab') {
      if (nd.num) { const T = task(nd, where + ' lab task ' + nd.num); if (T) X.lab.tasks.push(T); return; }
      const f = field(nd.text);
      if (f && f.label === 'Lab end') { X.lab.end = f.text; return; }
      if (f && nd.kids.length) { X.lab.extra = X.lab.extra || []; X.lab.extra.push({ label: f.label, text: f.text, sub: nd.kids.map(k => k.text) }); return; }
      if (f) { X.lab.extra = X.lab.extra || []; X.lab.extra.push({ label: f.label, text: f.text }); return; }
      return fail(where, `lab line: "${nd.text.slice(0, 60)}"`);
    }
    if (block === 'checks') {
      const m = nd.text.match(/^`(x-o\dl\d-[abc])`\s+(.*?)\s*\(Teaches: (slides? [^)]*)\)$/);
      if (!m) return fail(where, `check line: "${nd.text.slice(0, 70)}"`);
      const C = { id: m[1], q: m[2], teaches: slidesOf(m[3]), teachesText: m[3], a: null, w: [], fb: Object.create(null), ex: null };
      nd.kids.forEach(k => { const c = choice(k.text); if (c) { if (c.ok) { C.a = c.t; if (c.fb) C.afb = c.fb; } else { C.w.push(c.t); C.fb[c.t] = c.fb; } return; } const f = field(k.text); if (f && f.label === 'Explanation') { C.ex = f.text; return; } fail(where, `check ${C.id} line: "${k.text.slice(0, 60)}"`); });
      X.checks.push(C); return;
    }
    if (block === 'limits') { if (nd.kids.length) fail(where, 'limits sub-items'); X.limits.push(nd.text); return; }
    if (block === 'sources') { X.sources.push(...sources([nd], where)); return; }
    fail(where, `line outside any block: "${nd.text.slice(0, 60)}"`);
  });
  return X;
}

// ---------- Part 4: upgrades for Orbits 1-3 ----------
function upLesson(sec, where) {
  const nodes = tree(sec, where);
  const X = { fields: Object.create(null), corrections: [], lab: null, checks: [], sources: [] };
  nodes.forEach(nd => {
    const f = field(nd.text); if (!f) return fail(where, `line not understood: "${nd.text.slice(0, 60)}"`);
    switch (f.label) {
      case 'Objective': case 'Quick refresher': case 'Limits slide': X.fields[f.label] = f.text; break;
      case 'Teaches': X.teaches = Object.create(null); nd.kids.forEach(k => { const m = k.text.match(/^([\d\-, ]+):\s*slides?\s+(.*)$/); if (!m) return fail(where, `teaches: ${k.text}`); ids(m[1]).forEach(id => X.teaches[id] = { slides: slidesOf(m[2]), text: m[2] }); }); break;
      case 'Correction': case 'Corrections': {
        if (/^none\.?$/.test(f.text)) break;
        const t = f.text; let m;
        if ((m = t.match(/^slide (\d+)\. Replace "([^"]+)" with "([^"]+)"(?:\s+(.*))?$/))) X.corrections.push({ slide: +m[1], kind: 'replace', from: m[2], to: m[3], note: m[4] || null, raw: t });
        else if ((m = t.match(/^slide (\d+)\. Replace it with: "([^"]+)"$/))) X.corrections.push({ slide: +m[1], kind: 'whole', to: m[2], raw: t });
        else fail(where, `correction not understood: "${t.slice(0, 80)}"`);
        break; }
      case 'Quick lab': {
        const m = f.text.match(/^(?:\(scene `([^`]+)`(?:[;,]\s*(.*))?\))?\s*$/);
        if (!m) fail(where, `quick lab header: "${f.text}"`);
        X.lab = { scene: m && m[1] || null, note: m && m[2] || null, tasks: nd.kids.map((k, i) => task(k, where + ' quick lab task ' + (i + 1))).filter(Boolean) };
        break; }
      case 'Transfer checks':
        nd.kids.forEach(k => {
          const m = k.text.match(/^`(x-o\dl\d-[abc])`\s+(.*?)\s*\(Teaches: (slides? [^)]*)\)$/);
          if (!m) return fail(where, `check line: "${k.text.slice(0, 70)}"`);
          const C = { id: m[1], q: m[2], teaches: slidesOf(m[3]), teachesText: m[3], a: null, w: [], fb: Object.create(null), ex: null };
          k.kids.forEach(z => { const c = choice(z.text); if (c) { if (c.ok) { C.a = c.t; if (c.fb) C.afb = c.fb; } else { C.w.push(c.t); C.fb[c.t] = c.fb; } return; } const ff = field(z.text); if (ff && ff.label === 'Explanation') { C.ex = ff.text; return; } fail(where, `check ${C.id}: "${z.text.slice(0, 60)}"`); });
          X.checks.push(C);
        }); break;
      case 'Sources': X.sources = sources(nd.kids, where); break;
      default: fail(where, `unknown field "${f.label}"`);
    }
  });
  return X;
}

// ---------- Part 6: GPT's verbatim O5 L1-L2 (different shape; kept verbatim, gaps filled in v7-overrides.js) ----------
function gptLesson(sec, where) {
  const X = { gpt: true, captions: [], checks: [], fields: Object.create(null), paras: [] };
  let mode = null, cur = null;
  sec.forEach(({ s }) => {
    const t = s.trim(); if (!t) return;
    let m;
    if ((m = t.match(/^\*\*Suggested stable lesson ID:\*\*/))) { X.fields.head = t; mode = null; return; }
    if (/^Approved caption\/narration content/.test(t)) { mode = 'caps'; return; }
    if (mode === 'caps' && (m = t.match(/^(\d+)\.\s+(?:Lab introduction:\s+)?[“"](.*)[”"]$/))) { X.captions.push({ n: +m[1], cap: m[2], lab: /Lab introduction/.test(t) }); return; }
    if ((m = t.match(/^\*\*(Visual\/lab|Limits\/source notes|Limits):\*\*\s*(.*)$/))) { X.fields[m[1]] = m[2]; mode = null; return; }
    if (/^Prediction tasks:/.test(t)) { mode = 'pred'; X.fields.predictionTasks = []; return; }
    if (mode === 'pred' && (m = t.match(/^-\s+(.*)$/))) { X.fields.predictionTasks.push(m[1]); return; }
    if (/^\*\*Transfer checks/.test(t)) { mode = 'checks'; return; }
    if (mode === 'checks' && (m = t.match(/^`(x-o5l[12]-[abc])`:\s+[“"](.*)[”"]$/))) { cur = { id: m[1], q: m[2], a: null, afb: null, w: [], fb: Object.create(null) }; X.checks.push(cur); return; }
    if (mode === 'checks' && (m = t.match(/^-\s+\*\*Correct:\*\*\s+(.*?)\s+Feedback:\s+[“"](.*)[”"]$/))) { cur.a = m[1].replace(/\.$/, ''); cur.afb = m[2]; return; }
    if (mode === 'checks' && (m = t.match(/^-\s+(.*?)\s+Feedback:\s+[“"](.*)[”"]$/))) { const w = m[1].replace(/\.$/, ''); cur.w.push(w); cur.fb[w] = m[2]; return; }
    if (/^Optional enrichment/.test(t)) { X.fields.optional = t; return; }
    X.paras.push(t);  // prose kept verbatim for reference (lab description etc.)
  });
  return X;
}

// ---------- walk the lesson sections ----------
const parsed = Object.create(null);
{
  const ends = i => { for (let j = i + 1; j < L.length; j++) if (/^(### |## |---$)/.test(L[j])) return j; return L.length; };
  for (let i = 0; i < L.length; i++) {
    const m = L[i].match(/^### O([1-8])-L(\d+)\s+(?:—\s+)?(.+?)(?:\s+\(`(o\d-[a-z]+)`\))?$/);
    if (!m) continue;
    const o = +m[1], n = +m[2], where = `O${o}-L${n}`;
    const sec = L.slice(i + 1, ends(i)).map((s, k) => ({ s, n: i + 1 + k }));
    const row = MAP.find(r => r.o === o && r.n === n);
    if (!row) { fail(where, 'not in the Part 3 map'); continue; }
    if (parsed[row.id]) { fail(where, 'section appears twice'); continue; }
    const kind = o <= 3 ? 'upgrade' : (o === 5 && n <= 2) ? 'gpt' : o === 4 ? 'orbit4' : 'new';
    if (kind === 'orbit4') continue;
    parsed[row.id] = { kind, title: m[3], idInHeading: m[4] || null, line: i + 1, data: kind === 'upgrade' ? upLesson(sec, where) : kind === 'gpt' ? gptLesson(sec, where) : newLesson(sec, where) };
  }
}

// ---------- assemble the normalized lessons ----------
const OV = require('./v7-overrides.js');
const baseL = Object.fromEntries(base.lessons.map(x => [x.id, x]));
const provenance = [];
const lessons = MAP.map(row => {
  const where = `O${row.o}-L${row.n}`, P = parsed[row.id], B = baseL[row.id];
  const out = { id: row.id, o: row.o, n: row.n, title: row.title, qs: row.qs };
  if (row.o === 4) {           // retained from the frozen v6.2 game (Part 5 repairs already applied there)
    if (!B) { fail(where, 'missing from baseline'); return out; }
    Object.assign(out, { source: 'baseline v6.2', objective: B.objective, refresher: B.prereq, guided: B.guided, slides: B.slides.map((s, k) => ({ n: k + 1, scene: s.scene, cap: s.cap, base: true })),
      labs: B.labs, checks: B.check, limits: B.limits, sources: B.sources });
    return out;
  }
  if (!P) { fail(where, 'no section in the packet'); return out; }
  if (P.idInHeading && P.idInHeading !== row.id) fail(where, `heading id ${P.idInHeading} differs from the map (${row.id})`);
  const D = P.data;
  if (P.kind === 'upgrade') {
    if (!B) { fail(where, 'missing from baseline'); return out; }
    const obj = D.fields.Objective || '';
    const slides = [{ n: 1, scene: 'title', cap: obj, add: 'Part 4.0 objective slide' }];
    B.slides.forEach((s, k) => slides.push({ n: k + 2, scene: s.scene, cap: s.cap, base: true }));
    D.corrections.forEach(c => {
      const s = slides[c.slide - 1]; if (!s || !s.base) return fail(where, `correction targets slide ${c.slide}, which is not an existing slide`);
      if (c.kind === 'whole') { provenance.push({ lesson: row.id, field: `slide ${c.slide} caption`, from: s.cap, to: c.to, by: 'Part 4 correction' }); s.cap = c.to; s.corrected = 'Part 4'; return; }
      if (!s.cap.includes(c.from)) return fail(where, `correction text not found on slide ${c.slide}: "${c.from}"`);
      const to = s.cap.replace(c.from, c.to); provenance.push({ lesson: row.id, field: `slide ${c.slide} caption`, from: s.cap, to, by: 'Part 4 correction' }); s.cap = to; s.corrected = 'Part 4';
    });
    slides.push({ n: slides.length + 1, scene: 'lab', cap: 'Quick lab. Make a prediction first, then try a new situation.', add: 'Part 4.0 quick lab slide' });
    slides.push({ n: slides.length + 1, scene: 'title', cap: D.fields['Limits slide'], add: 'Part 4.0 limits slide' });
    // Test-out groups: first half of the listed questions (rounded up) and the rest (Part 4.0)
    const h = Math.ceil(row.qs.length / 2);
    Object.assign(out, { source: 'baseline v6.2 + Part 4', lum: B.lum, terms: B.terms, objective: obj, refresher: D.fields['Quick refresher'], teaches: D.teaches,
      slides, labs: [{ id: row.id.replace(/^o\d-/, 'q-' + row.o + '-'), title: 'Quick lab', scene: D.lab.scene, note: D.lab.note, tasks: D.lab.tasks }],
      checks: D.checks, limits: [D.fields['Limits slide'].replace(/^Assumptions and limits:\s*/, '')], testout: { A: row.qs.slice(0, h), B: row.qs.slice(h) }, sources: D.sources });
    return out;
  }
  if (P.kind === 'new') {
    const f = D.fields;
    const cov = ids(f['Mission coverage'] || '');
    if (cov.join() !== row.qs.join()) fail(where, `mission coverage ${cov.join()} differs from the map ${row.qs.join()}`);
    Object.assign(out, { source: 'packet', objective: f.Objective, refresher: f['Quick refresher'], teaches: D.teaches, coverage: f['Mission coverage'],
      slides: D.slides, labs: D.lab ? [D.lab] : [], checks: D.checks, limits: D.limits, testout: D.testout, sources: D.sources });
    return out;
  }
  // Part 6 (GPT): verbatim captions and checks; the standard's missing pieces come from v7-overrides.js
  Object.assign(out, { source: 'Part 6 (GPT verbatim) + build additions', gpt: D });
  return out;
});

// ---------- apply Part 13 corrections and build additions ----------
const octx = { fail, provenance, ids, base }; OV.apply(lessons, octx);
const bankEdits = octx.bankEdits || [];
const bank = base.bank.map(q => ({ id: q.id, t: q.t, q: q.q, a: q.a, w: q.w, ex: q.ex }));
bankEdits.forEach(e => { const q = bank.find(x => x.id === e.id); if (!q) return fail('bank', `no question ${e.id}`); const n = q[e.field].split(e.from).length - 1; if (n !== 1) return fail('bank', `${e.id} ${e.field}: text found ${n} times`); q[e.field] = q[e.field].replace(e.from, e.to); });

// ---------- order tasks: the cards come from the packet's stated order ----------
// Most order tasks list their cards only in "Correct order" (or "Answer"). The cards are those entries, in that order,
// with the trailing period and any bracketed time or value removed (it would give the answer away). Recorded as provenance.
lessons.forEach(x => (x.labs || []).forEach(lb => lb.tasks.forEach((t, k) => {
  if (t.kind !== 'order' || (t.items && t.items.length)) return;
  const src = t.fields['Correct order'] || t.fields.Answer;
  const list = typeof src === 'string' ? src.replace(/\.\s*$/, '').split(src.includes('→') ? /\s*→\s*/ : /\s*,\s*/) : src && src.sub ? src.sub.map(s => s.text) : [];
  const cards = list.map(s => s.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\.\s*$/, '').trim()).filter(Boolean);
  if (cards.length < 3) return fail(`${x.id} task ${k + 1}`, 'order task without a usable "Correct order"/"Answer" list');
  t.items = cards.map((c, i) => ({ t: c, to: String(i + 1) }));
  provenance.push({ lesson: x.id, field: `lab task ${k + 1} order cards`, from: null, to: cards.join(' | '), by: 'build: cards taken from the task\'s stated order (bracketed values removed)' });
})));

// ---------- feedback lines written as  item placed under "bin": "text"  ----------
// Split them into a key (the item) and the text the player sees, so the quoted prefix is never shown.
lessons.forEach(x => (x.labs || []).forEach(lb => lb.tasks.forEach((t, k) => Object.entries(t.fields || {}).forEach(([name, v]) => {
  if (!v || !Array.isArray(v.sub)) return;
  v.sub.forEach(e => { const m = !e.key && /^(.+?) placed under "([^"]+)": "(.+)"$/.exec(e.text || ''); if (!m) return;
    provenance.push({ lesson: x.id, field: `lab task ${k + 1} ${name}`, from: e.text, to: m[3], by: 'build: feedback key split from its text' });
    e.key = m[1]; e.under = m[2]; e.text = m[3]; });
}))));

// ---------- validation: what the fixture promises ----------
const allQs = lessons.flatMap(x => x.qs || []);
if (allQs.length !== 244 || new Set(allQs).size !== 244) fail('coverage', `expected 244 unique mission ids, got ${allQs.length} (${new Set(allQs).size} unique)`);
const bankIds = base.bank.map(q => q.id); if (bankIds.some(id => !allQs.includes(id))) fail('coverage', 'a bank id is not in any lesson');
const xids = lessons.flatMap(x => (x.checks || []).map(c => c.id));
if (xids.length !== 165 || new Set(xids).size !== 165) fail('checks', `expected 165 unique transfer ids, got ${xids.length} (${new Set(xids).size} unique)`);
lessons.forEach(x => {
  const w = `O${x.o}-L${x.n}`;
  if (!x.slides || !x.slides.length) return fail(w, 'no slides');
  if (!/^Today's goal: /.test(x.slides[0].cap)) fail(w, 'slide 1 is not "Today\'s goal: …"');
  if (/Today's goal: Today's goal/.test(x.slides[0].cap)) fail(w, 'duplicated "Today\'s goal" prefix');
  x.slides.forEach(s => (s.cap || '').split(/(?<=[.!?])\s+(?=[A-Z0-9“"(])/).forEach(sent => { if (sent.length >= 200) fail(w, `slide ${s.n}: sentence of ${sent.length} characters`); }));
  (x.checks || []).forEach(c => {
    if (!c.a || c.w.length !== 3 || new Set([c.a, ...c.w]).size !== 4) fail(w, `${c.id}: needs one key and three distinct wrong options`);
    if (c.w.some(o => !c.fb[o])) fail(w, `${c.id}: a wrong option has no feedback`);
    if (!c.ex) fail(w, `${c.id}: no explanation`);
    if (!c.teaches || !c.teaches.length || c.teaches.some(n => n < 1 || n > x.slides.length)) fail(w, `${c.id}: Teaches slide out of range`);
  });
  if (!x.testout || !x.testout.A.length || !x.testout.B.length) fail(w, 'test-out groups missing');
  else if ([...x.testout.A, ...x.testout.B].sort().join() !== x.qs.slice().sort().join()) fail(w, 'test-out groups do not cover the lesson\'s questions');
  (x.labs || []).forEach(lb => lb.tasks.forEach((t, k) => { if (['order', 'sort', 'match'].includes(t.kind) && !(t.items || []).length) fail(w, `lab task ${k + 1} (${t.kind}) has no items`); }));
  if (x.o !== 4) {
    if (!x.limits || !x.limits.length) fail(w, 'no limits');
    if (!x.sources || !x.sources.length) fail(w, 'no sources');
    (x.labs || []).forEach(lb => { if (!lb.tasks.some(t => t.tag === 'New situation')) fail(w, 'lab has no New situation task'); });
    if (x.teaches) Object.keys(x.teaches).forEach(id => { if (!x.qs.includes(id)) fail(w, `Teaches names ${id}, which is not this lesson's`); });
    if (x.teaches && x.qs.some(id => !x.teaches[id])) fail(w, `Teaches has no slide for ${x.qs.filter(id => !x.teaches[id]).join(', ')}`);
  }
});

const fixture = {
  about: 'Normalized Squish Cosmos v7 content fixture. Built by tools/packet-to-fixture.js; do not edit by hand.',
  packet: { file: 'docs/v7-design-packet.md', sha256: sha(packetBuf), lines: L.length },
  baseline: { file: 'tools/fixtures/v6.2-baseline.json', page: base.source, pageSha256: base.sha256 },
  overridesFile: 'tools/v7-overrides.js', overridesSha256: sha(fs.readFileSync(path.join(__dirname, 'v7-overrides.js'))),
  counts: { lessons: lessons.length, missions: allQs.length, transfer: xids.length, newTransfer: xids.filter(id => !/^x-o4/.test(id)).length },
  lessons, bank, bankEdits, provenance,
};
validateCurriculumIds(fixture.lessons);
validateSourceURLs(fixture.lessons);
if (problems.length) { console.error(`packet-to-fixture: ${problems.length} problem(s)\n - ` + problems.join('\n - ')); process.exit(1); }
if (process.env.FIXTURE_DUMP) fs.writeFileSync(process.env.FIXTURE_DUMP, JSON.stringify(fixture, null, 1));
const json = JSON.stringify(fixture, null, 1) + '\n';
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (cur !== json) { console.error('packet-to-fixture --check: tools/v7-content.json is out of date'); process.exit(1); }
  console.log('fixture up to date'); process.exit(0);
}
fs.writeFileSync(OUT, json);
console.log(`v7-content.json: ${fixture.counts.lessons} lessons, ${fixture.counts.missions} mission ids, ${fixture.counts.transfer} transfer checks (${fixture.counts.newTransfer} new), ${provenance.length} recorded edits; packet sha256 ${fixture.packet.sha256.slice(0, 12)}…`);
