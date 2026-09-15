// LL-F-002 Wave 1 batteries: spatial truth, asset truth, arrival, Captain memory.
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
const worldspace = require('../src/core/worldspace');
const { captainAsset, assetTruthReport } = require('../src/core/captain-asset');
const { arrivalSequence } = require('../src/core/arrival');
const { captainMemory, memoryLine } = require('../src/core/captain-memory');

function rig(age=8){
  const store = new Store(new MemoryDriver());
  const par = parent.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Forge', age });
  parent.linkParent(store, par, c.subject_id);
  const ses = session.startSession(store, c.subject_id, c.player_id);
  return { store, par, ses, ...c };
}

test('§008 spatial model: every place maps to a canonical zone; paths reference real places', () => {
  const { SPACE } = worldspace;
  for (const p of SPACE.places) assert.ok(world.zone(p.zone_id), 'zone exists for '+p.zone_id);
  const ids = new Set(SPACE.places.map(p=>p.zone_id));
  for (const [a,b] of SPACE.paths){ assert.ok(ids.has(a) && ids.has(b), `path ${a}-${b}`); }
});

test('§009 spatial map: DISCOVERED per player, COMING_SOON honest, CONCEPT_ONLY never implemented', () => {
  const r = rig();
  world.enterZone(r.store, r.ses, 'zon_lion_gate');
  world.enterZone(r.store, r.ses, 'zon_captain_square');
  const map = worldspace.spatialMap(r.store, r.ses);
  const by = id => map.places.find(p=>p.zone_id===id);
  assert.equal(by('zon_lion_gate').status, 'DISCOVERED');
  assert.equal(by('zon_captain_square').status, 'DISCOVERED');
  assert.equal(by('zon_captain_square').here, true);
  assert.equal(by('zon_math_mountain').status, 'OPEN');
  assert.equal(by('zon_science_lab').status, 'COMING_SOON');
  assert.ok(map.horizon.every(h=>h.state==='CONCEPT_ONLY'), 'horizon stays concept-only');
  for (const h of map.horizon) assert.ok(!map.places.find(p=>p.zone_id===h.concept_id), 'concepts are not places');
  r.store.close();
});

test('§004 asset adapter: dev representation never claims approval', () => {
  const a = captainAsset('captain_portrait');
  assert.equal(a.approved, false);
  assert.match(a.truth, /NOT the approved/);
  assert.throws(() => captainAsset('captain_hologram'), /UNKNOWN_ASSET_SLOT/);
  assert.ok(assetTruthReport().every(x => x.approved === false), 'no asset falsely approved');
});

test('§005/§006 arrival: first visit differs from returning visit', () => {
  const r = rig();
  const first = arrivalSequence(r.store, r.subject_id);
  assert.equal(first.kind, 'FIRST_VISIT');
  assert.ok(first.steps.includes('YOUR_LION_ARRIVES'));
  session.parentTerminate(r.store, r.par, r.ses);
  const again = arrivalSequence(r.store, r.subject_id);
  assert.equal(again.kind, 'RETURNING');
  assert.ok(!again.steps.includes('IDENTITY'), 'returning skips identity beat');
  r.store.close();
});

test('§040 Captain memory: derived-only classes; silent when nothing earned; expires with source', () => {
  const r = rig();
  world.enterZone(r.store, r.ses, 'zon_lion_gate');
  assert.equal(memoryLine(r.store, r.ses), null); // silence is honest
  world.enterZone(r.store, r.ses, 'zon_math_mountain');
  mission.startMission(r.store, r.ses, 'msn_first_adventure');
  mission.answer(r.store, r.ses, 'msn_first_adventure', 3);
  assert.match(memoryLine(r.store, r.ses), /Star Bridge/);
  const m = captainMemory(r.store, r.ses);
  assert.deepEqual(Object.keys(m).filter(k=>k===k.toUpperCase()), m.classes); // no mystery classes
  // expiry with source: a NEW session has fresh zone_history → places memory resets
  session.parentTerminate(r.store, r.par, r.ses);
  const ses2 = session.startSession(r.store, r.subject_id, r.player_id);
  const m2 = captainMemory(r.store, ses2);
  assert.deepEqual(m2.PLACES_DISCOVERED, []); // derived memory expired with its source
  assert.ok(m2.MISSIONS_COMPLETED.includes('msn_first_adventure')); // durable progress remains (§039 governed)
  r.store.close();
});
