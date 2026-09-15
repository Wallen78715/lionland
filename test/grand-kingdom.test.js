// F-023 — THE GRAND KINGDOM JOURNEY. One child, one continuous session, every
// system built since the metaverse candidate. Then the same world attacked.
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
const spine = require('../src/core/interaction');
const learning = require('../src/core/learning');
const quest = require('../src/core/quest');
const tower = require('../src/core/tower');
const makery = require('../src/core/makery');
const workshop = require('../src/core/workshop');
const stagem = require('../src/core/stage');
const history = require('../src/core/history');
const arena = require('../src/core/arena');
const garden = require('../src/core/garden');
const npcs = require('../src/core/npcs');
const transport = require('../src/core/transport');
const travel = require('../src/core/travel');
const exped = require('../src/core/expedition');
const ocean = require('../src/core/ocean');
const presence = require('../src/core/presence');
const comm = require('../src/core/communication');
const coop = require('../src/core/coop');
const safety = require('../src/core/safety');
const hq = require('../src/core/hq');
const chains = require('../openworld/chains');
const DAY = { now: 500000 };

test('THE GRAND KINGDOM JOURNEY: fifteen zones, every engine, one unbroken session', () => {
  const dir = fs.mkdtempSync('/tmp/ll-kingdom-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:9 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id); const S = e.session_id, P = c.player_id;

  // 1. arrive, open the gate, meet the world
  world.enterZone(store, S, 'zon_lion_gate');
  spine.act(store, S, { verb:'WALK', target:'spot_gate' });
  assert.equal(spine.act(store, S, { verb:'USE', target:'obj_gate_doors', object_verb:'OPEN' }).ok, true);
  spine.act(store, S, { verb:'WALK', target:'spot_ledger' });
  assert.match(interact(store, S, 'obj_gate_ledger', 'READ').world_response.line, /yours alone/);
  world.enterZone(store, S, 'zon_captain_square', DAY);
  // an inhabitant is here, and is pretend
  const residents = npcs.here(store, S, DAY.now);
  assert.ok(residents.length >= 1);
  assert.ok(residents.every(r=>r.synthetic && !r.is_real_child));

  // 2. learn by doing: predict, act, observe
  world.enterZone(store, S, 'zon_math_mountain');
  learning.predict(store, S, 'prd_bridge_stars', '3');
  move.walkTo(store, S, 'spot_bridge');
  interact(store, S, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  assert.equal(learning.observe(store, S, 'prd_bridge_stars', '3').matched, true);
  move.walkTo(store, S, 'spot_summit');
  assert.equal(discovery.attempt(store, S, 'disc_lumen', 8).correct, true);

  // 3. the lamplighter notices what was actually done
  world.enterZone(store, S, 'zon_captain_square', DAY);
  assert.deepEqual(npcs.talk(store, S, 'npc_lamplighter', DAY.now).remembers, ['bridge_mended']);

  // 4. ride the tram to the High Halls and climb the Tower
  move.walkTo(store, S, 'spot_globe_portal');
  assert.equal(transport.ride(store, S, 'svc_tram', 'zon_knowledge_tower').arrived, 'zon_knowledge_tower');
  move.walkTo(store, S, 'spot_gears');
  tower.turn(store, S, tower.FLOORS.f_gears.mechanism.answer);
  tower.take(store, S);
  for (const [spot, floor] of [['spot_maps','f_maps'],['spot_echoes','f_echoes'],['spot_prisms','f_prisms']]){
    move.walkTo(store, S, spot);
    tower.turn(store, S, tower.FLOORS[floor].mechanism.answer);
    tower.take(store, S);
  }
  move.walkTo(store, S, 'spot_observatory');
  tower.take(store, S);
  assert.match(tower.wakeOrrery(store, S).line, /brass planets lift/i);

  // 5. history: handle, notice, understand — with labels attached
  world.enterZone(store, S, 'zon_captain_square', DAY);
  move.walkTo(store, S, 'spot_globe_portal');
  transport.ride(store, S, 'svc_tram', 'zon_history_hall');
  move.walkTo(store, S, 'spot_oven_room');
  assert.equal(history.handle(store, S, 'h_quern').provenance, 'HISTORICAL_FACT');
  assert.equal(history.handle(store, S, 'h_mark').provenance, 'HISTORICAL_INTERPRETATION');
  history.handle(store, S, 'h_oven');
  assert.equal(history.reflect(store, S).understood, true);

  // 6. make something, and keep it privately
  world.enterZone(store, S, 'zon_captain_square', DAY);
  move.walkTo(store, S, 'spot_globe_portal');
  transport.ride(store, S, 'svc_tram', 'zon_creator_workshop');
  move.walkTo(store, S, 'spot_materials');
  makery.gather(store, S, 'mat_glass'); makery.gather(store, S, 'mat_thread');
  move.walkTo(store, S, 'spot_workbench');
  assert.equal(makery.combine(store, S).made, 'mak_chime');
  assert.equal(workshop.save(store, S, { pieces:[{component_id:'cmp_star',x:1,y:1}], title_words:['Starry','Song'] }).canon, false);
  move.walkTo(store, S, 'spot_workshop_door');
  move.walkTo(store, S, 'spot_gallery');
  assert.equal(makery.display(store, S, 'mak_chime').visibility, 'PRIVATE_TO_MAKER');

  // 7. take a part on the stage; move with Captain in the arena
  world.enterZone(store, S, 'zon_captain_square', DAY);
  move.walkTo(store, S, 'spot_globe_portal');
  transport.ride(store, S, 'svc_tram', 'zon_captain_stage');
  move.walkTo(store, S, 'spot_seats');
  assert.equal(stagem.watch(store, S, 'shw_shadow_tale').missable, false);
  move.walkTo(store, S, 'spot_stage');
  stagem.stepUp(store, S, 'shw_shadow_tale', 'HOLD_THE_LIGHT');
  assert.equal(stagem.perform(store, S).score, null);
  world.enterZone(store, S, 'zon_captain_square', DAY);
  move.walkTo(store, S, 'spot_globe_portal');
  transport.ride(store, S, 'svc_tram', 'zon_movement_arena');
  move.walkTo(store, S, 'spot_arena_floor');
  arena.start(store, S, 'rtn_lion_shuffle');
  for (const m of arena.state(store, S).moves) arena.perform(store, S, m);

  // 8. plant something that will still be growing tomorrow
  world.enterZone(store, S, 'zon_captain_square', DAY);
  world.enterZone(store, S, 'zon_health_garden');
  move.walkTo(store, S, 'spot_plots');
  garden.plant(store, S, 'plot_1', 'seed_sunfruit');
  assert.equal(garden.water(store, S, 'plot_1').stage, 'SPROUT');

  // 9. the café: pretend friends, a phrase in their language, a song together
  world.enterZone(store, S, 'zon_captain_square', DAY);
  world.enterZone(store, S, 'zon_lion_cafe');
  presence.joinVenue(store, S, 'zon_lion_cafe');
  assert.equal(comm.send(store, S, { kind:'PRESET', preset_id:'p_lets_play', to:'ply_synth_yuki' }).delivered.rendered_lang, 'ja');
  coop.start(store, S); coop.contribute(store, S, 'DRUM_TA');
  let t; do { t = coop.syntheticTurn(store, S); } while(!t.all_played);
  assert.equal(coop.finish(store, S).completed, true);

  // 10. earn the harbour, then genuinely sail
  world.enterZone(store, S, 'zon_world_explorer');
  mission.startMission(store, S, 'msn_explorer_KE'); mission.answer(store, S, 'msn_explorer_KE', 'Africa');
  world.enterZone(store, S, 'zon_adventure_harbor');
  move.walkTo(store, S, 'spot_pier');
  assert.equal(discovery.attempt(store, S, 'disc_coral', 'Africa').correct, true);
  exped.prepare(store, S);
  move.walkTo(store, S, 'spot_docks'); move.walkTo(store, S, 'spot_berth');
  exped.boardShip(store, S); travel.depart(store, S); travel.setBearing(store, S, 'EAST');
  ocean.setRoute(store, S, 'sea_north', 0);
  let flotsam = null;
  for (let i=0;i<4;i++){ const leg = ocean.sail(store, S); if (leg.found) flotsam = leg.found; }
  assert.equal(flotsam.provenance, 'LION_LAND_STORY');
  assert.equal(ocean.makeLandfall(store, S).fabricated, false);
  world.enterZone(store, S, 'zon_isle_whispers');
  move.walkTo(store, S, 'spot_shore'); move.walkTo(store, S, 'spot_stones');
  assert.equal(exped.listenToStones(store, S, 'EAST').correct, true);
  exped.returnHome(store, S);

  // 11. the board reflects the world, and Captain only ever suggests
  world.enterZone(store, S, 'zon_adventure_harbor');
  world.enterZone(store, S, 'zon_captain_square', DAY);
  move.walkTo(store, S, 'spot_globe_portal');
  transport.ride(store, S, 'svc_tram', 'zon_mission_hq');
  const board = hq.board(store, S);
  const done = board.filter(m=>m.status === 'COMPLETED').map(m=>m.id);
  for (const id of ['msn_isle','msn_lions','msn_tower','msn_making','msn_stage','msn_arena'])
    assert.ok(done.includes(id), id+' should read COMPLETED from its owning engine');
  assert.equal(board.find(m=>m.id==='msn_trilogy').status, 'AWAITING_FOUNDER_SOURCE');
  assert.equal(hq.suggest(store, S).required, false);

  // 12. the chain analyser agrees that this was systemic, not a tour of modules
  const depth = chains.measure(store, S, 'chn_voyage');
  assert.ok(depth.systemic_depth >= 4, 'the voyage genuinely composed several engines: '+depth.systemic_depth);

  // 13. everything that should be durable is; everything transient dies
  const badges = [...store.state.progress[P].badges].sort();
  const stars = store.state.progress[P].stars;
  session.parentTerminate(store, par, S);
  store.close(); store = new Store(new FsDriver(dir));
  assert.deepEqual([...store.state.progress[P].badges].sort(), badges);
  assert.equal(store.state.progress[P].stars, stars);
  assert.equal(collection.discovered(store, P, 'col_lumen'), true);
  assert.equal(collection.discovered(store, P, 'col_coral'), true);
  assert.equal(travel.destinationStatus(store, P, 'zon_isle_whispers'), 'VISITED');
  assert.equal(store.state.tower[`${P}:tower`].orrery, true);
  assert.deepEqual(store.state.makery[`${P}:makery`].gallery, ['mak_chime']);
  assert.ok(store.state.history[`${P}:history`].understandings.length >= 1);
  assert.deepEqual(store.state.npcs[`${P}:npcs`].npc_lamplighter.remembers, ['bridge_mended']);
  for (const transientStore of ['presence','coop','travel','expressions','ocean'])
    assert.deepEqual(store.state[transientStore], {}, transientStore+' must not survive the session');
  // and a returning child re-enters a world that remembers
  const e2 = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e2.session_id, 'zon_lion_gate');
  world.enterZone(store, e2.session_id, 'zon_captain_square', DAY);
  assert.equal(hq.board(store, e2.session_id).find(m=>m.id==='msn_isle').status, 'COMPLETED');
  assert.throws(() => world.enterZone(store, e2.session_id, 'zon_isle_whispers'), /arrive by ship/);
  store.close();
});

test('THE HOSTILE KINGDOM JOURNEY: every new system attacked in one session, nothing promoted', () => {
  const dir = fs.mkdtempSync('/tmp/ll-kingdom-hostile-');
  const store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Chaos', age:9 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'night', mane:'wild', outfit:'athlete', accessory:'none', expression:'curious' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id); const S = e.session_id, P = c.player_id;
  world.enterZone(store, S, 'zon_lion_gate');
  world.enterZone(store, S, 'zon_captain_square', DAY);

  // transport may not become a bypass
  move.walkTo(store, S, 'spot_globe_portal');
  assert.throws(() => transport.ride(store, S, 'svc_tram', 'zon_isle_whispers'), /NO_SUCH_LEG/);
  assert.throws(() => transport.ride(store, S, 'svc_wavesong', 'zon_isle_whispers'), /SERVICE_NOT_BOARDABLE_HERE/);
  // the tower may not be climbed from the floor
  transport.ride(store, S, 'svc_tram', 'zon_knowledge_tower');
  move.walkTo(store, S, 'spot_gears');
  move.walkTo(store, S, 'spot_maps');
  assert.throws(() => tower.take(store, S), /LANDING_SEALED/);
  assert.throws(() => tower.wakeOrrery(store, S), /NOT_AT_THE_SUMMIT|LANDING_SEALED/);
  // history may not be rewritten by a telling
  world.enterZone(store, S, 'zon_captain_square', DAY);
  move.walkTo(store, S, 'spot_globe_portal');
  transport.ride(store, S, 'svc_tram', 'zon_history_hall');
  assert.throws(() => history.assertTimelineCannotRewrite({ canon_class:'PLAYER_TIMELINE', targets_provenance:'HISTORICAL_FACT' }),
    /PLAYER_TIMELINE_CANNOT_REWRITE_HISTORICAL_FACT/);
  // the stage may not mark a child; the arena may not measure one
  world.enterZone(store, S, 'zon_captain_square', DAY);
  move.walkTo(store, S, 'spot_globe_portal');
  transport.ride(store, S, 'svc_tram', 'zon_captain_stage');
  move.walkTo(store, S, 'spot_seats'); move.walkTo(store, S, 'spot_stage');
  stagem.stepUp(store, S, 'shw_lantern_song', 'JOIN_THE_CHORUS');
  const perf = stagem.perform(store, S);
  for (const k of ['applause_count','score','rating','rank','best']) assert.equal(perf[k], null);
  // an inhabitant may not be turned into a dossier
  assert.throws(() => npcs.assertNotADossier({ npc_baker:{ met:true, remembers:['seems_shy'] } }), /NPC_MEMORY_IS_NOT_A_PROFILE/);
  // the sea may not be skipped
  world.enterZone(store, S, 'zon_captain_square', DAY);
  world.enterZone(store, S, 'zon_world_explorer');
  mission.startMission(store, S, 'msn_explorer_KE'); mission.answer(store, S, 'msn_explorer_KE', 'Africa');
  world.enterZone(store, S, 'zon_adventure_harbor');
  move.walkTo(store, S, 'spot_pier'); discovery.attempt(store, S, 'disc_coral', 'Africa');
  exped.prepare(store, S);
  move.walkTo(store, S, 'spot_docks'); move.walkTo(store, S, 'spot_berth');
  exped.boardShip(store, S); travel.depart(store, S); travel.setBearing(store, S, 'EAST');
  ocean.setRoute(store, S, 'sea_direct', 0);
  ocean.sail(store, S);
  assert.throws(() => ocean.makeLandfall(store, S), /VOYAGE_NOT_SAILED/);
  // parent ends it mid-voyage: nothing is promoted, nothing is stranded
  session.parentTerminate(store, par, S);
  assert.throws(() => ocean.sail(store, S), /SESSION_NOT_ACTIVE/);
  assert.equal(travel.destinationStatus(store, P, 'zon_isle_whispers'), 'RUMORED', 'no unearned arrival');
  assert.equal(store.state.ocean[S], undefined, 'the voyage died with the session, not by luck of a key name');
  assert.equal(store.state.travel[S], undefined);
  assert.equal((store.state.progress[P]?.badges ?? []).includes('climbed_the_tower'), false);
  store.close();
});
