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

test('THE SAFETY COMPANION SPEAKS IN THE CHILD\u2019S OWN BAND — AFTER the report', () => {
  for (const [age, rx] of [[5, /press the paw button/i], [11, /any time/i]]){
    const c = childAged(age);
    const n = c.toasts.length;
    c.ui.paw();
    const said = c.toasts.slice(n);
    // THE AUTHORITATIVE REPORT COMES FIRST AND UNCONDITIONALLY
    assert.match(said[0] || '', /report is saved/i,
      'the report must be confirmed before anything else');
    assert.ok(said.length >= 2, 'Captain did not reassure a '+age+'-year-old');
    assert.match(said[1], rx, 'the wrong band\u2019s safety words at age '+age);
  }
  // the two bands really differ
  const c5 = childAged(5), c11 = childAged(11);
  let n = c5.toasts.length; c5.ui.paw(); const early = c5.toasts.slice(n)[1];
  n = c11.toasts.length; c11.ui.paw(); const older = c11.toasts.slice(n)[1];
  assert.notEqual(early, older, 'every child hears the same safety words');
});

test('CAPTAIN CAN NEVER REPLACE THE SAFETY ACTION', () => {
  // If Captain's line fails, the report must still be filed and confirmed.
  const c = childAged(8);
  const real = c.L.captain.interact;
  try {
    c.L.captain.interact = () => { throw new Error('CAPTAIN_UNAVAILABLE'); };
    const n = c.toasts.length;
    c.ui.paw();
    assert.match(c.toasts.slice(n)[0] || '', /report is saved/i,
      'a failing Captain suppressed the safety confirmation');
  } finally { c.L.captain.interact = real; }
});

test('EVERY CAPTAIN CAPABILITY IS NOW REACHABLE, AND EACH SPEAKS PER BAND', () => {
  const fs = require('node:fs');
  const cap = require('../src/core/captain');
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  const asked = [...app.matchAll(/L\.captain\.interact\([^,]+,[^,]+,\s*.([A-Z_]+)./g)].map(m=>m[1]);
  for (const k of cap.CAPABILITIES)
    assert.ok(asked.includes(k), 'the client never asks for '+k);
  // GUIDANCE differs by band and does NOT depend on the presence engine
  const say = age => { const c = childAged(age); const n = c.toasts.length; c.ui.capShowMe();
    return (c.toasts.slice(n).find(x=>/\u{1F981}/u.test(x)) || ''); };
  const early = say(5), older = say(11);
  assert.match(early, /see what we can do/i, 'the youngest lost their guidance');
  assert.match(older, /world map/i, 'the oldest lost their guidance');
  assert.notEqual(early, older, 'guidance is not band-aware');
  const seg = app.slice(app.indexOf('  capShowMe(){'), app.indexOf('  capFollow(){'));
  assert.ok(seg.indexOf('GUIDANCE') < seg.indexOf('captainPresence.invite'),
    'guidance must not depend on the presence engine succeeding');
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

test('THE SAME PUZZLE IS A DIFFERENT QUESTION FOR A DIFFERENT CHILD', () => {
  // The Star Bridge is addition for the youngest, subtraction in the middle and
  // multiplication for the oldest — the same bridge, the same story, three
  // pieces of mathematics. This was missed by a static audit that asked only
  // "who reads missionComplexity?" and found nobody.
  const cat = require('../src/core/activities-catalog');
  const act = cat.ACTIVITIES ? Object.values(cat.ACTIVITIES).find(a => a.activity_id === 'act_star_bridge') : null;
  const src = require('node:fs').readFileSync('src/core/activities-catalog.js','utf8');
  assert.match(src, /prompt_by_band/, 'the banded prompts are gone');
  assert.match(src, /answer_by_band/, 'the banded answers are gone');
  // three distinct prompts, and the oldest is not the youngest's sum
  const answers = src.match(/answer_by_band:\{([^}]*)\}/);
  assert.ok(answers, 'the banded answers are unreadable');
  assert.match(answers[1], /EARLY:\s*3/);
  assert.match(answers[1], /MIDDLE:\s*3/);
  assert.match(answers[1], /OLDER:\s*12/,
    'the oldest band no longer gets its own question');
  const prompts = src.match(/prompt_by_band:\{([^}]*)\}/);
  assert.match(prompts[1], /2 stars, then 1 more/i, 'the youngest lost their addition');
  assert.match(prompts[1], /How many more stars/i, 'the middle band lost their subtraction');
  assert.match(prompts[1], /arches/i, 'the oldest lost their multiplication');
});

test('AND A CHILD IS ASKED THE QUESTION THEIR BAND IS ASKED', () => {
  const solve = (age, stars) => {
    const c = loadClient();
    c.ui.newExplorer();
    c.document.getElementById('nameIn').value = 'Nova';
    c.ui.setAge(age); c.ui.thisIsMyLion(); c.ui.skipArrival();
    c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
    c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_math_mountain');
    c.ui.walk('spot_bridge'); c.ui.placeStars(stars);
    return c.L.objects.objectState(c.app.store, c.app.player_id, 'obj_star_bridge');
  };
  assert.equal(solve(9, 3), 'REPAIRED', 'the middle band can no longer solve its own puzzle');
  assert.equal(solve(11, 12), 'REPAIRED', 'the oldest band can no longer solve its own puzzle');
  assert.equal(solve(11, 3), 'BROKEN', 'the oldest band is being asked the middle band\u2019s question');
});
