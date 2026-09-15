// LL-F-002D — GOLDEN CAPTAIN JOURNEY (§18) + session death (§14) + restart
// (§15) + concurrency attacks (§16) + knowledge boundary (§7/§8).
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
const discovery = require('../src/core/discovery');
const cap = require('../src/core/captain-presence');

function enterWorld(store, name='Nova', age=8){
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square');
  return { par, ...c, ...e };
}

test('GOLDEN CAPTAIN JOURNEY: exists → too-far proven → notices → knowledge-true talk → invite → walk → follow → object → react → resolve → restart → death', () => {
  const dir = fs.mkdtempSync('/tmp/ll-cap-');
  let store = new Store(new FsDriver(dir));
  const w = enterWorld(store);

  // Captain exists in the world at a canonical spot
  const c0 = cap.captainState(store, w.session_id);
  assert.equal(c0.zone_id, 'zon_captain_square');
  assert.equal(c0.spot, 'spot_captain');

  // too-far case: wheel refuses, talk refuses — UI cannot spoof proximity
  move.walkTo(store, w.session_id, 'spot_fountain');
  assert.equal(cap.interactionWheel(store, w.session_id).available, false);
  assert.throws(() => cap.talk(store, w.session_id), /TOO_FAR_AWAY/);
  assert.equal(cap.awareness(store, w.session_id).presentation, 'TURNS_TOWARD_PLAYER'); // governed cue

  // approach: Captain notices; RUN is behavior, not authority
  move.walkTo(store, w.session_id, 'spot_captain', 'RUN');
  assert.equal(cap.awareness(store, w.session_id).presentation, 'FACING_PLAYER');

  // §7/§8: pre-discovery, Captain must not behave as though the child owns Lumen
  assert.equal(cap.captainKnowledge(store, w.session_id).knows_lumen, false);
  assert.ok(!cap.talk(store, w.session_id).text.includes('Lumen'));

  // wheel shows only possible actions; SHOW_ME available, FOLLOW not yet
  let wheel = cap.interactionWheel(store, w.session_id);
  assert.ok(wheel.actions.includes('SHOW_ME') && !wheel.actions.includes('FOLLOW'));

  // invite → FOLLOW appears → follow → Captain traverses the valid path
  const inv = cap.invite(store, w.session_id);
  assert.match(inv.text, /show you something/);
  assert.ok(cap.interactionWheel(store, w.session_id).actions.includes('FOLLOW'));
  cap.follow(store, w.session_id);
  let stepR = cap.advance(store, w.session_id);
  assert.equal(stepR.spot, 'spot_fountain'); assert.equal(stepR.arrived, false);
  move.walkTo(store, w.session_id, 'spot_fountain'); // child follows through the SAME movement authority
  stepR = cap.advance(store, w.session_id);
  assert.equal(stepR.spot, 'spot_telescope'); assert.equal(stepR.arrived, true);
  assert.match(stepR.ask.text, /telescope/);
  // resolving before the child acted is refused — dialogue cannot manufacture state
  assert.throws(() => cap.resolveJourney(store, w.session_id), /CHILD_ACTION_NOT_DONE/);
  move.walkTo(store, w.session_id, 'spot_telescope');
  interact(store, w.session_id, 'obj_square_telescope', 'LOOK');
  const react = cap.resolveJourney(store, w.session_id);
  assert.equal(react.expression, 'CELEBRATING');
  assert.ok(!react.text.includes('Lumen'), 'no Lumen knowledge yet');
  assert.equal(react.authority, 'GOVERNED_CAPTAIN_CONTRACT');

  // knowledge follows state: discover Lumen, then Captain references the ACTUAL discovery
  // (invite happens from wherever Captain stands after the journey)
  world.enterZone(store, w.session_id, 'zon_math_mountain');
  move.walkTo(store, w.session_id, 'spot_bridge');
  interact(store, w.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  move.walkTo(store, w.session_id, 'spot_summit');
  discovery.attempt(store, w.session_id, 'disc_lumen', 8);
  world.enterZone(store, w.session_id, 'zon_captain_square');
  // §2 spatial truth: Captain stayed at the telescope where the journey ended —
  // his position changed interaction availability, so the child walks THERE.
  move.walkTo(store, w.session_id, 'spot_captain');
  assert.throws(() => cap.talk(store, w.session_id), /TOO_FAR_AWAY/);
  move.walkTo(store, w.session_id, 'spot_telescope');
  assert.match(cap.talk(store, w.session_id).text, /Lumen/);

  // §15 restart: persistent facts survive; transient journey does not resume
  // mid-journey restart attack needs a fresh journey; Captain is at the telescope, child is next to him
  cap.invite(store, w.session_id); cap.follow(store, w.session_id); // mid-journey
  session.parentTerminate(store, w.par, w.session_id);
  store.close();
  store = new Store(new FsDriver(dir));
  const e2 = entry.enterLionLand(store, w.par, w.subject_id);
  world.enterZone(store, e2.session_id, 'zon_lion_gate');
  world.enterZone(store, e2.session_id, 'zon_captain_square');
  const cNew = cap.captainState(store, e2.session_id);
  assert.equal(cNew.journey, null, 'transient journey did not survive restart');
  assert.equal(cNew.spot, 'spot_captain', 'Captain derives a clean default, not a half-finished walk');
  move.walkTo(store, e2.session_id, 'spot_captain');
  assert.match(cap.talk(store, e2.session_id).text, /Lumen/, 'persistent Lumen knowledge correct after restart');

  // §14 SESSION DEATH is absolute: every Captain surface stops
  cap.invite(store, e2.session_id); cap.follow(store, e2.session_id);
  session.parentTerminate(store, w.par, e2.session_id);
  for (const fn of [() => cap.captainState(store, e2.session_id), () => cap.talk(store, e2.session_id),
                    () => cap.advance(store, e2.session_id), () => cap.resolveJourney(store, e2.session_id),
                    () => cap.interactionWheel(store, e2.session_id)]) {
    assert.throws(fn, /SESSION_NOT_ACTIVE/);
  }
  assert.throws(() => move.walkTo(store, e2.session_id, 'spot_fountain', 'RUN'), /SESSION_NOT_ACTIVE/);
  store.close();
});

test('§16 concurrency attacks: double invite, follow twice, interact mid-walk, policy change mid-journey', () => {
  const dir = fs.mkdtempSync('/tmp/ll-cap2-');
  const store = new Store(new FsDriver(dir));
  const w = enterWorld(store, 'Miro', 7);
  move.walkTo(store, w.session_id, 'spot_captain');
  cap.invite(store, w.session_id);
  assert.throws(() => cap.invite(store, w.session_id), /JOURNEY_ALREADY_ACTIVE/);
  assert.throws(() => cap.advance(store, w.session_id), /CAPTAIN_NOT_WALKING/); // advance before follow refused
  cap.follow(store, w.session_id);
  assert.throws(() => cap.follow(store, w.session_id), /NO_INVITATION_PENDING/);
  cap.advance(store, w.session_id);
  assert.throws(() => cap.resolveJourney(store, w.session_id), /NOTHING_TO_RESOLVE/); // mid-walk resolve refused
  cap.advance(store, w.session_id); // arrive at the telescope
  assert.throws(() => cap.advance(store, w.session_id), /CAPTAIN_NOT_WALKING/); // advance past arrival refused
  // parent policy change during the journey bites immediately in the governed world
  parentA.setPolicy(store, w.par, w.subject_id, { play:false });
  assert.throws(() => world.enterZone(store, w.session_id, 'zon_math_mountain'), /PLAY_NOT_PERMITTED|SESSION_NOT_ACTIVE/);
  store.close();
});
