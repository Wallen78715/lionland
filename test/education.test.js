// §015/§033/§076 — education engine, provenance discipline, recommendations.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { Store } = require('../src/core/store');
const { MemoryDriver } = require('../src/core/driver-memory');
const identity = require('../src/core/identity');
const parent = require('../src/core/parentAuthority');
const session = require('../src/core/session');
const world = require('../src/core/worldgraph');
const mission = require('../src/core/mission');
const education = require('../src/core/education');
const recommend = require('../src/core/recommend');
require('../src/core/activities-catalog');

function rig(age=8){
  const store = new Store(new MemoryDriver());
  const par = parent.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Geo', age });
  parent.linkParent(store, par, c.subject_id);
  const ses = session.startSession(store, c.subject_id, c.player_id);
  world.enterZone(store, ses, 'zon_lion_gate');
  return { store, par, ses, ...c };
}

test('§033 factual activity without provenance is refused at registration', () => {
  assert.throws(() => education.registerActivity({
    activity_id:'act_bad_fact', domain:'GEOGRAPHY', concept:'x', age_bands:['EARLY'], difficulty:1,
    learning_objective:'x', interaction_model:'card', completion_rule:'correct_answer', version:1,
    factual:true, prompt_by_band:{EARLY:'?'}, answer:'y'
  }), /FACTUAL_ACTIVITY_REQUIRES_PROVENANCE/);
  assert.throws(() => education.registerActivity({ activity_id:'act_incomplete' }), /ACTIVITY_MISSING_FIELD/);
  assert.throws(() => education.getActivity('act_nope'), /UNKNOWN_ACTIVITY/);
});

test('World Explorer open in canon: geography mission playable end to end', () => {
  const r = rig(8);
  world.enterZone(r.store, r.ses, 'zon_world_explorer');
  const m = mission.startMission(r.store, r.ses, 'msn_explorer_KE');
  assert.match(m.brief, /Kenya/);
  assert.equal(mission.answer(r.store, r.ses, 'msn_explorer_KE', 'Europe').correct, false);
  const win = mission.answer(r.store, r.ses, 'msn_explorer_KE', 'Africa');
  assert.equal(win.correct, true);
  assert.equal(r.store.state.progress[r.player_id].stars, 1);
  assert.equal(r.store.state.progress[r.player_id].badges.length, 0); // no badge on explorer singles
  r.store.close();
});

test('§076 recommendation prefers an untried domain, with transparent reason', () => {
  const r = rig(8);
  world.enterZone(r.store, r.ses, 'zon_math_mountain');
  mission.startMission(r.store, r.ses, 'msn_first_adventure');
  mission.answer(r.store, r.ses, 'msn_first_adventure', 3);
  const rec = recommend.recommendNext(r.store, r.ses);
  assert.equal(rec.domain, 'GEOGRAPHY'); // math done → variety says geography
  assert.equal(rec.reason, 'NEW_DOMAIN_VARIETY');
  r.store.close();
});

test('Star Bridge unchanged through the education engine (regression)', () => {
  const r = rig(11);
  world.enterZone(r.store, r.ses, 'zon_math_mountain');
  const m = mission.startMission(r.store, r.ses, 'msn_first_adventure');
  assert.match(m.brief, /arches/); // OLDER band prompt
  assert.equal(mission.answer(r.store, r.ses, 'msn_first_adventure', 12).correct, true);
  r.store.close();
});
