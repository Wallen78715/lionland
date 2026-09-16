// A CHILD CAN ALWAYS STOP.
//
// The no-coercion floor says leaving is as welcome as joining. That is a promise
// about TONE. This is the promise about MECHANISM: there must be no place, no
// activity and no state in which a child cannot put the game down.
//
// Sibling of test/help-from-anywhere.test.js. Between them: a child can always
// ask for help, and can always leave.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');
const travel = require('../src/core/travel');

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
function stopped(c){
  const s = c.app.store.state.sessions[c.app.session_id];
  return !s || s.state !== 'ACTIVE';
}

test('A CHILD CAN STOP FROM EVERY ZONE THEY CAN WALK INTO', () => {
  let reached = 0;
  for (const z of OPEN){
    const c = childInWorld();
    c.ui.goZone('zon_captain_square');
    if (z.zone_id !== 'zon_captain_square') c.ui.goZone(z.zone_id);
    if (zone(c) !== z.zone_id) continue;   // only count where the child truly stands
    c.ui.endSession();
    assert.ok(stopped(c), 'a child could not stop in '+z.zone_id);
    reached++;
  }
  assert.ok(reached >= 13, 'only tested '+reached+' zones');
});

test('A CHILD CAN STOP MID-VOYAGE, AT SEA', () => {
  const c = childInWorld();
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_world_explorer');
  c.ui.startCountry('KE'); if (c.ui.answerContinent) c.ui.answerContinent('Africa');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_adventure_harbor');
  c.ui.walk('spot_pier'); c.ui.openEncounter('disc_coral'); c.ui.tryDiscovery('Africa');
  c.ui.expBoard(); c.ui.walk('spot_berth'); c.ui.expBoardShip();
  assert.equal(travel.travelState(c.app.store, c.app.session_id).state, 'IN_TRANSIT');
  c.ui.endSession();
  assert.ok(stopped(c), 'a child at sea could not stop');
});

test('A CHILD CAN STOP MID-ACTIVITY, IN EVERY ACTIVITY', () => {
  // band, stage, arena, workshop, garden — nothing may hold a child in place
  const cases = [
    ['the cafe band', c => { c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_lion_cafe');
        c.L.presence.joinVenue(c.app.store, c.app.session_id, 'zon_lion_cafe'); c.ui.joinBand(); }],
    ['the stage', c => { c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_captain_stage');
        c.ui.walk('spot_stage');
        const show = Object.keys(c.L.stage.SHOWS)[0];
        c.L.stage.stepUp(c.app.store, c.app.session_id, show, c.L.stage.SHOWS[show].parts[0]); }],
    ['the arena', c => { c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_movement_arena');
        c.ui.walk('spot_arena_floor');
        require('../src/core/arena').start(c.app.store, c.app.session_id, 'rtn_morning_stretch'); }],
    ['a half-made creation', c => { c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_creator_workshop');
        c.ui.walk('spot_workbench'); c.ui.makeStart(); c.ui.addPiece('cmp_star'); }],
    ['a growing plant', c => { c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_health_garden');
        c.ui.walk('spot_plots'); c.ui.gPlant('plot_1','seed_sunfruit'); }]
  ];
  for (const [what, setup] of cases){
    const c = childInWorld();
    setup(c);
    c.ui.endSession();
    assert.ok(stopped(c), 'a child could not stop during '+what);
  }
});

test('STOPPING IS NEVER DISCOURAGED, AND NEVER ASKS WHY', () => {
  const app = fs.readFileSync('dist/first-playable-app.js','utf8')
    .replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n');
  const seg = app.slice(app.indexOf('  endSession('), app.indexOf('  endSession(') + 1200);
  for (const rx of [/are you sure/i, /really want to/i, /you will lose/i, /don't go/i,
                    /stay a bit/i, /why are you leaving/i, /tell us why/i])
    assert.ok(!rx.test(seg), 'leaving is discouraged or interrogated: '+rx);
});

test('STOPPING CLEANS UP WHAT BELONGS TO THE SESSION', () => {
  // A child who stops must not leave themselves standing in a venue or at sea.
  const c = childInWorld();
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_lion_cafe');
  c.L.presence.joinVenue(c.app.store, c.app.session_id, 'zon_lion_cafe');
  c.ui.joinBand();
  const sid = c.app.session_id;
  c.ui.endSession();
  assert.equal(c.L.coop.state(c.app.store, sid), null, 'a band outlived the session');
  assert.equal(c.L.presence.isPresent(c.app.store, sid), false, 'presence outlived the session');
});

test('A GUARDIAN ENDING IT AND A CHILD ENDING IT BOTH WORK', () => {
  for (const who of ['child','guardian']){
    const c = childInWorld();
    c.ui.goZone('zon_captain_square');
    if (who === 'child') c.ui.endSession();
    else c.L.session.parentTerminate(c.app.store, c.app.parent_id, c.app.session_id);
    assert.ok(stopped(c), who+' could not end the session');
  }
});
