// WAVE 4 §027 — ONE LION LAND, DEVELOPMENTALLY DIFFERENT EXPERIENCES.
// The band policy declares captainLanguage per age band and captain.interact
// honours it. A memory line that was NOT age-aware masked it entirely.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');
const agebands = require('../src/policy/agebands');

function childAged(age){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(age); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square');
  return c;
}
function captainSaysTo(age){
  const c = childAged(age);
  const n = c.toasts.length;
  c.ui.greetCaptain();
  return c.toasts.slice(n)[0] || '';
}

test('THE BAND POLICY IS REAL AND DECLARES CAPTAIN LANGUAGE', () => {
  for (const b of ['EARLY','MIDDLE','OLDER']){
    const band = agebands.BANDS[b];
    assert.ok(band, b+' is missing');
    assert.ok(band.captainLanguage, b+' declares no captain language');
    assert.ok(Array.isArray(band.range) && band.range.length === 2);
  }
  assert.equal(agebands.bandForAge(5), 'EARLY');
  assert.equal(agebands.bandForAge(8), 'MIDDLE');
  assert.equal(agebands.bandForAge(11), 'OLDER');
});

test('CAPTAIN SPEAKS DIFFERENTLY TO A 5-YEAR-OLD AND AN 11-YEAR-OLD', () => {
  const early = captainSaysTo(5), middle = captainSaysTo(8), older = captainSaysTo(11);
  for (const [age, said] of [[5,early],[8,middle],[11,older]])
    assert.ok(said.length > 20, 'Captain said nothing to a '+age+'-year-old');
  assert.notEqual(early, older, 'a five-year-old and an eleven-year-old hear the same thing');
  assert.notEqual(early, middle, 'EARLY and MIDDLE hear the same thing');
  assert.match(early, /little lion/i, 'the youngest band lost its simple greeting');
  assert.match(older, /adventures/i, 'the oldest band lost its greeting');
});

test('THE SIMPLE BAND IS NEVER OVERRIDDEN BY A NON-AGE-AWARE LINE', () => {
  // This was the defect: captainMemory.memoryLine won unconditionally, so the
  // youngest children got the longest, most figurative sentence in the game.
  const fs = require('node:fs');
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  const seg = app.slice(app.indexOf('  greetCaptain(){'), app.indexOf('  wish(){'));
  assert.match(seg, /captainLanguage === 'simple'/, 'the band policy is not consulted');
  assert.ok(!/toast\(mem \|\| g\.text\)/.test(seg), 'the unconditional override is back');
  // and behaviourally: EARLY hears its own words even on a return visit
  const c = childAged(5);
  c.ui.endSession();
  const prof = c.L.entry.familyProfiles(c.app.store, c.app.parent_id)[0];
  c.ui.selectProfile(prof.subject_id); c.ui.enterWorld(); c.ui.skipArrival();
  c.ui.goZone('zon_captain_square');
  const n = c.toasts.length;
  c.ui.greetCaptain();
  assert.match(c.toasts.slice(n)[0] || '', /little lion/i,
    'a returning five-year-old lost their simple greeting');
});

test('AGE DIFFERENTIATION IS NOT CLAIMED BEYOND WHAT EXISTS', () => {
  // Captain language and arena routines differentiate. That is NOT a complete
  // Age & Development Policy Engine and must not be described as one.
  const arena = require('../src/core/arena');
  const r = arena.ROUTINES.rtn_morning_stretch;
  assert.ok(r.bands.EARLY.length < r.bands.OLDER.length,
    'the arena no longer differentiates by band');
  // the band record carries intent that is NOT yet implemented everywhere
  const early = agebands.BANDS.EARLY;
  assert.ok(early.reading && early.navigation && early.missionComplexity,
    'the band record should still declare its full intent');
});
