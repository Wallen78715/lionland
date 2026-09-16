// LL-WORLD-FINAL-001 §008/§009 — PLAYABLE INVENTORY LOOP (POSSESSION).
// FIND -> ACQUIRE -> SEE -> CARRY -> PERCEIVE. The engine owns possession; the
// client renders it. Nothing may be minted client-side.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');

function childInWorld(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.useObject('obj_gate_doors','OPEN');
  return c;
}
const visitGarden = c => { c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_health_garden'); c.ui.walk('spot_plots'); };
// The garden is care-driven and ONCE PER SESSION by design: a plant grows across
// return visits. Earning the basket therefore requires the RETURN path, which is
// the honest way a child obtains it.
function growUntilBloom(c){
  visitGarden(c); c.ui.gPlant('plot_1','seed_sunfruit');
  for (let visit = 0; visit < 6; visit++){
    c.ui.endSession();
    const prof = c.L.entry.familyProfiles(c.app.store, c.app.parent_id)[0];
    c.ui.selectProfile(prof.subject_id); c.ui.enterWorld(); c.ui.skipArrival();
    visitGarden(c); c.ui.gWater('plot_1');
    if (c.L.garden.plots(c.app.store, c.app.player_id)[0].stage >= 3) break;
  }
  c.ui.gHarvest('plot_1');
}
const last = c => c.toasts[c.toasts.length-1];

test('EMPTY IS SAID KINDLY, AND NOTHING IS OWNED BY DEFAULT', () => {
  const c = childInWorld();
  c.ui.myThings();
  assert.match(last(c), /paws are empty/i);
  assert.match(last(c), /come from what you do/i, 'the child is not told how things are earned');
  assert.deepEqual(c.L.inventory.owned(c.app.store, c.app.player_id), []);
});

test('ACQUIRE — an item is EARNED by a deed, across return visits', () => {
  const c = childInWorld();
  growUntilBloom(c);
  assert.ok((c.app.store.state.progress[c.app.player_id]?.badges ?? []).includes('garden_grower'),
    'the badge was not earned');
  const own = c.L.inventory.owned(c.app.store, c.app.player_id);
  assert.equal(own.length, 1);
  assert.equal(own[0].item_id, 'itm_garden_basket');
  c.ui.myThings();
  assert.match(last(c), /Garden Basket/);
});

test('CARRY — and the world says what it is like', () => {
  const c = childInWorld();
  growUntilBloom(c);
  c.ui.myThings();
  c.ui.holdThing('itm_garden_basket');
  assert.match(last(c), /smells faintly of sunfruit/i, 'the item has no voice');
  c.ui.myThings();
  assert.match(last(c), /carrying the Garden Basket/i, 'carrying is not visible');
  c.ui.dropThing();
  c.ui.myThings();
  assert.ok(!/carrying/i.test(last(c)), 'the child still appears to carry it');
});

test('POSSESSION IS THE ENGINE\u2019S — the client cannot mint or borrow', () => {
  const c = childInWorld();
  // not earned yet
  c.ui.holdThing('itm_garden_basket');
  assert.match(last(c), /not yours to carry yet/i);
  assert.equal(c.L.inventory.held(c.app.store, c.app.session_id), null);
  // a non-holdable keepsake stays home
  growUntilBloom(c);
  c.app.store.state.progress[c.app.player_id].badges.push('made_music_together');
  c.ui.holdThing('itm_band_ribbon');
  assert.match(last(c), /stays safe at home/i);
  // and the client contains no local item creation
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  const seg = app.slice(app.indexOf('  myThings(){'), app.indexOf('  showTravel(){'));
  assert.ok(!/app\.things\s*=\s*\[\s*\{/.test(seg), 'the client mints an item locally');
  assert.match(seg, /L\.inventory\.owned/, 'possession must come from the engine');
});

test('NO COMMERCE — and it says so', () => {
  const c = childInWorld();
  assert.equal(c.L.inventory.COMMERCE.status, 'OFF');
  assert.match(c.L.inventory.COMMERCE.note, /no store, no currency/i);
  assert.match(c.L.inventory.COMMERCE.note, /REAL_MONEY=OFF/);
  const app = fs.readFileSync('dist/first-playable-app.js','utf8')
    .replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n');
  for (const rx of [/\bbuy\b/i, /\bshop\b/i, /\bcoins?\b/i, /\bgems?\b/i, /\bpurchase\b/i])
    assert.ok(!rx.test(app), 'commerce language in a child client: '+rx);
});

test('ISOLATION — a sibling inherits nothing', () => {
  const c = childInWorld();
  growUntilBloom(c);
  const nova = c.app.player_id;
  assert.equal(c.L.inventory.owned(c.app.store, nova).length, 1);
  c.ui.switchExplorer();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Miro';
  c.ui.setAge(6); c.ui.thisIsMyLion(); c.ui.skipArrival();
  assert.notEqual(c.app.player_id, nova);
  assert.deepEqual(c.L.inventory.owned(c.app.store, c.app.player_id), [],
    'a sibling inherited another child\u2019s possessions');
  c.ui.holdThing('itm_garden_basket');
  assert.match(last(c), /not yours to carry yet/i, 'a sibling could carry another child\u2019s item');
});

test('NEGATIVE CONTROL: the detector observes possession disappearing', () => {
  const c = childInWorld();
  growUntilBloom(c);
  const real = c.L.inventory.owned;
  try {
    c.L.inventory.owned = () => [];
    c.ui.myThings();
    assert.match(last(c), /paws are empty/i, 'lost possession did not surface');
  } finally { c.L.inventory.owned = real; }
  c.ui.myThings();
  assert.match(last(c), /Garden Basket/, 'the fixture was not restored');
});
