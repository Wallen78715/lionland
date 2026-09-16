// LL-WORLD-001 §6 — PLAYABLE QUEST LOOP.
// The quest engine PROJECTS The Secret of the Starlight; authority stays in the
// adventure engine. Nothing is started from the quest view, and no canon is
// invented. Every assertion drives the shipped client.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');

function childOnTheMountain(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_math_mountain');
  return c;
}
const journey = c => { c.ui.myJourney(); return c.toasts[c.toasts.length-1]; };

test('DISCOVER — a child can see the journey they are on, from where they stand', () => {
  const c = childOnTheMountain();
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  const bar = app.slice(app.indexOf('function contextBar()'), app.indexOf('/* ---------- views'));
  assert.match(bar, /ui\.myJourney/, 'the journey is not offered where a child stands');
  const said = journey(c);
  assert.match(said, /The Secret of the Starlight/);
  assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(said), 'an engine code reached a child: '+said);
});

test('UNDERSTAND — a locked journey says something is needed, not "INELIGIBLE"', () => {
  const c = childOnTheMountain();
  const said = journey(c);
  assert.match(said, /not yet.*something must happen first/i);
  assert.ok(!/INELIGIBLE/.test(said));
});

test('ACT + STATE CHANGE — the designed chain opens the journey', () => {
  const c = childOnTheMountain();
  assert.match(journey(c), /not yet/i);
  // mend the Star Bridge — the mission that makes Lumen appear
  c.ui.walk('spot_bridge'); c.ui.placeStars(3);
  assert.equal(c.L.objects.objectState(c.app.store, c.app.player_id, 'obj_star_bridge'), 'REPAIRED');
  // Lumen is now at the summit, and hums 2... 4... 6...
  c.ui.walk('spot_summit');
  c.ui.openEncounter('disc_lumen');
  assert.equal(c.app.discPanel, 'encounter', 'the encounter never opened');
  c.ui.tryDiscovery(8);
  assert.equal(c.L.collection.discovered(c.app.store, c.app.player_id, 'col_lumen'), true,
    'Lumen was not actually discovered');
  assert.match(journey(c), /ready to begin/i, 'the journey did not open');
});

test('PERCEIVE CONSEQUENCE — once begun, the child is told where they are', () => {
  const c = childOnTheMountain();
  c.ui.walk('spot_bridge'); c.ui.placeStars(3);
  c.ui.walk('spot_summit'); c.ui.openEncounter('disc_lumen'); c.ui.tryDiscovery(8);
  c.ui.advDiscover();
  const said = journey(c);
  assert.match(said, /you are at/i, 'the child is not told their stage: '+said);
  assert.match(said, /flicker/i, 'the stage is not named');
  // and canon agrees
  const st = c.L.quest.state(c.app.store, c.app.session_id, 'qst_starlight');
  assert.equal(st.status, 'STARTED');
  assert.equal(st.stage, 'stg_flicker');
  assert.equal(st.projected_from, 'adventure', 'authority must remain with the delegate');
});

test('A FIXTURE QUEST IS NEVER OFFERED TO A CHILD', () => {
  const c = childOnTheMountain();
  const cat = c.L.quest.catalogue(c.app.store, c.app.session_id);
  assert.ok(!cat.some(q => q.quest_id === 'qst_fixture_paths'), 'a test fixture reached the catalogue');
  assert.ok(!/Two Ways Round the Rock/.test(journey(c)), 'a test fixture reached a child');
  const src = fs.readFileSync('src/core/quest.js','utf8');
  assert.match(src, /TEST_FIXTURE_ONLY/, 'the fixture must be marked');
});

test('THE VIEW NEVER STARTS A PROJECTED QUEST — authority stays with the delegate', () => {
  const c = childOnTheMountain();
  c.ui.walk('spot_bridge'); c.ui.placeStars(3);
  c.ui.walk('spot_summit'); c.ui.openEncounter('disc_lumen'); c.ui.tryDiscovery(8);
  // the engine refuses a direct start, by design
  assert.throws(() => c.L.quest.start(c.app.store, c.app.session_id, 'qst_starlight'),
    /PROJECTED_QUEST_STARTS_VIA_DELEGATE/);
  // and the client never tries
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  assert.ok(!/L\.quest\.start/.test(app), 'the client must not start a projected quest');
});

test('NEGATIVE CONTROL: the detector observes the journey view going dark', () => {
  const c = childOnTheMountain();
  const real = c.L.quest.catalogue;
  try {
    c.L.quest.catalogue = () => [];
    assert.match(journey(c), /No journeys yet/i, 'an empty catalogue did not surface');
  } finally { c.L.quest.catalogue = real; }
  assert.match(journey(c), /The Secret of the Starlight/, 'the fixture was not restored');
});
