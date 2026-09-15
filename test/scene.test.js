// LL-X LAB-002 §7 — the first causally alive composition, and its counterfactual.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { Store } = require('../src/core/store');
const { MemoryDriver } = require('../src/core/driver-memory');
const identity = require('../src/core/identity');
const parentA = require('../src/core/parentAuthority');
const world = require('../src/core/worldgraph');
const move = require('../src/core/movement');
const { interact } = require('../src/core/interact');
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const discovery = require('../src/core/discovery');
const garden = require('../src/core/garden');
const arena = require('../src/core/arena');
const scene = require('../xlab/scene');
const DAY = { now: 500000 };

function livedInWorld(){
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:9 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  // the child actually does things, so there is a world to have consequences in
  world.enterZone(store, e.session_id, 'zon_math_mountain');
  move.walkTo(store, e.session_id, 'spot_bridge');
  interact(store, e.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  move.walkTo(store, e.session_id, 'spot_summit');
  discovery.attempt(store, e.session_id, 'disc_lumen', 8);
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  world.enterZone(store, e.session_id, 'zon_health_garden');
  move.walkTo(store, e.session_id, 'spot_plots');
  garden.plant(store, e.session_id, 'plot_1', 'seed_sunfruit');
  // and finishes something, so a source-owned COMPLETED fact exists to read back
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  world.enterZone(store, e.session_id, 'zon_movement_arena');
  move.walkTo(store, e.session_id, 'spot_arena_floor');
  arena.start(store, e.session_id, 'rtn_morning_stretch');
  for (const m of arena.state(store, e.session_id).moves) arena.perform(store, e.session_id, m);
  // and ends standing where the WORLD gives Captain something true to say:
  // something of theirs is growing, which needs no knowledge of him at all
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  world.enterZone(store, e.session_id, 'zon_health_garden');
  move.walkTo(store, e.session_id, 'spot_plots');
  return { store, par, ...c, ...e };
}

test('THE LOOP FIRES: independent participants perceive, know, act and cause consequences', () => {
  const w = livedInWorld();
  const r = scene.run(w.store, w.session_id);
  assert.equal(r.of, 7);
  assert.equal(r.scripted_result, false);
  // every arrow fired, and each is attributable to the engine that owns it
  for (const arrow of scene.ARROWS)
    assert.equal(r.arrows[arrow], true, arrow+' did not fire: '+JSON.stringify(r.detail[arrow]));
  assert.equal(r.arrows_fired, 7);
  // PERCEPTION is bounded: some heard, not all
  assert.ok(r.detail.PERCEPTION.heard_by.length >= 1);
  assert.equal(r.detail.PERCEPTION.everyone, false);
  // KNOWLEDGE is rooted in a witness, not in a database
  assert.equal(r.detail.KNOWLEDGE.rooted_in_witness, true);
  assert.ok(!/database|store/i.test(r.detail.KNOWLEDGE.because));
  assert.match(r.detail.KNOWLEDGE.because, /saw it in/);
  // INTENT came from world state and measured no child
  assert.equal(r.detail.INTENT.measured_child, null);
  assert.equal(r.detail.INTENT.required, false);
  // ACTION between inhabitants was not caused by the child
  assert.equal(r.detail.ACTION.caused_by_child, false);
  // CONSEQUENCE is about the world and is not stored
  assert.equal(r.detail.CONSEQUENCE.about, 'THE_WORLD');
  assert.equal(r.detail.CONSEQUENCE.stored, false);
  // and the loop closes on a fact owned elsewhere
  assert.equal(r.detail.WORLD_AGAIN.hq_owns_truth, false);
  assert.ok(r.detail.WORLD_AGAIN.completed.length >= 1);
  w.store.close();
});

test('THE COUNTERFACTUAL WORLD: the bell never rings and the perception-knowledge arrows disappear', () => {
  const w = livedInWorld();
  const withBell = scene.run(w.store, w.session_id);
  const without = scene.run(w.store, w.session_id, { event:null });
  // the arrows that depend on the event are gone
  assert.equal(without.arrows.WORLD, false);
  assert.equal(without.arrows.PERCEPTION, false);
  assert.equal(without.arrows.KNOWLEDGE, false);
  assert.deepEqual(without.detail.PERCEPTION.heard_by, []);
  assert.equal(without.detail.KNOWLEDGE.told, false);
  assert.equal(without.detail.KNOWLEDGE.recipient_knows, false);
  assert.equal(without.detail.KNOWLEDGE.because, 'NO_CHAIN');
  assert.deepEqual(without.ledger.links, [], 'nothing was ever observed');
  // the arrows that depend on the CHILD's world are unaffected — they have a
  // different cause, and a good counterfactual must not delete everything
  assert.equal(without.arrows.INTENT, withBell.arrows.INTENT);
  assert.equal(without.arrows.CONSEQUENCE, true);
  assert.equal(without.arrows.WORLD_AGAIN, true);
  assert.ok(without.arrows_fired < withBell.arrows_fired);
  assert.equal(withBell.arrows_fired - without.arrows_fired, 3, 'exactly the three event-dependent arrows');
  w.store.close();
});

test('EVERY ARROW IS INDEPENDENTLY REQUIRED: deleting one changes the downstream result', () => {
  const w = livedInWorld();
  // delete PERCEPTION by moving the event out of everybody's earshot
  const unheard = scene.run(w.store, w.session_id,
    { event:{ ...scene.BELL, event_id:'evt_far', source_zone:'zon_isle_whispers' } });
  assert.equal(unheard.arrows.WORLD, true, 'the event still happened');
  assert.equal(unheard.arrows.PERCEPTION, false, 'but nobody was near enough');
  assert.equal(unheard.arrows.KNOWLEDGE, false, 'so nobody could come to know it');
  assert.equal(unheard.detail.KNOWLEDGE.because, 'NO_CHAIN');
  // delete KNOWLEDGE by ringing at an hour when the baker is not in the square
  const wrongHour = scene.run(w.store, w.session_id, { phase:'MORNING',
    event:{ ...scene.BELL, phase:'MORNING' } });
  assert.equal(wrongHour.arrows.WORLD, true);
  if (!wrongHour.detail.PERCEPTION.heard_by.includes('npc_baker'))
    assert.equal(wrongHour.detail.KNOWLEDGE.told, false, 'she cannot pass on what she did not hear');
  // a quiet bell reaches only its own zone: perception narrows, knowledge follows
  const quiet = scene.run(w.store, w.session_id, { event:{ ...scene.BELL, event_id:'evt_q', reach:'NORMAL' } });
  assert.ok(quiet.detail.PERCEPTION.heard_by.length <= scene.run(w.store, w.session_id).detail.PERCEPTION.heard_by.length);
  w.store.close();
});
