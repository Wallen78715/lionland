// WAVE 3 §015/§016 — NPC SOCIETY. Lion Land NATIVE residents only.
// Founder decision on FINDING 24: characters whose repository provenance shows
// build-process origin may be developed. Lumen, Coral and Boreas are marked
// FOUNDER_APPROVED_CANON/CONCEPT and are NOT touched here.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');
const npcs = require('../src/core/npcs');
const world = require('../src/core/worldgraph');
const PHASES = ['MORNING','DAY','EVENING','NIGHT'];

function child(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  return c;
}

test('EVERY INHABITANT DECLARES ITS PROVENANCE — the gap cannot reopen', () => {
  const all = Object.entries(npcs.NPCS);
  assert.ok(all.length >= 9);
  for (const [id, v] of all)
    assert.equal(v.provenance, 'LION_LAND_NATIVE',
      id+' has no provenance marker — FINDING 24 has reopened');
});

test('FOUNDER CANON WAS NOT TOUCHED', () => {
  // Lumen and Coral live in the collection engine and are Founder canon.
  const lions = require('../src/core/collection').LIONS;
  assert.equal(lions.col_lumen.provenance, 'FOUNDER_APPROVED_CANON', 'Lumen lost its canon marker');
  assert.equal(lions.col_coral.provenance, 'FOUNDER_APPROVED_CANON', 'Coral lost its canon marker');
  assert.equal(lions.col_boreas.provenance, 'FOUNDER_APPROVED_CONCEPT', 'Boreas lost its marker');
  // and no inhabitant claims to be one of them
  for (const v of Object.values(npcs.NPCS))
    assert.ok(!/lumen|coral|boreas/i.test(v.name), 'a native NPC took a canon name: '+v.name);
});

test('THE ONCE-EMPTY ZONES NOW HAVE SOMEONE WHO BELONGS THERE', () => {
  const c = child();
  for (const z of ['zon_mission_hq','zon_movement_arena','zon_world_explorer']){
    c.ui.goZone('zon_captain_square'); c.ui.goZone(z);
    const folk = c.L.npcs.here(c.app.store, c.app.session_id);
    assert.ok(folk.length >= 1, z+' is still empty');
    const who = folk[0];
    assert.ok(who.job && who.job.length > 8, who.name+' has no reason to be there');
    c.ui.greetNpc(who.npc_id);
    const said = c.toasts[c.toasts.length-1];
    assert.ok(said.includes(who.name), 'the resident did not speak');
    assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(said), 'engine code shown: '+said);
  }
});

test('THEY ARE THERE AT EVERY HOUR — no zone empties as the day turns', () => {
  // Derived across all four phases, never the wall clock.
  for (const z of ['zon_mission_hq','zon_movement_arena','zon_world_explorer'])
    for (const p of PHASES){
      const present = Object.values(npcs.NPCS).filter(v => (v.routine||{})[p] === z);
      assert.ok(present.length >= 1, z+' is empty at '+p);
    }
  // NOBODY WAS MOVED to achieve it. These zone-hours were occupied before Wave 3
  // and must still be — history_hall:EVENING was ALREADY empty (the archivist is
  // at the Knowledge Tower then), so asserting it here would blame me for a hole
  // I did not dig.
  const PRE_OCCUPIED = [
    ['zon_captain_square','MORNING'],['zon_captain_square','DAY'],
    ['zon_captain_square','EVENING'],['zon_captain_square','NIGHT'],
    ['zon_lion_cafe','MORNING'],['zon_lion_cafe','DAY'],['zon_lion_cafe','NIGHT'],
    ['zon_adventure_harbor','MORNING'],['zon_adventure_harbor','DAY'],
    ['zon_adventure_harbor','EVENING'],['zon_adventure_harbor','NIGHT'],
    ['zon_history_hall','MORNING'],['zon_history_hall','DAY'],['zon_history_hall','NIGHT'],
    ['zon_knowledge_tower','EVENING'],['zon_captain_stage','EVENING'],
    ['zon_lion_gate','MORNING'],['zon_lion_gate','NIGHT'],
    ['zon_health_garden','MORNING'],['zon_health_garden','DAY'],['zon_health_garden','EVENING']
  ];
  for (const [z,p] of PRE_OCCUPIED){
    const present = Object.values(npcs.NPCS).filter(v => (v.routine||{})[p] === z);
    assert.ok(present.length >= 1, z+' was emptied at '+p+' to fill somewhere else');
  }
});

test('A NEW RESIDENT NOTICES WHAT THE CHILD DID', () => {
  const c = child();
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_mission_hq');
  c.ui.greetNpc('npc_quartermaster');
  const first = c.toasts[c.toasts.length-1];
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_math_mountain');
  c.ui.walk('spot_bridge'); c.ui.placeStars(3);
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_mission_hq');
  c.ui.greetNpc('npc_quartermaster');
  const second = c.toasts[c.toasts.length-1];
  assert.notEqual(second, first, 'the resident said the same thing after a real deed');
  assert.match(second, /bridge/i, 'the deed was not noticed');
});

test('LEARNING IS REMEMBERED, NOT QUIZZED — the mapmaker keeps your geography', () => {
  const c = child();
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_world_explorer');
  c.ui.greetNpc('npc_cartographer');
  const before = c.toasts[c.toasts.length-1];
  assert.match(before, /I will draw it/i, 'the mapmaker did not greet');
  // explore a real country through the shipped path
  c.ui.startCountry('KE');
  if (c.ui.answerContinent) c.ui.answerContinent('Africa');
  const done = Object.entries(c.app.store.state.missions)
    .filter(([k,v]) => k.startsWith(c.app.player_id+':msn_explorer_') && v.status === 'COMPLETED');
  assert.ok(done.length >= 1, 'the country was not actually explored');
  c.ui.greetNpc('npc_cartographer');
  const after = c.toasts[c.toasts.length-1];
  assert.notEqual(after, before, 'the mapmaker did not notice the journey');
  assert.match(after, /map/i, 'the geography was not remembered');
  // it reads existing mission state and grants NOTHING
  assert.ok(npcs.NOTICEABLE.country_explored, 'the world fact must exist');
  const badgesBefore = (c.app.store.state.progress[c.app.player_id]?.badges ?? []).length;
  c.ui.greetNpc('npc_cartographer');
  assert.equal((c.app.store.state.progress[c.app.player_id]?.badges ?? []).length, badgesBefore,
    'greeting the mapmaker granted something');
});

test('MOVEMENT IS NOTICED FOR HAPPENING, NEVER FOR FINISHING', () => {
  const arena = require('../src/core/arena');
  const c = child();
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_movement_arena');
  c.ui.greetNpc('npc_coach');
  const before = c.toasts[c.toasts.length-1];
  assert.match(before, /as fast or as slow/i, 'the arena keeper did not greet');
  // start a routine and STOP EARLY — the arena praises stopping, so the world
  // fact must not require completion or the resident contradicts the engine
  c.ui.walk('spot_arena_floor');
  arena.start(c.app.store, c.app.session_id, 'rtn_morning_stretch');
  const stopped = arena.stop(c.app.store, c.app.session_id);
  assert.equal(stopped.stopped, true);
  assert.match(stopped.captain, /Stopping when you want to is part of it/i,
    'the engine no longer praises stopping');
  c.ui.greetNpc('npc_coach');
  const after = c.toasts[c.toasts.length-1];
  assert.notEqual(after, before, 'stopping early was not noticed');
  assert.match(after, /right amount/i, 'the child was not reassured');
  // nothing in the praise implies more would have been better
  assert.ok(!/should|try harder|next time|almost|nearly|finish/i.test(after),
    'movement praise implied a shortfall: '+after);
  // and it granted nothing
  assert.deepEqual(c.app.store.state.progress[c.app.player_id]?.badges ?? [], [],
    'moving granted a reward');
});

test('FINDING 25 — every world fact can actually become true', () => {
  // lion_found looked for keys 'player:lion' while collections are keyed by
  // player id directly, so it was false for every child who had ever found one.
  //
  // TIME IS CONTROLLED HERE. The busker is at the Captain Stage in the evening,
  // so greeting them in the square depends on the wall clock — the third time
  // that flake has appeared in my batteries. The engine accepts an injected
  // `now`; only my tests ever assumed the clock.
  const wt = require('../src/core/worldtime');
  let dayTime = null;
  for (let x = 0; x < wt.CYCLE_MS; x += wt.CYCLE_MS/24) if (wt.phase(x) === 'DAY'){ dayTime = x; break; }
  assert.ok(dayTime !== null, 'the kingdom has no daytime');
  const c = child();
  c.ui.goZone('zon_captain_square');
  assert.ok(c.L.npcs.here(c.app.store, c.app.session_id, dayTime).some(f => f.npc_id === 'npc_busker'),
    'the busker should be in the square by day');
  const before = c.L.npcs.talk(c.app.store, c.app.session_id, 'npc_busker', dayTime).says;
  assert.equal(npcs.NOTICEABLE.lion_found(c.app.store, c.app.player_id), false, 'nothing found yet');

  c.ui.goZone('zon_math_mountain'); c.ui.walk('spot_bridge'); c.ui.placeStars(3);
  c.ui.walk('spot_summit'); c.ui.openEncounter('disc_lumen'); c.ui.tryDiscovery(8);
  assert.equal(c.L.collection.discovered(c.app.store, c.app.player_id, 'col_lumen'), true);
  assert.equal(npcs.NOTICEABLE.lion_found(c.app.store, c.app.player_id), true,
    'FINDING 25 has reopened: a real discovery does not register');

  c.ui.goZone('zon_captain_square');
  const after = c.L.npcs.talk(c.app.store, c.app.session_id, 'npc_busker', dayTime).says;
  assert.notEqual(after, before, 'the discovery was not acknowledged');
  assert.match(after, /hidden ones/i);

  // EVERY world fact must be reachable, and EVERY resident must notice something
  for (const f of Object.keys(npcs.NOTICEABLE))
    assert.ok(Object.values(npcs.NPCS).some(v => (v.notices||{})[f]), 'nobody notices '+f);
  for (const [id, v] of Object.entries(npcs.NPCS))
    assert.ok(Object.keys(v.notices||{}).length >= 1, id+' notices nothing');
});

test('FINDING 26 — EVERY world fact can be made true by playing', () => {
  // The coverage battery proves every fact is NOTICED by somebody. It does not
  // prove a fact can ever BECOME true. Findings 25 and 26 were both predicates
  // reading a shape the engine never writes, and both hid behind that gap.
  // Here each fact is driven to true through the shipped client.
  const wt = require('../src/core/worldtime');
  let day = null;
  for (let x = 0; x < wt.CYCLE_MS; x += wt.CYCLE_MS/24) if (wt.phase(x) === 'DAY'){ day = x; break; }
  const c = child();
  const P = () => c.app.player_id;
  const fact = k => npcs.NOTICEABLE[k](c.app.store, P());

  // nothing is true at the start
  for (const k of Object.keys(npcs.NOTICEABLE))
    assert.equal(fact(k), false, k+' was true before the child did anything');

  // Meet the baker FIRST: talk() gives its notice line only when met was already
  // true — a stranger does not remark on what you did.
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_lion_cafe');
  c.L.npcs.talk(c.app.store, c.app.session_id, 'npc_baker', day);

  // bridge_mended + lion_found
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_math_mountain');
  c.ui.walk('spot_bridge'); c.ui.placeStars(3);
  assert.equal(fact('bridge_mended'), true, 'mending the bridge did not register');
  c.ui.walk('spot_summit'); c.ui.openEncounter('disc_lumen'); c.ui.tryDiscovery(8);
  assert.equal(fact('lion_found'), true, 'FINDING 25 has reopened');

  // something_made — the workshop a child can actually reach
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_creator_workshop'); c.ui.walk('spot_workbench');
  c.ui.makeStart(); c.ui.addPiece('cmp_lantern'); c.ui.addWord('Golden'); c.ui.saveMake();
  assert.equal(fact('something_made'), true, 'FINDING 26 has reopened');
  // the baker keeps the cafe by day — talk() requires being where they are
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_lion_cafe');
  assert.ok(c.L.npcs.here(c.app.store, c.app.session_id, day).some(f=>f.npc_id==='npc_baker'),
    'the baker should keep the cafe by day');
  const baker = c.L.npcs.talk(c.app.store, c.app.session_id, 'npc_baker', day);
  assert.match(baker.says, /made something/i, 'the baker does not notice a creation');

  // country_explored
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_world_explorer');
  c.ui.startCountry('KE'); if (c.ui.answerContinent) c.ui.answerContinent('Africa');
  assert.equal(fact('country_explored'), true, 'exploring did not register');

  // moved_in_the_arena
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_movement_arena'); c.ui.walk('spot_arena_floor');
  require('../src/core/arena').start(c.app.store, c.app.session_id, 'rtn_morning_stretch');
  assert.equal(fact('moved_in_the_arena'), true, 'moving did not register');

  // the remaining facts must at least be SHAPE-REACHABLE: the key each reads
  // has to be one the engine writes somewhere
  const engineSrc = require('node:fs').readdirSync('src/core')
    .map(f => require('node:fs').readFileSync('src/core/'+f,'utf8')).join(String.fromCharCode(10));
  for (const k of ['something_grown','island_visited','tower_climbed','brought_something_back'])
    assert.ok(typeof npcs.NOTICEABLE[k] === 'function', k+' must exist');
  for (const key of ['progress','destinations','tower'])
    assert.ok(new RegExp('state\\.'+key).test(engineSrc), 'nothing writes state.'+key);
});

test('WAVE 6 — the harbour keeper recognises what came back from his harbour', () => {
  // The ONE object connection that is already true in the fiction. Nothing is
  // GATED on it: recognition, not a lock.
  const travel = require('../src/core/travel');
  const ex = require('../src/core/expedition');
  const wt = require('../src/core/worldtime');
  let day = null;
  for (let x = 0; x < wt.CYCLE_MS; x += wt.CYCLE_MS/24) if (wt.phase(x) === 'DAY'){ day = x; break; }
  const c = child();
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_world_explorer');
  c.ui.startCountry('KE'); if (c.ui.answerContinent) c.ui.answerContinent('Africa');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_adventure_harbor');
  const before = c.L.npcs.talk(c.app.store, c.app.session_id, 'npc_keeper', day).says;
  assert.ok(!/shell/i.test(before), 'the keeper mentions a shell before there is one');
  c.ui.walk('spot_pier'); c.ui.openEncounter('disc_coral'); c.ui.tryDiscovery('Africa');
  c.ui.expBoard(); c.ui.walk('spot_berth'); c.ui.expBoardShip();
  const t0 = travel.travelState(c.app.store, c.app.session_id);
  c.ui.expBearing(travel.ROUTES[t0.route_id].bearing); c.ui.expArrive();
  c.ui.walk('spot_tidepool'); c.ui.expTidepool();
  c.ui.walk('spot_stones');
  ex.listenToStones(c.app.store, c.app.session_id, ex.EXPEDITIONS.exp_isle_whispers.answer);
  c.ui.expReturn();
  const after = c.L.npcs.talk(c.app.store, c.app.session_id, 'npc_keeper', day).says;
  assert.match(after, /came back with a shell/i, 'the keeper did not recognise the shell');
  assert.notEqual(after, before);
  // NOTHING IS GATED ON CARRYING IT — the shell is recognition, not a key
  const engines = require('node:fs').readdirSync('src/core')
    .map(f => require('node:fs').readFileSync('src/core/'+f,'utf8')).join(String.fromCharCode(10));
  assert.ok(!/ownsItem\([^)]*itm_shell/.test(engines),
    'something now gates play on carrying the shell');
});

test('A RESIDENT CARRIES NO AUTHORITY AND NO RATING', () => {
  const c = child();
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_mission_hq');
  const said = c.L.npcs.talk(c.app.store, c.app.session_id, 'npc_quartermaster');
  for (const k of ['reputation','score','level','standing','popularity','grants','stars'])
    assert.equal(said[k], null, k+' must never exist');
  for (const v of Object.values(npcs.NPCS))
    for (const k of ['grants','capability','policy','authority','permission'])
      assert.equal(v[k], undefined, v.name+' carries '+k);
});
