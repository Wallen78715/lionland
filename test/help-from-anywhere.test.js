// A CHILD MUST BE ABLE TO ASK FOR HELP FROM ANYWHERE THEY CAN STAND.
//
// This is the one capability that must never depend on where a child is, what
// they are doing, or what hour it is. The population is derived from canon, and
// each zone is only counted if the child ACTUALLY got there — a zone the test
// failed to enter proves nothing about that zone.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');
const travel = require('../src/core/travel');
const ex = require('../src/core/expedition');

const OPEN = JSON.parse(fs.readFileSync('world/world-graph.json','utf8')).zones
  .filter(z => z.state === 'OPEN');

function childInWorld(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  return c;
}
const zone = c => c.app.store.state.sessions[c.app.session_id].zone_id;
function asksForHelp(c){
  const n = c.toasts.length;
  c.ui.paw();
  return c.toasts.slice(n).join(' | ');
}

test('HELP WORKS FROM EVERY ZONE THE CHILD CAN WALK INTO', () => {
  const c = childInWorld();
  const reached = [], unreached = [];
  for (const z of OPEN){
    c.ui.goZone('zon_captain_square');
    if (z.zone_id !== 'zon_captain_square') c.ui.goZone(z.zone_id);
    // ONLY count a zone the child actually stands in
    if (zone(c) !== z.zone_id){ unreached.push(z.zone_id); continue; }
    const said = asksForHelp(c);
    assert.match(said, /report is saved/i, 'help failed in '+z.zone_id+': '+said);
    reached.push(z.zone_id);
  }
  assert.ok(reached.length >= 13, 'only reached '+reached.length+' zones');
  // the only zone that may go unreached is the journey-gated island
  assert.deepEqual(unreached.filter(z => z !== 'zon_isle_whispers'), [],
    'zones went unvisited for reasons other than the voyage: '+unreached.join(', '));
});

test('HELP WORKS ON THE ISLAND — reached the way canon intends', () => {
  const c = childInWorld();
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_world_explorer');
  c.ui.startCountry('KE'); if (c.ui.answerContinent) c.ui.answerContinent('Africa');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_adventure_harbor');
  c.ui.walk('spot_pier'); c.ui.openEncounter('disc_coral'); c.ui.tryDiscovery('Africa');
  c.ui.expBoard(); c.ui.walk('spot_berth'); c.ui.expBoardShip();
  const t = travel.travelState(c.app.store, c.app.session_id);
  c.ui.expBearing(travel.ROUTES[t.route_id].bearing);
  c.ui.expArrive();
  assert.equal(zone(c), 'zon_isle_whispers', 'the child never reached the island');
  assert.match(asksForHelp(c), /report is saved/i,
    'a child alone on an island could not ask for help');
});

test('HELP WORKS WHILE AT SEA, MID-VOYAGE', () => {
  // The most isolated a child can be: boarded, departed, not yet arrived.
  const c = childInWorld();
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_world_explorer');
  c.ui.startCountry('KE'); if (c.ui.answerContinent) c.ui.answerContinent('Africa');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_adventure_harbor');
  c.ui.walk('spot_pier'); c.ui.openEncounter('disc_coral'); c.ui.tryDiscovery('Africa');
  c.ui.expBoard(); c.ui.walk('spot_berth'); c.ui.expBoardShip();
  assert.equal(travel.travelState(c.app.store, c.app.session_id).state, 'IN_TRANSIT');
  assert.match(asksForHelp(c), /report is saved/i, 'a child at sea could not ask for help');
});

test('HELP WORKS WHATEVER A GUARDIAN HAS SWITCHED OFF', () => {
  // Communication off, social off, events off — help is not a social feature and
  // must never be gated by one.
  for (const [field, value] of [['communication','OFF'], ['social',false],
                                ['events',false], ['friends','NONE']]){
    const c = childInWorld();
    c.ui.goZone('zon_captain_square');
    c.app.store.state.links[c.app.subject_id].policy[field] = value;
    assert.match(asksForHelp(c), /report is saved/i,
      'help was blocked by '+field+'='+String(value));
  }
});

test('HELP WORKS AT EVERY HOUR', () => {
  const wt = require('../src/core/worldtime');
  const c = childInWorld();
  c.ui.goZone('zon_captain_square');
  // the help path must not consult the clock at all
  const src = fs.readFileSync('dist/first-playable-app.js','utf8');
  const paw = src.slice(src.indexOf('  paw(){'), src.indexOf('  setComm('));
  assert.ok(!/Date\.now|worldtime|phase\(/.test(paw),
    'the help path consults the clock — help must not depend on the hour');
  assert.match(asksForHelp(c), /report is saved/i);
});

test('HELP SURVIVES A HOSTILE CLIENT STATE', () => {
  const c = childInWorld();
  c.ui.goZone('zon_captain_square');
  // junk in the client's own view state must not break the help path
  c.app.cafeGuest = '<script>'; c.app.making = null; c.app.travel = 'nonsense';
  assert.match(asksForHelp(c), /report is saved/i, 'help broke on junk client state');
});
