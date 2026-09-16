// LL-SUPERBUILD §005–§008 — THE VOYAGE TO THE ISLAND OF WHISPERS.
// The fourteenth zone is reached by completing a genuine voyage, which is what
// its canon access.requires:["expedition_arrival"] always meant.
//
// Driven the CLIENT'S way: boardShip+depart -> setBearing -> arriveIsland.
// The parallel ocean.js route machinery is deliberately NOT used here.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');
const travel = require('../src/core/travel');

function explorerAtTheHarbour(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  // the prerequisite is real: explore a country first
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_world_explorer');
  c.ui.startCountry('KE'); if (c.ui.answerContinent) c.ui.answerContinent('Africa');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_adventure_harbor');
  return c;
}
const zone = c => c.app.store.state.sessions[c.app.session_id].zone_id;

test('THE VOYAGE CANNOT BE SKIPPED — every prerequisite is real', () => {
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_adventure_harbor');
  // without an explorer mission, Coral will not surface
  c.ui.walk('spot_pier'); c.ui.openEncounter('disc_coral');
  assert.notEqual(c.app.discPanel, 'encounter', 'Coral surfaced without an explorer mission');
  // and the expedition is not offered
  assert.equal(c.L.expedition.state(c.app.store, c.app.session_id).status, 'INELIGIBLE');
  // the island cannot be reached by tapping the map
  const map = c.L.world.worldMap(c.app.store, c.app.session_id);
  const list = Array.isArray(map) ? map : (map.places || map.zones || []);
  const pl = list.find(p => p.zone_id === 'zon_isle_whispers');
  c.ui.mapGo(pl.zone_id, pl.status, pl.name);
  assert.notEqual(zone(c), 'zon_isle_whispers', 'the island was reached without a voyage');
});

test('CORAL SURFACES FOR AN EXPLORER, AND THE EXPEDITION OPENS', () => {
  const c = explorerAtTheHarbour();
  c.ui.walk('spot_pier');
  c.ui.openEncounter('disc_coral');
  assert.equal(c.app.discPanel, 'encounter', 'Coral did not surface for a true explorer');
  c.ui.tryDiscovery('Africa');
  assert.match(c.toasts[c.toasts.length-1], /CORAL/i, 'the child was not told who they met');
  assert.equal(c.L.collection.discovered(c.app.store, c.app.player_id, 'col_coral'), true);
  assert.equal(c.L.expedition.state(c.app.store, c.app.session_id).status, 'AVAILABLE');
});

test('A WRONG BEARING DRIFTS GENTLY — it never punishes', () => {
  const c = explorerAtTheHarbour();
  c.ui.walk('spot_pier'); c.ui.openEncounter('disc_coral'); c.ui.tryDiscovery('Africa');
  c.ui.expBoard();
  c.ui.walk('spot_berth'); c.ui.expBoardShip();
  const t = travel.travelState(c.app.store, c.app.session_id);
  assert.equal(t.state, 'IN_TRANSIT', 'the ship never departed');
  const route = travel.ROUTES[t.route_id];
  const wrong = route.bearings.find(b => b !== route.bearing);
  c.ui.expBearing(wrong);
  const said = c.app.expNote || c.toasts[c.toasts.length-1];
  assert.ok(!/wrong|fail|no!|incorrect/i.test(said), 'a wrong bearing scolded the child: '+said);
  // and it costs nothing: the voyage continues
  assert.equal(travel.travelState(c.app.store, c.app.session_id).state, 'IN_TRANSIT');
  assert.notEqual(zone(c), 'zon_isle_whispers');
});

test('THE RIGHT BEARING LANDS THE CHILD ON THE ISLAND', () => {
  const c = explorerAtTheHarbour();
  c.ui.walk('spot_pier'); c.ui.openEncounter('disc_coral'); c.ui.tryDiscovery('Africa');
  c.ui.expBoard(); c.ui.walk('spot_berth'); c.ui.expBoardShip();
  const t = travel.travelState(c.app.store, c.app.session_id);
  c.ui.expBearing(travel.ROUTES[t.route_id].bearing);
  c.ui.expArrive();
  assert.equal(zone(c), 'zon_isle_whispers', 'the child never arrived');
  assert.equal(c.app.screen, 'island', 'the island was not shown');
  assert.equal(c.L.movement.position(c.app.store, c.app.session_id), 'spot_shore');
});

test('THE ISLAND HAS SOMETHING TO DO, AND LEAVING EARLY IS EXPLAINED', () => {
  const c = explorerAtTheHarbour();
  c.ui.walk('spot_pier'); c.ui.openEncounter('disc_coral'); c.ui.tryDiscovery('Africa');
  c.ui.expBoard(); c.ui.walk('spot_berth'); c.ui.expBoardShip();
  const t0 = travel.travelState(c.app.store, c.app.session_id);
  c.ui.expBearing(travel.ROUTES[t0.route_id].bearing); c.ui.expArrive();
  const ex = require('../src/core/expedition');
  assert.equal(ex.state(c.app.store, c.app.session_id).status, 'EXPLORING');
  // leaving before finishing explains itself instead of shrugging
  c.ui.expReturn();
  assert.match(c.toasts[c.toasts.length-1], /stones still have something to say/i,
    'a child was fobbed off instead of told why');
  assert.equal(zone(c), 'zon_isle_whispers', 'the child left without finishing');
  // the stones are a real puzzle: a wrong answer is safe and changes nothing
  c.ui.walk('spot_stones');
  const wrong = ex.listenToStones(c.app.store, c.app.session_id, 'WEST');
  assert.equal(wrong.correct, false);
  assert.ok(!/wrong|no!|incorrect/i.test(wrong.feedback), 'the stones scolded: '+wrong.feedback);
  assert.equal(ex.state(c.app.store, c.app.session_id).status, 'EXPLORING', 'a wrong answer changed state');
  // the right one whispers, and it ties back to the Starlight
  const right = ex.listenToStones(c.app.store, c.app.session_id, ex.EXPEDITIONS.exp_isle_whispers.answer);
  assert.equal(right.correct, true);
  assert.match(right.whisper, /starlight/i, 'the island does not connect to the wider story');
  assert.equal(ex.state(c.app.store, c.app.session_id).status, 'OBJECTIVE_DISCOVERED');
  // and the voyage home has a voice
  c.ui.expReturn();
  assert.match(c.toasts[c.toasts.length-1], /carries you home/i, 'the voyage home was silent');
  assert.equal(zone(c), 'zon_adventure_harbor', 'the child never got home');
});

test('OBJECT ECOLOGY — the island gives a real possession, carried home', () => {
  // §021/§022: the deepest chain in the world. Explore a country, meet Coral,
  // sail, find the tidepool, earn the shell, bring it home. Nothing authored —
  // this chain already existed and is proven here so it cannot quietly break.
  const inv = require('../src/core/inventory');
  const ex = require('../src/core/expedition');
  const c = explorerAtTheHarbour();
  assert.deepEqual(inv.owned(c.app.store, c.app.player_id), [], 'the child starts with nothing');
  c.ui.walk('spot_pier'); c.ui.openEncounter('disc_coral'); c.ui.tryDiscovery('Africa');
  c.ui.expBoard(); c.ui.walk('spot_berth'); c.ui.expBoardShip();
  const t0 = travel.travelState(c.app.store, c.app.session_id);
  c.ui.expBearing(travel.ROUTES[t0.route_id].bearing); c.ui.expArrive();
  // the tidepool is OPTIONAL depth, and it gives something real
  c.ui.walk('spot_tidepool'); c.ui.expTidepool();
  assert.match(c.toasts[c.toasts.length-1], /spiral shell/i, 'the tidepool gave nothing');
  const badges = () => c.app.store.state.progress[c.app.player_id]?.badges ?? [];
  assert.ok(badges().includes('shell_of_one_note'), 'the find was not recorded');
  assert.deepEqual(inv.owned(c.app.store, c.app.player_id).map(i=>i.item_id), ['itm_shell_of_one_note'],
    'the shell did not become a possession');
  // finish and sail home — the possession comes with you
  c.ui.walk('spot_stones');
  ex.listenToStones(c.app.store, c.app.session_id, ex.EXPEDITIONS.exp_isle_whispers.answer);
  c.ui.expReturn();
  assert.equal(zone(c), 'zon_adventure_harbor');
  assert.ok(badges().includes('island_listener'), 'finishing the island earned nothing');
  c.ui.myThings();
  assert.match(c.toasts[c.toasts.length-1], /Shell of One Note/i,
    'the child cannot see what they brought home');
});

test('THE PARALLEL OCEAN MODULE IS BUILT, TESTED AND DELIBERATELY UNUSED', () => {
  // src/core/ocean.js carries named routes, legs, waypoint prose and weather.
  // The shipped client does not use it. Wiring it behind the expedition would
  // create TWO AUTHORITIES for one voyage, which is a governance decision.
  const fs = require('node:fs');
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  assert.ok(!/L\.ocean\./.test(app), 'the client now calls ocean.js — two voyage authorities');
  const ocean = require('../src/core/ocean');
  assert.ok(Object.keys(ocean.SEA_ROUTES).length >= 2, 'the unused machinery is real');
  assert.equal(typeof ocean.makeLandfall, 'function');
});

test('ISOLATION — a sibling is not at sea, and not on the island', () => {
  const c = explorerAtTheHarbour();
  c.ui.walk('spot_pier'); c.ui.openEncounter('disc_coral'); c.ui.tryDiscovery('Africa');
  c.ui.expBoard(); c.ui.walk('spot_berth'); c.ui.expBoardShip();
  const t = travel.travelState(c.app.store, c.app.session_id);
  c.ui.expBearing(travel.ROUTES[t.route_id].bearing); c.ui.expArrive();
  assert.equal(zone(c), 'zon_isle_whispers');
  c.ui.switchExplorer();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Miro';
  c.ui.setAge(6); c.ui.thisIsMyLion(); c.ui.skipArrival();
  assert.notEqual(zone(c), 'zon_isle_whispers', 'a sibling began on the island');
  assert.equal(travel.travelState(c.app.store, c.app.session_id), null, 'a sibling inherited a voyage');
  assert.equal(c.L.expedition.state(c.app.store, c.app.session_id).status, 'INELIGIBLE');
});

test('NEGATIVE CONTROL: the detector observes the voyage being broken', () => {
  const c = explorerAtTheHarbour();
  c.ui.walk('spot_pier'); c.ui.openEncounter('disc_coral'); c.ui.tryDiscovery('Africa');
  c.ui.expBoard(); c.ui.walk('spot_berth'); c.ui.expBoardShip();
  const real = c.L.expedition.arriveIsland;
  try {
    c.L.expedition.arriveIsland = () => { throw new Error('ARRIVAL_WITHOUT_TRANSIT'); };
    c.ui.expArrive();
    assert.notEqual(zone(c), 'zon_isle_whispers', 'a broken arrival still moved the child');
  } finally { c.L.expedition.arriveIsland = real; }
  const t = travel.travelState(c.app.store, c.app.session_id);
  c.ui.expBearing(travel.ROUTES[t.route_id].bearing);
  c.ui.expArrive();
  assert.equal(zone(c), 'zon_isle_whispers', 'the fixture was not restored');
});
