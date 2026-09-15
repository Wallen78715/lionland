// THE HEALTH GARDEN — golden growing journey: slow persistence, care-driven
// growth, once-per-session law, no clock gates, no guilt, honest restarts.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const { FsDriver } = require('../src/core/driver-fs');
const identity = require('../src/core/identity');
const parentA = require('../src/core/parentAuthority');
const session = require('../src/core/session');
const world = require('../src/core/worldgraph');
const move = require('../src/core/movement');
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const garden = require('../src/core/garden');

function enterGarden(store, par, subject_id, now = 500000){
  const e = entry.enterLionLand(store, par, subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', { now });
  world.enterZone(store, e.session_id, 'zon_health_garden');
  move.walkTo(store, e.session_id, 'spot_plots');
  return e.session_id;
}

test('GOLDEN GROWING JOURNEY: plant → water once per session → return, return, return → bloom → harvest picnic → replant', () => {
  const dir = fs.mkdtempSync('/tmp/ll-garden-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);

  // session 1: plant + first water
  let S = enterGarden(store, par, c.subject_id);
  assert.equal(garden.plots(store, c.player_id).every(p=>p.empty), true);
  assert.throws(() => garden.water(store, S, 'plot_1'), /NOTHING_PLANTED_HERE/);
  garden.plant(store, S, 'plot_1', 'seed_sunfruit');
  assert.throws(() => garden.plant(store, S, 'plot_1', 'seed_moonmelon'), /PLOT_ALREADY_PLANTED/);
  const w1 = garden.water(store, S, 'plot_1');
  assert.equal(w1.grown, true); assert.equal(w1.stage, 'SPROUT');
  assert.match(w1.fact_provenance, /not medical/);
  // watering again the SAME session grows nothing — no spam-growth, no guilt
  const w1b = garden.water(store, S, 'plot_1');
  assert.equal(w1b.grown, false);
  assert.match(w1b.line, /come back/);
  session.parentTerminate(store, par, S);

  // RESTART mid-growth: the sprout is still exactly a sprout
  store.close();
  store = new Store(new FsDriver(dir));
  assert.equal(garden.plots(store, c.player_id)[0].stage_name, 'SPROUT');

  // session 2: water → BUD; session 3: water → BLOOM
  S = enterGarden(store, par, c.subject_id);
  assert.equal(garden.water(store, S, 'plot_1').stage, 'BUD');
  assert.throws(() => garden.harvest(store, S, 'plot_1'), /NOT_IN_BLOOM_YET/);
  session.parentTerminate(store, par, S);
  S = enterGarden(store, par, c.subject_id);
  assert.equal(garden.water(store, S, 'plot_1').stage, 'BLOOM');

  // harvest: picnic, one-time badge, plot returns to earth, replantable
  const h = garden.harvest(store, S, 'plot_1');
  assert.equal(h.picnic, true);
  assert.ok(store.state.progress[c.player_id].badges.includes('garden_grower'));
  const stars = store.state.progress[c.player_id].stars;
  assert.equal(garden.plots(store, c.player_id)[0].empty, true);
  garden.plant(store, S, 'plot_1', 'seed_rainberry');
  // second harvest cycle grants no second badge/stars (idempotent grant key)
  for (let i=0;i<3;i++){ session.parentTerminate(store, par, S); S = enterGarden(store, par, c.subject_id); garden.water(store, S, 'plot_1'); }
  garden.harvest(store, S, 'plot_1');
  assert.equal(store.state.progress[c.player_id].stars, stars, 'growing stays about growing');
  store.close();
});

test('garden authority: proximity, wrong zone, play OFF, dead session — and growth never comes from the clock', () => {
  const dir = fs.mkdtempSync('/tmp/ll-garden2-');
  const store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Miro', age:6 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'sand', mane:'classic', outfit:'artist', accessory:'none', expression:'happy' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', { now: 1300000 }); // NIGHT — the garden works at any hour
  assert.throws(() => garden.plant(store, e.session_id, 'plot_1', 'seed_sunfruit'), /WRONG_ZONE_FOR_GARDEN/);
  world.enterZone(store, e.session_id, 'zon_health_garden');
  assert.throws(() => garden.plant(store, e.session_id, 'plot_1', 'seed_sunfruit'), /TOO_FAR_AWAY/);
  move.walkTo(store, e.session_id, 'spot_plots');
  garden.plant(store, e.session_id, 'plot_1', 'seed_moonmelon');
  assert.equal(garden.water(store, e.session_id, 'plot_1').grown, true, 'grows at NIGHT: no clock gate');
  parentA.setPolicy(store, par, c.subject_id, { play:false });
  assert.throws(() => garden.water(store, e.session_id, 'plot_1'), /PLAY_NOT_PERMITTED/);
  parentA.setPolicy(store, par, c.subject_id, { play:true });
  session.parentTerminate(store, par, e.session_id);
  assert.throws(() => garden.water(store, e.session_id, 'plot_1'), /SESSION_NOT_ACTIVE/);
  // the plant is still there, unwithered, patient
  assert.equal(garden.plots(store, c.player_id)[0].stage_name, 'SPROUT');
  // a SECOND child's garden is their own earth: Miro's sprout never appears in it
  const d = identity.createChildSubject(store, { displayName:'Zara', age:9 });
  parentA.linkParent(store, par, d.subject_id);
  avatar.saveAvatarAuthorized(store, d.subject_id, d.player_id, { fur:'night', mane:'wild', outfit:'athlete', accessory:'none', expression:'curious' }, null);
  assert.equal(garden.plots(store, d.player_id).every(p=>p.empty), true, 'plots are player-scoped');
  store.close();
});

test('STATIC LAW: the garden engine never touches the clock — growth is care, not time', () => {
  const src = fs.readFileSync(require.resolve('../src/core/garden.js'), 'utf8');
  assert.ok(!src.includes('worldtime'), 'no worldtime import');
  assert.ok(!src.includes('Date.now'), 'no wall clock');
});
