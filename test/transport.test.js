// F-021 — THE TRANSPORT NETWORK. A route must never become a way around authority.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const { MemoryDriver } = require('../src/core/driver-memory');
const identity = require('../src/core/identity');
const parentA = require('../src/core/parentAuthority');
const session = require('../src/core/session');
const world = require('../src/core/worldgraph');
const move = require('../src/core/movement');
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const transport = require('../src/core/transport');
const DAY = { now: 500000 };

const EXPECTED_MODES = ['WALK','TRAM','FERRY','SHIP'];

function traveller(store, par, name='Nova', age=9){
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  return { ...c, ...e };
}

test('populations and world agreement: every endpoint is a real zone, every zone is reachable, nothing is service-gated', () => {
  assert.deepEqual([...transport.MODES].sort(), [...EXPECTED_MODES].sort());
  const v = transport.verifyAgainstWorld();
  assert.deepEqual(v.unknown_endpoints, [], 'a route to a zone that does not exist is a route to nowhere');
  assert.deepEqual(v.unreachable_zones, [], 'a zone no service or path reaches is a room with no door');
  assert.deepEqual(v.gated_by_service, [],
    'no always-available service may deliver a child into a zone that requires having arrived another way');
  assert.equal(v.clean, true);
});

test('NO WAITING GATES CONTENT: every boardable service is always available and departs now', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = traveller(store, par);
  for (const s of Object.values(transport.SERVICES)){
    assert.equal(s.wait_seconds, 0, s.service_id+' must never make a child wait');
    assert.ok(['ALWAYS_AVAILABLE','EXPEDITION_ONLY'].includes(s.availability));
  }
  const dep = transport.departures(store, w.session_id);
  assert.ok(dep.length >= 6, 'the square is a hub');
  for (const d of dep){
    assert.equal(d.wait_seconds, 0);
    assert.equal(d.departs, 'now');
    assert.equal(d.missable, false);
  }
  // no field anywhere in the module could express a timetable that blocks
  const src = fs.readFileSync('src/core/transport.js','utf8').replace(/\/\/.*$/gm,'').replace(/'[^'\n]*'/g,"''");
  for (const rx of [/setTimeout/, /Date\.now\(\)\s*[<>]/, /next_departure/, /minutes_until/])
    assert.ok(!rx.test(src), 'no waiting mechanism: '+rx);
  store.close();
});

test('A ROUTE IS NEVER A WAY AROUND AUTHORITY: the tram cannot reach the island, and the Wavesong stays an expedition', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = traveller(store, par);
  // no service anywhere offers the island
  const allLegs = Object.values(transport.SERVICES).flatMap(s =>
    s.availability === 'ALWAYS_AVAILABLE' ? s.legs : []);
  assert.ok(!allLegs.some(([,b]) => b === 'zon_isle_whispers'),
    'no always-available service lists the island as a destination');
  // and asking for it directly is refused
  assert.throws(() => transport.ride(store, w.session_id, 'svc_tram', 'zon_isle_whispers'), /NO_SUCH_LEG/);
  assert.throws(() => transport.ride(store, w.session_id, 'svc_wavesong', 'zon_isle_whispers'), /SERVICE_NOT_BOARDABLE_HERE/);
  assert.throws(() => transport.ride(store, w.session_id, 'svc_invented', 'zon_captain_square'), /UNKNOWN_SERVICE/);
  // the island's own rule still decides, exactly as before
  assert.throws(() => world.enterZone(store, w.session_id, 'zon_isle_whispers'), /arrive by ship/);

  // COUNTERFACTUAL FIXTURE (OMEGA §234): with no service routing into a gated
  // zone, "the ride respects authority" and "the ride ignores authority" look
  // identical. So give the tram an island leg on purpose and prove the ZONE
  // refuses the ride — and that the cross-check names the leg as illegal.
  const tram = transport.SERVICES.svc_tram;
  const savedLegs = tram.legs;
  tram.legs = [...savedLegs, ['zon_captain_square','zon_isle_whispers']];
  try {
    move.walkTo(store, w.session_id, 'spot_globe_portal');
    assert.throws(() => transport.ride(store, w.session_id, 'svc_tram', 'zon_isle_whispers'),
      /arrive by ship/, 'a ride into a gated zone must be refused BY THE ZONE, not by the timetable');
    const v = transport.verifyAgainstWorld();
    assert.equal(v.clean, false, 'and the cross-check must notice the illegal leg');
    assert.ok(v.gated_by_service.some(g => g.zone === 'zon_isle_whispers'),
      'naming the service that would have bypassed a gate');
  } finally { tram.legs = savedLegs; }
  assert.equal(transport.verifyAgainstWorld().clean, true, 'and the real network is clean again');
  store.close();
});

test('RIDING: the tram takes you to the High Halls from its stop, and only from its stop', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = traveller(store, par);
  // you have to be at the tram stop
  move.walkTo(store, w.session_id, 'spot_fountain');
  assert.throws(() => transport.ride(store, w.session_id, 'svc_tram', 'zon_knowledge_tower'), /TOO_FAR_AWAY/);
  move.walkTo(store, w.session_id, 'spot_globe_portal');
  const r = transport.ride(store, w.session_id, 'svc_tram', 'zon_knowledge_tower');
  assert.equal(r.arrived, 'zon_knowledge_tower');
  assert.equal(r.waited_seconds, 0);
  assert.equal(r.bypassed_authority, false);
  assert.match(r.line, /leans into the curve/);
  // every High Hall is on the line
  for (const hall of ['zon_creator_workshop','zon_captain_stage','zon_history_hall','zon_mission_hq','zon_movement_arena']){
    world.enterZone(store, w.session_id, 'zon_captain_square', DAY);
    move.walkTo(store, w.session_id, 'spot_globe_portal');
    assert.equal(transport.ride(store, w.session_id, 'svc_tram', hall).arrived, hall);
  }
  store.close();
});

test('TRANSPORT AUTHORITY: parent PLAY OFF and a dead session stop every service', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = traveller(store, par);
  move.walkTo(store, w.session_id, 'spot_globe_portal');
  parentA.setPolicy(store, par, w.subject_id, { play:false });
  assert.throws(() => transport.ride(store, w.session_id, 'svc_tram', 'zon_history_hall'), /PLAY_NOT_PERMITTED/);
  assert.throws(() => transport.departures(store, w.session_id), /PLAY_NOT_PERMITTED/);
  parentA.setPolicy(store, par, w.subject_id, { play:true });
  session.parentTerminate(store, par, w.session_id);
  assert.throws(() => transport.ride(store, w.session_id, 'svc_tram', 'zon_history_hall'), /SESSION_NOT_ACTIVE/);
  store.close();
});
