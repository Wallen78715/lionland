// GUARDIAN POLICY — EVERY DECLARED CONTROL MUST ACTUALLY BIND.
//
// Three findings in one sweep, all the same family:
//   FINDING 23  communication  — unhandled member fell open to the loosest tier
//   FINDING 27  friends        — the STRICTEST member became the loosest
//   FINDING 28  events         — declared control, no consumer at all
//
// A guardian control that does not bind is worse than no control: it tells a
// parent they have made a choice they have not made. This battery makes the
// next one impossible to add silently.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');
const parentAuthority = require('../src/core/parentAuthority');

function child(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  // events are zone-scoped: stand where one is happening
  c.ui.goZone('zon_captain_square'); c.ui.walk('spot_stage_steps');
  return c;
}
const setPolicy = (c, k, v) => { c.app.store.state.links[c.app.subject_id].policy[k] = v; };

// Every declared control, and what withdrawing it must actually stop.
// A control with no enforceable effect must be named here with its reason.
const BINDINGS = {
  play:          c => { try { c.L.session.assertPlayable(c.app.store, c.app.session_id); return true; } catch(e){ return false; } },
  social:        c => c.L.communication.tierOf(c.app.store, c.app.subject_id) !== 'OFF',
  events:        c => c.L.worldevents.available(c.app.store, c.app.session_id).length > 0,
  communication: c => c.L.communication.tierOf(c.app.store, c.app.subject_id) !== 'OFF',
  friends:       c => { try { c.L.social.requestFriend(c.app.store, 'ply_synth_saga', c.app.player_id); return true; } catch(e){ return false; } }
};
const VACUOUS = {
  purchases: 'no purchase path exists anywhere: COMMERCE.status is OFF, REAL_MONEY=OFF, '
           + 'and a battery forbids buy/shop/coins/gems language reaching a child'
};

test('EVERY DECLARED POLICY FIELD EITHER BINDS OR IS NAMED VACUOUS', () => {
  for (const field of Object.keys(parentAuthority.POLICY_VALUES)){
    assert.ok(BINDINGS[field] || VACUOUS[field],
      'policy field "'+field+'" is offered to guardians but neither bound nor '
      +'explained here — this is how FINDING 28 happened');
  }
});

test('WITHDRAWING A BOOLEAN CONTROL ACTUALLY WITHDRAWS SOMETHING', () => {
  for (const [field, isOn] of Object.entries(BINDINGS)){
    if (!Array.isArray(parentAuthority.POLICY_VALUES[field])) continue;
    if (typeof parentAuthority.POLICY_VALUES[field][0] !== 'boolean') continue;
    const c = child();
    assert.equal(isOn(c), true, field+' is not on by default');
    setPolicy(c, field, false);
    assert.equal(isOn(c), false, 'setting '+field+' to false changed nothing — '
      +'a guardian would believe they had switched it off');
  }
});

test('THE STRICTEST MEMBER OF EVERY VOCABULARY IS THE STRICTEST IN PRACTICE', () => {
  // FINDING 27: friends:'NONE' was looser than the default. For each vocabulary
  // control, the value a cautious guardian would pick must permit no more than
  // any other value.
  const STRICTEST = { communication: 'OFF', friends: 'NONE' };
  for (const [field, strict] of Object.entries(STRICTEST)){
    assert.ok(parentAuthority.POLICY_VALUES[field].includes(strict),
      strict+' is not a declared value of '+field);
    const permits = value => { const c = child(); setPolicy(c, field, value); return BINDINGS[field](c); };
    assert.equal(permits(strict), false, field+':'+strict+' still permits the thing it names');
    for (const other of parentAuthority.POLICY_VALUES[field]){
      if (other === strict) continue;
      assert.ok(!(permits(strict) === true && permits(other) === false),
        field+':'+strict+' is looser than '+field+':'+other);
    }
  }
});

test('AN UNRECOGNISED VALUE ALWAYS NARROWS; UNSET NEVER WIDENS', () => {
  // The two fields differ, and both are defensible: `communication` unset fails
  // CLOSED (tierOf returns OFF), while `friends` unset uses the safe default
  // PARENT_APPROVAL. My first draft demanded uniformity and was wrong. The
  // invariant that actually matters is that neither ever widens authority.
  for (const field of ['communication','friends']){
    const junk = child(); setPolicy(junk, field, 'NOT_A_REAL_VALUE');
    assert.equal(BINDINGS[field](junk), false,
      'an unrecognised '+field+' value widened authority');
    // unset must be no more permissive than the LOOSEST declared value
    const unset = child(); setPolicy(unset, field, undefined);
    const loosest = field === 'communication' ? 'STRUCTURED_MESSAGES' : 'OPEN';
    const loose = child(); setPolicy(loose, field, loosest);
    assert.ok(!(BINDINGS[field](unset) === true && BINDINGS[field](loose) === false),
      'an unset '+field+' is more permissive than its loosest declared value');
  }
});
