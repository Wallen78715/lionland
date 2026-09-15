// LL-F-002E — GOLDEN GREAT ADVENTURE (§26) + parent authority mid-adventure
// (§23) + restart (§24) + concurrency (§25) + map/secret truth (§16).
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
const adv = require('../src/core/adventure');
const cap = require('../src/core/captain-presence');
const worldspace = require('../src/core/worldspace');
const { objectState } = require('../src/core/objects');

function primed(store, name='Nova', age=8){
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', { now: 500000 });
  // earn Lumen (prerequisite canon)
  world.enterZone(store, e.session_id, 'zon_math_mountain');
  move.walkTo(store, e.session_id, 'spot_bridge');
  interact(store, e.session_id, 'obj_star_bridge', 'PLACE_STARS', { value: age>=9?12:3 });
  move.walkTo(store, e.session_id, 'spot_summit');
  discovery.attempt(store, e.session_id, 'disc_lumen', 8);
  world.enterZone(store, e.session_id, 'zon_captain_square', { now: 500000 });
  return { par, ...c, ...e };
}

test('GOLDEN GREAT ADVENTURE: notice → Lumen → discover → stages across three zones → fail safely → solve → world changes → secret revealed → restart persists', () => {
  const dir = fs.mkdtempSync('/tmp/ll-adv-');
  let store = new Store(new FsDriver(dir));
  const w = primed(store);

  // Wonder Lab is honestly closed before the adventure — the world refuses
  assert.throws(() => world.enterZone(store, w.session_id, 'zon_science_lab'), /ZONE_NOT_OPEN/);
  // secrets stay hidden while their records exist (§16)
  assert.equal(worldspace.spatialMap(store, w.session_id).secrets.length, 0);

  // Lumen idles calm at the fountain; adventure AVAILABLE; discover via Captain
  assert.equal(adv.lumenPresence(store, w.session_id).mood, 'CALM');
  assert.equal(adv.state(store, w.session_id).status, 'AVAILABLE');
  assert.equal(adv.state(store, w.session_id).title_status, 'FOUNDER_APPROVED_CANON'); // F-008
  const d = adv.discover(store, w.session_id);
  assert.match(d.captain, /flickering/);
  adv.start(store, w.session_id);

  // STAGE 1 — the flicker: proximity + right action required
  assert.equal(adv.lumenPresence(store, w.session_id).mood, 'URGENT');
  assert.throws(() => adv.stageAction(store, w.session_id, 'COMFORT_LUMEN'), /TOO_FAR_AWAY/);
  move.walkTo(store, w.session_id, 'spot_fountain');
  assert.throws(() => adv.stageAction(store, w.session_id, 'HEAR_PATTERN'), /WRONG_STAGE_ACTION/);
  const s1 = adv.stageAction(store, w.session_id, 'COMFORT_LUMEN');
  assert.equal(s1.next_stage, 'stg_bridge');
  // §26 FOLLOW CAPTAIN: during the bridge stage, Captain leads to the mountain path
  move.walkTo(store, w.session_id, 'spot_captain');
  const inv = cap.invite(store, w.session_id); // context picks jn_mountain_path
  assert.match(inv.text, /mountain/i);
  cap.follow(store, w.session_id);
  let stepR;
  do { stepR = cap.advance(store, w.session_id); move.walkTo(store, w.session_id, stepR.spot); } while (!stepR.arrived);
  assert.equal(stepR.resolved, true); // arrival-resolving journey
  assert.equal(cap.captainState(store, w.session_id).spot, 'spot_mountain_path');
  assert.match(stepR.ask.text, /Star Bridge/);
  // wrong zone for the new stage is refused (stage says mountain, we are in the square)
  assert.throws(() => adv.stageAction(store, w.session_id, 'HEAR_PATTERN'), /WRONG_ZONE_FOR_STAGE/);
  // adventure state never leaks the experiment answer to any client surface
  const leak = JSON.stringify(adv.state(store, w.session_id));
  assert.ok(!leak.includes('GOLD') && !leak.toLowerCase().includes('pattern'), 'state() leaks no answers');

  // STAGE 2 — the bridge listens: pattern shown once as world behavior
  world.enterZone(store, w.session_id, 'zon_math_mountain');
  move.walkTo(store, w.session_id, 'spot_bridge');
  const s2 = adv.stageAction(store, w.session_id, 'HEAR_PATTERN');
  assert.deepEqual(s2.pattern_shown, ['GOLD','BLUE','GOLD']); // YOUNG band
  // world consequence: The Wonder Lab is now canonically OPEN
  assert.equal(world.zoneState(store, 'zon_science_lab').state, 'OPEN');
  assert.equal(world.zoneState(store, 'zon_science_lab').override_provenance, 'ADVENTURE_UNLOCK:adv_starlight');

  // §25 mid-stage restart: STARTED at stg_wonderlab + open lab survive a restart
  session.parentTerminate(store, w.par, w.session_id);
  store.close();
  store = new Store(new FsDriver(dir));
  const eMid = entry.enterLionLand(store, w.par, w.subject_id);
  w.session_id = eMid.session_id;
  world.enterZone(store, w.session_id, 'zon_lion_gate');
  world.enterZone(store, w.session_id, 'zon_captain_square', { now: 500000 });
  assert.equal(adv.state(store, w.session_id).status, 'STARTED');
  assert.equal(adv.state(store, w.session_id).stage, 'stg_wonderlab');
  assert.equal(world.zoneState(store, 'zon_science_lab').state, 'OPEN'); // unlock persisted mid-adventure

  // STAGE 3 — The Wonder Lab: machine asleep, wrong pattern fails SAFELY, right pattern wakes it
  world.enterZone(store, w.session_id, 'zon_science_lab');
  move.walkTo(store, w.session_id, 'spot_machine');
  assert.equal(objectState(store, w.player_id, 'obj_wonder_machine'), 'ASLEEP');
  const miss = adv.stageAction(store, w.session_id, 'SOLVE_EXPERIMENT', { sequence:['RED','RED','RED'] });
  assert.equal(miss.correct, false);
  assert.match(miss.safe_response, /silly rainbow/);
  assert.equal(objectState(store, w.player_id, 'obj_wonder_machine'), 'ASLEEP'); // nothing changed
  assert.deepEqual(adv.hummedPattern(store, w.session_id).pattern, ['GOLD','BLUE','GOLD']); // §22 re-hum during lab stage only
  const hit = adv.stageAction(store, w.session_id, 'SOLVE_EXPERIMENT', { sequence:['GOLD','BLUE','GOLD'] });
  assert.equal(hit.correct, true);
  assert.equal(hit.adventure_completed, true);
  assert.match(hit.reactions.captain, /door made of starlight/);
  assert.equal(objectState(store, w.player_id, 'obj_wonder_machine'), 'AWAKE');
  assert.ok(store.state.progress[w.player_id].badges.includes('starlight_keeper'));
  assert.ok(store.state.progress[w.player_id].grants[`grant_${w.player_id}_adv_starlight`], 'reward used the deterministic canonical grant key');
  const starsAfter = store.state.progress[w.player_id].stars;

  // secret now VISIBLE on the map; duplicate completion cannot double-grant (§25)
  const sec = worldspace.spatialMap(store, w.session_id).secrets;
  assert.equal(sec[0].secret_id, 'sec_starlight_door');
  assert.throws(() => adv.stageAction(store, w.session_id, 'SOLVE_EXPERIMENT', { sequence:['GOLD','BLUE','GOLD'] }), /NO_ACTIVE_STAGE/);
  assert.throws(() => adv.hummedPattern(store, w.session_id), /LUMEN_HAS_NOTHING_TO_HUM/); // re-hum dies with the stage
  assert.equal(store.state.progress[w.player_id].stars, starsAfter);

  // §24 restart: adventure COMPLETED, lab still OPEN, machine still AWAKE, secret still visible
  session.parentTerminate(store, w.par, w.session_id);
  store.close();
  store = new Store(new FsDriver(dir));
  const e2 = entry.enterLionLand(store, w.par, w.subject_id);
  world.enterZone(store, e2.session_id, 'zon_lion_gate');
  world.enterZone(store, e2.session_id, 'zon_captain_square', { now: 500000 });
  assert.equal(adv.state(store, e2.session_id).status, 'COMPLETED');
  assert.equal(world.zoneState(store, 'zon_science_lab').state, 'OPEN');
  world.enterZone(store, e2.session_id, 'zon_science_lab');
  assert.equal(objectState(store, w.player_id, 'obj_wonder_machine'), 'AWAKE');
  assert.equal(adv.lumenPresence(store, e2.session_id).mood, 'JOYFUL');
  assert.equal(worldspace.spatialMap(store, e2.session_id).secrets.length, 1);
  store.close();
});

test('§ eligibility: no Lumen, no adventure — locked destinations stay locked', () => {
  const dir = fs.mkdtempSync('/tmp/ll-adv4-');
  const store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Pip', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'sand', mane:'classic', outfit:'explorer', accessory:'none', expression:'happy' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', { now: 500000 });
  assert.equal(adv.state(store, e.session_id).status, 'INELIGIBLE');
  assert.throws(() => adv.discover(store, e.session_id), /ADVENTURE_NOT_ELIGIBLE/);
  assert.throws(() => world.enterZone(store, e.session_id, 'zon_science_lab'), /ZONE_NOT_OPEN/);
  store.close();
});

test('§23 parent authority bites mid-adventure: play OFF freezes stage actions, movement and lab objects', () => {
  const dir = fs.mkdtempSync('/tmp/ll-adv2-');
  const store = new Store(new FsDriver(dir));
  const w = primed(store, 'Miro', 7);
  adv.discover(store, w.session_id); adv.start(store, w.session_id);
  move.walkTo(store, w.session_id, 'spot_fountain');
  parentA.setPolicy(store, w.par, w.subject_id, { play:false });
  assert.throws(() => adv.stageAction(store, w.session_id, 'COMFORT_LUMEN'), /PLAY_NOT_PERMITTED/);
  assert.throws(() => move.walkTo(store, w.session_id, 'spot_captain'), /PLAY_NOT_PERMITTED/);
  assert.throws(() => interact(store, w.session_id, 'obj_square_telescope', 'LOOK'), /PLAY_NOT_PERMITTED/);
  assert.throws(() => adv.state(store, w.session_id), /PLAY_NOT_PERMITTED/);
  parentA.setPolicy(store, w.par, w.subject_id, { play:true });
  assert.equal(adv.stageAction(store, w.session_id, 'COMFORT_LUMEN').next_stage, 'stg_bridge'); // resumable, not lost (§4)
  // termination during a stage transition context
  session.parentTerminate(store, w.par, w.session_id);
  assert.throws(() => adv.stageAction(store, w.session_id, 'HEAR_PATTERN'), /SESSION_NOT_ACTIVE/);
  assert.equal(adv.lumenPresence(store, w.session_id), null); // Lumen presentation dies with the session
  store.close();
});

test('§20 age adaptation is canonical: OLDER band gets the longer pattern', () => {
  const dir = fs.mkdtempSync('/tmp/ll-adv3-');
  const store = new Store(new FsDriver(dir));
  const w = primed(store, 'Zara', 11);
  adv.discover(store, w.session_id); adv.start(store, w.session_id);
  move.walkTo(store, w.session_id, 'spot_fountain');
  adv.stageAction(store, w.session_id, 'COMFORT_LUMEN');
  world.enterZone(store, w.session_id, 'zon_math_mountain');
  move.walkTo(store, w.session_id, 'spot_bridge');
  const s2 = adv.stageAction(store, w.session_id, 'HEAR_PATTERN');
  assert.equal(s2.pattern_shown.length, 4); // OLDER
  world.enterZone(store, w.session_id, 'zon_science_lab');
  move.walkTo(store, w.session_id, 'spot_machine');
  assert.equal(adv.stageAction(store, w.session_id, 'SOLVE_EXPERIMENT', { sequence:['GOLD','BLUE','GOLD'] }).correct, false); // YOUNG answer fails for OLDER
  assert.equal(adv.stageAction(store, w.session_id, 'SOLVE_EXPERIMENT', { sequence:['BLUE','GOLD','RED','BLUE'] }).correct, true);
  store.close();
});
