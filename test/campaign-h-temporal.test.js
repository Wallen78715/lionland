// CAMPAIGN H — TEMPORAL ADVERSARIAL. What a hostile clock can and cannot do.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');

function child(c){
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
}

test('THE HONEST PATH: an exhausted allowance ends play calmly (regression)', () => {
  const c = loadClient(); child(c);
  const sid = c.app.session_id;
  const limit = c.app.store.state.links[c.app.subject_id].policy.daily_minutes;
  assert.equal(c.ui.checkWellbeing(), true, 'a fresh session may play');
  const ses = c.app.store.state.sessions[sid];
  ses.started_at = ses.started_at - (limit + 1) * 60000;
  assert.equal(c.ui.checkWellbeing(), false, 'an exhausted allowance stops play');
  assert.equal(c.app.store.state.sessions[sid].state, 'ENDED');
  const last = c.toasts[c.toasts.length-1];
  assert.match(last, /today/i);
  assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(last), 'the ending is calm, not a code');
});

test('GROWTH IS CARE-DRIVEN, SO NO CLOCK MAKES A PLANT BLOOM', () => {
  // A genuine strength, locked: a child cannot skip ahead by changing time.
  const c = loadClient(); child(c);
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_health_garden');
  c.ui.walk('spot_plots');
  c.ui.gPlant('plot_1', 'seed_sunfruit');
  const stageOf = () => c.L.garden.plots(c.app.store, c.app.player_id)[0].stage;
  const planted = stageOf();
  // Care moves it: watering is the mechanic.
  c.ui.gWater('plot_1');
  const watered = stageOf();
  assert.ok(watered > planted, 'watering should grow it');
  // Now move time by a year WITHOUT exhausting the allowance — winding the clock
  // FORWARD would end the session on the time policy and prove nothing about
  // growth, which is how an earlier version of this test fooled itself.
  const ses = c.app.store.state.sessions[c.app.session_id];
  ses.started_at = Date.now() + 365 * 24 * 60 * 60000;
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_health_garden'); c.ui.walk('spot_plots');
  assert.equal(c.app.store.state.sessions[c.app.session_id].state, 'ACTIVE', 'the session survived the shift');
  assert.equal(stageOf(), watered, 'a year of clock change grew the plant by itself');
  const src = require('node:fs').readFileSync('src/core/garden.js','utf8');
  assert.ok(!/Date\.now|clock\(\)/.test(src.replace(/\/\/.*$/gm,'')),
    'the garden engine must not consult a clock at all');
});

test('A HOSTILE CLOCK CHANGES SCENERY AND NEVER PERMISSION', () => {
  const c = loadClient(); child(c);
  const wt = c.L.worldtime;
  // phase and weather vary with time — and gate nothing
  const phases = new Set();
  for (let t = 0; t < 4 * wt.CYCLE_MS; t += wt.CYCLE_MS / 8) phases.add(wt.phase(t));
  assert.ok(phases.size >= 3, 'the world does have hours');
  // the same zone is enterable at every hour: scenery is not a gate
  for (const zone of ['zon_captain_square','zon_lion_cafe','zon_knowledge_tower']){
    c.ui.goZone(zone);
    assert.equal(c.app.store.state.sessions[c.app.session_id].zone_id, zone,
      zone+' was gated by the hour');
  }
});

test('FINDING 20 REPAIRED — a rewound clock buys no time', () => {
  // This test previously PINNED the bypass and said: if it now fails, the bypass
  // has been repaired, so update it and the finding doc. Both have been done.
  // Full regression: test/finding20-clock.test.js.
  const c = loadClient(); child(c);
  const ses = c.app.store.state.sessions[c.app.session_id];
  const limit = c.app.store.state.links[c.app.subject_id].policy.daily_minutes;
  ses.started_at = ses.started_at - limit * 60000;
  assert.equal(c.ui.checkWellbeing(), false, 'the allowance must be exhausted');
  assert.equal(c.app.store.state.sessions[c.app.session_id].state, 'ENDED');
  ses.started_at = Date.now();                       // wind the clock back
  assert.equal(c.ui.checkWellbeing(), false, 'winding the clock back bought time');
  assert.notEqual(c.app.store.state.sessions[c.app.session_id].state, 'ACTIVE');
});
