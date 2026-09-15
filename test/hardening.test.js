// Wave 27 hardening from mutation evidence — one test per surviving guard.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { Store } = require('../src/core/store');
const { MemoryDriver } = require('../src/core/driver-memory');
const identity = require('../src/core/identity');
const parent = require('../src/core/parentAuthority');
const session = require('../src/core/session');
const world = require('../src/core/worldgraph');
const social = require('../src/core/socialGraph');
const mission = require('../src/core/mission');
const wellbeing = require('../src/core/wellbeing');

function rig(age=8){
  let now = 1_000_000; const store = new Store(new MemoryDriver(), ()=>now);
  const par = parent.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Guard', age });
  parent.linkParent(store, par, c.subject_id);
  return { store, par, ...c, setNow:v=>{now=v;} };
}

test('safety state blocks new sessions (kills session neq@0 + emergencyRestrict path)', () => {
  const r = rig();
  parent.emergencyRestrict(r.store, r.par, r.subject_id);
  assert.throws(() => session.startSession(r.store, r.subject_id, r.player_id), /BLOCKED_BY_SAFETY_STATE: PARENT_ACTION_REQUIRED/);
  const stranger = parent.createParent(r.store);
  assert.throws(() => parent.emergencyRestrict(r.store, stranger, r.subject_id), /UNAUTHORIZED/);
  r.store.close();
});

test('session guards: unknown session and illegal transition throw', () => {
  const r = rig();
  assert.throws(() => session.transition(r.store, 'ses_nope', 'ACTIVE', 'x'), /UNKNOWN_SESSION/);
  const ses = session.startSession(r.store, r.subject_id, r.player_id);
  assert.throws(() => session.transition(r.store, ses, 'CREATED', 'x'), /ILLEGAL_TRANSITION/);
  assert.throws(() => session.parentTerminate(r.store, r.par, 'ses_nope'), /UNKNOWN_SESSION/);
  r.store.close();
});

test('linkParent guards: unknown parent / unknown subject', () => {
  const r = rig();
  assert.throws(() => parent.linkParent(r.store, 'par_nope', r.subject_id), /UNKNOWN_PARENT/);
  assert.throws(() => parent.linkParent(r.store, r.par, 'sub_nope'), /UNKNOWN_SUBJECT/);
  r.store.close();
});

test('worldgraph guards: unknown zone; UNKNOWN band conservative beyond entry', () => {
  const r = rig();
  const ses = session.startSession(r.store, r.subject_id, r.player_id);
  assert.throws(() => world.enterZone(r.store, ses, 'zon_narnia'), /UNKNOWN_ZONE/);
  const u = rig(99); // band UNKNOWN — must remain possible (§024), handled conservatively
  const us = session.startSession(u.store, u.subject_id, u.player_id);
  world.enterZone(u.store, us, 'zon_lion_gate'); // ENTRY allowed
  assert.throws(() => world.enterZone(u.store, us, 'zon_captain_square'), /UNKNOWN_BAND_RESTRICTED/);
  r.store.close(); u.store.close();
});

test('social guards: self-friend, blocked pair, approve without pending', () => {
  const r = rig(); const b = identity.createChildSubject(r.store, { displayName:'B', age:9 });
  const bpar = parent.createParent(r.store); parent.linkParent(r.store, bpar, b.subject_id);
  assert.throws(() => social.requestFriend(r.store, r.player_id, r.player_id), /SELF_FRIEND_FORBIDDEN/);
  social.block(r.store, b.player_id, r.player_id);
  assert.throws(() => social.requestFriend(r.store, r.player_id, b.player_id), /BLOCKED_RELATIONSHIP/);
  const c = identity.createChildSubject(r.store, { displayName:'C', age:9 });
  const cpar = parent.createParent(r.store); parent.linkParent(r.store, cpar, c.subject_id);
  assert.throws(() => social.approveFriend(r.store, cpar, c.player_id, r.player_id), /NO_PENDING_REQUEST/);
  r.store.close();
});

test('mission guards: inactive session, unknown mission, wrong zone, answer before start', () => {
  const r = rig();
  const ses = session.startSession(r.store, r.subject_id, r.player_id);
  world.enterZone(r.store, ses, 'zon_lion_gate');
  assert.throws(() => mission.startMission(r.store, ses, 'msn_nope'), /UNKNOWN_MISSION/);
  assert.throws(() => mission.startMission(r.store, ses, 'msn_first_adventure'), /WRONG_ZONE_FOR_MISSION/);
  assert.throws(() => mission.answer(r.store, ses, 'msn_first_adventure', 3), /MISSION_NOT_ACTIVE/);
  session.parentTerminate(r.store, r.par, ses);
  assert.throws(() => mission.startMission(r.store, ses, 'msn_first_adventure'), /SESSION_NOT_ACTIVE/);
  r.store.close();
});

test('wellbeing boundaries: exact limit ends, warn threshold exact, unknown session throws', () => {
  const r = rig();
  const ses = session.startSession(r.store, r.subject_id, r.player_id);
  r.setNow(1_000_000 + 55*60000); // exactly limit-5 → warn (>= boundary)
  assert.equal(wellbeing.checkTimePolicy(r.store, ses).action, 'BREAK_SOON');
  r.setNow(1_000_000 + 60*60000); // exactly limit → ended (>= boundary)
  assert.equal(wellbeing.checkTimePolicy(r.store, ses).action, 'ENDED_BY_TIME_POLICY');
  assert.throws(() => wellbeing.checkTimePolicy(r.store, 'ses_nope'), /UNKNOWN_SESSION/);
  r.store.close();
});

test('store guard: unknown event type is refused', () => {
  const r = rig();
  assert.throws(() => r.store.emit('TOTALLY_FAKE_EVENT', 'x', 'y', {}), /UNKNOWN_EVENT_TYPE/);
  r.store.close();
});

test('play=false blocks new sessions (kills session throw@1)', () => {
  const r = rig();
  parent.setPolicy(r.store, r.par, r.subject_id, { play:false });
  assert.throws(() => session.startSession(r.store, r.subject_id, r.player_id), /PLAY_NOT_PERMITTED/);
  parent.setPolicy(r.store, r.par, r.subject_id, { play:true }); // negative control (§068)
  const ses = session.startSession(r.store, r.subject_id, r.player_id);
  assert.ok(ses.startsWith('ses_'));
  r.store.close();
});
