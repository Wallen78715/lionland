// A CONTROL ONLY THE ENGINE CAN HONOUR IS NOT A CONTROL A PARENT HAS.
//
// Every surface audited in this programme had been child-facing. The Parents tab
// had never been driven. It offered three of five communication settings — the
// missing one being OFF — and had no widget at all for social, events or
// friends, including the events control repaired in FINDING 28 two slices before.
//
// This is FINDING 22's shape for parents: capability without a route, hidden
// because everything was verified by calling the engine directly.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');
const parentAuthority = require('../src/core/parentAuthority');

function guardianTab(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.showTab('parent');
  return c;
}
const html = c => c.document.getElementById('app').innerHTML;
const policy = c => c.app.store.state.links[c.app.subject_id].policy;

// A declared control must be reachable, or named vacuous WITH ITS REASON.
const VACUOUS = {
  purchases: 'no purchase path exists anywhere; a switch for nothing would be its own untruth'
};

test('EVERY DECLARED CONTROL IS REACHABLE, OR NAMED VACUOUS', () => {
  const c = guardianTab();
  const page = html(c);
  for (const field of Object.keys(parentAuthority.POLICY_VALUES)){
    if (VACUOUS[field]) continue;
    const reachable = new RegExp("togglePolicy\\('"+field+"'\\)|setPolicy\\('"+field+"'|ui\\.setComm").test(page)
      || (field === 'play' && /togglePlay/.test(page))
      || (field === 'communication' && /ui\.setComm|setPolicy\('communication'/.test(page));
    assert.ok(reachable, 'a guardian cannot reach the "'+field+'" control');
  }
});

test('EVERY DECLARED VALUE CAN BE CHOSEN — INCLUDING OFF', () => {
  const c = guardianTab();
  const offered = [...html(c).matchAll(/<option value="([A-Z_]+)"/g)].map(m => m[1]);
  for (const v of parentAuthority.POLICY_VALUES.communication)
    assert.ok(offered.includes(v), 'a guardian cannot choose communication='+v);
  assert.ok(offered.includes('OFF'),
    'a parent still cannot switch chatting off — the whole point of FINDING 31');
  for (const v of parentAuthority.POLICY_VALUES.friends)
    assert.ok(offered.includes(v), 'a guardian cannot choose friends='+v);
});

test('WHAT A PARENT CHOOSES IS WHAT THE ENGINE HOLDS', () => {
  const c = guardianTab();
  c.ui.setPolicy('communication','OFF');
  assert.equal(policy(c).communication, 'OFF', 'the chosen value was not stored');
  c.ui.setPolicy('friends','NONE');
  assert.equal(policy(c).friends, 'NONE');
  c.ui.togglePolicy('events');
  assert.equal(policy(c).events, false);
  c.ui.togglePolicy('social');
  assert.equal(policy(c).social, false);
});

test('AND IT BITES IMMEDIATELY, NOT NEXT SESSION', () => {
  const c = guardianTab();
  c.ui.setPolicy('communication','OFF');
  assert.equal(c.L.communication.tierOf(c.app.store, c.app.subject_id), 'OFF');
  c.ui.togglePolicy('events');
  assert.deepEqual(c.L.worldevents.available(c.app.store, c.app.session_id), []);
  c.ui.setPolicy('friends','NONE');
  assert.throws(() => c.L.social.requestFriend(c.app.store, 'ply_synth_saga', c.app.player_id),
    /FRIENDS_NOT_PERMITTED/);
});

test('A PARENT IS TOLD WHAT THEY JUST CHANGED', () => {
  const c = guardianTab();
  const n = c.toasts.length;
  c.ui.setPolicy('communication','OFF');
  const said = c.toasts.slice(n)[0] || '';
  assert.match(said, /saved/i, 'a guardian is not told their change was saved');
  assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(said), 'an engine code was shown to a guardian: '+said);
});

test('THE TRUTH BOX STILL TELLS A PARENT WHAT THIS IS', () => {
  const page = html(guardianTab());
  for (const claim of [/synthetic/i, /no real multiplayer/i, /not production ready/i,
                       /not independently audited/i])
    assert.match(page, claim, 'the parent truth box lost a disclosure: '+claim);
  // The art disclosure takes either form, and the per-asset report is the BETTER
  // one — my first assertion demanded the word "placeholder" and would have
  // failed against a more honest page.
  assert.ok(/placeholder/i.test(page) || /NOT the approved Captain Commander asset/i.test(page),
    'the parent truth box no longer says what the artwork is');
  if (/Captain asset truth/i.test(page))
    assert.match(page, /BLOCKED_EXTERNAL/, 'the asset report stopped naming what is blocked');
});

test('ONLY THE LINKED GUARDIAN MAY CHANGE ANYTHING', () => {
  const c = guardianTab();
  assert.throws(() => parentAuthority.setPolicy(c.app.store, 'par_someone_else',
    c.app.subject_id, { communication:'OFF' }), /UNAUTHORIZED/);
});

test('NO ACTIVITY VISIBILITY EXISTS, AND THAT IS ON PURPOSE', () => {
  // A parent sees controls and session state only. Whether they should see what
  // their child did is a Founder decision, recorded in
  // docs/GUARDIAN-VISIBILITY-QUESTION.md and deliberately not answered here.
  //
  // If it is ever built, this test should fail and be replaced by one asserting
  // whichever option was chosen — that failure is the point.
  const fs = require('node:fs');
  const page = html(guardianTab());
  for (const leak of [/places you have visited/i, /missions completed/i,
                      /badges earned/i, /time spent/i, /minutes played/i,
                      /most visited/i, /usually plays/i])
    assert.ok(!leak.test(page),
      'activity visibility appeared without the question being answered: '+leak);
  assert.ok(fs.existsSync('docs/GUARDIAN-VISIBILITY-QUESTION.md'),
    'the visibility question is no longer recorded');
});

test('IF IT IS EVER BUILT, IT MAY NOT BECOME A PROFILE', () => {
  // The material is captainMemory, which is deeds and never traits. Whatever is
  // decided, this constraint holds — it already holds everywhere else.
  const cm = require('../src/core/captain-memory.js');
  assert.deepEqual(cm.CLASSES,
    ['PLACES_DISCOVERED','MISSIONS_COMPLETED','BADGES_EARNED','LIONS_DISCOVERED'],
    'the memory classes changed; the visibility question must be re-read');
  const src = require('node:fs').readFileSync('src/core/captain-memory.js','utf8');
  assert.match(src, /No behavioral profiling/i, 'the promise not to profile is gone');
});
