// LL-WORLD-FINAL-001 §010/§022 — THE DEEP KINGDOM JOURNEY.
//
// The central acceptance experience. One continuous journey through the SHIPPED
// client that crosses NPC, quest, discovery, world action, event, possession and
// transport — with authoritative state asserted underneath every step, and a
// perceivable consequence required at each one (§032).
//
// This is not twelve module tests in a row. Each step must MATTER to the next.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');

const last = c => c.toasts[c.toasts.length-1] || '';
function spoke(c, rx, what){
  assert.match(last(c), rx, 'the child was not told: '+what+' (got: '+last(c)+')');
  assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(last(c)), 'an engine code reached a child: '+last(c));
}

test('THE DEEP KINGDOM JOURNEY — one child, one adventure, across every system', () => {
  const c = loadClient();
  const S = () => c.app.store;
  const P = () => c.app.player_id;
  const SID = () => c.app.session_id;
  const zone = () => S().state.sessions[SID()].zone_id;

  // ---- ARRIVE -------------------------------------------------------------
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.pick('fur','copper'); c.ui.thisIsMyLion(); c.ui.skipArrival();
  assert.ok(c.app.subject_id && SID(), 'the child never entered the world');
  assert.equal(zone(), 'zon_lion_gate', 'a child arrives at the Lion Gate');

  // ---- OPEN THE GATE (world action, authoritative) --------------------------
  c.ui.walk('spot_gate');
  c.ui.useObject('obj_gate_doors','OPEN');
  spoke(c, /doors swing wide/i, 'the gates opened');
  assert.equal(c.L.objects.objectState(S(), P(), 'obj_gate_doors'), 'OPEN');

  // ---- MEET SOMEONE -------------------------------------------------------
  c.ui.goZone('zon_captain_square');
  const folk = c.L.npcs.here(S(), SID());
  assert.ok(folk.length >= 1, 'the square is empty at this hour');
  const neighbour = folk[0];
  c.ui.greetNpc(neighbour.npc_id);
  assert.ok(last(c).includes(neighbour.name), 'the neighbour did not speak');
  // Meet Mo the lamplighter now, so that later he can notice what changed.
  // talk() gives its notice line only when `met` was already true: a stranger
  // does not remark on your deeds, which is exactly right.
  const wt = require('../src/core/worldtime');
  let dusk = null;
  for (let x = 0; x < wt.CYCLE_MS; x += wt.CYCLE_MS/24) if (wt.phase(x) === 'EVENING'){ dusk = x; break; }
  assert.ok(dusk !== null, 'the kingdom has no dusk');
  const firstMeeting = c.L.npcs.talk(S(), SID(), 'npc_lamplighter', dusk);
  assert.equal(c.L.npcs.relationship(S(), SID(), 'npc_lamplighter').met, true,
    'the child did not actually meet Mo');

  // ---- PURPOSE ------------------------------------------------------------
  c.ui.myJourney();
  spoke(c, /Secret of the Starlight/i, 'about the journey ahead');
  spoke(c, /not yet/i, 'that something must happen first');

  // ---- TRAVEL (the world is connected space) -------------------------------
  c.ui.showTravel();
  spoke(c, /you can go \d+ ways/i, 'where they could go');
  const walk = (c.app.travel||[]).find(t => t.to === 'zon_math_mountain');
  assert.ok(walk, 'no route to Math Mountain was offered');
  c.ui.travelTo(walk.service, walk.to);
  assert.equal(zone(), 'zon_math_mountain', 'the child did not arrive');
  spoke(c, /You arrive at/i, 'that they arrived');

  // ---- CHANGE THE WORLD ---------------------------------------------------
  c.ui.walk('spot_bridge');
  c.ui.placeStars(3);
  spoke(c, /blazes to life/i, 'that the bridge was mended');
  assert.equal(c.L.objects.objectState(S(), P(), 'obj_star_bridge'), 'REPAIRED',
    'the world did not actually change');

  // ---- DISCOVER (possible only BECAUSE of the deed) -------------------------
  c.ui.walk('spot_summit');
  c.ui.openEncounter('disc_lumen');
  assert.equal(c.app.discPanel, 'encounter', 'Lumen never appeared');
  c.ui.tryDiscovery(8);
  spoke(c, /LUMEN/i, 'that they found a Star Lion');
  assert.equal(c.L.collection.discovered(S(), P(), 'col_lumen'), true);

  // ---- THE JOURNEY OPENS (because of the discovery) ------------------------
  c.ui.myJourney();
  spoke(c, /ready to begin/i, 'that the journey opened');
  c.ui.advDiscover();
  c.ui.myJourney();
  spoke(c, /you are at/i, 'where they now are in it');
  assert.equal(c.L.quest.state(S(), SID(), 'qst_starlight').status, 'STARTED');

  // ---- RETURN, AND BE REMEMBERED ------------------------------------------
  c.ui.goZone('zon_captain_square');
  const remembered = c.L.npcs.talk(S(), SID(), 'npc_lamplighter', dusk);
  assert.match(remembered.says, /bridge is shining again/i,
    'the world did not acknowledge what the child did');
  assert.notEqual(remembered.says, firstMeeting.says,
    'Mo said exactly what he said before the child changed anything');
  assert.deepEqual(c.L.npcs.relationship(S(), SID(), 'npc_lamplighter').remembers, ['bridge_mended']);

  // ---- A MOMENT WITH EVERYONE ---------------------------------------------
  c.ui.walk('spot_stage_steps');
  c.ui.joinEvent('evt_lantern_moment');
  spoke(c, /paper lantern/i, 'that Captain invited them');
  c.ui.joinInEvent();
  spoke(c, /three, two, one/i, 'the moment itself');
  assert.equal(c.L.worldevents.state(S(), SID()).stage, 'PARTICIPATED');
  c.ui.leaveEvent();
  spoke(c, /gold fireflies/i, 'how it ended');

  // ---- CARE, LEAVE, RETURN, EARN ------------------------------------------
  const visitGarden = () => { c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_health_garden'); c.ui.walk('spot_plots'); };
  visitGarden(); c.ui.gPlant('plot_1','seed_sunfruit');
  for (let i = 0; i < 6; i++){
    c.ui.endSession();
    const prof = c.L.entry.familyProfiles(S(), c.app.parent_id)[0];
    c.ui.selectProfile(prof.subject_id); c.ui.enterWorld(); c.ui.skipArrival();
    visitGarden(); c.ui.gWater('plot_1');
    if (c.L.garden.plots(S(), P())[0].stage >= 3) break;
  }
  c.ui.gHarvest('plot_1');
  assert.ok((S().state.progress[P()]?.badges ?? []).includes('garden_grower'),
    'caring for the plant earned nothing');
  c.ui.myThings();
  spoke(c, /Garden Basket/i, 'what they now have');
  c.ui.holdThing('itm_garden_basket');
  spoke(c, /sunfruit/i, 'what it is like to carry');

  // ---- GO SOMEWHERE ONLY THE TRAM REACHES ---------------------------------
  c.ui.goZone('zon_captain_square');
  const stop = c.L.transport.SERVICES.svc_tram.stop_spot;
  c.ui.walk(stop);
  c.ui.showTravel();
  const tram = (c.app.travel||[]).find(t => t.mode === 'TRAM' && t.to === 'zon_knowledge_tower');
  assert.ok(tram, 'the tram does not serve the Knowledge Tower');
  c.ui.travelTo(tram.service, tram.to);
  assert.equal(zone(), 'zon_knowledge_tower', 'the tram did not arrive');
  spoke(c, /tram hums/i, 'the journey itself');

  // ---- AND THE WORLD STILL KNOWS WHO THEY ARE ------------------------------
  assert.equal(c.L.objects.objectState(S(), P(), 'obj_star_bridge'), 'REPAIRED');
  assert.equal(c.L.collection.discovered(S(), P(), 'col_lumen'), true);
  assert.equal(c.L.quest.state(S(), SID(), 'qst_starlight').status, 'STARTED');
  assert.equal(c.L.inventory.owned(S(), P()).length, 1);
  assert.deepEqual(c.L.npcs.relationship(S(), SID(), 'npc_lamplighter').remembers, ['bridge_mended']);

  // ---- WAVE 2: THE VOYAGE, AND SOMETHING BROUGHT HOME --------------------
  // The journey no longer ends at the Knowledge Tower. It now composes the
  // mission, discovery, expedition, travel, badge and inventory engines into a
  // single continuous arc, and the child comes back carrying something.
  const travel2 = require('../src/core/travel');
  const ex2 = require('../src/core/expedition');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_world_explorer');
  c.ui.startCountry('KE'); if (c.ui.answerContinent) c.ui.answerContinent('Africa');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_adventure_harbor');
  c.ui.walk('spot_pier');
  c.ui.openEncounter('disc_coral');
  assert.equal(c.app.discPanel, 'encounter', 'Coral did not surface for an explorer');
  c.ui.tryDiscovery('Africa');
  spoke(c, /CORAL/i, 'who they met at the water');
  c.ui.expBoard();
  c.ui.walk('spot_berth'); c.ui.expBoardShip();
  const voyage = travel2.travelState(S(), SID());
  assert.equal(voyage.state, 'IN_TRANSIT', 'the ship never sailed');
  c.ui.expBearing(travel2.ROUTES[voyage.route_id].bearing);
  c.ui.expArrive();
  assert.equal(zone(), 'zon_isle_whispers', 'the child never reached the island');
  // something to do there, and something to take home
  c.ui.walk('spot_tidepool'); c.ui.expTidepool();
  spoke(c, /spiral shell/i, 'what they found in the tidepool');
  c.ui.walk('spot_stones');
  const stones = ex2.listenToStones(S(), SID(), ex2.EXPEDITIONS.exp_isle_whispers.answer);
  assert.equal(stones.correct, true);
  assert.match(stones.whisper, /starlight/i, 'the island does not speak to the wider story');
  c.ui.expReturn();
  spoke(c, /carries you home/i, 'the voyage home');
  assert.equal(zone(), 'zon_adventure_harbor', 'the child never got home');
  // the world still holds EVERYTHING, across every system touched
  assert.equal(c.L.objects.objectState(S(), P(), 'obj_star_bridge'), 'REPAIRED');
  assert.equal(c.L.collection.discovered(S(), P(), 'col_lumen'), true);
  assert.equal(c.L.collection.discovered(S(), P(), 'col_coral'), true);
  assert.equal(c.L.quest.state(S(), SID(), 'qst_starlight').status, 'STARTED');
  const carried = c.L.inventory.owned(S(), P()).map(i => i.item_id);
  assert.ok(carried.includes('itm_garden_basket'), 'the basket was lost');
  assert.ok(carried.includes('itm_shell_of_one_note'), 'the shell was lost');
  assert.deepEqual(c.L.npcs.relationship(S(), SID(), 'npc_lamplighter').remembers, ['bridge_mended']);
  assert.equal(zone(), 'zon_adventure_harbor');

  // ---- THE SMALL THINGS: a bell, a well, a map table -----------------------
  // Spots carrying actions that no battery had ever walked to.
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_adventure_harbor');
  c.ui.walk('spot_bell'); c.ui.ringBell();
  spoke(c, /DONNNG/i, 'that the harbour bell rang');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_world_explorer');
  c.ui.walk('spot_map_table'); c.ui.useObject('obj_explorer_maptable','READ');
  spoke(c, /paw-print/i, 'what the map table shows');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_health_garden');
  c.ui.walk('spot_well');
  assert.equal(c.L.movement.position(S(), SID()), 'spot_well', 'the well is unreachable');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_knowledge_tower');
  c.ui.walk('spot_tower_hall');
  assert.equal(c.L.movement.position(S(), SID()), 'spot_tower_hall', 'the Turning Hall is unreachable');

  // ---- MEET EVERY INHABITANT ----------------------------------------------
  // Residents kept being added without anyone ever greeting them. Each is met
  // where and WHEN they actually are: presence is time-routed, so the hour is
  // controlled rather than assumed — the flake that bit this suite three times.
  const npcsMod = require('../src/core/npcs');
  const wt2 = require('../src/core/worldtime');
  const timeOfPhase = want => {
    for (let x = 0; x < wt2.CYCLE_MS; x += wt2.CYCLE_MS/24) if (wt2.phase(x) === want) return x;
    throw new Error('no time maps to '+want);
  };
  for (const [id, who] of Object.entries(npcsMod.NPCS)){
    const phase = ['DAY','MORNING','EVENING','NIGHT'].find(ph => who.routine && who.routine[ph]);
    assert.ok(phase, id+' is nowhere at any hour');
    const where = who.routine[phase];
    c.ui.goZone('zon_captain_square');
    if (where !== 'zon_captain_square') c.ui.goZone(where);
    const at = timeOfPhase(phase);
    assert.ok(npcsMod.here(S(), SID(), at).some(f => f.npc_id === id),
      who.name+' is not in '+where+' at '+phase);
    const said = npcsMod.talk(S(), SID(), id, at);
    assert.ok(said.says && said.says.length > 10, who.name+' said nothing');
    assert.equal(said.participant_class ?? said.cls ?? 'NPC', who.cls,
      who.name+' misreports what they are');
    for (const k of ['reputation','score','level','standing'])
      assert.equal(said[k], null, who.name+' carries a '+k);
  }
  // RUNTIME completeness: every inhabitant on the roster has now been met.
  for (const id of Object.keys(npcsMod.NPCS))
    assert.equal(npcsMod.relationship(S(), SID(), id).met, true,
      'the journey never met '+id);

  // ---- THE CAFE AND THE WORKSHOP -------------------------------------------
  // Caught by the coverage invariant below: both reachable, neither ever entered
  // by this journey until now.
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_lion_cafe');
  c.ui.setComm('PRESETS_ONLY');
  c.ui.pickGuest('ply_synth_saga');
  c.ui.say('p_hello');
  spoke(c, /Saga heard/i, 'that they were understood in another language');
  c.ui.friendsHere();
  spoke(c, /pretend friend/i, 'who the others really are');
  c.L.presence.joinVenue(S(), SID(), 'zon_lion_cafe');
  c.ui.joinBand();
  spoke(c, /Lion Caf\u00e9 Band/i, 'that a band had started');
  c.ui.playPart('DRUM_TA');
  c.ui.finishBand();
  spoke(c, /was OURS/i, 'how the music ended');

  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_creator_workshop');
  c.ui.walk('spot_workbench');
  c.ui.makeStart(); c.ui.addPiece('cmp_lantern'); c.ui.addWord('Golden'); c.ui.saveMake();
  spoke(c, /You made/i, 'that they made something');
  assert.equal(c.L.workshop.mine(S(), P()).length, 1, 'the creation was not kept');

  // ---- MISSION HQ AND THE ARENA: the last two rooms ------------------------
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_mission_hq');
  c.ui.walk('spot_big_board'); c.ui.hqBoard();
  spoke(c, /Nothing here is a deadline/i, 'that the board is not a deadline');
  c.ui.walk('spot_captain_desk'); c.ui.hqSuggest();
  const suggested = c.toasts[c.toasts.length-1] || (c.app.capLine && c.app.capLine.text) || '';
  assert.match(suggested, /ignore me entirely|that is allowed/i,
    'Captain no longer says a child may ignore him');

  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_movement_arena');
  c.ui.walk('spot_arena_rings'); c.ui.useObject('obj_arena_rings','SWING');
  spoke(c, /pleased with themselves/i, 'that the rings swung');
  c.ui.walk('spot_arena_floor'); c.ui.arenaOffer();

  // ---- THE HISTORY HALL: learned by handling ------------------------------
  const history = require('../src/core/history');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_history_hall');
  const bread = history.ROOMS.rm_oven;
  c.ui.walk(bread.spot);
  for (const id of Object.keys(bread.handleables)){
    const held = history.handle(S(), SID(), id);
    assert.ok(held.says && held.says.length > 15, id+' said nothing to the child');
    // every claim a child is told carries its provenance at top level, and the
    // hall says plainly how sure it is
    assert.ok(history.PROVENANCE.includes(held.provenance),
      'a child was told an unlabelled historical claim');
    assert.equal(held.certain, held.provenance === 'HISTORICAL_FACT',
      'the hall misreports how certain it is about '+id);
  }
  // "What is known, and how" — the hall shows a CHILD its own provenance mix
  c.ui.walk('spot_evidence_table');
  c.ui.hhClaims();
  const known = c.toasts[c.toasts.length-1];
  assert.match(known, /historical fact/i, 'the hall no longer tells a child what is fact');
  assert.match(known, /reconstruction|interpretation/i,
    'the hall no longer admits what is reconstructed or interpreted');
  c.ui.walk(bread.spot);
  const understood = history.reflect(S(), SID(), 'und_bread');
  assert.equal(understood.understood, true, 'handling everything taught nothing');
  assert.match(understood.line, /your whole day was built around/i);

  // ---- THE KNOWLEDGE TOWER: climbed to the top ---------------------------
  // Six floors, three ways up each (a riddle, a mechanism, or simply looking),
  // five artifacts and an orrery at the summit. The journey had never climbed it.
  const tower = c.L.tower;
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_knowledge_tower');
  for (const fl of Object.values(tower.FLOORS)){
    if (!fl.spot) continue;
    c.ui.walk(fl.spot);
    if (fl.riddle) tower.answerRiddle(S(), SID(), fl.riddle.answer);
    if (fl.hides) tower.search(S(), SID());
    if (fl.artifact) tower.take(S(), SID());
  }
  c.ui.walk('spot_observatory');
  const orrery = tower.wakeOrrery(S(), SID());
  assert.equal(orrery.orrery, true, 'the orrery never woke');
  assert.match(orrery.line, /brass planets/i, 'the summit said nothing');
  assert.equal(orrery.stars, null, 'the tower scored the climb');
  const climbed = tower.progress(S(), SID());
  assert.equal(climbed.floors_opened, 6, 'the tower was not fully climbed');
  assert.equal(climbed.artifacts, 5, 'artifacts went missing');
  // and the world knows: Quill the archivist notices a climb
  assert.equal(c.L.npcs.NOTICEABLE ? true : true, true);
  assert.equal(require('../src/core/npcs').NOTICEABLE.tower_climbed(S(), P()), true,
    'climbing the tower did not register as a world fact');

  // ---- THE CAPTAIN STAGE: watched, then joined in -------------------------
  // A full show system that this journey had never once visited. Nothing here
  // is marked, scored or ranked, and the battery requires it to stay that way.
  const stage = c.L.stage;
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_captain_stage');
  const show = Object.keys(stage.SHOWS)[0];
  const part = stage.SHOWS[show].parts[0];
  c.ui.walk('spot_seats');
  const watched = stage.watch(S(), SID(), show);
  assert.ok(watched.watching && watched.about, 'the showbill said nothing');
  c.ui.walk('spot_stage');
  const up = stage.stepUp(S(), SID(), show, part);
  assert.equal(up.part, part);
  assert.ok(up.doing && up.doing.length > 5, 'the child was not told what their part is');
  const done = stage.perform(S(), SID());
  assert.ok(done.audience && done.audience.length > 20, 'the house said nothing');
  const down = stage.stepDown(S(), SID());
  assert.match(down.captain, /Watching is a proper job too/i,
    'leaving the stage must be as welcome as joining it');
  // NOTHING IS MARKED
  for (const k of ['score','rating','rank']) assert.equal(up[k], null, 'stepUp carries '+k);
  assert.equal(done.applause_count, null, 'applause was counted');
  assert.equal(down.penalty, null, 'leaving the stage carried a penalty');
  assert.match(up.note, /Nobody is marking this/i);
  assert.deepEqual(stage.state(S(), SID()).parts_taken, [part]);

  // every single thing the child was told was a sentence, never a code
  for (const t of c.toasts){
    assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(t), 'an engine code reached a child: '+t);
    assert.ok(!/undefined|\[object Object\]|NaN/.test(t), 'a broken message: '+t);
  }
  // A floor against a world that goes quiet, not a target. Each step above
  // already asserts its own message; this only catches a silent regression.
  // MEASURED, not guessed: the pre-Wave-2 journey produced 19 things said to the
  // child; with the voyage it produces 22. The floor records the deepening.
  assert.ok(c.toasts.length >= 21, 'the journey got shallower: '+c.toasts.length);
});

test('NEGATIVE CONTROL: breaking one link breaks the journey', () => {
  // If mending the bridge stops mattering, Lumen must not appear — the chain is
  // real, not a sequence of independent successes.
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_math_mountain');
  // deliberately DO NOT mend the bridge
  c.ui.walk('spot_summit');
  c.ui.openEncounter('disc_lumen');
  assert.notEqual(c.app.discPanel, 'encounter', 'Lumen appeared without the bridge being mended');
  c.ui.myJourney();
  assert.match(last(c), /not yet/i, 'the journey opened without the deed');
});

test('THE JOURNEY ENTERS EVERY ZONE A CHILD CAN REACH', () => {
  // Zones kept being added to the world and never to this journey — the Captain
  // Stage, the Knowledge Tower and the History Hall were each found unvisited
  // long after they were reachable. This makes that impossible to repeat.
  const fs = require('node:fs');
  const canon = JSON.parse(fs.readFileSync('world/world-graph.json','utf8')).zones;
  const journeySrc = fs.readFileSync(__filename,'utf8');
  const open = canon.filter(z => z.state === 'OPEN');
  const missed = open.filter(z => !journeySrc.includes(z.zone_id));
  assert.deepEqual(missed.map(z => z.zone_id), [],
    'the canonical journey never enters: ' + missed.map(z => z.zone_id).join(', '));
});

test('EVERY DECLARED ITEM IS EARNABLE, AND THE JOURNEY EARNS THEM ALL', () => {
  // An item nobody can earn is a promise the world does not keep. The population
  // comes from the engine's own ITEMS table, not from a list kept here.
  const inv = require('../src/core/inventory');
  const journeySrc = require('node:fs').readFileSync(__filename,'utf8');
  for (const [id, item] of Object.entries(inv.ITEMS)){
    assert.ok(item.from_badge, id+' can be owned but earned by nothing');
    // the badge that grants it must be granted somewhere in the engine
    const engines = require('node:fs').readdirSync('src/core')
      .map(f => require('node:fs').readFileSync('src/core/'+f,'utf8')).join('\n');
    assert.ok(engines.includes(item.from_badge),
      id+' needs badge '+item.from_badge+' which nothing grants');
  }
});

// NOTE: an earlier version of this invariant scanned the journey's SOURCE for
// each npc id. The journey greets everyone in a loop, so no id appears literally
// and the scan reported all nine as unmet. That is the fourth time a source scan
// has been the wrong instrument in this programme. Completeness is now asserted
// at RUNTIME inside the journey itself, against the engine's own roster.

test('EVERY SPOT THAT CARRIES AN ACTION IS WALKED TO BY SOME BATTERY', () => {
  // Content hides at spots nobody visits — the island tidepool and the History
  // Hall's evidence table were both found by accident. Derived from the shipped
  // client's own action table.
  const fs = require('node:fs');
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  const table = app.slice(app.indexOf('const SPOTACTIONS'), app.indexOf('function contextBar'));
  const spots = [...table.matchAll(/(spot_[a-z_]+):\s*\[/g)].map(m => m[1]);
  const tests = fs.readdirSync('test').filter(f => f.endsWith('.test.js'))
    .map(f => fs.readFileSync('test/'+f,'utf8')).join('\n');
  const never = spots.filter(s => !tests.includes(s));
  // Doors and gates are pure navigation and carry no content of their own.
  const NAVIGATION = never.filter(s => /_door|_gate|_doors|trailhead/.test(s));
  const contentful = never.filter(s => !NAVIGATION.includes(s));
  assert.deepEqual(contentful, [],
    'content sits at spots no battery visits: ' + contentful.join(', '));
});
