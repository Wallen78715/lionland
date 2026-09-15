// F-022 — OCEAN DEPTH, NPC memory bounds, and systemic depth measured by
// consequence rather than by how many modules were called.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const { MemoryDriver } = require('../src/core/driver-memory');
const identity = require('../src/core/identity');
const parentA = require('../src/core/parentAuthority');
const session = require('../src/core/session');
const world = require('../src/core/worldgraph');
const move = require('../src/core/movement');
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const mission = require('../src/core/mission');
const discovery = require('../src/core/discovery');
const travel = require('../src/core/travel');
const exped = require('../src/core/expedition');
const ocean = require('../src/core/ocean');
const npcs = require('../src/core/npcs');
const chains = require('../openworld/chains');
const DAY = { now: 500000 };
const CLEAR = 0, MISTY = (()=>{ const wt=require('../src/core/worldtime');
  for (let d=0; d<10; d++){ const t = d*wt.CYCLE_MS; if (wt.weather(t)==='MISTY') return t; } return 0; })();

function sailor(store, par, name='Nova', age=9){
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  world.enterZone(store, e.session_id, 'zon_world_explorer');
  mission.startMission(store, e.session_id, 'msn_explorer_KE');
  mission.answer(store, e.session_id, 'msn_explorer_KE', 'Africa');
  world.enterZone(store, e.session_id, 'zon_adventure_harbor');
  move.walkTo(store, e.session_id, 'spot_pier');
  discovery.attempt(store, e.session_id, 'disc_coral', 'Africa');
  return { ...c, ...e };
}
function putToSea(store, w){
  exped.prepare(store, w.session_id);
  move.walkTo(store, w.session_id, 'spot_docks');
  move.walkTo(store, w.session_id, 'spot_berth');
  exped.boardShip(store, w.session_id);
  travel.depart(store, w.session_id);
  travel.setBearing(store, w.session_id, 'EAST');
}

test('A VOYAGE MUST BE EXPERIENCED: landfall by sea requires the legs actually sailed', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = sailor(store, par);
  assert.throws(() => ocean.sail(store, w.session_id), /NOT_AT_SEA/);
  putToSea(store, w);
  assert.throws(() => ocean.sail(store, w.session_id), /NO_ROUTE_CHOSEN/);
  assert.throws(() => ocean.makeLandfall(store, w.session_id), /NO_ROUTE_CHOSEN/);
  ocean.setRoute(store, w.session_id, 'sea_direct', CLEAR);
  // asking for the shore before sailing it is refused, and says how far is left
  const early = (()=>{ try { ocean.makeLandfall(store, w.session_id); } catch(e){ return e.message; } })();
  assert.match(early, /VOYAGE_NOT_SAILED: 3 of 3 legs still ahead/);
  // sail it, leg by leg, and the sea is a place on the way
  const seen = [];
  for (let i=0;i<3;i++){ const leg = ocean.sail(store, w.session_id); seen.push(leg.sees); }
  assert.equal(ocean.log(store, w.session_id).sailed, 3);
  assert.equal(ocean.log(store, w.session_id).can_make_landfall, true);
  assert.match(seen[0], /harbour shrinks behind you/);
  assert.match(seen[1], /No land in any direction/);
  assert.equal(ocean.sail(store, w.session_id).done, true, 'and then the island is simply there');
  const land = ocean.makeLandfall(store, w.session_id);
  assert.equal(land.fabricated, false);
  assert.equal(land.sailed, 3);
  assert.match(land.line, /because you sailed here/);
  // arrival authority still lives where it always did
  assert.equal(travel.destinationStatus(store, w.player_id, 'zon_isle_whispers'), 'VISITED');
  store.close();
});

test('WEATHER CHANGES WHAT IS ADVISABLE, NEVER WHETHER A CHILD CAN ARRIVE', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = sailor(store, par);
  putToSea(store, w);
  const misty = ocean.routes(store, w.session_id, MISTY);
  const direct = misty.find(r=>r.route_id==='sea_direct');
  const north = misty.find(r=>r.route_id==='sea_north');
  assert.equal(direct.open, true, 'the direct crossing is open in every condition — a blocked child is a punished child');
  if (!north.open){
    assert.equal(north.closed_by, 'MISTY');
    assert.match(north.note, /not today/);
    assert.throws(() => ocean.setRoute(store, w.session_id, 'sea_north', MISTY), /ROUTE_CLOSED_BY_WEATHER/);
  }
  // and the child can still complete the voyage, today, by the open route
  ocean.setRoute(store, w.session_id, 'sea_direct', MISTY);
  for (let i=0;i<3;i++) ocean.sail(store, w.session_id);
  assert.equal(ocean.makeLandfall(store, w.session_id).sailed, 3);
  store.close();
});

test('ROUTE CHOICE MATTERS: the long reach passes the reef, and what washes up there is labelled as ours', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = sailor(store, par);
  putToSea(store, w);
  ocean.setRoute(store, w.session_id, 'sea_north', CLEAR);
  let found = null;
  for (let i=0;i<4;i++){ const leg = ocean.sail(store, w.session_id); if (leg.found) found = leg.found; }
  assert.ok(found, 'the longer way shows you something the short way does not');
  assert.equal(found.provenance, 'LION_LAND_STORY', 'and it says plainly that it is ours');
  assert.equal(found.stars, null, 'a thing seen at sea is not a payout');
  assert.equal(ocean.log(store, w.session_id).of, 4, 'the long route really is longer');
  assert.deepEqual(ocean.log(store, w.session_id).found, ['dsc_reef_flotsam']);
  store.close();
});

test('NPC MEMORY IS NOT A CHILD PROFILE: bounded to authorized world facts, with nothing else writable', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = sailor(store, par);
  world.enterZone(store, w.session_id, 'zon_captain_square', DAY);
  npcs.talk(store, w.session_id, 'npc_lamplighter', DAY.now);
  const mem = store.state.npcs[`${w.player_id}:npcs`];
  // only met + remembers, and remembers only ever holds authorized world facts
  for (const rec of Object.values(mem)) assert.deepEqual(Object.keys(rec).sort(), ['met','remembers']);
  for (const rec of Object.values(mem))
    for (const f of rec.remembers) assert.ok(npcs.MEMORY_BOUND().includes(f));
  // the guard refuses anything that would turn a memory into a dossier
  assert.throws(() => npcs.assertNotADossier({ npc_baker:{ met:true, remembers:[], visits:14 } }),
    /NPC_MEMORY_IS_NOT_A_PROFILE/);
  assert.throws(() => npcs.assertNotADossier({ npc_baker:{ met:true, remembers:[], last_seen:'2026-09-15' } }),
    /NPC_MEMORY_IS_NOT_A_PROFILE/);
  assert.throws(() => npcs.assertNotADossier({ npc_baker:{ met:true, remembers:['seems_lonely'] } }),
    /NPC_MEMORY_IS_NOT_A_PROFILE/);
  // and memory cannot accumulate past the closed set however often a child returns
  for (let i=0;i<20;i++) npcs.talk(store, w.session_id, 'npc_lamplighter', DAY.now);
  const after = store.state.npcs[`${w.player_id}:npcs`].npc_lamplighter;
  assert.ok(after.remembers.length <= npcs.MEMORY_BOUND().length, 'twenty visits add no new kind of memory');
  assert.deepEqual(Object.keys(after).sort(), ['met','remembers']);
  store.close();
});

test('COMPOSITION COUNT IS NOT SYSTEMIC DEPTH: depth counts only satisfied links across distinct engines', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = sailor(store, par);
  // before the voyage, almost nothing is satisfied — no depth is claimed
  const before = chains.measure(store, w.session_id, 'chn_voyage');
  assert.equal(before.modules_called, null, 'calling a module is deliberately not measured');
  assert.ok(before.systemic_depth <= 2, 'an unsailed chain has little real depth: '+before.systemic_depth);
  // now actually do the thing, through every owning engine
  putToSea(store, w);
  ocean.setRoute(store, w.session_id, 'sea_direct', CLEAR);
  for (let i=0;i<3;i++) ocean.sail(store, w.session_id);
  ocean.makeLandfall(store, w.session_id);
  const after = chains.measure(store, w.session_id, 'chn_voyage');
  assert.ok(after.systemic_depth >= 4, 'a real voyage composes several engines: '+after.systemic_depth);
  assert.ok(after.systemic_depth > before.systemic_depth, 'and doing it is what raised the number');
  // every counted link names a canonical fact and an owning engine
  for (const r of after.results) assert.ok(r.engine && r.fact && chains.KINDS.includes(r.kind));
  // an unsatisfied link never counts, and the same engine twice never counts twice
  // Depth can never exceed the links that were actually satisfied, and an
  // engine repeated BACK TO BACK never counts twice. (An engine may legitimately
  // count again later — travel holds a passenger early and writes VISITED at the
  // end, which are two different consequences, not one call counted twice.)
  assert.ok(after.systemic_depth <= after.links_satisfied,
    'an unmet link is never depth');
  let prev = null, backToBack = 0;
  for (const r of after.results.filter(x=>x.satisfied)){ if (r.engine === prev) backToBack++; prev = r.engine; }
  assert.equal(after.systemic_depth, after.links_satisfied - backToBack,
    'consecutive links from the same engine collapse: that is composition, not depth');
  assert.throws(() => chains.measure(store, w.session_id, 'chn_invented'), /UNKNOWN_CHAIN/);
  store.close();
});
