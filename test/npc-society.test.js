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
