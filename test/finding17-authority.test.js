// FINDING 17 REGRESSION — identity/authority atomicity at every sibling transition.
//
// NO ACTIVE SUBJECT/PLAYER => NO CHILD SESSION MAY REMAIN ACTIONABLE THROUGH THE CLIENT.
// VISIBLE IDENTITY TRANSITION AND ACTIONABLE AUTHORITY TRANSITION MUST BE ATOMIC.
//
// Every assertion here drives the REAL client. None inspects the cleanup helper.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');
const safety = require('../src/core/safety');

function child(c, name = 'Nova', age = 9){
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = name;
  c.ui.setAge(age); c.ui.thisIsMyLion(); c.ui.skipArrival();
  return { player:c.app.player_id, subject:c.app.subject_id, session:c.app.session_id };
}
// A full snapshot of everything a stale session could have reached.
function worldOf(c, who){
  return JSON.stringify({
    session: c.app.store.state.sessions[who.session],
    progress: c.app.store.state.progress[who.player] ?? null,
    objects: Object.entries(c.app.store.state.objects ?? {}).filter(([k]) => k.startsWith(who.player)),
    collections: c.app.store.state.collections?.[who.player] ?? null,
    reports: safety.myReports(c.app.store, who.player).length,
    garden: Object.entries(c.app.store.state.garden ?? {}).filter(([k]) => k.startsWith(who.player)),
    makery: c.app.store.state.makery?.[who.player+':makery'] ?? null,
    tower: c.app.store.state.tower?.[who.player+':tower'] ?? null
  });
}
// Everything a child could press that reaches a world — far beyond movement.
function pressEverything(c){
  c.ui.goZone('zon_lion_cafe'); c.ui.goZone('zon_math_mountain');
  c.ui.walk('spot_bridge'); c.ui.useObject('obj_star_bridge','PLACE_STARS',{ value:3 });
  c.ui.useObject('obj_gate_doors','OPEN'); c.ui.placeStars(3);
  c.ui.reportSomething('SOMETHING_ELSE'); c.ui.openHelp(); c.ui.helpTopic('hlp_stuck');
  c.ui.pickGuest('ply_synth_leo'); c.ui.say('p_hello'); c.ui.emote();
  c.ui.gPlant('plot_1','seed_sunfruit'); c.ui.gWater('plot_1');
  c.ui.mkGather('mat_clay'); c.ui.mkCombine();
  c.ui.towerLook(); c.ui.towerTake(); c.ui.arenaOffer();
  c.ui.hqBoard(); c.ui.stShowbill(); c.ui.stPerform(); c.ui.hhHandle('h_quern');
  c.ui.capTalk(); c.ui.advDiscover(); c.ui.tryDiscovery(8);
  c.ui.expBoard(); c.ui.ringBell(); c.ui.myReports();
}

const TRANSITIONS = {
  'new explorer':        c => c.ui.newExplorer(),
  'switch explorer':     c => c.ui.switchExplorer(),
  'back to opening':     c => c.ui.toOpening(),
  'session ended':       c => c.ui.endSession(),
  'failed creation':     c => { c.ui.newExplorer(); c.document.getElementById('nameIn').value = '123'; c.ui.thisIsMyLion(); },
  'cancelled creation':  c => { c.ui.newExplorer(); c.ui.toOpening(); },
  'unknown profile':     c => { c.ui.newExplorer(); c.ui.selectProfile('sub_does_not_exist'); }
};

for (const [name, transition] of Object.entries(TRANSITIONS)){
  test('AFTER "'+name+'", no press may reach the previous child\u2019s world', () => {
    const c = loadClient();
    const nova = child(c, 'Nova');
    // give Nova a world worth protecting
    c.ui.goZone('zon_captain_square'); c.ui.openHelp(); c.ui.reportSomething('SCARY');
    transition(c);
    // Snapshot AFTER the transition: ending a session is SUPPOSED to change the
    // session. The invariant under test is that no PRESS after the transition
    // changes anything — not that the transition itself is inert.
    const beforeWorld = worldOf(c, nova);
    // the client must not be holding an actionable session for a child it no
    // longer presents (session end keeps the id but the session is not ACTIVE)
    if (c.app.session_id){
      const s = c.app.store.state.sessions[c.app.session_id];
      assert.ok(!s || s.state !== 'ACTIVE' || (c.app.subject_id && c.app.player_id),
        name+': an ACTIVE session is held with no presented child');
    }
    pressEverything(c);
    assert.equal(worldOf(c, nova), beforeWorld,
      name+': a press after the transition changed Nova\u2019s canonical world');
    // and nothing shown to whoever is at the screen is a code
    // An engine code is ALL-CAPS WITH UNDERSCORES (UNKNOWN_SESSION,
    // INVALID_POLICY_VALUE). A shout is not: the harbour bell says DONNNG! and
    // an earlier version of this check called that a leaked code.
    for (const t of c.toasts) assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(t), name+': code shown: '+t);
  });
}

test('A NEW CHILD CREATED AFTER THE TRANSITION TOUCHES ONLY THEIR OWN WORLD', () => {
  const c = loadClient();
  const nova = child(c, 'Nova');
  c.ui.goZone('zon_captain_square'); c.ui.reportSomething('SCARY');
  const novaBefore = worldOf(c, nova);
  c.ui.newExplorer();
  const miro = child(c, 'Miro', 6);
  assert.notEqual(miro.player, nova.player);
  pressEverything(c);
  assert.equal(worldOf(c, nova), novaBefore, "Miro\u2019s play reached Nova\u2019s world");
  // Miro genuinely did things in his own world
  assert.notEqual(worldOf(c, miro), novaBefore);
  assert.equal(safety.myReports(c.app.store, nova.player).length, 1, 'Nova keeps exactly her own report');
  assert.ok(safety.myReports(c.app.store, miro.player).length >= 1, 'Miro has his own');
});

test('THE GUARD IS STRUCTURAL: identity and authority are coherent or nothing acts', () => {
  const c = loadClient();
  const nova = child(c, 'Nova');
  const before = worldOf(c, nova);
  // forge exactly the dangerous state by hand: a live session with no presented
  // child. Even if some future transition produced this, no press may land.
  c.app.subject_id = null; c.app.player_id = null;   // session_id deliberately left
  assert.ok(c.app.session_id, 'the fixture really does leave a live session');
  pressEverything(c);
  assert.equal(worldOf(c, nova), before, 'a stale session acted as a capability tunnel');
  assert.match(c.toasts[c.toasts.length-1], /make your lion first/i);
  // half-cleared states are equally refused
  c.app.subject_id = nova.subject; c.app.player_id = null;
  pressEverything(c);
  assert.equal(worldOf(c, nova), before, 'player_id alone being cleared still allowed action');
  c.app.subject_id = null; c.app.player_id = nova.player;
  pressEverything(c);
  assert.equal(worldOf(c, nova), before, 'subject_id alone being cleared still allowed action');
  // a session id pointing at NO session record is refused too. With every real
  // path keeping the two in step, "check the record exists" and "assume it does"
  // are indistinguishable, so the state is forged on purpose.
  const c3 = loadClient();
  const d = child(c3, 'Dara');
  const dWorld = worldOf(c3, d);
  c3.app.session_id = 'ses_no_such_session';
  assert.equal(c3.app.store.state.sessions[c3.app.session_id], undefined, 'the fixture really has no record');
  pressEverything(c3);
  assert.equal(worldOf(c3, d), dWorld, 'a session id with no record was treated as authority');
  // The engine would refuse this anyway, so world state alone cannot tell the
  // two apart. What distinguishes them is WHERE the refusal happens: the guard
  // must stop it at the client, with a child-appropriate message, rather than
  // letting an engine error surface.
  assert.match(c3.toasts[c3.toasts.length-1], /make your lion first/i,
    'a phantom session reached the engine instead of being refused at the client');

  // and a MISMATCHED pair (one child's session, another's identity) is refused
  const c2 = loadClient();
  const a = child(c2, 'Ana');
  const aWorld = worldOf(c2, a);
  c2.ui.newExplorer();
  const b = child(c2, 'Bram', 7);
  c2.app.session_id = a.session;          // Bram's identity, Ana's session
  pressEverything(c2);
  assert.equal(worldOf(c2, a), aWorld, 'a mismatched identity/session pair reached another child');
});

test('GUARDIAN TERMINATION LEAVES NO ACTIONABLE TUNNEL EITHER', () => {
  const c = loadClient();
  const nova = child(c, 'Nova');
  c.ui.goZone('zon_captain_square');
  const before = worldOf(c, nova);
  // the guardian ends it from the parent tab; the termination itself legitimately
  // changes the session, so the baseline is taken after it
  c.ui.endSession();
  const afterTermination = worldOf(c, nova);
  assert.notEqual(afterTermination, before, 'termination really did change the session');
  pressEverything(c);
  assert.equal(worldOf(c, nova), afterTermination, 'a terminated session was still actionable');
  // and starting a new child afterwards does not revive the old one
  c.ui.switchExplorer();
  const miro = child(c, 'Miro', 6);
  pressEverything(c);
  assert.equal(worldOf(c, nova), afterTermination, "a new child\u2019s play revived the terminated session");
});
