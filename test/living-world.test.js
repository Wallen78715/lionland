// LL-F-002H — living-world batteries: determinism, purity, rhythm, and the
// §11 NON-INTERFERENCE proof: aliveness never touches authority.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const { FsDriver } = require('../src/core/driver-fs');
const identity = require('../src/core/identity');
const parentA = require('../src/core/parentAuthority');
const world = require('../src/core/worldgraph');
const move = require('../src/core/movement');
const { interact } = require('../src/core/interact');
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const worldtime = require('../src/core/worldtime');
const ambient = require('../src/core/ambient');
const companions = require('../src/core/companions');
const discovery = require('../src/core/discovery');
const mission = require('../src/core/mission');
const cap = require('../src/core/captain-presence');

const T = { MORNING: 100000, DAY: 500000, EVENING: 950000, NIGHT: 1300000 }; // fixed points in the 24-min cycle

function enterSquare(store, now = T.DAY){
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', { now });
  return { par, ...c, ...e };
}

test('§2 world time is deterministic, inspectable, shared: fixed instants give fixed phases and weather', () => {
  assert.equal(worldtime.phase(T.MORNING), 'MORNING');
  assert.equal(worldtime.phase(T.DAY), 'DAY');
  assert.equal(worldtime.phase(T.EVENING), 'EVENING');
  assert.equal(worldtime.phase(T.NIGHT), 'NIGHT');
  assert.equal(worldtime.phase(T.DAY), worldtime.phase(T.DAY)); // pure
  assert.ok(worldtime.WEATHERS.includes(worldtime.weather(T.DAY)));
  assert.equal(worldtime.weather(0), worldtime.weather(1000)); // same world day, same weather
});

test('§3/§5 ambient life and idle cues are pure presentation: deterministic, zero canonical writes', () => {
  const store = new Store(new (require('../src/core/driver-memory').MemoryDriver)());
  const w = enterSquare(store);
  const before = JSON.stringify(store.state);
  const a1 = ambient.ambientFor('zon_captain_square', T.NIGHT);
  const a2 = ambient.ambientFor('zon_captain_square', T.NIGHT);
  assert.deepEqual(a1, a2); // deterministic
  assert.ok(a1.some(x => x.ambient_id === 'amb_square_fireflies'));
  assert.ok(a1.every(x => x.interactive === false));
  assert.equal(ambient.ambientFor('zon_captain_square', T.DAY).some(x=>x.ambient_id==='amb_square_fireflies'), false);
  // idle cue for an undiscovered lion is null; nothing about asking wrote anything
  assert.equal(companions.idleCue(store, w.session_id, 'col_lumen', T.DAY), null);
  assert.equal(JSON.stringify(store.state), before, 'ambient + idle wrote NOTHING to canonical state');
  // and for a DISCOVERED lion, the idle cue is still pure: descriptor out, zero writes
  world.enterZone(store, w.session_id, 'zon_math_mountain', { now: T.DAY });
  move.walkTo(store, w.session_id, 'spot_bridge');
  interact(store, w.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  move.walkTo(store, w.session_id, 'spot_summit');
  discovery.attempt(store, w.session_id, 'disc_lumen', 8);
  world.enterZone(store, w.session_id, 'zon_captain_square', { now: T.DAY });
  const snap = JSON.stringify(store.state);
  const cue = companions.idleCue(store, w.session_id, 'col_lumen', T.DAY);
  assert.ok(cue && cue.cue.length > 0 && cue.interactive === false);
  assert.equal(companions.idleCue(store, w.session_id, 'col_lumen', T.DAY).cue, cue.cue); // deterministic
  assert.equal(JSON.stringify(store.state), snap, 'a discovered lion idle cue wrote NOTHING');
});

test('§6 Captain daily rhythm is canonical and phase-true; night stargazing is interactable at the telescope', () => {
  for (const [phase, expect] of [['MORNING','spot_fountain'],['DAY','spot_captain'],['EVENING','spot_stage_steps'],['NIGHT','spot_telescope']]){
    const store = new Store(new (require('../src/core/driver-memory').MemoryDriver)());
    const w = enterSquare(store, T[phase]);
    const c = cap.captainState(store, w.session_id);
    assert.equal(c.spot, expect, phase);
    assert.equal(c.activity, cap.RHYTHM[phase].activity);
    // spatial truth holds at every hour: walk to him, wheel opens, talk carries the hour
    move.walkTo(store, w.session_id, c.spot);
    assert.equal(cap.interactionWheel(store, w.session_id).available, true);
    assert.match(cap.talk(store, w.session_id, T[phase]).text, new RegExp(cap.RHYTHM[phase].line.slice(0,12).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
    store.close();
  }
});

test('§6 rhythm never disturbs a journey in progress', () => {
  const store = new Store(new (require('../src/core/driver-memory').MemoryDriver)());
  const w = enterSquare(store, T.DAY);
  move.walkTo(store, w.session_id, 'spot_captain');
  cap.invite(store, w.session_id); cap.follow(store, w.session_id);
  world.enterZone(store, w.session_id, 'zon_captain_square', { now: T.NIGHT }); // re-entry at another hour
  assert.ok(cap.captainState(store, w.session_id).journey, 'the walk together outranks the routine');
  store.close();
});

test('§4 micro-interactions delight without rewarding: no stars, no badges, no object-state drift', () => {
  const store = new Store(new (require('../src/core/driver-memory').MemoryDriver)());
  const w = enterSquare(store, T.DAY);
  move.walkTo(store, w.session_id, 'spot_fountain');
  const p0 = JSON.stringify(store.state.progress[w.player_id] ?? {});
  const r1 = interact(store, w.session_id, 'obj_square_fountain', 'TOUCH');
  const r2 = interact(store, w.session_id, 'obj_square_fountain', 'TOUCH');
  assert.ok(r1.world_response.line.length > 0);
  assert.equal(r1.state_after, 'IDLE');
  assert.equal(JSON.stringify(store.state.progress[w.player_id] ?? {}), p0, 'fun granted nothing');
  store.close();
});

test('§11 NON-INTERFERENCE: the discovery journey runs identically at NIGHT — no phase gates anything', () => {
  const store = new Store(new (require('../src/core/driver-memory').MemoryDriver)());
  const w = enterSquare(store, T.NIGHT);
  world.enterZone(store, w.session_id, 'zon_math_mountain', { now: T.NIGHT });
  move.walkTo(store, w.session_id, 'spot_bridge');
  interact(store, w.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  move.walkTo(store, w.session_id, 'spot_summit');
  assert.equal(discovery.attempt(store, w.session_id, 'disc_lumen', 8).correct, true);
  world.enterZone(store, w.session_id, 'zon_world_explorer', { now: T.NIGHT });
  mission.startMission(store, w.session_id, 'msn_explorer_KE');
  assert.equal(mission.answer(store, w.session_id, 'msn_explorer_KE', 'Africa').correct, true);
  store.close();
});
