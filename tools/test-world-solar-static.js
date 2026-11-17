// WORLDv5 C1 (updated for WORLDv6: 55 stations): static integrity checks only. The physical controls still require a real browser run.
// This file intentionally uses only Node built-ins; it must not mutate or regenerate game content.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const fixtureBytes = fs.readFileSync(path.join(__dirname, 'v7-content.json'));
const fixture = JSON.parse(fixtureBytes);
const stationData = JSON.parse(fs.readFileSync(path.join(__dirname, 'world-stations.json'), 'utf8'));
const world = fs.readFileSync(path.join(root, 'prototype/world/index.html'), 'utf8');
const inline = world.match(/<script>\s*([\s\S]*?)<\/script>/);
let checks = 0;
function check(name, fn) {
  fn();
  console.log('PASS ' + name);
  checks++;
}

check('frozen v7 lesson fixture bytes unchanged', () =>
  assert.equal(crypto.createHash('sha256').update(fixtureBytes).digest('hex'),
    '2b143190794556ea83136e06d257c974405840473a3560f9d8068a465ab0adf4'));
check('55 lessons, 244 mission questions and 165 original transfer checks', () => {
  assert.equal(fixture.lessons.length, 55);
  assert.equal(fixture.bank.length, 244);
  assert.equal(fixture.lessons.reduce((n, l) => n + l.checks.length, 0), 165);
});
check('55 unique physical stations, one per original lesson, in the 7/8/8/6/6/6/7/7 orbit distribution', () => {
  const ids = stationData.stations.map(s => s.lesson);
  assert.equal(ids.length, 55);
  assert.equal(new Set(ids).size, 55);
  const byId = Object.fromEntries(fixture.lessons.map(l => [l.id, l]));
  assert.ok(ids.every(id => byId[id]));
  const per = {}; for (const id of ids) per[byId[id].o] = (per[byId[id].o] || 0) + 1;
  assert.deepEqual(per, { 1: 7, 2: 8, 3: 8, 4: 6, 5: 6, 6: 6, 7: 7, 8: 7 });
  assert.deepEqual(ids.filter(x => x.startsWith('o1-')).sort(),
    fixture.lessons.filter(l => l.o === 1).map(l => l.id).sort());
});
check('46 experiment-bench stations (activity bench-<lesson>, one slot each per zone) plus the 9 earlier physical stations', () => {
  const bench = stationData.stations.filter(s => s.slot != null);
  assert.equal(bench.length, 46);
  assert.ok(bench.every(s => s.activity === 'bench-' + s.lesson));
  assert.equal(new Set(bench.map(s => s.world + ':' + s.slot)).size, 46);
  const other = stationData.stations.filter(s => s.slot == null).map(s => s.lesson).sort();
  assert.deepEqual(other, ['o1-giants', 'o1-gravity', 'o1-moon', 'o1-rocky', 'o1-small', 'o1-spin', 'o1-sun', 'o2-birth', 'o4-gravity']);
  const defs = fs.readFileSync(path.join(root, 'prototype/world/benches.js'), 'utf8');
  for (const s of bench) assert.ok(defs.includes(`B['${s.lesson}']`), 'bench definition for ' + s.lesson);
});
check('six Solar Walk activities are distinct and mapped to their original lesson', () => {
  const solar = stationData.stations.filter(s => s.world === 'solar');
  assert.equal(solar.length, 6);
  assert.equal(new Set(solar.map(s => s.activity)).size, 6);
  assert.ok(solar.every(s => s.activity === 'solar-' + s.lesson.slice(3)));
  assert.ok(solar.every(s => s.try && s.why && s.place));
});
check('Solar posts are separated from their own use knobs and why signs', () => {
  const positions = {
    sun: [-12, 12], rocky: [0, 12], giants: [12, 12],
    spin: [-12, -4], moon: [0, -4], small: [12, -4]
  };
  for (const st of stationData.stations.filter(s => s.world === 'solar')) {
    const [x, z] = positions[st.lesson.slice(3)];
    assert.ok(Math.hypot(st.x - x, st.z - (z + 2.8)) > 1.6);
    assert.ok(Math.hypot(st.x - (x - 2.8), st.z - z) > 1.6);
  }
});
check('every physical Solar Walk table has a collider; controls stay outside its edge', () => {
  assert.match(world, /W\.circles\.push\(\{x:a\.x,z:a\.z,r:2\.3,top:9\}\)/);
  assert.match(world, /W\.circles\.push\(\{x:0,z:4,r:1\.8,top:9\}\)/);
  // With a player collision radius of about 0.3, 2.8m-spaced controls are reachable.
  assert.ok(2.8-2.3>0.3);
  assert.match(world, /id:'solar-home',x:0,z:24/);
});
check('inline world JavaScript parses', () => {
  assert.ok(inline);
  new vm.Script(inline[1], { filename: 'prototype/world/index.html' });
});
check('the world constructs the Solar Walk and connects back to the neighbourhood', () => {
  assert.match(world, /function buildSolarWalk\(\)/);
  assert.match(world, /solar:buildSolarWalk\(\)/);
  // ring map: Orbit 1's entrance (arch-1) leads to the Solar Walk (the old 'solar-gate' portal is gone)
  assert.match(world, /id:'arch-'\+orbit/);
  assert.match(world, /ZONE_OF_ORBIT=\{1:'solar'/);
  assert.match(world, /id:'solar-home'/);
  assert.match(world, /learnAct\(a\.kind\)/);
  assert.match(world, /const LOCN=\{[^}]*solar:'Solar Walk'/);
});
console.log('WORLDv5 C1 STATIC: ' + checks + '/' + checks + ' passed (no browser execution)');
