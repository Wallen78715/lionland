// LL-WORLD-002 §013 — PLAYABLE TRANSPORT LOOP.
// DISCOVER TRANSPORT -> SELECT DESTINATION -> VALIDATE EDGE -> DEPART ->
// TRANSITION -> ARRIVE -> CONTINUE. Driven through the shipped client.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');
const movement = require('../src/core/movement');

function childInSquare(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square');
  return c;
}
const zoneOf = c => c.app.store.state.sessions[c.app.session_id].zone_id;
const last = c => c.toasts[c.toasts.length-1];

test('DISCOVER — travel is offered where a child stands, from the real graph', () => {
  const c = childInSquare();
  c.ui.showTravel();
  assert.match(last(c), /you can go \d+ ways/i, 'travel was not offered: '+last(c));
  assert.ok(Array.isArray(c.app.travel) && c.app.travel.length >= 5);
  // every offered leg must exist in the authoritative graph
  const net = c.L.transport.network().edges;
  for (const t of c.app.travel)
    assert.ok(net.some(e => e.from === 'zon_captain_square' && e.to === t.to && e.service === t.service),
      'the client offered a leg the graph does not have: '+t.to);
});

test('A PLACE THAT IS NOT OPEN IS NOT OFFERED, AND IS COUNTED HONESTLY', () => {
  const c = childInSquare();
  c.ui.showTravel();
  assert.ok(!c.app.travel.some(t => t.to === 'zon_science_lab'), 'a COMING_SOON zone was offered');
  assert.match(last(c), /not open yet/i, 'the child is not told something is still to come');
});

test('WALK — a neighbouring place is reached on foot', () => {
  const c = childInSquare();
  c.ui.showTravel();
  const walk = c.app.travel.find(t => t.mode === 'WALK');
  c.ui.travelTo(walk.service, walk.to);
  assert.equal(zoneOf(c), walk.to, 'the child did not arrive');
  assert.match(last(c), /You walk it/i);
  assert.match(last(c), /You arrive at/i, 'arrival is not announced');
});

test('TRAM — the halls are reached by boarding at the stop', () => {
  const c = childInSquare();
  const stop = c.L.transport.SERVICES.svc_tram.stop_spot;
  // boarding from the wrong place is refused kindly
  c.ui.showTravel();
  const tram = c.app.travel.find(t => t.mode === 'TRAM');
  assert.ok(tram, 'no tram is offered from the square');
  c.ui.travelTo(tram.service, tram.to);
  assert.equal(zoneOf(c), 'zon_captain_square', 'the child boarded without reaching the stop');
  assert.match(last(c), /closer/i);
  // and works from the stop
  c.ui.walk(stop);
  assert.equal(movement.position(c.app.store, c.app.session_id), stop);
  c.ui.travelTo(tram.service, tram.to);
  assert.equal(zoneOf(c), tram.to, 'the tram did not arrive');
  assert.match(last(c), /tram hums/i);
});

test('AN EDGE THAT DOES NOT EXIST IS REFUSED, NOT INVENTED', () => {
  const c = childInSquare();
  const before = zoneOf(c);
  c.ui.travelTo('svc_paths','zon_mission_hq');   // no walking leg exists
  assert.equal(zoneOf(c), before, 'the client invented a leg');
  assert.match(last(c), /cannot get there from here/i);
  assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(last(c)));
});

test('TRANSPORT DOES NOT BYPASS ZONE AUTHORITY', () => {
  // arriving by tram must go through the destination's own admission, exactly
  // as if the child had walked.
  const src = fs.readFileSync('src/core/transport.js','utf8');
  assert.match(src, /world\.enterZone\(store, session_id, to_zone/,
    'transport must defer to the destination\u2019s authority');
  const c = childInSquare();
  const stop = c.L.transport.SERVICES.svc_tram.stop_spot;
  c.ui.walk(stop);
  // the Island of Whispers is journey-gated: no tram may deliver a child there
  const legs = c.L.transport.SERVICES.svc_tram.legs;
  assert.ok(!legs.some(([,b]) => b === 'zon_isle_whispers'),
    'a tram leg would bypass the expedition requirement');
  const r = c.L.transport.ride(c.app.store, c.app.session_id, 'svc_tram', 'zon_history_hall');
  assert.equal(r.bypassed_authority, false);
});

test('NEGATIVE CONTROL: the detector observes travel disappearing', () => {
  const c = childInSquare();
  const real = c.L.transport.departures;
  try {
    c.L.transport.departures = () => [];
    c.ui.showTravel();
    assert.match(last(c), /Nowhere to travel/i, 'an empty timetable did not surface');
  } finally { c.L.transport.departures = real; }
  c.ui.showTravel();
  assert.match(last(c), /you can go \d+ ways/i, 'the fixture was not restored');
});
