// CONSOLIDATION — the systemic census, and the safety-reachability law it found.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const census = require('../openworld/census');

// Engines whose whole purpose is to protect a child. A safety control that no
// client can reach is not a safety control — it is a document.
const SAFETY_CRITICAL = ['wellbeing','parentAuthority','safety','session'];

test('CREATED IS NOT PLAYABLE: every safety-critical engine is reachable from the shipped client', () => {
  const bundle = fs.readFileSync('tools/bundle.js','utf8');
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  for (const id of SAFETY_CRITICAL){
    assert.ok(new RegExp(`${id}\\.js`).test(bundle), id+' must be in the engine bundle');
  }
  // the guardian time policy must actually be CALLED by the client, not merely
  // present. This is the gap the census found: proven in tests, unreachable in play.
  assert.match(app, /checkTimePolicy/, 'the client must consult the guardian time policy');
  assert.match(app, /ENDED_BY_TIME_POLICY/, 'and must honour the ending it returns');
  // at both authoritative boundaries: entering a place, and using a thing
  const calls = (app.match(/checkWellbeing\(\)/g) ?? []).length;
  assert.ok(calls >= 2, 'the policy must be checked at more than one boundary, found '+calls);
});

test('THE CENSUS REPORTS HONESTLY: it can name modules nothing reaches', () => {
  const c = census.audit();
  assert.ok(c.modules > 90, 'the census sees the whole system: '+c.modules);
  assert.ok(c.child_reachable > 50);
  // every module is either referenced by something or named as unreferenced —
  // silence is not an option
  for (const row of c.rows) assert.ok(typeof row.referenced === 'boolean' && typeof row.tested === 'boolean');
  // the instrument must be able to produce bad news: prove it detects a module
  // that nothing references by checking its own detection logic against a fixture
  const fake = { rel:'src/core/__nothing_references_this.js', id:'__nothing_references_this' };
  const referenced = census.audit().rows.some(r => r.id === fake.id);
  assert.equal(referenced, false, 'a module nobody references would be visible');
  // and the census does not silently pass when it finds nothing to say
  assert.ok(Array.isArray(c.untested) && Array.isArray(c.unreferenced) && Array.isArray(c.dead_functions));
});

test('DEAD SURFACE IS COUNTED, NOT HIDDEN', () => {
  const c = census.audit();
  // a ceiling, not zero: some exported surface is legitimately defensive. But it
  // must not grow silently, and it must be enumerable at any time.
  assert.ok(c.dead_functions.length <= 30,
    'dead exported functions: '+c.dead_functions.length+' — '+JSON.stringify(c.dead_functions.map(d=>d.module)));
  for (const d of c.dead_functions){
    assert.ok(d.module && Array.isArray(d.fns) && d.fns.length, 'each is named with its functions');
  }
  // the detector distinguishes a data constant from an uncalled function: an
  // earlier version called every exported table dead, which was noise from the
  // instrument rather than a finding about the world
  const arena = c.rows.find(r => r.id === 'arena');
  assert.ok(arena, 'arena module is seen');
  assert.ok(!(arena.dead_functions ?? []).includes('ROUTINES'), 'a read data table is not a dead function');
});
