// Runs the 3D world prototype's checks one suite at a time (in parallel they slow each other and timing checks can fail),
// then prints one summary line per suite. Works on Windows, macOS and Linux.
//   node tools/run-world-tests.js            all suites (about an hour in a cloud container; less with a real graphics chip)
//   node tools/run-world-tests.js best nav   only the named suites (tools/test-world-<name>.js)
// First it checks that the four generated files still match the original game (the build scripts' --check).
// Note: several suites save screenshots into prototype/world/screenshots/, so git will show those files as changed.
const { spawnSync } = require('child_process'), path = require('path');
const TOOLS = __dirname;
const ALL = ['best', 'nav', 'solar-static', 'zones', 'benches', 'bosses', 'missions', 'settings', 'repairs', 'from2d', 'arena', 'outfits', 'pets', 'curriculum', 'iphone', 'lessons', 'proto'];
const want = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
const run = (file, args = []) => { const r = spawnSync(process.execPath, [path.join(TOOLS, file), ...args], { cwd: TOOLS, encoding: 'utf8', maxBuffer: 1 << 28 });
  const out = ((r.stdout || '') + (r.stderr || '')).trim().split(/\r?\n/); return { code: r.status, out }; };
let bad = 0; const lines = [];
for (const b of ['curriculum', 'legacy', 'arena', 'lessons']) { const r = run(`build-world-${b}.js`, ['--check']); const last = r.out[r.out.length - 1] || ''; if (r.code !== 0) bad++; lines.push(`${r.code === 0 ? 'ok  ' : 'FAIL'} bridge ${b}: ${last.slice(0, 110)}`); console.log(lines[lines.length - 1]); }
for (const s of want) { const t0 = Date.now(); const r = run(`test-world-${s}.js`); const fails = r.out.filter((l) => /^FAIL/.test(l)); const sum = [...r.out].reverse().find((l) => /passed|PASS|failed/i.test(l)) || r.out[r.out.length - 1] || '';
  if (r.code !== 0) bad++; lines.push(`${r.code === 0 ? 'ok  ' : 'FAIL'} ${s} (${Math.round((Date.now() - t0) / 1000)} s): ${sum.slice(0, 110)}`); console.log(lines[lines.length - 1]); for (const f of fails) console.log('       ' + f.slice(0, 300)); }
console.log('\n' + (bad ? `SOME CHECKS FAILED (${bad} suite${bad > 1 ? 's' : ''})` : 'EVERYTHING PASSED') + ' — Chromium only; not Safari or a real phone.');
process.exit(bad ? 1 : 0);
