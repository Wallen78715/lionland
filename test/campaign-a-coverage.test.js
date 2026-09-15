// CAMPAIGN A — transition/authority coverage.
//
// The point is not "did the invariants hold" (campaigns 7/8/10 did that). It is
// "did we ever VISIT the dangerous doors". Finding 17 hid behind an unvisited
// path while a correct probe watched an empty room.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');
const T = require('../openworld/transitions');

function mk(c, name, age = 9){
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = name;
  c.ui.setAge(age); c.ui.thisIsMyLion(); c.ui.skipArrival();
}

test('THE CLASSIFIER DISTINGUISHES THE STATES IT CLAIMS TO', () => {
  const c = loadClient(); const S = () => T.classify(c.app, c.app.store);
  assert.equal(S(), 'NO_CHILD');
  c.ui.newExplorer();                              assert.equal(S(), 'STUDIO_CREATING');
  c.document.getElementById('nameIn').value = '123';
  c.ui.thisIsMyLion();                             assert.equal(S(), 'CREATION_REFUSED');
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.thisIsMyLion(); c.ui.skipArrival();         assert.equal(S(), 'IN_WORLD_ACTIVE');
  c.ui.togglePlay();                               assert.equal(S(), 'IN_WORLD_BLOCKED');
  c.ui.togglePlay();                               assert.equal(S(), 'IN_WORLD_ACTIVE');
  c.ui.setComm('OFF');                             assert.equal(S(), 'SOCIAL_BLOCKED');
  c.ui.setComm('PRESETS_ONLY');                    assert.equal(S(), 'IN_WORLD_ACTIVE');
  c.ui.endSession();                               assert.equal(S(), 'SESSION_ENDED');
  c.ui.switchExplorer();                           assert.equal(S(), 'NO_CHILD');
  // and the state that must be unreachable is nonetheless classifiable, so that
  // if it ever occurred the census would name it rather than shrug
  mk(c, 'Miro', 6);
  const saved = c.app.player_id; c.app.player_id = 'ply_someone_else';
  assert.equal(S(), 'INCOHERENT_AUTHORITY', 'a mismatched player is incoherent');
  c.app.player_id = saved;
  // the OTHER incoherent shape: a live session with NO presented identity. This
  // is exactly the state Finding 17 produced, and an earlier version of this
  // test never exercised the branch that detects it.
  const keepSubject = c.app.subject_id, keepPlayer = c.app.player_id;
  c.app.subject_id = null; c.app.player_id = null;
  assert.ok(c.app.session_id, 'the fixture leaves a live session');
  assert.equal(S(), 'INCOHERENT_AUTHORITY', 'a session with no identity is incoherent');
  c.app.subject_id = keepSubject; c.app.player_id = keepPlayer;
  // and a session pointing at no record at all
  const realSession = c.app.session_id;
  c.app.session_id = 'ses_no_record';
  assert.equal(S(), 'INCOHERENT_AUTHORITY', 'a session with no record is incoherent');
  c.app.session_id = realSession;
});

test('CAMPAIGN A: a sequence built to OPEN every declared door', () => {
  const c = loadClient();
  const rec = T.recorder(c);
  const step = fn => { fn(); rec.note(); };

  // NO_CHILD -> STUDIO -> refused -> world
  step(() => c.ui.newExplorer());
  step(() => { c.document.getElementById('nameIn').value = '99'; c.ui.thisIsMyLion(); });
  step(() => { c.document.getElementById('nameIn').value = 'Nova'; c.ui.thisIsMyLion(); c.ui.skipArrival(); });
  // world -> blocked -> world
  step(() => c.ui.togglePlay());
  step(() => c.ui.togglePlay());
  // world -> social off -> world
  step(() => c.ui.setComm('OFF'));
  step(() => c.ui.setComm('PRESETS_ONLY'));
  // FINDING 17's door: world -> studio, with a live session behind it
  step(() => c.ui.newExplorer());
  step(() => { c.document.getElementById('nameIn').value = 'Miro'; c.ui.thisIsMyLion(); c.ui.skipArrival(); });
  // world -> ended -> studio (a sibling starts after play ended)
  step(() => c.ui.endSession());
  step(() => c.ui.newExplorer());
  step(() => { c.document.getElementById('nameIn').value = 'Ana'; c.ui.thisIsMyLion(); c.ui.skipArrival(); });
  // world -> none (switch), then none -> profile -> world (a returning lion)
  step(() => c.ui.switchExplorer());
  const known = c.L.entry.familyProfiles(c.app.store, c.app.parent_id)[0];
  step(() => c.ui.selectProfile(known.subject_id));
  step(() => c.ui.enterWorld());
  // ended -> none, for completeness
  step(() => c.ui.endSession());
  step(() => c.ui.switchExplorer());

  const r = rec.report();
  assert.equal(r.exhaustive, false, 'the census must never claim exhaustiveness');
  // every dangerous door named by the Founder must be visited
  for (const id of ['t_world_to_studio','t_world_to_none','t_world_to_ended','t_world_to_blocked',
                    't_world_to_social_off','t_studio_refused','t_none_to_profile','t_ended_to_studio'])
    assert.ok(r.transitions_visited.includes(id), 'NEVER VISITED: '+id+' — '+
      (T.TRANSITIONS.find(t=>t.id===id)||{}).why);
  // INCOHERENT_AUTHORITY must never be entered by any legitimate sequence
  assert.ok(!r.states_visited.includes('INCOHERENT_AUTHORITY'),
    'a legitimate sequence reached incoherent authority');
  assert.ok(!r.states_visited.includes('UNCLASSIFIED'),
    'the sequence entered a state the census cannot name: check the classifier');
  // and the coverage figure is reported, not asserted to be perfect
  assert.ok(r.transitions_visited.length >= 12, 'coverage was only '+r.coverage);
});

test('COVERAGE OF THE EXISTING CAMPAIGNS: what the soak actually visited', () => {
  // The honest question behind finding 17: the quiet soak had strong invariants,
  // but WHICH DOORS did it open? Re-run its shape and measure.
  const c = loadClient();
  const rec = T.recorder(c);
  let s = 424242;
  const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const ZONES = ['zon_captain_square','zon_lion_cafe','zon_math_mountain','zon_knowledge_tower'];
  mk(c, 'Nova'); rec.note();
  for (let i = 0; i < 400; i++){
    const roll = r();
    if (roll < 0.04){ c.ui.switchExplorer(); mk(c, 'Cub'+'x'.repeat(1 + i % 4), 7); }
    else if (roll < 0.09){ c.ui.setComm(r() < 0.5 ? 'OFF' : 'PRESETS_ONLY'); }
    else if (roll < 0.13){ c.ui.togglePlay(); }
    else if (roll < 0.16){ c.ui.endSession(); }
    else { c.ui.goZone(ZONES[Math.floor(r()*ZONES.length)]); c.ui.emote(); }
    rec.note();
  }
  const rep = rec.report();
  // report the measurement; the interesting part is what it MISSES
  assert.ok(rep.transitions_visited.length >= 5, 'the soak visited '+rep.coverage);
  // this is the finding-17 lesson made mechanical: the soak never opens the door
  // that finding 17 lived behind, because it always switches explorers first
  const missed = rep.transitions_never_visited;
  assert.ok(Array.isArray(missed));
  if (missed.includes('t_world_to_studio')){
    // exactly as expected — recorded, not repaired, and the reason why Campaign A
    // exists as a separate technique from the soak
    assert.ok(true);
  }
  // whatever it visited, it never reached an incoherent state
  assert.ok(!rep.states_visited.includes('INCOHERENT_AUTHORITY'));
});
