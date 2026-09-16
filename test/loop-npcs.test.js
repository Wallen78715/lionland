// LL-WORLD-001 §5 — PLAYABLE NPC LOOP.
//
// §4 contract: DISCOVER -> UNDERSTAND -> ENTER -> ACT -> AUTHORITATIVE STATE
// CHANGE -> PERCEIVE CONSEQUENCE -> CONTINUE.
//
// MODULE RESPONDS != PLAYABLE. Every assertion here drives the shipped client.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');


// The kingdom keeps a clock: the lamplighter lights the square AT DUSK and is at
// the gate at night. A battery that hardcodes a neighbour passes in one phase and
// fails in another — which is exactly what happened on the first run of this file.
// Presence is therefore derived from the world, and the one test that needs a
// specific neighbour controls the hour explicitly.
const worldtime = require('../src/core/worldtime');
function atPhase(want){
  for (let t = 0; t < worldtime.CYCLE_MS; t += worldtime.CYCLE_MS / 24)
    if (worldtime.phase(t) === want) return t;
  throw new Error('no time maps to '+want);
}
function whoIsHere(c){ return c.L.npcs.here(c.app.store, c.app.session_id); }

function childInSquare(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square');
  return c;
}

test('DISCOVER — the world shows who is standing here, as part of the place', () => {
  const c = childInSquare();
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  // presence lives in the context bar with the other things a child can do
  const bar = app.slice(app.indexOf('function contextBar()'), app.indexOf('/* ---------- views'));
  assert.match(bar, /L\.npcs\.here/, 'the world does not show who is present');
  assert.match(bar, /ui\.greetNpc/, 'a neighbour is not tappable');
  assert.ok(!/NPC ENGINE|NPC MODULE|Debug/i.test(bar), 'architecture must not be exposed as UX');
  // and somebody really is here
  const folk = c.L.npcs.here(c.app.store, c.app.session_id);
  assert.ok(folk.length >= 1, 'the square is empty');
  for (const f of folk){
    assert.ok(f.name && f.name.length > 2, 'an inhabitant with no name');
    assert.equal(f.is_real_child, false, 'a synthetic neighbour must say so');
  }
});

test('ACT — greeting a neighbour gets a governed answer in their own voice', () => {
  const c = childInSquare();
  const folk = whoIsHere(c);
  assert.ok(folk.length >= 1, 'nobody is in the square at this hour');
  const someone = folk[0];
  const before = c.toasts.length;
  c.ui.greetNpc(someone.npc_id);
  const said = c.toasts[c.toasts.length-1];
  assert.ok(c.toasts.length > before, 'nothing was said');
  assert.ok(said.includes(someone.name), 'the neighbour is named: '+said);
  assert.ok(said.length > 30, 'a greeting must be a sentence: '+said);
  assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(said), 'an engine code reached a child: '+said);
});

test('STATE CHANGE + PERCEIVE CONSEQUENCE — a deed is remembered and mentioned', () => {
  const c = childInSquare();
  const dusk = atPhase('EVENING');
  assert.ok(c.L.npcs.here(c.app.store, c.app.session_id, dusk).some(f=>f.npc_id==='npc_lamplighter'),
    'the lamplighter should be in the square at dusk');
  const first = c.L.npcs.talk(c.app.store, c.app.session_id, 'npc_lamplighter', dusk).says;
  // the child does something real in another place
  c.ui.goZone('zon_math_mountain');
  c.ui.walk('spot_bridge');
  c.ui.placeStars(3);
  assert.equal(c.L.objects.objectState(c.app.store, c.app.player_id, 'obj_star_bridge'), 'REPAIRED',
    'the deed did not actually happen');
  // ...and comes back
  c.ui.goZone('zon_captain_square');
  const second = c.L.npcs.talk(c.app.store, c.app.session_id, 'npc_lamplighter', dusk).says;
  assert.notEqual(second, first, 'the neighbour said the same thing after a notable deed');
  // The SPOKEN LINE must change, not just the toast. The toast carries a
  // "remembers:" suffix, so it differs even if the neighbour says exactly the
  // same words — which let a mutant that never mentions the deed survive.
  const spoken = second;
  assert.match(spoken, /bridge is shining again/i,
    'the neighbour never actually mentions the deed: '+spoken);
  assert.ok(!/Evening comes whether we are ready/.test(spoken),
    'the neighbour is still giving the first-meeting greeting');
  // and the CLIENT path tells the child they were remembered
  c.ui.greetNpc('npc_lamplighter');
  const toast = c.toasts[c.toasts.length-1];
  if (whoIsHere(c).some(f=>f.npc_id==='npc_lamplighter'))
    assert.match(toast, /remembers/i, 'the child is not told they were remembered: '+toast);
  // the memory is CANONICAL, not a toast
  const rel = c.L.npcs.relationship(c.app.store, c.app.session_id, 'npc_lamplighter');
  assert.equal(rel.met, true);
  assert.deepEqual(rel.remembers, ['bridge_mended']);
});

test('THE MEMORY IS A WORLD FACT, NEVER A RATING OF THE CHILD', () => {
  const c = childInSquare();
  const dusk = atPhase('EVENING');
  c.L.npcs.talk(c.app.store, c.app.session_id, 'npc_lamplighter', dusk);
  const rel = c.L.npcs.relationship(c.app.store, c.app.session_id, 'npc_lamplighter');
  for (const k of ['reputation','score','rank']) assert.equal(rel[k], null, k+' must never exist');
  assert.match(rel.note, /no number here and there never will be/i);
  const said = c.L.npcs.talk(c.app.store, c.app.session_id, 'npc_lamplighter', dusk);
  for (const k of ['reputation','score','level','standing','popularity','grants','stars'])
    assert.equal(said[k], null, k+' must never be returned to a child');
});

test('CONTINUE / EXIT — greeting someone who is elsewhere is handled kindly', () => {
  const c = childInSquare();
  c.ui.greetNpc('npc_gardener');            // the gardener is not in the square
  const said = c.toasts[c.toasts.length-1];
  assert.match(said, /not here just now/i);
  assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(said));
  c.ui.greetNpc('npc_does_not_exist');      // and a nonsense id does not crash
  assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(c.toasts[c.toasts.length-1]));
});

test('ISOLATION — one child\u2019s neighbours do not remember another child\u2019s deeds', () => {
  const c = childInSquare();
  c.ui.goZone('zon_math_mountain'); c.ui.walk('spot_bridge'); c.ui.placeStars(3);
  c.ui.goZone('zon_captain_square');
  const dusk2 = atPhase('EVENING');
  c.L.npcs.talk(c.app.store, c.app.session_id, 'npc_lamplighter', dusk2);
  const nova = c.app.player_id;
  assert.deepEqual(c.L.npcs.relationship(c.app.store, c.app.session_id, 'npc_lamplighter').remembers, ['bridge_mended']);
  // a sibling starts fresh on the same device
  c.ui.switchExplorer();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Miro';
  c.ui.setAge(6); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.useObject('obj_gate_doors','OPEN'); c.ui.goZone('zon_captain_square');
  assert.notEqual(c.app.player_id, nova);
  // BEFORE greeting: talk() creates a memory entry for the new child, which
  // masked a leak where a missing entry fell back to another child's memory.
  const beforeGreeting = c.L.npcs.relationship(c.app.store, c.app.session_id, 'npc_lamplighter');
  assert.equal(beforeGreeting.met, false, "a sibling has already met a neighbour they never greeted");
  assert.deepEqual(beforeGreeting.remembers, [], "a neighbour remembered another child\u2019s deed");
  c.L.npcs.talk(c.app.store, c.app.session_id, 'npc_lamplighter', dusk2);
  const miroRel = c.L.npcs.relationship(c.app.store, c.app.session_id, 'npc_lamplighter');
  assert.deepEqual(miroRel.remembers, [], "a neighbour remembered another child\u2019s deed");
  // Miro must get the FIRST-MEETING line, whatever the hour makes it
  const miroSays = c.L.npcs.talk(c.app.store, c.app.session_id, 'npc_lamplighter', dusk2).says;
  assert.ok(!/bridge is shining/i.test(miroSays), 'a sibling was told about another child\'s deed: '+miroSays);
});

test('NEGATIVE CONTROL: the detector observes the loop being broken', () => {
  const c = childInSquare();
  const present = whoIsHere(c)[0];
  assert.ok(present, 'nobody is in the square at this hour');
  const real = c.L.npcs.talk;
  try {
    c.L.npcs.talk = () => { throw new Error('NOT_HERE_RIGHT_NOW'); };
    const before = c.toasts.length;
    c.ui.greetNpc(present.npc_id);
    assert.match(c.toasts[c.toasts.length-1], /not here just now/i,
      'a broken greeting did not surface');
    assert.ok(c.toasts.length > before);
  } finally { c.L.npcs.talk = real; }
  c.ui.greetNpc(present.npc_id);
  assert.ok(c.toasts[c.toasts.length-1].includes(present.name), 'the fixture was not restored');
});
