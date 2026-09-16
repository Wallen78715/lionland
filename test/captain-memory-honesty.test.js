// CAPTAIN REMEMBERS ONLY WHAT ACTUALLY HAPPENED.
//
// A character who claims to remember a child is the easiest place in a product
// to manufacture intimacy. This engine already refuses: a CLOSED class list with
// "no mystery classes", everything DERIVED from governed world progress, expiring
// with its sources, no behavioural profiling — and silence when there is nothing
// to remember, because "silence is honest".
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');
const cm = require('../src/core/captain-memory');

function child(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  return c;
}

test('A NEW CHILD IS REMEMBERED FOR NOTHING, AND CAPTAIN SAYS NOTHING', () => {
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  const m = cm.captainMemory(c.app.store, c.app.session_id);
  assert.deepEqual(m.MISSIONS_COMPLETED, [], 'a new child has completed missions');
  assert.deepEqual(m.LIONS_DISCOVERED, [], 'a new child has found lions');
  assert.equal(cm.memoryLine(c.app.store, c.app.session_id), null,
    'Captain claims to remember something about a child who has done nothing');
});

test('EVERY CLASS IS DECLARED — NO MYSTERY CATEGORIES', () => {
  const c = child();
  const m = cm.captainMemory(c.app.store, c.app.session_id);
  assert.deepEqual(m.classes, cm.CLASSES);
  for (const k of Object.keys(m)){
    if (k === 'classes' || k === 'derivation') continue;
    assert.ok(cm.CLASSES.includes(k), 'an undeclared memory class appeared: '+k);
  }
  assert.match(m.derivation, /DERIVED/, 'the memory no longer says where it comes from');
  assert.match(m.derivation, /expires with those sources/i,
    'the memory no longer says it expires with its sources');
});

test('EVERY THING CAPTAIN SAYS HE REMEMBERS ACTUALLY HAPPENED', () => {
  const c = child();
  // nothing yet
  assert.equal(cm.memoryLine(c.app.store, c.app.session_id), null);

  // mend the bridge — and only then may he mention it
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_math_mountain');
  c.ui.walk('spot_bridge'); c.ui.placeStars(3);
  const afterBridge = cm.memoryLine(c.app.store, c.app.session_id);
  assert.match(afterBridge, /Star Bridge/i, 'the bridge was not remembered');
  const m1 = cm.captainMemory(c.app.store, c.app.session_id);
  assert.ok(m1.MISSIONS_COMPLETED.includes('msn_first_adventure'),
    'Captain mentions a mission the world does not record as completed');

  // find Lumen — the claim changes, and is again true
  c.ui.walk('spot_summit'); c.ui.openEncounter('disc_lumen'); c.ui.tryDiscovery(8);
  const afterLumen = cm.memoryLine(c.app.store, c.app.session_id);
  assert.match(afterLumen, /Lumen/i, 'finding Lumen was not remembered');
  const m2 = cm.captainMemory(c.app.store, c.app.session_id);
  assert.ok(m2.LIONS_DISCOVERED.includes('col_lumen'),
    'Captain mentions a lion the world does not record as discovered');
});

test('A COUNT CAPTAIN STATES IS THE REAL COUNT', () => {
  const c = child();
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_world_explorer');
  c.ui.startCountry('KE'); if (c.ui.answerContinent) c.ui.answerContinent('Africa');
  const line = cm.memoryLine(c.app.store, c.app.session_id);
  const m = cm.captainMemory(c.app.store, c.app.session_id);
  const real = m.MISSIONS_COMPLETED.filter(x => x.startsWith('msn_explorer_')).length;
  assert.equal(real, 1, 'the fixture did not explore exactly one country');
  assert.match(line, /first country/i, 'the count Captain states is not the real count');
  const numbers = (line.match(/\d+/g) || []).map(Number);
  for (const n of numbers)
    assert.ok(n <= real, 'Captain states a number larger than what happened: '+n);
});

test('NO BEHAVIOURAL PROFILING — MEMORY IS DEEDS, NEVER TRAITS', () => {
  const src = fs.readFileSync('src/core/captain-memory.js','utf8');
  assert.match(src, /No behavioral profiling/i, 'the promise not to profile is gone');
  const c = child();
  const m = cm.captainMemory(c.app.store, c.app.session_id);
  const blob = JSON.stringify(m).toLowerCase();
  for (const trait of ['clever','kind','shy','brave','good at','struggles','prefers',
                       'personality','style','likes','favourite'])
    assert.ok(!blob.includes(trait), 'Captain stores a trait, not a deed: '+trait);
});

test('MEMORY EXPIRES WITH ITS SOURCES — A SIBLING IS REMEMBERED SEPARATELY', () => {
  const c = child();
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_math_mountain');
  c.ui.walk('spot_bridge'); c.ui.placeStars(3);
  // ALSO find a lion: the leak is only observable if there is something in every
  // memory class to leak. Testing with only a mission let a mutant survive.
  c.ui.walk('spot_summit'); c.ui.openEncounter('disc_lumen'); c.ui.tryDiscovery(8);
  assert.match(cm.memoryLine(c.app.store, c.app.session_id), /Lumen/i);
  const novaMem = cm.captainMemory(c.app.store, c.app.session_id);
  assert.ok(novaMem.LIONS_DISCOVERED.includes('col_lumen'));
  c.ui.switchExplorer();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Miro';
  c.ui.setAge(6); c.ui.thisIsMyLion(); c.ui.skipArrival();
  const miroMem = cm.captainMemory(c.app.store, c.app.session_id);
  assert.deepEqual(miroMem.LIONS_DISCOVERED, [],
    'Captain attributes another child\u2019s lion to a sibling');
  assert.deepEqual(miroMem.MISSIONS_COMPLETED, [],
    'Captain attributes another child\u2019s mission to a sibling');
  assert.equal(cm.memoryLine(c.app.store, c.app.session_id), null,
    'Captain remembers a sibling for something another child did');
});
