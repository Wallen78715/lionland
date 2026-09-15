// F-014 — THE KNOWLEDGE TOWER. The binding rule under test: a child climbs to
// find out what is at the top, and being wrong changes the adventure instead of
// punishing anyone.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const { FsDriver } = require('../src/core/driver-fs');
const { MemoryDriver } = require('../src/core/driver-memory');
const identity = require('../src/core/identity');
const parentA = require('../src/core/parentAuthority');
const session = require('../src/core/session');
const world = require('../src/core/worldgraph');
const move = require('../src/core/movement');
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const tower = require('../src/core/tower');
const gc = require('../openworld/graphcheck');
const DAY = { now: 500000 };

const EXPECTED_FLOORS = ['f_hall','f_gears','f_maps','f_echoes','f_prisms','f_observatory'];
const EXPECTED_ROUTES = ['MECHANISM','RIDDLE','DISCOVERY'];

function climber(store, par, name='Nova', age=9){
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  world.enterZone(store, e.session_id, 'zon_knowledge_tower');
  return { ...c, ...e };
}

test('populations: floors and routes match independent lists; every non-summit floor offers all three ways on', () => {
  assert.deepEqual([...tower.ORDER], EXPECTED_FLOORS);
  assert.deepEqual([...tower.ROUTES].sort(), [...EXPECTED_ROUTES].sort());
  for (const id of EXPECTED_FLOORS.slice(1, -1)){
    const f = tower.FLOORS[id];
    assert.ok(f.mechanism && f.riddle && f.hides, id+' must offer a mechanism, a riddle AND something to find');
    assert.ok(f.artifact, id+' holds an artifact');
    assert.ok((f.blend ?? []).length >= 2, id+' blends subjects rather than being a classroom category');
  }
  // the blend across the tower covers many subjects without naming a single lesson
  const blends = new Set(Object.values(tower.FLOORS).flatMap(f=>f.blend ?? []));
  assert.ok(blends.size >= 5, 'maths, logic, geography, language, science and story all appear: '+[...blends]);
});

test('THE BINDING RULE: a wrong mechanism answer reconfigures the tower and opens another way — no penalty, no shame, no counter', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = climber(store, par);
  move.walkTo(store, w.session_id, 'spot_gears');
  // the landing above is sealed until this floor turns
  assert.equal(tower.opened(store, w.session_id, 'f_maps'), false);
  const wrong = tower.FLOORS.f_gears.mechanism.options.find(o=>o !== tower.FLOORS.f_gears.mechanism.answer);
  const r = tower.turn(store, w.session_id, wrong);
  assert.equal(r.opened_way, 'ELSEWHERE');
  assert.equal(r.penalty, null);
  assert.equal(r.shame, null);
  assert.equal(r.retry_count, null);
  assert.match(r.line, /grinds open|slips into a different/);
  assert.ok(r.now_visible.length > 0, 'being wrong REVEALS something');
  assert.match(r.note, /Nothing was wrong here/);
  // nothing was taken away, and the floor can still be climbed by any route
  assert.equal(store.state.progress[w.player_id]?.stars ?? 0, 0);
  assert.equal(tower.state(store, w.session_id).configuration, 'SHIFTED', 'the architecture moved instead');
  const right = tower.turn(store, w.session_id, tower.FLOORS.f_gears.mechanism.answer);
  assert.equal(right.opened_way, 'UP');
  assert.equal(tower.opened(store, w.session_id, 'f_maps'), true);
  store.close();
});

test('THREE HONEST ROUTES: mechanism, riddle and searching each open the way — and a child may mix them floor by floor', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = climber(store, par);
  // floor 1 by mechanism
  move.walkTo(store, w.session_id, 'spot_gears');
  tower.turn(store, w.session_id, tower.FLOORS.f_gears.mechanism.answer);
  // floor 2 by riddle — a wrong riddle answer is patient, not punitive
  move.walkTo(store, w.session_id, 'spot_maps');
  const miss = tower.answerRiddle(store, w.session_id, tower.FLOORS.f_maps.riddle.options.find(o=>o!==tower.FLOORS.f_maps.riddle.answer));
  assert.equal(miss.correct, false);
  assert.equal(miss.penalty, null);
  assert.match(miss.captain, /patient/);
  assert.equal(tower.answerRiddle(store, w.session_id, tower.FLOORS.f_maps.riddle.answer).opened_way, 'UP');
  // floor 3 by searching instead of answering at all
  move.walkTo(store, w.session_id, 'spot_echoes');
  assert.equal(tower.opened(store, w.session_id, 'f_prisms'), false, 'the floor above is sealed before searching');
  const found = tower.search(store, w.session_id);
  assert.equal(found.opened_way, 'UP');
  assert.equal(tower.opened(store, w.session_id, 'f_prisms'), true,
    'searching must ACTUALLY open the way, or there is only one true route after all');
  assert.match(found.captain, /its own kind of clever/);
  // the routes taken are remembered, so no single "correct" path exists
  const routes = tower.progress(store, w.session_id).routes_taken;
  assert.deepEqual([routes.f_gears, routes.f_maps, routes.f_echoes], ['MECHANISM','RIDDLE','DISCOVERY']);
  store.close();
});

test('THE CLIMB: sealed landings, artifacts without grind, and a summit that pays nothing and explains none of the mysteries', () => {
  const dir = fs.mkdtempSync('/tmp/ll-tower-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const w = climber(store, par);
  // a sealed landing says so physically and offers no content
  move.walkTo(store, w.session_id, 'spot_gears');
  move.walkTo(store, w.session_id, 'spot_maps');
  const sealed = tower.look(store, w.session_id);
  assert.equal(sealed.sealed, true);
  assert.match(sealed.line, /has not turned yet/);
  assert.throws(() => tower.take(store, w.session_id), /LANDING_SEALED/);
  // use a VALID option so the refusal can only come from the seal itself
  assert.throws(() => tower.turn(store, w.session_id, tower.FLOORS.f_maps.mechanism.answer), /LANDING_SEALED/);
  assert.throws(() => tower.answerRiddle(store, w.session_id, tower.FLOORS.f_maps.riddle.answer), /LANDING_SEALED/);
  assert.throws(() => tower.search(store, w.session_id), /LANDING_SEALED/);
  // climb properly, taking every artifact on the way
  move.walkTo(store, w.session_id, 'spot_gears');
  tower.turn(store, w.session_id, tower.FLOORS.f_gears.mechanism.answer);
  tower.take(store, w.session_id);
  assert.equal(tower.take(store, w.session_id).already, true, 'an artifact exists once; there is nothing to farm');
  for (const [spot, floor] of [['spot_maps','f_maps'],['spot_echoes','f_echoes'],['spot_prisms','f_prisms']]){
    move.walkTo(store, w.session_id, spot);
    tower.turn(store, w.session_id, tower.FLOORS[floor].mechanism.answer);
    tower.take(store, w.session_id);
  }
  move.walkTo(store, w.session_id, 'spot_observatory');
  // the orrery needs the key that only the summit floor holds
  assert.throws(() => tower.wakeOrrery(store, w.session_id), /NO_KEY/);
  tower.take(store, w.session_id);
  const top = tower.wakeOrrery(store, w.session_id);
  assert.match(top.line, /brass planets lift/i);
  assert.equal(top.stars, null);
  assert.equal(store.state.progress[w.player_id].stars, 0, 'the view is the reward');
  assert.ok(store.state.progress[w.player_id].badges.includes('climbed_the_tower'));
  // and the summit deliberately resolves none of the Founder mysteries
  assert.match(top.note, /Starlight Door|northern mist/);
  const everything = JSON.stringify([tower.FLOORS, top]);
  assert.ok(!/boreas/i.test(everything), 'Boreas is not touched anywhere in the tower');
  assert.ok(!/the door opens|beyond the mist lies/i.test(everything), 'no mystery is quietly answered');
  // durable across restart, and the second wake is idempotent
  assert.equal(tower.wakeOrrery(store, w.session_id).already, true);
  session.parentTerminate(store, par, w.session_id);
  store.close(); store = new Store(new FsDriver(dir));
  assert.equal(store.state.tower[`${w.player_id}:tower`].orrery, true, 'the sky keeps turning');
  assert.equal(store.state.tower[`${w.player_id}:tower`].artifacts.length, 5);
  store.close();
});

test('TOWER AUTHORITY: wrong zone, sealed floors, sibling isolation, parent PLAY OFF, dead session', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const a = climber(store, par, 'Nova', 9);
  const b = climber(store, par, 'Miro', 6);
  world.enterZone(store, a.session_id, 'zon_captain_square', DAY);
  assert.throws(() => tower.look(store, a.session_id), /WRONG_ZONE_FOR_TOWER/);
  world.enterZone(store, a.session_id, 'zon_knowledge_tower');
  move.walkTo(store, a.session_id, 'spot_gears');
  tower.turn(store, a.session_id, tower.FLOORS.f_gears.mechanism.answer);
  tower.take(store, a.session_id);
  // the sibling's tower is their own: sealed floors, no artifacts
  move.walkTo(store, b.session_id, 'spot_gears');
  assert.equal(tower.progress(store, b.session_id).artifacts, 0);
  assert.equal(tower.opened(store, b.session_id, 'f_maps'), false, "one child's climb is not another's");
  // parent PLAY OFF bites mid-climb
  parentA.setPolicy(store, par, a.subject_id, { play:false });
  assert.throws(() => tower.turn(store, a.session_id, tower.FLOORS.f_gears.mechanism.answer), /PLAY_NOT_PERMITTED/);
  assert.throws(() => tower.look(store, a.session_id), /PLAY_NOT_PERMITTED/);
  parentA.setPolicy(store, par, a.subject_id, { play:true });
  session.parentTerminate(store, par, a.session_id);
  assert.throws(() => tower.search(store, a.session_id), /SESSION_NOT_ACTIVE/);
  store.close();
});

test('THE HIDDEN STAIR is a genuine shortcut, and it is the only intentional one-way in the world', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = climber(store, par);
  move.walkTo(store, w.session_id, 'spot_hidden_stair');
  const stair = tower.look(store, w.session_id);
  assert.equal(stair.hidden_stair, true);
  assert.equal(stair.usable, false, 'it needs something found elsewhere first');
  assert.match(stair.line, /skips two floors/);
  // it really does skip floors in the graph
  const { SPOT_GRAPH } = require('../src/core/movement');
  assert.ok(SPOT_GRAPH.zon_knowledge_tower.spot_hidden_stair.includes('spot_echoes'));
  // and the world's ONLY one-way edge is this deliberate secret
  const oneWay = gc.graphConsistency().one_way;
  assert.deepEqual(oneWay, [{ zone:'zon_knowledge_tower', from:'spot_hidden_stair', to:'spot_echoes' }],
    'an accidental one-way street anywhere else would show up right here');
  store.close();
});
