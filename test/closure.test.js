// §071 — cross-module closure: composed scenarios spanning identity, parent
// authority, world, mission, communication, moderation, progression, evidence.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const { FsDriver } = require('../src/core/driver-fs');
const identity = require('../src/core/identity');
const parent = require('../src/core/parentAuthority');
const session = require('../src/core/session');
const world = require('../src/core/worldgraph');
const social = require('../src/core/socialGraph');
const mission = require('../src/core/mission');
const cafe = require('../src/core/cafe');
const moderation = require('../src/core/moderation');
const wellbeing = require('../src/core/wellbeing');

test('two families, friendship, café, emergency, restart — one coherent world', () => {
  const dir = fs.mkdtempSync('/tmp/ll-close-');
  let now = 10_000_000;
  let store = new Store(new FsDriver(dir), () => now);

  // Family A (Nora, 8) and Family B (Omar, 11)
  const parA = parent.createParent(store);
  const A = identity.createChildSubject(store, { displayName:'Nora', age:8 });
  parent.linkParent(store, parA, A.subject_id);
  const parB = parent.createParent(store);
  const B = identity.createChildSubject(store, { displayName:'Omar', age:11 });
  parent.linkParent(store, parB, B.subject_id);

  // Friendship: A requests, B's parent approves (receiver authority)
  social.requestFriend(store, A.player_id, B.player_id);
  assert.equal(social.approveFriend(store, parB, B.player_id, A.player_id), 'APPROVED');

  // A plays the full journey
  const sesA = session.startSession(store, A.subject_id, A.player_id);
  world.enterZone(store, sesA, 'zon_lion_gate');
  world.enterZone(store, sesA, 'zon_math_mountain');
  mission.startMission(store, sesA, 'msn_first_adventure');
  assert.equal(mission.answer(store, sesA, 'msn_first_adventure', 3).correct, true);
  world.enterZone(store, sesA, 'zon_lion_cafe');
  assert.equal(cafe.sendPreset(store, sesA, 'p_goodjob', 'ply_synth_saga').rendered_text, 'Bra jobbat!');

  // A reports something; evidence exists with honest states
  const rep = moderation.fileReport(store, sesA, A.player_id, { category:'SOMETHING_FELT_WRONG' });
  assert.equal(store.state.reports[rep.report_id].human_review, 'NOT_YET_OCCURRED');

  // Parent A hits the emergency brake: live session ends + future sessions blocked
  session.parentTerminate(store, parA, sesA);
  parent.emergencyRestrict(store, parA, A.subject_id);
  assert.throws(() => session.startSession(store, A.subject_id, A.player_id), /BLOCKED_BY_SAFETY_STATE/);

  // B is untouched by A's emergency (blast radius = one child)
  const sesB = session.startSession(store, B.subject_id, B.player_id);
  world.enterZone(store, sesB, 'zon_lion_gate');
  assert.equal(wellbeing.checkTimePolicy(store, sesB).action, 'NONE');

  // Restart the world: everything reconciles from the log (§055)
  store.close();
  store = new Store(new FsDriver(dir), () => now);
  assert.equal(store.state.progress[A.player_id].stars, 3);
  assert.equal(store.state.social[[A.player_id,B.player_id].sort().join('|')].state, 'APPROVED');
  assert.equal(store.state.safety[A.subject_id].state, 'PARENT_ACTION_REQUIRED');
  assert.equal(store.state.sessions[sesB].state, 'ACTIVE');
  assert.throws(() => session.startSession(store, A.subject_id, A.player_id), /BLOCKED_BY_SAFETY_STATE/); // restriction survives restart
  store.close();
});
