// LL-WORLD-FINAL-001 §010/§022 — THE DEEP KINGDOM JOURNEY.
//
// The central acceptance experience. One continuous journey through the SHIPPED
// client that crosses NPC, quest, discovery, world action, event, possession and
// transport — with authoritative state asserted underneath every step, and a
// perceivable consequence required at each one (§032).
//
// This is not twelve module tests in a row. Each step must MATTER to the next.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');

const last = c => c.toasts[c.toasts.length-1] || '';
function spoke(c, rx, what){
  assert.match(last(c), rx, 'the child was not told: '+what+' (got: '+last(c)+')');
  assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(last(c)), 'an engine code reached a child: '+last(c));
}

test('THE DEEP KINGDOM JOURNEY — one child, one adventure, across every system', () => {
  const c = loadClient();
  const S = () => c.app.store;
  const P = () => c.app.player_id;
  const SID = () => c.app.session_id;
  const zone = () => S().state.sessions[SID()].zone_id;

  // ---- ARRIVE -------------------------------------------------------------
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.pick('fur','copper'); c.ui.thisIsMyLion(); c.ui.skipArrival();
  assert.ok(c.app.subject_id && SID(), 'the child never entered the world');
  assert.equal(zone(), 'zon_lion_gate', 'a child arrives at the Lion Gate');

  // ---- OPEN THE GATE (world action, authoritative) --------------------------
  c.ui.walk('spot_gate');
  c.ui.useObject('obj_gate_doors','OPEN');
  spoke(c, /doors swing wide/i, 'the gates opened');
  assert.equal(c.L.objects.objectState(S(), P(), 'obj_gate_doors'), 'OPEN');

  // ---- MEET SOMEONE -------------------------------------------------------
  c.ui.goZone('zon_captain_square');
  const folk = c.L.npcs.here(S(), SID());
  assert.ok(folk.length >= 1, 'the square is empty at this hour');
  const neighbour = folk[0];
  c.ui.greetNpc(neighbour.npc_id);
  assert.ok(last(c).includes(neighbour.name), 'the neighbour did not speak');
  // Meet Mo the lamplighter now, so that later he can notice what changed.
  // talk() gives its notice line only when `met` was already true: a stranger
  // does not remark on your deeds, which is exactly right.
  const wt = require('../src/core/worldtime');
  let dusk = null;
  for (let x = 0; x < wt.CYCLE_MS; x += wt.CYCLE_MS/24) if (wt.phase(x) === 'EVENING'){ dusk = x; break; }
  assert.ok(dusk !== null, 'the kingdom has no dusk');
  const firstMeeting = c.L.npcs.talk(S(), SID(), 'npc_lamplighter', dusk);
  assert.equal(c.L.npcs.relationship(S(), SID(), 'npc_lamplighter').met, true,
    'the child did not actually meet Mo');

  // ---- PURPOSE ------------------------------------------------------------
  c.ui.myJourney();
  spoke(c, /Secret of the Starlight/i, 'about the journey ahead');
  spoke(c, /not yet/i, 'that something must happen first');

  // ---- TRAVEL (the world is connected space) -------------------------------
  c.ui.showTravel();
  spoke(c, /you can go \d+ ways/i, 'where they could go');
  const walk = (c.app.travel||[]).find(t => t.to === 'zon_math_mountain');
  assert.ok(walk, 'no route to Math Mountain was offered');
  c.ui.travelTo(walk.service, walk.to);
  assert.equal(zone(), 'zon_math_mountain', 'the child did not arrive');
  spoke(c, /You arrive at/i, 'that they arrived');

  // ---- CHANGE THE WORLD ---------------------------------------------------
  c.ui.walk('spot_bridge');
  c.ui.placeStars(3);
  spoke(c, /blazes to life/i, 'that the bridge was mended');
  assert.equal(c.L.objects.objectState(S(), P(), 'obj_star_bridge'), 'REPAIRED',
    'the world did not actually change');

  // ---- DISCOVER (possible only BECAUSE of the deed) -------------------------
  c.ui.walk('spot_summit');
  c.ui.openEncounter('disc_lumen');
  assert.equal(c.app.discPanel, 'encounter', 'Lumen never appeared');
  c.ui.tryDiscovery(8);
  spoke(c, /LUMEN/i, 'that they found a Star Lion');
  assert.equal(c.L.collection.discovered(S(), P(), 'col_lumen'), true);

  // ---- THE JOURNEY OPENS (because of the discovery) ------------------------
  c.ui.myJourney();
  spoke(c, /ready to begin/i, 'that the journey opened');
  c.ui.advDiscover();
  c.ui.myJourney();
  spoke(c, /you are at/i, 'where they now are in it');
  assert.equal(c.L.quest.state(S(), SID(), 'qst_starlight').status, 'STARTED');

  // ---- RETURN, AND BE REMEMBERED ------------------------------------------
  c.ui.goZone('zon_captain_square');
  const remembered = c.L.npcs.talk(S(), SID(), 'npc_lamplighter', dusk);
  assert.match(remembered.says, /bridge is shining again/i,
    'the world did not acknowledge what the child did');
  assert.notEqual(remembered.says, firstMeeting.says,
    'Mo said exactly what he said before the child changed anything');
  assert.deepEqual(c.L.npcs.relationship(S(), SID(), 'npc_lamplighter').remembers, ['bridge_mended']);

  // ---- A MOMENT WITH EVERYONE ---------------------------------------------
  c.ui.walk('spot_stage_steps');
  c.ui.joinEvent('evt_lantern_moment');
  spoke(c, /paper lantern/i, 'that Captain invited them');
  c.ui.joinInEvent();
  spoke(c, /three, two, one/i, 'the moment itself');
  assert.equal(c.L.worldevents.state(S(), SID()).stage, 'PARTICIPATED');
  c.ui.leaveEvent();
  spoke(c, /gold fireflies/i, 'how it ended');

  // ---- CARE, LEAVE, RETURN, EARN ------------------------------------------
  const visitGarden = () => { c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_health_garden'); c.ui.walk('spot_plots'); };
  visitGarden(); c.ui.gPlant('plot_1','seed_sunfruit');
  for (let i = 0; i < 6; i++){
    c.ui.endSession();
    const prof = c.L.entry.familyProfiles(S(), c.app.parent_id)[0];
    c.ui.selectProfile(prof.subject_id); c.ui.enterWorld(); c.ui.skipArrival();
    visitGarden(); c.ui.gWater('plot_1');
    if (c.L.garden.plots(S(), P())[0].stage >= 3) break;
  }
  c.ui.gHarvest('plot_1');
  assert.ok((S().state.progress[P()]?.badges ?? []).includes('garden_grower'),
    'caring for the plant earned nothing');
  c.ui.myThings();
  spoke(c, /Garden Basket/i, 'what they now have');
  c.ui.holdThing('itm_garden_basket');
  spoke(c, /sunfruit/i, 'what it is like to carry');

  // ---- GO SOMEWHERE ONLY THE TRAM REACHES ---------------------------------
  c.ui.goZone('zon_captain_square');
  const stop = c.L.transport.SERVICES.svc_tram.stop_spot;
  c.ui.walk(stop);
  c.ui.showTravel();
  const tram = (c.app.travel||[]).find(t => t.mode === 'TRAM' && t.to === 'zon_knowledge_tower');
  assert.ok(tram, 'the tram does not serve the Knowledge Tower');
  c.ui.travelTo(tram.service, tram.to);
  assert.equal(zone(), 'zon_knowledge_tower', 'the tram did not arrive');
  spoke(c, /tram hums/i, 'the journey itself');

  // ---- AND THE WORLD STILL KNOWS WHO THEY ARE ------------------------------
  assert.equal(c.L.objects.objectState(S(), P(), 'obj_star_bridge'), 'REPAIRED');
  assert.equal(c.L.collection.discovered(S(), P(), 'col_lumen'), true);
  assert.equal(c.L.quest.state(S(), SID(), 'qst_starlight').status, 'STARTED');
  assert.equal(c.L.inventory.owned(S(), P()).length, 1);
  assert.deepEqual(c.L.npcs.relationship(S(), SID(), 'npc_lamplighter').remembers, ['bridge_mended']);

  // every single thing the child was told was a sentence, never a code
  for (const t of c.toasts){
    assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(t), 'an engine code reached a child: '+t);
    assert.ok(!/undefined|\[object Object\]|NaN/.test(t), 'a broken message: '+t);
  }
  // A floor against a world that goes quiet, not a target. Each step above
  // already asserts its own message; this only catches a silent regression.
  assert.ok(c.toasts.length >= 15, 'the world barely spoke: '+c.toasts.length);
});

test('NEGATIVE CONTROL: breaking one link breaks the journey', () => {
  // If mending the bridge stops mattering, Lumen must not appear — the chain is
  // real, not a sequence of independent successes.
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_math_mountain');
  // deliberately DO NOT mend the bridge
  c.ui.walk('spot_summit');
  c.ui.openEncounter('disc_lumen');
  assert.notEqual(c.app.discPanel, 'encounter', 'Lumen appeared without the bridge being mended');
  c.ui.myJourney();
  assert.match(last(c), /not yet/i, 'the journey opened without the deed');
});
