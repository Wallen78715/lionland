// LL-F-002I §2/§4 — THE GRAND TOUR + THE FULL RESTART PROOF.
// One child. One session. Every system. Then the world is torn down and
// rebuilt from its event log, and every durable fact must still be true
// while every transient fact must be honestly gone.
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
const { objectState } = require('../src/core/objects');
const avatar = require('../src/core/avatar');
const wardrobe = require('../src/core/wardrobe');
const entry = require('../src/core/entry');
const mission = require('../src/core/mission');
const adv = require('../src/core/adventure');
const discovery = require('../src/core/discovery');
const collection = require('../src/core/collection');
const cap = require('../src/core/captain-presence');
const travel = require('../src/core/travel');
const exped = require('../src/core/expedition');
const companions = require('../src/core/companions');
const worldspace = require('../src/core/worldspace');
const cafe = require('../src/core/cafe');
const naming = require('../src/core/naming');
const DAY = { now: 500000 };

test('THE GRAND TOUR: every zone, object, companion, journey and engine in ONE continuous session', () => {
  const dir = fs.mkdtempSync('/tmp/ll-tour-');
  const store = new Store(new FsDriver(dir));

  // identity + naming policy + avatar + entry
  const par = parentA.createParent(store);
  assert.equal(naming.checkLionName('Nova the Brave').ok, true);
  const c = identity.createChildSubject(store, { displayName:'Nova the Brave', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, 'SE');
  const e = entry.enterLionLand(store, par, c.subject_id);
  assert.equal(e.arrival.kind, 'FIRST_VISIT');
  const S = e.session_id, P = c.player_id;

  // gate: doors as object
  world.enterZone(store, S, 'zon_lion_gate');
  move.walkTo(store, S, 'spot_gate');
  assert.equal(interact(store, S, 'obj_gate_doors', 'OPEN').state_after, 'OPEN');

  // square at DAY: rhythm, wheel, talk, telescope, fountain fun
  world.enterZone(store, S, 'zon_captain_square', DAY);
  assert.equal(cap.captainState(store, S).spot, 'spot_captain');
  move.walkTo(store, S, 'spot_captain', 'RUN');
  assert.ok(cap.interactionWheel(store, S).actions.includes('SHOW_ME'));
  assert.ok(!cap.talk(store, S, DAY.now).text.includes('Lumen'), 'knowledge boundary pre-discovery');
  move.walkTo(store, S, 'spot_fountain');
  const starsBeforeFun = (store.state.progress[P]||{stars:0}).stars;
  interact(store, S, 'obj_square_fountain', 'TOUCH');
  assert.equal((store.state.progress[P]||{stars:0}).stars, starsBeforeFun, 'fun is free');
  move.walkTo(store, S, 'spot_telescope');
  interact(store, S, 'obj_square_telescope', 'LOOK');

  // mountain: bridge object + Lumen discovery
  world.enterZone(store, S, 'zon_math_mountain');
  move.walkTo(store, S, 'spot_bridge');
  assert.equal(interact(store, S, 'obj_star_bridge', 'PLACE_STARS', { value:9 }).correct, false);
  assert.equal(interact(store, S, 'obj_star_bridge', 'PLACE_STARS', { value:3 }).correct, true);
  move.walkTo(store, S, 'spot_summit');
  assert.equal(discovery.attempt(store, S, 'disc_lumen', 8).correct, true);

  // adventure across three zones, with a follow-Captain leg
  world.enterZone(store, S, 'zon_captain_square', DAY);
  adv.discover(store, S); adv.start(store, S);
  move.walkTo(store, S, 'spot_fountain');
  adv.stageAction(store, S, 'COMFORT_LUMEN');
  move.walkTo(store, S, 'spot_captain');
  cap.invite(store, S); cap.follow(store, S);
  let st; do { st = cap.advance(store, S); move.walkTo(store, S, st.spot); } while (!st.arrived);
  world.enterZone(store, S, 'zon_math_mountain');
  move.walkTo(store, S, 'spot_bridge');
  adv.stageAction(store, S, 'HEAR_PATTERN');
  assert.equal(world.zoneState(store, 'zon_science_lab').state, 'OPEN');
  world.enterZone(store, S, 'zon_science_lab');
  move.walkTo(store, S, 'spot_prism');
  interact(store, S, 'obj_lab_prism', 'TURN');
  move.walkTo(store, S, 'spot_machine');
  assert.equal(adv.stageAction(store, S, 'SOLVE_EXPERIMENT', { sequence:['GOLD','BLUE','GOLD'] }).adventure_completed, true);
  assert.equal(objectState(store, P, 'obj_wonder_machine'), 'AWAKE');

  // wardrobe: badge-locked gear equips now
  assert.equal(wardrobe.equip(store, c.subject_id, P, 'acc_scarf_of_stars').equipped, 'acc_scarf_of_stars');

  // geography + cafe (communication policy live)
  world.enterZone(store, S, 'zon_world_explorer');
  mission.startMission(store, S, 'msn_explorer_KE');
  assert.equal(mission.answer(store, S, 'msn_explorer_KE', 'Africa').correct, true);
  world.enterZone(store, S, 'zon_lion_cafe');
  move.walkTo(store, S, 'spot_drum');
  interact(store, S, 'obj_cafe_drum', 'PLAY');
  move.walkTo(store, S, 'spot_table');
  assert.equal(cafe.sendPreset(store, S, 'p_hello', 'ply_synth_saga').rendered_text, 'Hej!');

  // harbor: Coral, splash, expedition, island, stones, shell, home
  world.enterZone(store, S, 'zon_adventure_harbor');
  move.walkTo(store, S, 'spot_pier');
  assert.equal(discovery.attempt(store, S, 'disc_coral', 'Africa').correct, true);
  assert.deepEqual(companions.present(store, S).map(p=>p.lion_id).sort(), ['col_coral']);
  move.walkTo(store, S, 'spot_docks');
  interact(store, S, 'obj_harbor_water', 'SPLASH');
  exped.prepare(store, S);
  move.walkTo(store, S, 'spot_berth');
  exped.boardShip(store, S); travel.depart(store, S);
  assert.equal(travel.setBearing(store, S, 'EAST').correct, true);
  exped.arriveIsland(store, S);
  world.enterZone(store, S, 'zon_isle_whispers');
  move.walkTo(store, S, 'spot_shore'); move.walkTo(store, S, 'spot_tidepool');
  exped.findOptional(store, S);
  move.walkTo(store, S, 'spot_shore'); move.walkTo(store, S, 'spot_stones');
  assert.equal(exped.listenToStones(store, S, 'EAST').correct, true);
  exped.returnHome(store, S);
  world.enterZone(store, S, 'zon_adventure_harbor');

  // full-world checks: liondex, map, memory, progress
  const dex = collection.liondex(store, P);
  assert.deepEqual(dex.map(l=>l.state==='DISCOVERED'?l.name:'???'), ['Lumen','Coral','???']);
  world.enterZone(store, S, 'zon_captain_square', DAY);
  const map = worldspace.spatialMap(store, S);
  assert.equal(map.secrets[0].secret_id, 'sec_starlight_door');
  assert.equal(map.secrets.length, 1, 'exactly the earned secret, nothing more');
  assert.ok(map.places.filter(p=>p.status==='DISCOVERED').length >= 6, 'the tour discovered the world');
  move.walkTo(store, S, 'spot_captain');
  assert.match(cap.talk(store, S, DAY.now).text, /Lumen/);
  const prog = store.state.progress[P];
  for (const b of ['first_explorer','starlight_keeper','shell_of_one_note','island_listener'])
    assert.ok(prog.badges.includes(b), 'badge '+b);
  assert.ok(prog.stars >= 8, 'stars accumulated: '+prog.stars);

  // hand the store to the restart proof via module-scoped stash
  globalThis.__TOUR__ = { dir, par, subject_id:c.subject_id, player_id:P, stars:prog.stars, badges:[...prog.badges] };
  session.parentTerminate(store, par, S);
  store.close();
});

test('THE FULL RESTART PROOF: rebuild from the log — durable facts hold, transient facts are honestly gone', () => {
  const T = globalThis.__TOUR__;
  assert.ok(T, 'grand tour ran first');
  const store = new Store(new FsDriver(T.dir));
  // durable: collection, adventure, expedition, objects, unlock, wardrobe, progress, destination
  assert.equal(collection.discovered(store, T.player_id, 'col_lumen'), true);
  assert.equal(collection.discovered(store, T.player_id, 'col_coral'), true);
  assert.equal(world.zoneState(store, 'zon_science_lab').state, 'OPEN');
  assert.equal(objectState(store, T.player_id, 'obj_wonder_machine'), 'AWAKE');
  assert.equal(objectState(store, T.player_id, 'obj_star_bridge'), 'REPAIRED');
  assert.equal(store.state.avatars[T.player_id].equipped.accessory, 'acc_scarf_of_stars');
  assert.equal(travel.destinationStatus(store, T.player_id, 'zon_isle_whispers'), 'VISITED');
  assert.deepEqual(store.state.progress[T.player_id].badges, T.badges);
  assert.equal(store.state.progress[T.player_id].stars, T.stars);
  // transient: no session, no travel, no captain state, no journey survives
  assert.ok(Object.values(store.state.sessions).every(s => s.state !== 'ACTIVE'));
  assert.deepEqual(store.state.travel, {});
  // a fresh entry resumes the world exactly where truth left it
  const e2 = entry.enterLionLand(store, T.par, T.subject_id);
  assert.equal(e2.arrival.kind, 'RETURNING');
  world.enterZone(store, e2.session_id, 'zon_lion_gate');
  world.enterZone(store, e2.session_id, 'zon_captain_square', DAY);
  assert.equal(adv.state(store, e2.session_id).status, 'COMPLETED');
  assert.equal(exped.state(store, e2.session_id).status, 'COMPLETED');
  assert.equal(cap.captainState(store, e2.session_id).journey, null);
  move.walkTo(store, e2.session_id, 'spot_captain');
  assert.match(cap.talk(store, e2.session_id, DAY.now).text, /Lumen/);
  assert.throws(() => world.enterZone(store, e2.session_id, 'zon_isle_whispers'), /arrive by ship/);
  store.close();
});

test('THE HOSTILE SESSION (§5): out-of-order, wrong-place, spam, interleaved systems, parent flips — the world never corrupts', () => {
  const dir = fs.mkdtempSync('/tmp/ll-hostile-');
  const store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Chaos', age:9 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'night', mane:'wild', outfit:'athlete', accessory:'none', expression:'curious' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  const S = e.session_id;

  // everything before entering the world properly
  assert.throws(() => world.enterZone(store, S, 'zon_math_mountain'), /ACCESS_REQUIREMENT/);
  assert.throws(() => exped.prepare(store, S), /EXPEDITION_NOT_ELIGIBLE/);
  assert.throws(() => adv.discover(store, S), /ADVENTURE_NOT_ELIGIBLE/);
  assert.throws(() => travel.depart(store, S), /NOT_BOARDED/);
  assert.throws(() => travel.arrive(store, S), /ARRIVAL_WITHOUT_TRANSIT/);
  assert.throws(() => cap.follow(store, S), /SESSION_NOT_ACTIVE|NO_INVITATION_PENDING/);

  world.enterZone(store, S, 'zon_lion_gate');
  // spam the doors
  move.walkTo(store, S, 'spot_gate');
  interact(store, S, 'obj_gate_doors', 'OPEN');
  for (let i=0;i<5;i++) assert.equal(interact(store, S, 'obj_gate_doors', 'OPEN').already, true);

  world.enterZone(store, S, 'zon_captain_square', DAY);
  // wrong-verb, wrong-object, far-away storms
  assert.throws(() => interact(store, S, 'obj_square_fountain', 'TOUCH'), /TOO_FAR_AWAY/);
  assert.throws(() => interact(store, S, 'obj_star_bridge', 'PLACE_STARS', {value:3}), /OBJECT_NOT_IN_THIS_ZONE/);
  move.walkTo(store, S, 'spot_captain');
  assert.throws(() => interact(store, S, 'obj_gate_doors', 'OPEN'), /OBJECT_NOT_IN_THIS_ZONE/);

  // interleave: start a Captain journey, then try to leave and board a ship mid-walk
  cap.invite(store, S); cap.follow(store, S);
  world.enterZone(store, S, 'zon_world_explorer'); // walking away mid-journey is allowed (the child is free)...
  mission.startMission(store, S, 'msn_explorer_KE');
  mission.answer(store, S, 'msn_explorer_KE', 'Africa');
  world.enterZone(store, S, 'zon_adventure_harbor');
  move.walkTo(store, S, 'spot_pier');
  discovery.attempt(store, S, 'disc_coral', 'Africa');
  exped.prepare(store, S);
  move.walkTo(store, S, 'spot_docks'); move.walkTo(store, S, 'spot_berth');
  exped.boardShip(store, S); travel.depart(store, S);
  // ...and the abandoned Captain journey cannot advance from the middle of the sea — but termination of it is graceful
  assert.throws(() => cap.resolveJourney(store, S), /NOTHING_TO_RESOLVE|CHILD_ACTION_NOT_DONE/);
  // spam bearings, wrong then flood of right
  travel.setBearing(store, S, 'WEST'); travel.setBearing(store, S, 'NORTH');
  travel.setBearing(store, S, 'EAST');
  for (let i=0;i<4;i++) travel.setBearing(store, S, 'EAST'); // idempotent enough: still just set
  // parent flips play OFF mid-sea, then ON, then terminates on the island
  parentA.setPolicy(store, par, c.subject_id, { play:false });
  assert.throws(() => travel.arrive(store, S), /PLAY_NOT_PERMITTED/);
  parentA.setPolicy(store, par, c.subject_id, { play:true });
  exped.arriveIsland(store, S);
  world.enterZone(store, S, 'zon_isle_whispers');
  move.walkTo(store, S, 'spot_shore'); move.walkTo(store, S, 'spot_stones');
  // wrong direction spam at the stones
  for (const d of ['WEST','NORTH','SOUTH','WEST','NORTH']) assert.equal(exped.listenToStones(store, S, d).correct, false);
  session.parentTerminate(store, par, S);
  // dead-session storm across EVERY engine
  for (const fn of [
    () => move.walkTo(store, S, 'spot_shore'),
    () => interact(store, S, 'obj_cafe_drum', 'PLAY'),
    () => exped.listenToStones(store, S, 'EAST'),
    () => travel.returnVoyage(store, S),
    () => adv.state(store, S),
    () => cap.talk(store, S),
    () => cafe.sendPreset(store, S, 'p_hello', 'ply_synth_saga')
  ]) assert.throws(fn, /SESSION_NOT_ACTIVE|PLAY_NOT_PERMITTED|NOT_EXPLORING/);

  // rebuild after the storm: nothing corrupted, no false facts
  store.close();
  const store2 = new Store(new FsDriver(dir));
  assert.equal(collection.discovered(store2, c.player_id, 'col_coral'), true);
  assert.equal(travel.destinationStatus(store2, c.player_id, 'zon_isle_whispers'), 'VISITED'); // true arrival happened
  assert.equal(store2.state.expeditions[`${c.player_id}:exp_isle_whispers`].status, 'EXPLORING'); // honest: never finished
  assert.ok(!store2.state.progress[c.player_id].badges.includes('island_listener'), 'no unearned completion');
  assert.deepEqual(store2.state.travel, {}); // no ghost ship
  store2.close();
});

test('TWO EXPLORERS, ONE FAMILY (§5): concurrent sessions never see each other\'s transient state', () => {
  const dir = fs.mkdtempSync('/tmp/ll-family-');
  const store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const a = identity.createChildSubject(store, { displayName:'Nova', age:8 });
  const b = identity.createChildSubject(store, { displayName:'Miro', age:6 });
  parentA.linkParent(store, par, a.subject_id); parentA.linkParent(store, par, b.subject_id);
  avatar.saveAvatarAuthorized(store, a.subject_id, a.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  avatar.saveAvatarAuthorized(store, b.subject_id, b.player_id, { fur:'sand', mane:'classic', outfit:'artist', accessory:'none', expression:'happy' }, null);
  const eA = entry.enterLionLand(store, par, a.subject_id);
  const eB = entry.enterLionLand(store, par, b.subject_id);
  // A earns Coral and boards the ship
  world.enterZone(store, eA.session_id, 'zon_lion_gate');
  world.enterZone(store, eA.session_id, 'zon_captain_square', DAY);
  world.enterZone(store, eA.session_id, 'zon_world_explorer');
  mission.startMission(store, eA.session_id, 'msn_explorer_KE');
  mission.answer(store, eA.session_id, 'msn_explorer_KE', 'Africa');
  world.enterZone(store, eA.session_id, 'zon_adventure_harbor');
  move.walkTo(store, eA.session_id, 'spot_pier');
  discovery.attempt(store, eA.session_id, 'disc_coral', 'Africa');
  exped.prepare(store, eA.session_id);
  move.walkTo(store, eA.session_id, 'spot_docks'); move.walkTo(store, eA.session_id, 'spot_berth');
  exped.boardShip(store, eA.session_id); travel.depart(store, eA.session_id);
  assert.equal(travel.travelState(store, eA.session_id).state, 'IN_TRANSIT');
  // B, meanwhile, is a landlubber: no travel record, no expedition, no Coral, no leak
  assert.equal(travel.travelState(store, eB.session_id), null, 'B has no travel — A\'s voyage never leaks');
  world.enterZone(store, eB.session_id, 'zon_lion_gate');
  world.enterZone(store, eB.session_id, 'zon_captain_square', DAY);
  assert.equal(exped.state(store, eB.session_id).status, 'INELIGIBLE');
  assert.deepEqual(companions.present(store, eB.session_id), []);
  assert.throws(() => world.enterZone(store, eB.session_id, 'zon_isle_whispers'), /arrive by ship/);
  // and B's captain is B's: rhythm state per session
  assert.equal(cap.captainState(store, eB.session_id).spot, 'spot_captain');
  store.close();
});

test('SCALE SANITY (§6): the grand-tour log replays fast and stays small', () => {
  const T = globalThis.__TOUR__;
  const t0 = Date.now();
  const store = new Store(new FsDriver(T.dir));
  const replayMs = Date.now() - t0;
  const bytes = fs.statSync(require('path').join(T.dir, fs.readdirSync(T.dir).find(f=>f.endsWith('.jsonl')))).size;
  console.log(`  scale: replay ${replayMs}ms, log ${bytes} bytes, events ~${fs.readFileSync(require('path').join(T.dir, fs.readdirSync(T.dir).find(f=>f.endsWith('.jsonl'))),'utf8').split('\n').filter(Boolean).length}`);
  assert.ok(replayMs < 2000, 'full-world replay under 2s: '+replayMs+'ms');
  assert.ok(bytes < 500000, 'full-world log under 500KB: '+bytes);
  store.close();
});

test('THE GRAND METAVERSE JOURNEY (W32): one child, one world — move, touch, learn, befriend, speak across languages, make music, travel, restart', () => {
  const dir = fs.mkdtempSync('/tmp/ll-grandmeta-');
  let store = new Store(new FsDriver(dir));
  const spine = require('../src/core/interaction');
  const expression = require('../src/core/expression');
  const presence = require('../src/core/presence');
  const comm = require('../src/core/communication');
  const coop = require('../src/core/coop');
  const socialGraph = require('../src/core/socialGraph');
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id); const S = e.session_id, P = c.player_id;
  // move through the spine; free-play object; express
  world.enterZone(store, S, 'zon_lion_gate');
  spine.act(store, S, { verb:'WALK', target:'spot_gate' });
  spine.act(store, S, { verb:'USE', target:'obj_gate_doors', object_verb:'OPEN' });
  world.enterZone(store, S, 'zon_captain_square', DAY);
  assert.equal(spine.act(store, S, { verb:'EMOTE', emote:'CHEER' }).emote, 'CHEER');
  spine.act(store, S, { verb:'WALK', target:'spot_fountain' });
  assert.ok(spine.act(store, S, { verb:'USE', target:'obj_square_fountain', object_verb:'TOUCH' }).world_response.line.length>0);
  // learn by doing: bridge + Lumen
  world.enterZone(store, S, 'zon_math_mountain');
  move.walkTo(store, S, 'spot_bridge'); interact(store, S, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  move.walkTo(store, S, 'spot_summit'); discovery.attempt(store, S, 'disc_lumen', 8);
  // Café: presence, cross-language speech, friendship, co-op band
  world.enterZone(store, S, 'zon_lion_cafe');
  presence.joinVenue(store, S, 'zon_lion_cafe');
  move.walkTo(store, S, 'spot_table');
  interact(store, S, 'obj_cafe_chair', 'SIT_ON');
  assert.equal(expression.state(store, S).pose, 'SITTING');
  assert.equal(comm.send(store, S, { kind:'PRESET', preset_id:'p_lets_play', to:'ply_synth_yuki' }).delivered.rendered_lang, 'ja');
  socialGraph.requestFriend(store, P, 'ply_synth_saga');
  socialGraph.approveFriend(store, par, P, 'ply_synth_saga');
  coop.start(store, S); coop.contribute(store, S, 'DRUM_TA');
  let t; do { t = coop.syntheticTurn(store, S); } while(!t.all_played);
  assert.equal(coop.finish(store, S).completed, true);
  // parent policy bites mid-journey
  parentA.setPolicy(store, par, c.subject_id, { social:false });
  assert.throws(() => comm.send(store, S, { kind:'EMOTE', emote:'WAVE', to:'ply_synth_saga' }), /SOCIAL_OFF/);
  parentA.setPolicy(store, par, c.subject_id, { social:true });
  // earn Coral, travel, island, home
  world.enterZone(store, S, 'zon_world_explorer');
  mission.startMission(store, S, 'msn_explorer_KE'); mission.answer(store, S, 'msn_explorer_KE', 'Africa');
  world.enterZone(store, S, 'zon_adventure_harbor'); move.walkTo(store, S, 'spot_pier');
  discovery.attempt(store, S, 'disc_coral', 'Africa');
  const exped = require('../src/core/expedition'); const travel = require('../src/core/travel');
  exped.prepare(store, S); move.walkTo(store, S, 'spot_docks'); move.walkTo(store, S, 'spot_berth');
  exped.boardShip(store, S); travel.depart(store, S); travel.setBearing(store, S, 'EAST'); exped.arriveIsland(store, S);
  world.enterZone(store, S, 'zon_isle_whispers'); move.walkTo(store, S, 'spot_shore'); move.walkTo(store, S, 'spot_stones');
  exped.listenToStones(store, S, 'EAST'); exped.returnHome(store, S);
  // durable truth banked
  assert.ok(store.state.progress[P].badges.includes('made_music_together'));
  assert.equal(collection.discovered(store, P, 'col_lumen'), true);
  assert.equal(collection.discovered(store, P, 'col_coral'), true);
  assert.equal(travel.destinationStatus(store, P, 'zon_isle_whispers'), 'VISITED');
  session.parentTerminate(store, par, S);
  // RESTART: durable remains, ALL transient social/world state gone
  store.close(); store = new Store(new FsDriver(dir));
  assert.equal(collection.discovered(store, P, 'col_coral'), true);
  assert.deepEqual(store.state.presence, {});
  assert.deepEqual(store.state.coop, {});
  assert.deepEqual(store.state.expressions, {});
  assert.deepEqual(store.state.travel, {});
  assert.equal(socialGraph.relationship(store, P, 'ply_synth_saga'), 'APPROVED'); // friendship is durable
  store.close();
});

test('THE HOSTILE METAVERSE JOURNEY (W33): forge everything social; the world refuses and stays truthful', () => {
  const dir = fs.mkdtempSync('/tmp/ll-hostmeta-');
  const store = new Store(new FsDriver(dir));
  const spine = require('../src/core/interaction');
  const presence = require('../src/core/presence');
  const comm = require('../src/core/communication');
  const coop = require('../src/core/coop');
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Chaos', age:9 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'night', mane:'wild', outfit:'athlete', accessory:'none', expression:'curious' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id); const S = e.session_id;
  // social before entering a venue
  assert.throws(() => comm.send(store, S, { kind:'EMOTE', emote:'WAVE', to:'ply_synth_saga' }), /NOT_IN_A_SOCIAL_VENUE/);
  assert.throws(() => coop.start(store, S), /NOT_IN_A_SOCIAL_VENUE/);
  assert.throws(() => presence.joinVenue(store, S, 'zon_lion_cafe'), /WRONG_ZONE/);
  world.enterZone(store, S, 'zon_lion_gate');
  world.enterZone(store, S, 'zon_captain_square', DAY);
  world.enterZone(store, S, 'zon_lion_cafe');
  presence.joinVenue(store, S, 'zon_lion_cafe');
  // forge: PII through every structured surface; impersonate; skip your own turn
  for (const evil of ['555-0100','4 Elm Street','[email protected]','my school is Lincoln']) {
    assert.throws(() => comm.send(store, S, { kind:'PRESET', preset_id:evil, to:'ply_synth_saga' }), /UNKNOWN_PRESET/);
    assert.throws(() => comm.send(store, S, { kind:'EMOTE', emote:evil, to:'ply_synth_saga' }), /UNKNOWN_EMOTE/);
  }
  coop.start(store, S);
  assert.throws(() => coop.finish(store, S), /YOU_HAVENT_PLAYED_YET/); // cannot complete without contributing as self
  // there is no API to contribute AS another participant — the engine binds to session player. Prove synthetic ids can't be forced:
  coop.contribute(store, S, 'BELL_DING');
  const before = coop.state(store, S).contributions.length;
  coop.syntheticTurn(store, S); // engine chooses who; client cannot
  assert.equal(coop.state(store, S).contributions.length, before+1);
  // kill session mid-activity; everything social refuses and clears
  session.parentTerminate(store, par, S);
  assert.throws(() => comm.send(store, S, { kind:'EMOTE', emote:'WAVE', to:'ply_synth_saga' }), /SESSION_NOT_ACTIVE/);
  assert.throws(() => coop.contribute(store, S, 'DRUM_TA'), /SESSION_NOT_ACTIVE/);
  assert.equal(store.state.presence[S], undefined);
  assert.equal(store.state.coop[S], undefined);
  // no PII anywhere in the persisted world
  assert.ok(!JSON.stringify(store.state).match(/555-0100|Elm Street|Lincoln|@/));
  store.close();
});
