// LL-F-002G — GOLDEN EXPEDITION JOURNEY (§27) + interruption (§20) + restart
// semantics (§21) + companion generalization (§11) + cross-module closure (§29).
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
const mission = require('../src/core/mission');
const discovery = require('../src/core/discovery');
const collection = require('../src/core/collection');
const travel = require('../src/core/travel');
const exped = require('../src/core/expedition');
const companions = require('../src/core/companions');

function withCoral(store){
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square');
  world.enterZone(store, e.session_id, 'zon_world_explorer');
  mission.startMission(store, e.session_id, 'msn_explorer_KE');
  mission.answer(store, e.session_id, 'msn_explorer_KE', 'Africa');
  world.enterZone(store, e.session_id, 'zon_adventure_harbor');
  move.walkTo(store, e.session_id, 'spot_pier');
  discovery.attempt(store, e.session_id, 'disc_coral', 'Africa');
  return { par, ...c, ...e };
}

test('GOLDEN EXPEDITION: prepare → board → depart → navigate with Coral → arrive → explore → optional shell → stones → return → world remembers → restart', () => {
  const dir = fs.mkdtempSync('/tmp/ll-exp-');
  let store = new Store(new FsDriver(dir));
  const w = withCoral(store);

  // island unreachable on foot — visual decks and map clicks are not authority
  assert.throws(() => world.enterZone(store, w.session_id, 'zon_isle_whispers'), /arrive by ship/);
  assert.equal(travel.destinationStatus(store, w.player_id, 'zon_isle_whispers'), 'RUMORED');

  // Coral is present at the pier (companion architecture, not hardcode)
  const pres = companions.present(store, w.session_id);
  assert.deepEqual(pres.map(p=>p.lion_id), ['col_coral']);
  assert.equal(pres[0].mood, 'PLAYFUL');

  // prepare → walk the pier to the berth → board (eligibility flows from expedition)
  const prep = exped.prepare(store, w.session_id);
  assert.match(prep.brief, /island/);
  assert.throws(() => exped.boardShip(store, w.session_id), /TOO_FAR_AWAY/);
  move.walkTo(store, w.session_id, 'spot_docks');
  move.walkTo(store, w.session_id, 'spot_berth');
  // raw boarding without authority is refused — the deck is not permission
  assert.throws(() => travel.board(store, w.session_id, 'veh_wavesong', 'rt_isle_whispers', false), /BOARDING_NOT_AUTHORIZED/);
  const b = exped.boardShip(store, w.session_id);
  assert.equal(b.state, 'BOARDING');
  assert.equal(b.vehicle, 'The Wavesong');
  // arrival straight from the berth is refused — no transit, no island
  assert.throws(() => exped.arriveIsland(store, w.session_id), /ARRIVAL_WITHOUT_TRANSIT/);

  // depart; Coral rides along (presence derives from travel state)
  const dep = travel.depart(store, w.session_id);
  assert.equal(dep.state, 'IN_TRANSIT');
  assert.equal(companions.present(store, w.session_id)[0].at, 'aboard');
  assert.equal(companions.present(store, w.session_id)[0].mood, 'NAVIGATING');

  // navigation: cannot arrive without a bearing; wrong bearing = gentle drift
  assert.throws(() => exped.arriveIsland(store, w.session_id), /NO_BEARING_SET/);
  const drift = travel.setBearing(store, w.session_id, 'WEST');
  assert.equal(drift.correct, false);
  assert.match(companions.line('col_coral', drift.companion_line_key), /circles the ship/);
  const good = travel.setBearing(store, w.session_id, 'EAST');
  assert.equal(good.correct, true);
  assert.throws(() => travel.returnVoyage(store, w.session_id), /NO_RETURN_WITHOUT_VALID_EXPEDITION/); // mid-transit return refused

  // arrive → island enterable → explore
  const arr = exped.arriveIsland(store, w.session_id);
  assert.equal(arr.destination, 'zon_isle_whispers');
  world.enterZone(store, w.session_id, 'zon_isle_whispers');
  assert.equal(companions.present(store, w.session_id)[0].at, 'spot_shore');
  assert.equal(travel.destinationStatus(store, w.player_id, 'zon_isle_whispers'), 'VISITED');

  // optional discovery: the tide pool shell (fun, idempotent, zero stars)
  move.walkTo(store, w.session_id, 'spot_shore');
  move.walkTo(store, w.session_id, 'spot_tidepool');
  exped.findOptional(store, w.session_id);
  exped.findOptional(store, w.session_id); // finding twice is just as nice
  assert.equal(store.state.progress[w.player_id].badges.filter(x=>x==='shell_of_one_note').length, 1);

  // core objective at the stones: wrong direction safe, right direction whispers
  move.walkTo(store, w.session_id, 'spot_shore');
  move.walkTo(store, w.session_id, 'spot_stones');
  assert.equal(exped.listenToStones(store, w.session_id, 'WEST').correct, false);
  const stones = exped.listenToStones(store, w.session_id, 'EAST');
  assert.equal(stones.correct, true);
  assert.match(stones.whisper, /northern mist/); // world-lore breadcrumb, Starlight Door untouched (§24)
  assert.match(stones.fiction, /LION_LAND_FICTION/);

  // return closes travel and completes the expedition (return is architecture, §19)
  const home = exped.returnHome(store, w.session_id);
  assert.equal(home.completed, true);
  world.enterZone(store, w.session_id, 'zon_adventure_harbor');
  assert.ok(store.state.progress[w.player_id].badges.includes('island_listener'));
  assert.ok(store.state.progress[w.player_id].grants[`grant_${w.player_id}_exp_isle_whispers`], 'deterministic canonical grant key');
  assert.ok(store.state.expeditions[`${w.player_id}:exp_isle_whispers`], 'expedition record is player-scoped');
  const stars = store.state.progress[w.player_id].stars;
  assert.throws(() => exped.returnHome(store, w.session_id), /OBJECTIVE_NOT_DONE|NO_RETURN/); // duplicate completion refused
  assert.equal(store.state.progress[w.player_id].stars, stars);

  // §21 restart semantics: VISITED + COMPLETED persist; transit record does not exist
  session.parentTerminate(store, w.par, w.session_id);
  store.close();
  store = new Store(new FsDriver(dir));
  const e2 = entry.enterLionLand(store, w.par, w.subject_id);
  assert.equal(travel.destinationStatus(store, w.player_id, 'zon_isle_whispers'), 'VISITED');
  world.enterZone(store, e2.session_id, 'zon_lion_gate');
  world.enterZone(store, e2.session_id, 'zon_captain_square');
  assert.equal(exped.state(store, e2.session_id).status, 'COMPLETED');
  assert.equal(travel.travelState(store, e2.session_id), null);
  // and the island is again unreachable on foot — arrival authority was session-scoped
  assert.throws(() => world.enterZone(store, e2.session_id, 'zon_isle_whispers'), /arrive by ship/);
  store.close();
});

test('§20 interruption: play OFF mid-transit freezes the ship; termination leaves no ghost ship; restart mid-transit recovers to origin', () => {
  const dir = fs.mkdtempSync('/tmp/ll-exp2-');
  let store = new Store(new FsDriver(dir));
  const w = withCoral(store);
  exped.prepare(store, w.session_id);
  move.walkTo(store, w.session_id, 'spot_docks'); move.walkTo(store, w.session_id, 'spot_berth');
  exped.boardShip(store, w.session_id);
  travel.depart(store, w.session_id);
  parentA.setPolicy(store, w.par, w.subject_id, { play:false });
  assert.throws(() => travel.setBearing(store, w.session_id, 'EAST'), /PLAY_NOT_PERMITTED/);
  assert.throws(() => travel.arrive(store, w.session_id), /PLAY_NOT_PERMITTED/);
  parentA.setPolicy(store, w.par, w.subject_id, { play:true });
  session.parentTerminate(store, w.par, w.session_id);
  assert.throws(() => travel.depart(store, w.session_id), /SESSION_NOT_ACTIVE/);
  assert.equal(companions.present(store, w.session_id).length, 0); // Coral's presentation dies with the session
  // restart mid-transit → defined recovery: at the harbor, no transit, expedition resumable from TRAVELLING? No —
  // honest recovery: expedition record says TRAVELLING but travel is gone; prepare() refuses double, boardShip refuses
  store.close();
  store = new Store(new FsDriver(dir));
  const e2 = entry.enterLionLand(store, w.par, w.subject_id);
  assert.equal(travel.travelState(store, e2.session_id), null); // no ghost ship
  world.enterZone(store, e2.session_id, 'zon_lion_gate');
  world.enterZone(store, e2.session_id, 'zon_captain_square');
  assert.throws(() => world.enterZone(store, e2.session_id, 'zon_isle_whispers'), /arrive by ship/); // never arrived
  assert.equal(travel.destinationStatus(store, w.player_id, 'zon_isle_whispers'), 'RUMORED'); // no false VISITED
  store.close();
});


test('§11 companions derive strictly from canonical collection: no Coral, no presence', () => {
  const dir = fs.mkdtempSync('/tmp/ll-exp3-');
  const store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Pip', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'sand', mane:'classic', outfit:'explorer', accessory:'none', expression:'happy' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square');
  world.enterZone(store, e.session_id, 'zon_adventure_harbor');
  assert.deepEqual(companions.present(store, e.session_id), []); // undiscovered lions never appear
  assert.equal(exped.state(store, e.session_id).status, 'INELIGIBLE');
  assert.throws(() => exped.prepare(store, e.session_id), /EXPEDITION_NOT_ELIGIBLE/);
  store.close();
});
