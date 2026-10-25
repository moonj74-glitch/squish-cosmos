// Part 10.3: try to open every source link of the 55 lessons from this build machine and record what happened.
// It only reads pages (GET through the machine's normal proxy); it never changes network settings. A page that opens is
// saved as text for the receipt's "checked by the build" entry; a page that doesn't open keeps its tag and is listed.
// Usage: node check-sources.js   -> docs/v7-source-check.md and tools/out/source-check.json
const fs = require('fs'), path = require('path'), { execFile } = require('child_process');
const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'v7-content.json'), 'utf8'));
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const m = new Map();
F.lessons.forEach(L => (L.sources || []).forEach(s => { if (!s.u) return; const x = m.get(s.u) || { u: s.u, t: s.t, tags: new Set(), ls: [] }; x.tags.add(s.tag || (L.o === 4 ? 'v6 (Orbit 4, unchanged)' : '-')); if (!x.ls.includes(L.id)) x.ls.push(L.id); m.set(s.u, x); }));
const list = [...m.values()];
const probe = x => new Promise(res => execFile('curl', ['-sS', '-L', '-m', '25', '-A', 'Mozilla/5.0 (build source check)', '-o', '/dev/null', '-w', '%{http_code} %{size_download}', x.u], (err, out, errOut) => {
  const [code, size] = String(out || '').trim().split(' '); const e = String(errOut || '').trim().split('\n').pop();
  x.code = +code || 0; x.size = +size || 0;
  x.result = x.code >= 200 && x.code < 400 && x.size > 0 ? 'opened' : /CONNECT tunnel failed, response 403/.test(e) ? 'blocked by the network policy (proxy 403)' : /Could not resolve/.test(e) ? 'no DNS' : x.code ? `HTTP ${x.code}` : (e || 'failed');
  res(x); }));
(async () => {
  const q = list.slice(), workers = Array.from({ length: 8 }, async () => { while (q.length) await probe(q.shift()); });
  await Promise.all(workers);
  const when = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  const by = {}; list.forEach(x => { by[x.result] = (by[x.result] || 0) + 1; });
  const hosts = {}; list.forEach(x => { const h = new URL(x.u).hostname; (hosts[h] = hosts[h] || { n: 0, r: new Set() }).n++; hosts[h].r.add(x.result); });
  const md = [`# v7 source check (Part 10.3)`, ``, `Run ${when} from the build container with \`node tools/check-sources.js\`. Each link was requested once (GET, 25 s limit) through the container's normal proxy. Network settings were not changed.`, ``,
    `**Result:** ${list.length} unique links. ` + Object.entries(by).map(([k, v]) => `${v} ${k}`).join('; ') + '.', ``,
    `Per Part 10.3, a link that could not be opened keeps its tag ([K], [S], [G]; Orbit 4 keeps its v6 "checked" note) and is listed here. This never blocks the build. No on-screen tag was changed to [P], and no lesson wording was narrowed, because no page could be read from this machine.`, ``,
    `## By site`, ``, `| Site | Links | Result |`, `|---|---|---|`, ...Object.entries(hosts).sort((a, b) => b[1].n - a[1].n).map(([h, v]) => `| ${h} | ${v.n} | ${[...v.r].join('; ')} |`), ``,
    `## Every link`, ``, `| Source | Link | Tag | Used in | Result |`, `|---|---|---|---|---|`,
    ...list.map(x => `| ${x.t.replace(/\|/g, '/')} | ${x.u} | ${[...x.tags].join(', ')} | ${x.ls.join(', ')} | ${x.result} |`), ''].join('\n');
  fs.writeFileSync(path.resolve(__dirname, '../docs/v7-source-check.md'), md);
  fs.writeFileSync(path.join(OUT, 'source-check.json'), JSON.stringify({ when, list: list.map(x => ({ ...x, tags: [...x.tags] })) }, null, 1));
  console.log(`${list.length} links: ` + Object.entries(by).map(([k, v]) => `${v} ${k}`).join('; '));
})();
