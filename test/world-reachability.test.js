// LL-WORLD-001 §2/§22 — ZONE REACHABILITY AS A GRAPH PROPERTY.
//
// THE INVARIANT
//   Any zone that is authoritatively OPEN and carries no access requirement
//   MUST be reachable by a child from a fresh entry state through shipped UI.
//   A zone with an access requirement must be reachable through that declared
//   requirement, not by accident.
//
// POPULATION INDEPENDENCE
//   The population comes from world/world-graph.json — the canon DATA file.
//   Reachability is measured by DRIVING THE SHIPPED CLIENT. Deleting a route in
//   the client therefore cannot delete the test population, which is what makes
//   this a real detector rather than a tautology.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');

// --- population: canon data, read directly, never through the navigation code
const CANON = JSON.parse(fs.readFileSync('world/world-graph.json','utf8')).zones;
// Requirements are not all alike. `entered_gate` is satisfied the moment a child
// arrives in the world, so those zones must be reachable. `expedition_arrival`
// is a designed journey — the Island of Whispers is reached BY SHIP — and must
// NOT be reachable by tapping a map. Collapsing the two classes was my error on
// the first run and would have hidden exactly the defect this battery exists for.
const reqs = z => (z.access && z.access.requires) || [];
const JOURNEY = ['expedition_arrival'];
const OPEN_UNGATED = CANON.filter(z => z.state === 'OPEN' && !reqs(z).some(r => JOURNEY.includes(r)));
const OPEN_GATED   = CANON.filter(z => z.state === 'OPEN' &&  reqs(z).some(r => JOURNEY.includes(r)));
const NOT_OPEN     = CANON.filter(z => z.state !== 'OPEN');

function childInWorld(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  return c;
}
// measured by ACTING as a child: open the map, tap the place, see where we are
function childCanReach(c, zone_id){
  const map = c.L.world.worldMap(c.app.store, c.app.session_id);
  const list = Array.isArray(map) ? map : (map.places || map.zones || []);
  const pl = list.find(p => p.zone_id === zone_id);
  if (!pl) return { reached:false, why:'not offered on the map' };
  c.ui.mapGo(pl.zone_id, pl.status, pl.name || zone_id);
  const at = c.app.store.state.sessions[c.app.session_id].zone_id;
  return { reached: at === zone_id, why: at === zone_id ? null : (c.toasts[c.toasts.length-1]||'').slice(0,60) };
}

test('THE POPULATION IS INDEPENDENT OF THE NAVIGATION IMPLEMENTATION', () => {
  assert.ok(CANON.length >= 15, 'canon zones read from the data file: '+CANON.length);
  assert.ok(OPEN_UNGATED.length >= 13, 'open zones a child must be able to reach: '+OPEN_UNGATED.length);
  assert.equal(OPEN_GATED.length, 1, 'exactly one journey-gated zone distinguishes the classes');
  assert.equal(OPEN_GATED[0].zone_id, 'zon_isle_whispers');
  // the population must not have come from the client
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  for (const z of OPEN_UNGATED.slice(0,3))
    assert.ok(CANON.some(c => c.zone_id === z.zone_id), 'population is canon-derived');
  assert.ok(!/world-graph\.json/.test(app), 'the client does not read the canon file directly');
});

test('EVERY OPEN, UNGATED ZONE IS REACHABLE BY A CHILD', () => {
  const c = childInWorld();
  const unreachable = [];
  for (const z of OPEN_UNGATED){
    const r = childCanReach(c, z.zone_id);
    if (!r.reached) unreachable.push(z.zone_id + ' — ' + r.why);
  }
  assert.deepEqual(unreachable, [],
    'FINDING 22 CLASS: open zones a child cannot reach:\n  ' + unreachable.join('\n  '));
});

test('A JOURNEY-GATED ZONE IS REFUSED WITHOUT THE JOURNEY, AND SAYS SO KINDLY', () => {
  // The Island of Whispers requires arrival by ship. Refusing a map tap is CORRECT:
  // the zone is not unreachable, it is reachable only the way canon intends.
  const c = childInWorld();
  for (const z of OPEN_GATED){
    const r = childCanReach(c, z.zone_id);
    assert.equal(r.reached, false, z.zone_id+' has an access requirement but was entered without it');
    const said = c.toasts[c.toasts.length-1] || '';
    assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(said), 'a child was shown an engine code: '+said);
    assert.ok(said.length > 8, 'a refusal must explain itself: '+said);
  }
});

test('A ZONE THAT IS NOT OPEN IS NEVER ENTERED', () => {
  const c = childInWorld();
  for (const z of NOT_OPEN){
    const r = childCanReach(c, z.zone_id);
    assert.equal(r.reached, false, z.zone_id+' is '+z.state+' and was entered anyway');
  }
});

test('ADMISSION IS DECIDED BY THE ENGINE, NOT RE-IMPLEMENTED IN THE CLIENT', () => {
  // The root cause of FINDING 22 was the client comparing a UI-supplied status
  // string against its own idea of what OPEN means. It must ask the authority.
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  const mapGo = app.slice(app.indexOf('  mapGo('), app.indexOf('  setSquareView('));
  assert.ok(!/status==='OPEN'/.test(mapGo), 'the client still decides admission from a status string');
  assert.match(mapGo, /L\.world\.enterZone/, 'the client must ask the engine');
  assert.match(mapGo, /ZONE_NOT_OPEN/, 'and must handle the engine\u2019s refusal');
});

test('NEGATIVE CONTROL: the detector observes a route being taken away', () => {
  // If the map stops offering a zone, the detector must fail rather than pass.
  const c = childInWorld();
  const real = c.L.world.worldMap;
  try {
    c.L.world.worldMap = (s, sid) => {
      const m = real(s, sid);
      const list = Array.isArray(m) ? m : (m.places || m.zones || []);
      const pruned = list.filter(p => p.zone_id !== 'zon_knowledge_tower');
      return Array.isArray(m) ? pruned : { ...m, places:pruned, zones:pruned };
    };
    const r = childCanReach(c, 'zon_knowledge_tower');
    assert.equal(r.reached, false, 'the fixture did not actually remove the route');
    assert.match(r.why, /not offered on the map/);
  } finally { c.L.world.worldMap = real; }
  // and with the route restored it is reachable again
  const c2 = childInWorld();
  assert.equal(childCanReach(c2, 'zon_knowledge_tower').reached, true, 'the fixture was not restored');
});
