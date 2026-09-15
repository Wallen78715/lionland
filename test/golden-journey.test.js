// LL-F-002A — THE GOLDEN INTERACTIVE JOURNEY, end to end, plus interaction
// authority invariants: presentation can never outrun the engine.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const { FsDriver } = require('../src/core/driver-fs');
const { MemoryDriver } = require('../src/core/driver-memory');
const identity = require('../src/core/identity');
const parent = require('../src/core/parentAuthority');
const session = require('../src/core/session');
const world = require('../src/core/worldgraph');
const move = require('../src/core/movement');
const { interact } = require('../src/core/interact');
const { objectState } = require('../src/core/objects');
const cafe = require('../src/core/cafe');

test('GOLDEN JOURNEY: create → gate → captain → square → bridge repair → café → parent authority → calm end', () => {
  const dir = fs.mkdtempSync('/tmp/ll-gold-');
  let store = new Store(new FsDriver(dir));
  const par = parent.createParent(store);
  const { subject_id, player_id } = identity.createChildSubject(store, { displayName:'Nova', age:8 });
  parent.linkParent(store, par, subject_id);
  const ses = session.startSession(store, subject_id, player_id);

  // spatially enter Lion Gate and OPEN the doors as a world object
  world.enterZone(store, ses, 'zon_lion_gate');
  move.walkTo(store, ses, 'spot_gate');
  const doors = interact(store, ses, 'obj_gate_doors', 'OPEN');
  assert.equal(doors.state_after, 'OPEN');
  assert.equal(objectState(store, player_id, 'obj_gate_doors'), 'OPEN'); // canonical, not cosmetic

  // explore Captain Square, look through the telescope (curiosity rewarded, horizon stays a story)
  world.enterZone(store, ses, 'zon_captain_square');
  move.walkTo(store, ses, 'spot_telescope');
  const look = interact(store, ses, 'obj_square_telescope', 'LOOK');
  assert.match(look.world_response.line, /story for now/);

  // approach Math Mountain, manipulate the bridge: wrong stars fizzle, right stars repair
  world.enterZone(store, ses, 'zon_math_mountain');
  assert.throws(() => interact(store, ses, 'obj_star_bridge', 'PLACE_STARS', { value:3 }), /TOO_FAR_AWAY/);
  move.walkTo(store, ses, 'spot_bridge');
  const miss = interact(store, ses, 'obj_star_bridge', 'PLACE_STARS', { value:9 });
  assert.equal(miss.correct, false);
  assert.equal(objectState(store, player_id, 'obj_star_bridge'), 'BROKEN'); // world did NOT change
  const hit = interact(store, ses, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  assert.equal(hit.correct, true);
  assert.equal(hit.world_response.captain_reaction, 'CELEBRATES');
  assert.equal(objectState(store, player_id, 'obj_star_bridge'), 'REPAIRED'); // world visibly changed, canonically
  assert.equal(store.state.progress[player_id].stars, 3); // reward granted by the mission engine, once
  const again = interact(store, ses, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  assert.equal(again.already, true);
  assert.equal(store.state.progress[player_id].stars, 3); // idempotent

  // café: drum play, then parent tightens communication and the world respects it immediately
  world.enterZone(store, ses, 'zon_lion_cafe');
  move.walkTo(store, ses, 'spot_drum');
  assert.equal(interact(store, ses, 'obj_cafe_drum', 'PLAY').world_response.captain_reaction, 'DANCES');
  move.walkTo(store, ses, 'spot_table');
  assert.equal(cafe.sendPreset(store, ses, 'p_hello', 'ply_synth_saga').rendered_text, 'Hej!');
  parent.setPolicy(store, par, subject_id, { communication:'EMOTES_ONLY' });
  assert.throws(() => cafe.sendPreset(store, ses, 'p_hello', 'ply_synth_saga'), /COMMUNICATION_MODE_NOT_ALLOWED/);

  // session ends → interactive world actions actually terminate
  world.enterZone(store, ses, 'zon_captain_square');
  session.parentTerminate(store, par, ses);
  assert.throws(() => move.walkTo(store, ses, 'spot_fountain'), /SESSION_NOT_ACTIVE/);
  assert.throws(() => interact(store, ses, 'obj_square_telescope', 'LOOK'), /SESSION_NOT_ACTIVE/);

  // restart: the repaired bridge STAYS repaired (persistence intended)
  store.close();
  store = new Store(new FsDriver(dir));
  assert.equal(objectState(store, player_id, 'obj_star_bridge'), 'REPAIRED');
  store.close();
});

test('interaction authority invariants: context, capability, proximity, zone', () => {
  const store = new Store(new MemoryDriver());
  const par = parent.createParent(store);
  const { subject_id, player_id } = identity.createChildSubject(store, { displayName:'Inv', age:8 });
  parent.linkParent(store, par, subject_id);
  const ses = session.startSession(store, subject_id, player_id);
  world.enterZone(store, ses, 'zon_lion_gate');
  assert.throws(() => interact(store, ses, 'obj_star_bridge', 'PLACE_STARS', { value:3 }), /OBJECT_NOT_IN_THIS_ZONE/);
  move.walkTo(store, ses, 'spot_gate');
  assert.throws(() => interact(store, ses, 'obj_gate_doors', 'PLAY'), /VERB_NOT_SUPPORTED/);
  assert.throws(() => interact(store, ses, 'obj_unknown', 'OPEN'), /UNKNOWN_OBJECT/);
  assert.throws(() => move.walkTo(store, ses, 'spot_bridge'), /UNKNOWN_SPOT_IN_ZONE/);
  store.close();
});
