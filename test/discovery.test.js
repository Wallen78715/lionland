// LL-F-002C — GOLDEN DISCOVERY JOURNEY + reality-bridge truth + location safety.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const { FsDriver } = require('../src/core/driver-fs');
const identity = require('../src/core/identity');
const parentA = require('../src/core/parentAuthority');
const session = require('../src/core/session');
const world = require('../src/core/worldgraph');
const move = require('../src/core/movement');
const { interact } = require('../src/core/interact');
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const collection = require('../src/core/collection');
const discovery = require('../src/core/discovery');
const bridge = require('../src/core/reality-bridge');
const captainMemory = require('../src/core/captain-memory');

test('GOLDEN DISCOVERY JOURNEY: clue → explore → challenge → grant → Liondex → Captain → persist → idempotent', () => {
  const dir = fs.mkdtempSync('/tmp/ll-disc-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);

  // no clue before eligibility — Liondex shows honest silhouettes
  assert.equal(discovery.activeClue(store, e.session_id), null);
  let dex = collection.liondex(store, e.player_id);
  assert.ok(dex.every(l => l.state==='UNDISCOVERED' && l.silhouette===true));
  assert.ok(!JSON.stringify(dex).includes('Lumen'), 'undiscovered entries leak no names');

  // repair the bridge → Captain notices something
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square');
  world.enterZone(store, e.session_id, 'zon_math_mountain');
  move.walkTo(store, e.session_id, 'spot_bridge');
  interact(store, e.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  const clue = discovery.activeClue(store, e.session_id);
  assert.match(clue.clue, /glittering near the summit/);

  // authority checks: wrong place, wrong spot, wrong answer — nothing grants
  assert.throws(() => discovery.attempt(store, e.session_id, 'disc_lumen', 8), /TOO_FAR_AWAY/);
  move.walkTo(store, e.session_id, 'spot_summit');
  const enc = discovery.encounter(store, e.session_id, 'disc_lumen');
  assert.ok(!('answer' in enc.challenge), 'the answer never leaves the engine');
  const miss = discovery.attempt(store, e.session_id, 'disc_lumen', 7);
  assert.equal(miss.correct, false);
  assert.equal(collection.discovered(store, e.player_id, 'col_lumen'), false);

  // right answer → authoritative grant → Liondex + Captain memory update
  const hit = discovery.attempt(store, e.session_id, 'disc_lumen', 8);
  assert.equal(hit.correct, true);
  assert.equal(hit.grant.already, false);
  assert.match(hit.captain_reaction, /Star Lion/);
  assert.equal(collection.discovered(store, e.player_id, 'col_lumen'), true);
  dex = collection.liondex(store, e.player_id);
  const lumen = dex.find(l => l.lion_id==='col_lumen');
  assert.equal(lumen.state, 'DISCOVERED');
  assert.equal(lumen.name, 'Lumen');
  assert.match(captainMemory.memoryLine(store, e.session_id), /Lumen/);

  // duplicate discovery does not duplicate the grant
  assert.equal(discovery.attempt(store, e.session_id, 'disc_lumen', 8).grant.already, true);
  assert.equal(Object.keys(store.state.collections[e.player_id]).length, 1);
  // once discovered, the clue retires
  assert.equal(discovery.activeClue(store, e.session_id), null);

  // restart → collection persists
  session.parentTerminate(store, par, e.session_id);
  store.close();
  store = new Store(new FsDriver(dir));
  assert.equal(collection.discovered(store, e.player_id, 'col_lumen'), true);
  store.close();
});

test('collection authority: non-discoverable lions cannot be granted; grants need active sessions', () => {
  const dir = fs.mkdtempSync('/tmp/ll-disc2-');
  const store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Miro', age:6 });
  parentA.linkParent(store, par, c.subject_id);
  const ses = session.startSession(store, c.subject_id, c.player_id);
  assert.throws(() => collection.grantDiscovery(store, ses, 'col_coral'), /NOT_DISCOVERABLE/);   // LOCKED
  assert.throws(() => collection.grantDiscovery(store, ses, 'col_boreas'), /NOT_DISCOVERABLE/);  // CONCEPT_ONLY
  session.parentTerminate(store, par, ses);
  assert.throws(() => collection.grantDiscovery(store, ses, 'col_lumen'), /SESSION_NOT_ACTIVE/);
  store.close();
});

test('reality bridge truth: external capabilities OFF/DEFERRED/BLOCKED, location safety contract intact', () => {
  for (const [name, want] of [['AR_ADAPTER','DEFERRED'],['VR_ADAPTER','DEFERRED'],['LOCATION_CAPABILITY','OFF'],['CAMERA_CAPABILITY','OFF'],['REAL_MULTIPLAYER','BLOCKED_EXTERNAL']]){
    assert.equal(bridge.capability(name).status, want);
    assert.throws(() => bridge.requireCapability(name), new RegExp('CAPABILITY_'+want));
  }
  assert.match(bridge.SAFE_ZONE_POLICY.absolute_invariant, /NEVER RECEIVE ANOTHER CHILD/);
  assert.ok(bridge.SAFE_ZONE_POLICY.forbidden_exposure.includes('public_child_location_map'));
  const exp = bridge.syntheticExpedition();
  assert.equal(exp.coordinates.synthetic, true);
  assert.match(exp.coordinates.note, /Not real GPS/);
});

test('§7 SYNTHETIC AR LOOP: expedition context → same discovery engine → world consequence; no second authority', () => {
  const dir = fs.mkdtempSync('/tmp/ll-ar-');
  const store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Ari', age:9 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'sand', mane:'classic', outfit:'explorer', accessory:'none', expression:'curious' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  // CAPTAIN EXPEDITION context wraps the SAME session authority with synthetic coordinates
  const ctx = bridge.authorizedExplorationContext(store, e.session_id);
  assert.equal(ctx.authority, 'SAME_WORLD_SESSION');
  assert.equal(ctx.coordinates.synthetic, true);
  // the encounter/challenge/discovery inside the expedition is the SAME engine (prototype of the AR loop)
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square');
  world.enterZone(store, e.session_id, 'zon_math_mountain');
  move.walkTo(store, e.session_id, 'spot_bridge');
  interact(store, e.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  move.walkTo(store, e.session_id, 'spot_summit');
  const hit = discovery.attempt(store, e.session_id, 'disc_lumen', 8);
  assert.equal(hit.correct, true);
  // RETURN TO LION LAND → WORLD CONSEQUENCE: collection + Captain memory changed canonically
  world.enterZone(store, e.session_id, 'zon_captain_square');
  assert.equal(collection.discovered(store, e.player_id, 'col_lumen'), true);
  assert.match(captainMemory.memoryLine(store, e.session_id), /Lumen/);
  // expedition context dies with the session — parent authority reaches into the "AR" loop
  session.parentTerminate(store, par, e.session_id);
  assert.throws(() => bridge.authorizedExplorationContext(store, e.session_id), /SESSION_NOT_ACTIVE/);
  store.close();
});
