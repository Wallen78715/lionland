// LL-WORLD-002 §003 — THE MEASUREMENT TOOL MUST DEMONSTRATE THAT IT MEASURES
// THE CLAIMED PROPERTY.
//
// This census has been wrong three times. Each defect is a named case here, so
// the instrument cannot quietly regress into any of them again.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const reach = require('../openworld/reach.js');

test('DEFECT 1 — duplicate basenames are told apart by exact path', () => {
  const a = reach.audit();
  assert.ok(a.duplicate_basenames.length >= 4,
    'the repository really does have duplicate basenames: '+a.duplicate_basenames.join(','));
  for (const id of ['captain','communication','history','safety'])
    assert.ok(a.duplicate_basenames.includes(id), id+' should be a known duplicate');
  // the two safety files must receive INDEPENDENT verdicts
  const core = a.rows.find(r => r.file === 'src/core/safety.js');
  const policy = a.rows.find(r => r.file === 'src/policy/safety.js');
  assert.ok(core && policy, 'both safety files must appear');
  assert.equal(core.reach, 'DIRECT', 'the CHILD SAFETY ENGINE must read as reachable');
  assert.notEqual(core.reach, policy.reach,
    'the two safety files were given the same verdict — basename collision is back');
});

test('DEFECT 2 — constructor-style exports count as usage', () => {
  const u = reach.clientUsage("const s = new L.Store(new L.MemoryDriver()); L.world.zones();");
  assert.ok(u.flat.has('Store'), 'new L.Store(...) was not seen as usage');
  assert.ok(u.flat.has('MemoryDriver'), 'new L.MemoryDriver(...) was not seen as usage');
  assert.ok(u.flat.has('world'), 'ordinary calls must still be seen');
  // and a bare mention must NOT count
  const none = reach.clientUsage("// the store is nice; app.store exists");
  assert.equal(none.flat.size, 0, 'a mention without a call was counted as usage');
});

test('DEFECT 3 — a nested bundle block cannot overwrite a top-level key', () => {
  const src = [
    "const L = {",
    "  safety: __require('.', './src/core/safety.js'),",
    "  policy: {",
    "    safety: __require('.', './src/policy/safety.js')",
    "  }",
    "};"
  ].join('\n');
  const map = reach.bundleMap(src);
  const core = map.find(m => m.file === 'src/core/safety.js');
  const policy = map.find(m => m.file === 'src/policy/safety.js');
  assert.ok(core && policy, 'both entries must survive parsing');
  assert.equal(core.dotted, 'safety', 'the top-level key must stay flat');
  assert.equal(policy.dotted, 'policy.safety', 'the nested key must be qualified');
  assert.notEqual(core.file, policy.file, 'one entry overwrote the other');
});

test('THE CENSUS IS INTERNALLY CONSISTENT AND TOTAL', () => {
  const a = reach.audit();
  assert.equal(a.direct + a.transitive + a.bundled_unreachable + a.not_bundled, a.total,
    'the classes do not partition the modules');
  assert.equal(a.client_reachable, a.direct + a.transitive);
  assert.ok(a.total > 95, 'the census sees the whole system: '+a.total);
  for (const r of a.rows)
    assert.ok(['DIRECT','TRANSITIVE','BUNDLED_UNREACHABLE','NOT_BUNDLED'].includes(r.reach),
      r.file+' has no class');
});

test('LL-WORLD-001 PROGRESS IS VISIBLE IN THE CENSUS', () => {
  // npcs and quest were BUNDLED_UNREACHABLE before that programme. They are the
  // measurable result of it, and this asserts they have not slipped back.
  const a = reach.audit();
  for (const id of ['npcs','quest']){
    const row = a.rows.find(r => r.id === id && r.area === 'src/core');
    assert.ok(row, id+' must exist');
    assert.ok(row.client_reachable, id+' was surfaced by LL-WORLD-001 and is dark again');
  }
});
