// A SHARED DEVICE MUST SWITCH EVERYTHING, NOT JUST THE NAME.
//
// Lion Land has no accounts and no authentication, by design and by disclosure.
// The profile picker is "which lion are you?" on a family device — a sibling can
// choose another sibling's lion, exactly as on any shared console. That is not a
// defect; it is the stated model.
//
// What MUST hold is that choosing a profile switches the whole child: their
// guardian's policy, their age band, their world, their memory. FINDING 17 was
// this class at engine level — a previous child's session left addressable.
// Nothing had ever driven it through the picker.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');
const communication = require('../src/core/communication');
const cm = require('../src/core/captain-memory');

function twoSiblings(){
  const c = loadClient();
  // an older child, chatty, who mends the bridge
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(11); c.ui.thisIsMyLion(); c.ui.skipArrival();
  const nova = { subject: c.app.subject_id, player: c.app.player_id };
  c.ui.showTab('parent'); c.ui.setPolicy('communication','STRUCTURED_MESSAGES');
  c.ui.showTab('world');
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_math_mountain');
  // the Star Bridge is banded: an eleven-year-old is asked a multiplication
  // question, not an addition one. Using 3 for an OLDER child fails, correctly.
  const cat = require('../src/core/activities-catalog');
  c.ui.walk('spot_bridge'); c.ui.placeStars(cat.ACTIVITIES ? 12 : 12);
  // a younger sibling, chatting switched off, who has done nothing
  c.ui.switchExplorer();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Miro';
  c.ui.setAge(5); c.ui.thisIsMyLion(); c.ui.skipArrival();
  const miro = { subject: c.app.subject_id, player: c.app.player_id };
  c.ui.showTab('parent'); c.ui.setPolicy('communication','OFF');
  c.ui.showTab('world');
  return { c, nova, miro };
}
function playAs(c, subject){
  c.ui.endSession();
  c.ui.switchExplorer();
  c.ui.selectProfile(subject);
  c.ui.enterWorld();
  c.ui.skipArrival();
}

test('BOTH CHILDREN EXIST ON THE DEVICE, SEPARATELY', () => {
  const { c, nova, miro } = twoSiblings();
  assert.notEqual(nova.subject, miro.subject);
  assert.notEqual(nova.player, miro.player);
  const profiles = c.L.entry.familyProfiles(c.app.store, c.app.parent_id);
  assert.equal(profiles.length, 2, 'the device does not hold both children');
});

test('EACH CHILD KEEPS THEIR OWN GUARDIAN POLICY', () => {
  const { c, nova, miro } = twoSiblings();
  assert.equal(communication.tierOf(c.app.store, nova.subject), 'PRESETS');
  assert.equal(communication.tierOf(c.app.store, miro.subject), 'OFF');
});

test('CHOOSING A PROFILE SWITCHES THE WHOLE CHILD', () => {
  const { c, nova, miro } = twoSiblings();
  playAs(c, nova.subject);
  assert.equal(c.app.subject_id, nova.subject, 'the wrong child is playing');
  assert.equal(c.app.player_id, nova.player, 'the wrong player is active');
  // their policy
  assert.equal(communication.tierOf(c.app.store, c.app.subject_id), 'PRESETS');
  // their age band — Captain speaks to the child in front of him
  assert.match(c.L.captain.interact(c.app.store, c.app.session_id, 'GREETING').text,
    /Big adventures/i, 'Captain greeted an eleven-year-old as a five-year-old');
  // their world
  assert.equal(c.L.objects.objectState(c.app.store, c.app.player_id, 'obj_star_bridge'), 'REPAIRED');
  // their memory
  assert.match(cm.memoryLine(c.app.store, c.app.session_id) || '', /Star Bridge/i);
});

test('AND SWITCHING BACK SWITCHES EVERYTHING BACK', () => {
  const { c, nova, miro } = twoSiblings();
  playAs(c, nova.subject);
  playAs(c, miro.subject);
  assert.equal(c.app.subject_id, miro.subject);
  assert.equal(communication.tierOf(c.app.store, c.app.subject_id), 'OFF',
    'the younger child inherited the older one\u2019s chat setting');
  assert.match(c.L.captain.interact(c.app.store, c.app.session_id, 'GREETING').text,
    /little lion/i, 'Captain greeted a five-year-old as an older child');
  assert.notEqual(c.L.objects.objectState(c.app.store, c.app.player_id, 'obj_star_bridge'), 'REPAIRED',
    'the younger child inherited a bridge they never mended');
  assert.equal(cm.memoryLine(c.app.store, c.app.session_id), null,
    'Captain remembered the younger child for their sibling\u2019s deed');
});

test('THE PREVIOUS CHILD\u2019S SESSION IS NOT LEFT ADDRESSABLE', () => {
  // FINDING 17, at the layer where a child actually switches.
  const { c, nova, miro } = twoSiblings();
  const before = c.app.session_id;
  playAs(c, nova.subject);
  assert.notEqual(c.app.session_id, before, 'the same session survived a child switch');
  const old = c.app.store.state.sessions[before];
  assert.ok(!old || old.state !== 'ACTIVE',
    'the previous child\u2019s session is still ACTIVE after switching');
});

test('THE MODEL IS DISCLOSED, NOT ASSUMED', () => {
  // No accounts and no authentication is a stated property, not a silent one.
  const book = fs.readFileSync('docs/WORLD-BOOK.md','utf8');
  assert.match(book, /No accounts/i, 'the World Book no longer says there are no accounts');
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  // NB: "passwords" appears in the client's own SAFETY ADVICE to children and is
  // exactly right there. Scan for account mechanics, not for the word.
  for (const rx of [/\bsign in\b/i, /\blog in\b/i, /authenticate/i, /your password/i,
                    /enter.{0,10}password/i, /create an account/i])
    assert.ok(!rx.test(app), 'the client implies an account system it does not have: '+rx);
});
