// WAVE 2 §025/§026 — RETURN VALUE, INSIDE THE REAL PERSISTENCE BOUNDARY.
//
// What does a child come back TO? This proves the honest answer: what survives
// leaving and returning as the same lion, and what correctly resets.
//
// CLIENT PERSISTENCE IS NOT IMPLEMENTED. Everything below is store continuity
// within a run. A reload is still a fresh world, and nothing here claims
// otherwise.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');

function child(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  return c;
}
// leave and come back as the SAME lion — the returning-profile path
function comeBackTomorrow(c){
  c.ui.endSession();
  const prof = c.L.entry.familyProfiles(c.app.store, c.app.parent_id)[0];
  c.ui.selectProfile(prof.subject_id);
  c.ui.enterWorld();
  c.ui.skipArrival();
  return c;
}

test('THE WORLD REMEMBERS WHAT THE CHILD DID', () => {
  const c = child();
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_math_mountain');
  c.ui.walk('spot_bridge'); c.ui.placeStars(3);
  const player = c.app.player_id;
  assert.equal(c.L.objects.objectState(c.app.store, player, 'obj_star_bridge'), 'REPAIRED');
  comeBackTomorrow(c);
  assert.equal(c.app.player_id, player, 'the same lion must come back');
  assert.equal(c.L.objects.objectState(c.app.store, player, 'obj_star_bridge'), 'REPAIRED',
    'the mended bridge was forgotten');
});

test('A NEIGHBOUR STILL REMEMBERS — the strongest reason to return', () => {
  const c = child();
  const wt = require('../src/core/worldtime');
  let dusk = null;
  for (let x = 0; x < wt.CYCLE_MS; x += wt.CYCLE_MS/24) if (wt.phase(x) === 'EVENING'){ dusk = x; break; }
  c.ui.goZone('zon_captain_square');
  c.L.npcs.talk(c.app.store, c.app.session_id, 'npc_lamplighter', dusk);   // meet him
  c.ui.goZone('zon_math_mountain'); c.ui.walk('spot_bridge'); c.ui.placeStars(3);
  comeBackTomorrow(c);
  c.ui.goZone('zon_captain_square');
  const said = c.L.npcs.talk(c.app.store, c.app.session_id, 'npc_lamplighter', dusk);
  assert.match(said.says, /bridge is shining again/i,
    'a neighbour forgot the child between visits');
  assert.deepEqual(c.L.npcs.relationship(c.app.store, c.app.session_id, 'npc_lamplighter').remembers,
    ['bridge_mended']);
});

test('SOMETHING GREW WHILE THEY WERE AWAY — care, not a streak', () => {
  const c = child();
  const garden = () => { c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_health_garden'); c.ui.walk('spot_plots'); };
  garden(); c.ui.gPlant('plot_1','seed_sunfruit');
  const stage0 = c.L.garden.plots(c.app.store, c.app.player_id)[0].stage;
  comeBackTomorrow(c); garden(); c.ui.gWater('plot_1');
  const stage1 = c.L.garden.plots(c.app.store, c.app.player_id)[0].stage;
  assert.ok(stage1 > stage0, 'the plant did not grow between visits');
  // and the reason to return is CARE, never punishment for absence
  // Scan CODE, not the comment that forbids the thing. This flagged
  // "No withering, no guilt: an unwatered plant just waits" — the SEVENTH time
  // in this programme a prohibition has been read as a violation.
  const src = require('node:fs').readFileSync('src/core/garden.js','utf8')
    .replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n');
  assert.ok(!/streak|penalt|wither|punish/i.test(src), 'the garden punishes absence');
  // and the engine says so in its own words
  const raw = require('node:fs').readFileSync('src/core/garden.js','utf8');
  assert.match(raw, /No withering, no guilt/i, 'the anti-guilt intent must stay recorded');
});

test('POSSESSIONS, CREATIONS AND RELATIONSHIPS COME BACK TOO', () => {
  const c = child();
  // a creation
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_creator_workshop'); c.ui.walk('spot_workbench');
  c.ui.makeStart(); c.ui.addPiece('cmp_star'); c.ui.addWord('Brave'); c.ui.saveMake();
  // a relationship
  c.ui.askToBeFriends('ply_synth_saga');
  c.ui.approveFriendAsGrownUp('ply_synth_saga');
  const player = c.app.player_id;
  comeBackTomorrow(c);
  assert.equal(c.L.workshop.mine(c.app.store, player).length, 1, 'a creation was lost');
  assert.equal(c.L.social.relationship(c.app.store, player, 'ply_synth_saga'), 'APPROVED',
    'a friendship was lost');
});

test('WHAT CORRECTLY RESETS — the session, not the child', () => {
  const c = child();
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_lion_cafe');
  c.L.presence.joinVenue(c.app.store, c.app.session_id, 'zon_lion_cafe');
  c.ui.joinBand();
  const oldSession = c.app.session_id;
  assert.ok(c.L.coop.state(c.app.store, oldSession), 'the band did not start');
  comeBackTomorrow(c);
  assert.notEqual(c.app.session_id, oldSession, 'a new visit must be a new session');
  assert.equal(c.L.coop.state(c.app.store, c.app.session_id), null,
    'an in-progress activity survived the session that owned it');
  assert.equal(c.L.presence.isPresent(c.app.store, c.app.session_id), false,
    'presence survived its session');
});

test('THE BOUNDARY IS STATED HONESTLY — no durable persistence is claimed', () => {
  const fs = require('node:fs');
  // the shipped client uses the in-memory driver and no browser storage
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  assert.ok(!/localStorage|sessionStorage|indexedDB/i.test(app),
    'the client reached for browser storage — that would be a persistence claim');
  assert.match(app, /MemoryDriver/, 'the client runs on the in-memory driver');
  // and nothing tells a child their world is saved forever
  assert.ok(!/saved forever|always be here|never lose/i.test(app),
    'the client promises durability that does not exist');
});
