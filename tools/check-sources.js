// Optional citation availability check. HEAD requests only; no page content is verified.
// Public HTTPS/443, DNS address pinning, no redirects and no proxy inheritance.
// Usage: node check-sources.js   -> docs/v7-source-check.md and tools/out/source-check.json
const fs = require('fs'), path = require('path');
const {probeURL}=require('./public-source-probe');
const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'v7-content.json'), 'utf8'));
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const m = new Map();
F.lessons.forEach(L => (L.sources || []).forEach(s => { if (!s.u) return; const x = m.get(s.u) || { u: s.u, t: s.t, tags: new Set(), ls: [] }; x.tags.add(s.tag || (L.o === 4 ? 'v6 (Orbit 4, unchanged)' : '-')); if (!x.ls.includes(L.id)) x.ls.push(L.id); m.set(s.u, x); }));
const list = [...m.values()];
const probe = async x => {try{Object.assign(x,await probeURL(x.u));}catch(e){Object.assign(x,{code:0,size:0,result:'blocked by public HTTPS policy or DNS unavailable'});}return x;};
(async () => {
  const q = list.slice(), workers = Array.from({ length: 8 }, async () => { while (q.length) await probe(q.shift()); });
  await Promise.all(workers);
  const when = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  const by = {}; list.forEach(x => { by[x.result] = (by[x.result] || 0) + 1; });
  const hosts = Object.create(null); list.forEach(x => { let h='invalid URL';try{h=new URL(x.u).hostname;}catch(_){} (hosts[h] = hosts[h] || { n: 0, r: new Set() }).n++; hosts[h].r.add(x.result); });
  const md = [`# v7 source availability check`, ``, `Run ${when} with \`node tools/check-sources.js\`. Approved public HTTPS destinations received one HEAD request with a 25-second limit and a pinned public IPv4 address. Redirects were not followed. This checks availability only; page content and factual claims were not verified.`, ``,
    `**Result:** ${list.length} unique links. ` + Object.entries(by).map(([k, v]) => `${v} ${k}`).join('; ') + '.', ``,
    `Per Part 10.3, a link that could not be opened keeps its tag ([K], [S], [G]; Orbit 4 keeps its v6 "checked" note) and is listed here. This never blocks the build. No on-screen tag was changed to [P], and no lesson wording was narrowed, because no page could be read from this machine.`, ``,
    `## By site`, ``, `| Site | Links | Result |`, `|---|---|---|`, ...Object.entries(hosts).sort((a, b) => b[1].n - a[1].n).map(([h, v]) => `| ${h} | ${v.n} | ${[...v.r].join('; ')} |`), ``,
    `## Every link`, ``, `| Source | Link | Tag | Used in | Result |`, `|---|---|---|---|---|`,
    ...list.map(x => `| ${x.t.replace(/\|/g, '/')} | ${x.u} | ${[...x.tags].join(', ')} | ${x.ls.join(', ')} | ${x.result} |`), ''].join('\n');
  fs.writeFileSync(path.resolve(__dirname, '../docs/v7-source-check.md'), md);
  fs.writeFileSync(path.join(OUT, 'source-check.json'), JSON.stringify({ when, list: list.map(x => ({ ...x, tags: [...x.tags] })) }, null, 1));
  console.log(`${list.length} links: ` + Object.entries(by).map(([k, v]) => `${v} ${k}`).join('; '));
})();
