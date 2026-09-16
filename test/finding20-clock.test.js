// FINDING 20 REGRESSION — CLIENT-SUPPLIED TIME MUST NOT CREATE OR OVERRIDE
// AUTHORITATIVE GUARDIAN AUTHORITY.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');
const wellbeing = require('../src/core/wellbeing');

function child(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  return c;
}
const S = c => c.app.store.state.sessions[c.app.session_id];

test('AN EXHAUSTED ALLOWANCE CANNOT BE UNDONE BY ANY CLOCK', () => {
  const c = child();
  S(c).started_at = S(c).started_at - 60 * 60000;
  assert.equal(c.ui.checkWellbeing(), false, 'the limit must be reached');
  assert.equal(S(c).state, 'ENDED');
  const zone = S(c).zone_id;
  // every shape of clock attack, applied AFTER the limit is reached
  const attacks = {
    'wound back to now':      () => { S(c).started_at = Date.now(); },
    'start in the future':    () => { S(c).started_at = Date.now() + 120 * 60000; },
    'epoch zero':             () => { S(c).started_at = 0; },
    'NaN':                    () => { S(c).started_at = NaN; },
    'Infinity':               () => { S(c).started_at = Infinity; },
    'negative':               () => { S(c).started_at = -1; },
    'string':                 () => { S(c).started_at = '2020-01-01'; },
    'undefined':              () => { delete S(c).started_at; },
    'MAX_SAFE_INTEGER':       () => { S(c).started_at = Number.MAX_SAFE_INTEGER; }
  };
  for (const [name, attack] of Object.entries(attacks)){
    attack();
    c.ui.checkWellbeing();
    c.ui.goZone('zon_captain_square'); c.ui.useObject('obj_gate_doors','OPEN');
    assert.notEqual(S(c).state, 'ACTIVE', name+': the session was revived');
    assert.equal(S(c).zone_id, zone, name+': the child moved after their time ended');
  }
});

test('THE AUTHORITATIVE FIGURE IS MONOTONIC — a clock may only ADD', () => {
  const c = child();
  S(c).started_at = S(c).started_at - 30 * 60000;
  c.ui.checkWellbeing();
  assert.equal(S(c).minutes_used, 30, 'the high-water mark is recorded in canon');
  S(c).started_at = Date.now();                    // wind back 30 minutes
  c.ui.checkWellbeing();
  assert.equal(S(c).minutes_used, 30, 'winding the clock back reduced the figure');
  S(c).started_at = Date.now() - 45 * 60000;       // honest further play
  c.ui.checkWellbeing();
  assert.equal(S(c).minutes_used, 45, 'honest elapsed time must still count');
});

test('AN UNREADABLE CLOCK GRANTS NOTHING AND INVENTS NOTHING', () => {
  // UNKNOWN must never become a fabricated trusted time in either direction.
  const held = { started_at: 1000, minutes_used: 42 };
  for (const bad of [NaN, Infinity, -Infinity, undefined, null, '5', {}, -1])
    assert.equal(wellbeing.claimedMinutes({ started_at:bad }, Date.now()), null, 'accepted '+String(bad));
  for (const badNow of [NaN, Infinity, undefined, null, 'now'])
    assert.equal(wellbeing.claimedMinutes(held, badNow), null, 'accepted now='+String(badNow));
  // and an absurd but well-formed span is refused rather than believed
  assert.equal(wellbeing.claimedMinutes({ started_at:0 }, Date.now()), null, 'epoch-zero span was believed');
  assert.ok(wellbeing.SANE_MAX_MINUTES <= 24 * 60);
  // a sane span IS believed
  assert.equal(wellbeing.claimedMinutes({ started_at: 1000000 }, 1000000 + 10 * 60000), 10);
});

test('AN UNREADABLE CLOCK MID-SESSION DOES NOT RESET THE FIGURE', () => {
  // The gap a mutant found: every earlier test made the clock unreadable AFTER
  // the limit was reached, and an ended session short-circuits before the figure
  // is consulted. The dangerous moment is an unreadable clock BEFORE the limit.
  const c = child();
  S(c).started_at = S(c).started_at - 59 * 60000;
  c.ui.checkWellbeing();
  assert.equal(S(c).minutes_used, 59, 'the figure must be recorded first');
  assert.equal(S(c).state, 'ACTIVE', 'and the session must still be live');
  for (const bad of [NaN, undefined, 'x', Infinity, -1]){
    S(c).started_at = bad;
    c.ui.checkWellbeing();
    assert.equal(S(c).minutes_used, 59,
      'an unreadable clock ('+String(bad)+') reset the stored figure to '+S(c).minutes_used);
    // The stored field is not what the policy reads — assert the RETURNED
    // figure too. A mutant that returns 0 early never touches the store, so
    // checking storage alone let it survive.
    assert.equal(wellbeing.minutesActive(c.app.store, c.app.session_id, Date.now()), 59,
      'an unreadable clock ('+String(bad)+') returned a fresh start to the policy');
  }
  // and one more honest minute still ends it
  S(c).started_at = Date.now() - 60 * 60000;
  assert.equal(c.ui.checkWellbeing(), false, 'the limit must still be reachable');
  assert.equal(S(c).state, 'ENDED');
});

test('MIDNIGHT AND DATE BOUNDARIES DO NOT RESET AN ALLOWANCE MID-SESSION', () => {
  const c = child();
  // a session that began just before midnight and continues past it
  const midnight = new Date(); midnight.setHours(0,0,0,0);
  S(c).started_at = midnight.getTime() - 5 * 60000;
  c.ui.checkWellbeing();
  const used = S(c).minutes_used;
  assert.ok(used > 0, 'elapsed time across midnight still counts: '+used);
  // crossing the boundary again must not reduce it
  S(c).started_at = midnight.getTime() + 1;
  c.ui.checkWellbeing();
  assert.ok(S(c).minutes_used >= used, 'a date boundary reduced the figure');
});

test('THE CLIENT PREDICATE AGREES WITH CANON, not with itself', () => {
  const c = child();
  S(c).started_at = S(c).started_at - 60 * 60000;
  assert.equal(c.ui.checkWellbeing(), false);
  assert.equal(S(c).state, 'ENDED');
  // it used to answer "allowed" for a non-ACTIVE session
  assert.equal(c.ui.checkWellbeing(), false, 'the client said allowed for an ended session');
});
