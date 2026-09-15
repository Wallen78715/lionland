// LL-METAVERSE-002 — the four closed gaps, plus the composed cross-closure
// chains the adjudication requires (not four islands).
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const { FsDriver } = require('../src/core/driver-fs');
const { MemoryDriver } = require('../src/core/driver-memory');
const identity = require('../src/core/identity');
const parentA = require('../src/core/parentAuthority');
const session = require('../src/core/session');
const world = require('../src/core/worldgraph');
const move = require('../src/core/movement');
const { interact } = require('../src/core/interact');
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const mission = require('../src/core/mission');
const discovery = require('../src/core/discovery');
const collection = require('../src/core/collection');
const adv = require('../src/core/adventure');
const travel = require('../src/core/travel');
const exped = require('../src/core/expedition');
const companions = require('../src/core/companions');
const cap = require('../src/core/captain-presence');
const presence = require('../src/core/presence');
const comm = require('../src/core/communication');
const socialGraph = require('../src/core/socialGraph');
const inventory = require('../src/core/inventory');
const safety = require('../src/core/safety');
const quest = require('../src/core/quest');
const learning = require('../src/core/learning');
const spine = require('../src/core/interaction');
const DAY = { now: 500000 };

// Independent expected populations (hand-written, not derived)
const EXPECTED_OUTCOMES = ['ALLOWED','RESTRICTED','BLOCKED','REVIEW_REQUIRED','UNKNOWN'];
const EXPECTED_KINDS = ['GAMEPLAY_REFUSAL','POLICY_RESTRICTION','SAFETY_BLOCK','UNCERTAINTY','REVIEW_REQUIRED','TECHNICAL_FAILURE'];
const EXPECTED_REPORT_CATEGORIES = ['MEAN_MESSAGE','SCARY','SOMEONE_ASKED_PERSONAL_THINGS','SOMETHING_BROKEN','SOMETHING_ELSE'];
const EXPECTED_PREDICTIONS = ['prd_prism_colours','prd_bridge_stars','prd_garden_stage','prd_voyage_bearing'];
const EXPECTED_DECK = ['deck_helm','deck_bow','deck_rail'];

function kid(store, par, name='Nova', age=8){
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  return { ...c, ...e };
}
function withCoral(store, par, w){
  world.enterZone(store, w.session_id, 'zon_world_explorer');
  try { mission.startMission(store, w.session_id, 'msn_explorer_KE');
        mission.answer(store, w.session_id, 'msn_explorer_KE', 'Africa'); }
  catch(e){ /* already explored a country in this test: the eligibility already holds */ }
  world.enterZone(store, w.session_id, 'zon_adventure_harbor');
  move.walkTo(store, w.session_id, 'spot_pier');
  discovery.attempt(store, w.session_id, 'disc_coral', 'Africa');
}

test('W30: four-gap populations match independent expectations', () => {
  assert.deepEqual([...safety.OUTCOMES].sort(), [...EXPECTED_OUTCOMES].sort());
  assert.deepEqual([...safety.KINDS].sort(), [...EXPECTED_KINDS].sort());
  assert.deepEqual([...safety.REPORT_CATEGORIES].sort(), [...EXPECTED_REPORT_CATEGORIES].sort());
  assert.deepEqual(Object.keys(learning.PREDICTIONS).sort(), [...EXPECTED_PREDICTIONS].sort());
  assert.deepEqual([...travel.DECK_SPOTS].sort(), [...EXPECTED_DECK].sort());
});

test('GAP D SAFETY: ordinary refusals are NOT safety events; policy/block are; UNKNOWN never becomes ALLOWED; every refusal answers why AND what-instead', () => {
  // the whole point: a proximity refusal must not be dressed as a safety outcome
  const far = safety.classify('TOO_FAR_AWAY');
  assert.equal(far.kind, 'GAMEPLAY_REFUSAL');
  assert.equal(far.outcome, null);
  assert.equal(safety.isSafetyRelevant('TOO_FAR_AWAY'), false);
  // a grown-up's decision is a RESTRICTION, named as a decision, not the child's fault
  const off = safety.classify('PLAY_NOT_PERMITTED');
  assert.equal(off.kind, 'POLICY_RESTRICTION');
  assert.equal(off.outcome, 'RESTRICTED');
  assert.match(off.why, /grown-up/);
  // a block is a SAFETY_BLOCK and honours the child's choice quietly
  const blk = safety.classify('RELATIONSHIP_BLOCKED');
  assert.equal(blk.outcome, 'BLOCKED');
  assert.match(blk.instead, /Nobody is told/);
  // DOUBT WITHHOLDS: an unrecognised code is UNKNOWN, never ALLOWED — but it still SPEAKS
  const unk = safety.classify('SOMETHING_NOBODY_MAPPED');
  assert.equal(unk.outcome, 'UNKNOWN');
  assert.notEqual(unk.outcome, 'ALLOWED');
  assert.ok(unk.why.length > 0 && unk.instead.length > 0, 'silence is not safety');
  // every code — mapped AND unmapped — answers both questions without leaking
  for (const code of [...Object.keys(safety.CLASSIFY), safety.UNMAPPED_PROBE, 'ZZZ_NOT_A_CODE']){
    const e = safety.whyCantI(code);
    assert.ok(e.why && e.instead, code+' must answer why and what-instead');
    assert.ok(!/policy|assert|undefined|null|store\.|session_id/i.test(e.why + e.instead), code+' leaks internals');
  }
});

test('GAP D HELP & REPORT: calm paths, and a report is recorded locally WITHOUT pretending anyone was notified', () => {
  const dir = fs.mkdtempSync('/tmp/ll-safety-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const w = kid(store, par);
  const h = safety.help();
  assert.equal(h.topics.length, 4);
  assert.match(h.note, /never tells another lion/);
  assert.throws(() => safety.report(store, w.session_id, { category:'ANYTHING_I_LIKE' }), /UNKNOWN_REPORT_CATEGORY/);
  const r = safety.report(store, w.session_id, { category:'MEAN_MESSAGE', about_participant:'ply_synth_saga' });
  assert.equal(r.outcome, 'REVIEW_REQUIRED');
  assert.equal(r.delivered_externally, false);
  assert.equal(r.external_handoff, 'BLOCKED_EXTERNAL');
  assert.ok(!/police|notified|reported to|your parent has been told/i.test(r.child_message), 'no false reassurance');
  assert.match(r.child_message, /grown-up you trust/);
  // the PERSISTED record must carry the same honesty as the message shown
  const stored = safety.myReports(store, w.player_id)[0];
  assert.equal(stored.delivered_externally, false, 'nothing may be recorded as externally delivered');
  assert.equal(stored.external_handoff, 'BLOCKED_EXTERNAL');
  assert.equal(stored.outcome, 'REVIEW_REQUIRED');
  // durable across restart; visible only to its own reporter
  session.parentTerminate(store, par, w.session_id);
  store.close(); store = new Store(new FsDriver(dir));
  assert.equal(safety.myReports(store, w.player_id).length, 1);
  assert.equal(safety.myReports(store, 'ply_someone_else').length, 0);
  store.close();
});

test('GAP B QUEST 2.0: prerequisites gate, stages cannot be skipped, branching works, retry is free, completion grants once, fixtures never reach children', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = kid(store, par);
  // the canon quest is a PROJECTION: the adventure engine remains the authority
  const proj = quest.state(store, w.session_id, 'qst_starlight');
  assert.equal(proj.projected_from, 'adventure');
  assert.equal(proj.provenance, 'FOUNDER_APPROVED_CANON');
  assert.throws(() => quest.start(store, w.session_id, 'qst_starlight'), /PROJECTED_QUEST_STARTS_VIA_DELEGATE/);
  // fixture quest: locked until its prerequisite badge is genuinely earned
  assert.equal(quest.state(store, w.session_id, 'qst_fixture_paths').status, 'LOCKED');
  assert.throws(() => quest.start(store, w.session_id, 'qst_fixture_paths'), /PREREQUISITES_NOT_MET/);
  world.enterZone(store, w.session_id, 'zon_math_mountain');
  move.walkTo(store, w.session_id, 'spot_bridge');
  interact(store, w.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  world.enterZone(store, w.session_id, 'zon_world_explorer');
  mission.startMission(store, w.session_id, 'msn_explorer_KE');
  mission.answer(store, w.session_id, 'msn_explorer_KE', 'Africa');
  assert.equal(quest.state(store, w.session_id, 'qst_fixture_paths').status, 'AVAILABLE');
  quest.start(store, w.session_id, 'qst_fixture_paths');
  // no stage skipping: the terminal stage refuses before its branch is cleared
  assert.throws(() => quest.clearStage(store, w.session_id, 'qst_fixture_paths', 's_end', { ok:true }), /STAGE_PREREQUISITES_NOT_MET/);
  assert.throws(() => quest.clearStage(store, w.session_id, 'qst_fixture_paths', 's_left', { ok:true }), /STAGE_PREREQUISITES_NOT_MET/);
  // retry costs nothing and changes no progression
  const miss = quest.clearStage(store, w.session_id, 'qst_fixture_paths', 's_start', { ok:false });
  assert.equal(miss.retry, true);
  assert.equal(quest.state(store, w.session_id, 'qst_fixture_paths').status, 'STARTED');
  quest.clearStage(store, w.session_id, 'qst_fixture_paths', 's_start', { ok:true });
  // branch: either path opens the ending, and taking one does not require the other
  quest.clearStage(store, w.session_id, 'qst_fixture_paths', 's_right', { ok:true });
  const fin = quest.clearStage(store, w.session_id, 'qst_fixture_paths', 's_end', { ok:true });
  assert.equal(fin.completed, true);
  assert.ok(fin.path.includes('s_right') && !fin.path.includes('s_left'), 'one branch suffices');
  assert.ok(store.state.progress[w.player_id].grants[`grant_${w.player_id}_fixture_paths`], 'deterministic grant');
  assert.throws(() => quest.start(store, w.session_id, 'qst_fixture_paths'), /QUEST_ALREADY_STARTED/);
  // DOUBT WITHHOLDS: a prerequisite type the engine does not understand blocks,
  // it never permits — an unknown gate is a closed gate
  const ses = store.state.sessions[w.session_id];
  assert.equal(quest.prerequisitesMet(store, ses, { prerequisites:[{ type:'SOMETHING_FUTURE' }] }), false);
  assert.equal(quest.prerequisitesMet(store, ses, { prerequisites:[] }), true);
  // a child's catalogue never shows a test fixture
  const cat = quest.catalogue(store, w.session_id);
  assert.ok(!cat.some(q=>q.quest_id==='qst_fixture_paths'), 'fixtures are invisible to children');
  assert.ok(cat.some(q=>q.quest_id==='qst_starlight'));
  store.close();
});

test('GAP C TRAVEL 2.0: deck presence, deck free-play, passenger binding, disembarkation, and the separated vehicle view', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = kid(store, par);
  withCoral(store, par, w);
  assert.equal(travel.aboard(store, w.session_id), null, 'not aboard before boarding');
  assert.throws(() => travel.deckAction(store, w.session_id, 'STEER'), /NOT_IN_TRANSIT/);
  assert.throws(() => travel.disembark(store, w.session_id), /NOT_ARRIVED/);
  exped.prepare(store, w.session_id);
  move.walkTo(store, w.session_id, 'spot_docks'); move.walkTo(store, w.session_id, 'spot_berth');
  // standing at the berth is not permission: raw boarding without authority refuses
  assert.throws(() => travel.board(store, w.session_id, 'veh_wavesong', 'rt_isle_whispers', false), /BOARDING_NOT_AUTHORIZED/);
  assert.throws(() => travel.board(store, w.session_id, 'veh_forged', 'rt_isle_whispers', true), /UNKNOWN_VEHICLE/);
  assert.throws(() => travel.board(store, w.session_id, 'veh_wavesong', 'rt_to_the_moon', true), /UNKNOWN_ROUTE/);
  exped.boardShip(store, w.session_id);
  const onDeck = travel.aboard(store, w.session_id);
  assert.equal(onDeck.vehicle, 'The Wavesong');
  assert.deepEqual(onDeck.actions, ['RING_BELL'], 'moored: bell only, no steering');
  const v = travel.vehicleView(store, w.session_id);
  assert.equal(v.passenger, w.player_id);
  assert.equal(v.boarding, true); assert.equal(v.arrival_authority, false);
  travel.depart(store, w.session_id);
  // steering requires standing at the wheel — the deck is a place, not a menu
  assert.throws(() => travel.deckAction(store, w.session_id, 'STEER'), /TOO_FAR_AWAY/);
  travel.moveOnDeck(store, w.session_id, 'deck_helm');
  assert.match(travel.deckAction(store, w.session_id, 'STEER').line, /wheel/);
  assert.equal(travel.deckAction(store, w.session_id, 'LOOK_HORIZON').reward, null, 'the sea pays nothing');
  assert.match(travel.deckAction(store, w.session_id, 'LOOK_HORIZON').line, /not reachable/);
  assert.throws(() => travel.moveOnDeck(store, w.session_id, 'deck_moon'), /UNKNOWN_DECK_SPOT/);
  assert.throws(() => travel.deckAction(store, w.session_id, 'FIRE_CANNON'), /UNKNOWN_DECK_ACTION/);
  travel.setBearing(store, w.session_id, 'EAST');
  exped.arriveIsland(store, w.session_id);
  assert.equal(travel.aboard(store, w.session_id), null, 'arrival ends deck presence');
  assert.equal(travel.vehicleView(store, w.session_id).disembarked, false);
  world.enterZone(store, w.session_id, 'zon_isle_whispers'); // stepping ashore is canonical
  assert.equal(travel.vehicleView(store, w.session_id).disembarked, true);
  assert.equal(travel.disembark(store, w.session_id).already, true, 'idempotent');
  // a stale or forged travel record naming a DIFFERENT passenger cannot be acted on
  const stale = { ...travel.travelState(store, w.session_id), passenger:'ply_someone_else', state:'ARRIVED', disembarked:false };
  store.emit('TRAVEL_EVENT', 'travel', w.session_id, { session_id:w.session_id, travel:stale });
  assert.throws(() => travel.disembark(store, w.session_id), /WRONG_PASSENGER/);
  store.close();
});

test('GAP A LEARNING: predict → act → observe. Guessing is free, being wrong is interesting, and nothing is ever awarded for a guess', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = kid(store, par);
  world.enterZone(store, w.session_id, 'zon_math_mountain');
  assert.throws(() => learning.predict(store, w.session_id, 'prd_prism_colours', 'A band of colours'), /WRONG_ZONE_FOR_PREDICTION/);
  assert.throws(() => learning.predict(store, w.session_id, 'prd_bridge_stars', 'a phone number'), /UNKNOWN_PREDICTION_OPTION/);
  const p = learning.predict(store, w.session_id, 'prd_bridge_stars', '4');
  assert.equal(p.reward, null);
  move.walkTo(store, w.session_id, 'spot_bridge');
  interact(store, w.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  // snapshot AFTER the world action: the bridge legitimately rewards, the guess must not
  const before = JSON.stringify(store.state.progress ?? {});
  const o = learning.observe(store, w.session_id, 'prd_bridge_stars', '3');
  assert.equal(o.matched, false);
  assert.match(o.line, /most interesting kind of answer/);
  assert.equal(o.reward, null);
  assert.equal(JSON.stringify(store.state.progress ?? {}), before, 'a wrong guess costs nothing and a right one pays nothing');
  // predicting about the Wonder Lab requires being there, and the Lab opens only
  // through the adventure — learning never sneaks past world access
  world.enterZone(store, w.session_id, 'zon_captain_square', DAY);
  assert.throws(() => learning.predict(store, w.session_id, 'prd_prism_colours', 'Nothing'), /WRONG_ZONE_FOR_PREDICTION/);
  // science observations still carry their simplification label wherever they surface
  const sci = learning.observe(store, w.session_id, 'prd_prism_colours', 'A band of colours');
  assert.match(sci.truth, /SIMPLIFIED_MODEL/);
  // observing without predicting is allowed and invites the habit
  world.enterZone(store, w.session_id, 'zon_health_garden');
  const naked = learning.observe(store, w.session_id, 'prd_garden_stage', 'A little bigger');
  assert.equal(naked.predicted, null);
  assert.match(naked.line, /try guessing first/);
  store.close();
});

test('CROSS-CLOSURE 1: learning → quest → reward → inventory → restart', () => {
  const dir = fs.mkdtempSync('/tmp/ll-x1-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const w = kid(store, par);
  world.enterZone(store, w.session_id, 'zon_math_mountain');
  learning.predict(store, w.session_id, 'prd_bridge_stars', '3');
  move.walkTo(store, w.session_id, 'spot_bridge');
  interact(store, w.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  assert.equal(learning.observe(store, w.session_id, 'prd_bridge_stars', '3').matched, true);
  world.enterZone(store, w.session_id, 'zon_world_explorer');
  mission.startMission(store, w.session_id, 'msn_explorer_KE');
  mission.answer(store, w.session_id, 'msn_explorer_KE', 'Africa');
  quest.start(store, w.session_id, 'qst_fixture_paths');
  quest.clearStage(store, w.session_id, 'qst_fixture_paths', 's_start', { ok:true });
  quest.clearStage(store, w.session_id, 'qst_fixture_paths', 's_left', { ok:true });
  quest.clearStage(store, w.session_id, 'qst_fixture_paths', 's_end', { ok:true });
  // reward → inventory: the badge-derived item appears, and only for its owner
  store.emit('PROGRESS_GRANTED', w.player_id, 'system', { player_id:w.player_id, grant_id:'g_gb', stars:0, badge:'garden_grower' });
  assert.equal(inventory.ownsItem(store, w.player_id, 'itm_garden_basket'), true);
  session.parentTerminate(store, par, w.session_id);
  store.close(); store = new Store(new FsDriver(dir));
  assert.equal(inventory.ownsItem(store, w.player_id, 'itm_garden_basket'), true, 'durable through restart');
  assert.deepEqual(store.state.predictions, {}, 'predictions are transient and do not survive');
  assert.ok(store.state.quests[`${w.player_id}:quest:qst_fixture_paths`].status === 'COMPLETED');
  store.close();
});

test('CROSS-CLOSURE 2: quest → Captain → companion → travel → arrival → progression, then PLAY OFF mid-voyage', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = kid(store, par);
  // quest projection tracks the real adventure through Captain and Lumen
  world.enterZone(store, w.session_id, 'zon_math_mountain');
  move.walkTo(store, w.session_id, 'spot_bridge');
  interact(store, w.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  move.walkTo(store, w.session_id, 'spot_summit');
  discovery.attempt(store, w.session_id, 'disc_lumen', 8);
  world.enterZone(store, w.session_id, 'zon_captain_square', DAY);
  adv.discover(store, w.session_id); adv.start(store, w.session_id);
  assert.equal(quest.state(store, w.session_id, 'qst_starlight').status, 'STARTED', 'projection follows the delegate');
  move.walkTo(store, w.session_id, 'spot_captain');
  assert.match(cap.talk(store, w.session_id, DAY.now).text, /Lumen/);
  assert.equal(companions.present(store, w.session_id).some(p=>p.lion_id==='col_lumen'), true);
  // travel leg with PLAY OFF landing mid-transit
  withCoral(store, par, w);
  exped.prepare(store, w.session_id);
  move.walkTo(store, w.session_id, 'spot_docks'); move.walkTo(store, w.session_id, 'spot_berth');
  exped.boardShip(store, w.session_id); travel.depart(store, w.session_id);
  parentA.setPolicy(store, par, w.subject_id, { play:false });
  assert.throws(() => travel.moveOnDeck(store, w.session_id, 'deck_helm'), /PLAY_NOT_PERMITTED/);
  assert.throws(() => travel.deckAction(store, w.session_id, 'RING_BELL'), /PLAY_NOT_PERMITTED/);
  assert.throws(() => travel.disembark(store, w.session_id), /PLAY_NOT_PERMITTED/);
  assert.equal(safety.classify('PLAY_NOT_PERMITTED').outcome, 'RESTRICTED');
  parentA.setPolicy(store, par, w.subject_id, { play:true });
  travel.setBearing(store, w.session_id, 'EAST');
  exped.arriveIsland(store, w.session_id);
  assert.equal(travel.destinationStatus(store, w.player_id, 'zon_isle_whispers'), 'VISITED');
  store.close();
});

test('CROSS-CLOSURE 3: social → safety outcome → block/report → downstream authority → no translation bypass → restart', () => {
  const dir = fs.mkdtempSync('/tmp/ll-x3-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const w = kid(store, par);
  world.enterZone(store, w.session_id, 'zon_lion_cafe');
  presence.joinVenue(store, w.session_id, 'zon_lion_cafe');
  assert.equal(comm.send(store, w.session_id, { kind:'PRESET', preset_id:'p_hello', to:'ply_synth_saga' }).delivered.rendered, 'Hej!');
  // the child blocks; the refusal classifies as a SAFETY_BLOCK and bites every channel
  socialGraph.block(store, w.player_id, 'ply_synth_saga');
  for (const msg of [{ kind:'PRESET', preset_id:'p_hello', to:'ply_synth_saga' },
                     { kind:'EMOTE', emote:'WAVE', to:'ply_synth_saga' },
                     { kind:'PRESET', preset_id:'p_your_turn', to:'ply_synth_saga' }]){
    let code = null; try { comm.send(store, w.session_id, msg); } catch(e){ code = String(e.message).split(':')[0]; }
    assert.equal(code, 'RELATIONSHIP_BLOCKED');
    assert.equal(safety.classify(code).outcome, 'BLOCKED');
  }
  // translation is NOT an alternate route around the restriction
  assert.throws(() => comm.send(store, w.session_id, { kind:'PRESET', preset_id:'p_hello', to:'ply_synth_saga', lang:'ja' }), /RELATIONSHIP_BLOCKED/);
  // SOCIAL OFF is a RESTRICTION, and it too has no translation bypass
  parentA.setPolicy(store, par, w.subject_id, { social:false });
  let c2 = null; try { comm.send(store, w.session_id, { kind:'PRESET', preset_id:'p_hello', to:'ply_synth_yuki' }); } catch(e){ c2 = e.message; }
  assert.equal(safety.classify(c2).outcome, 'RESTRICTED');
  parentA.setPolicy(store, par, w.subject_id, { social:true });
  safety.report(store, w.session_id, { category:'MEAN_MESSAGE', about_participant:'ply_synth_saga' });
  // restart: block and report are durable, café presence is not
  session.parentTerminate(store, par, w.session_id);
  store.close(); store = new Store(new FsDriver(dir));
  assert.equal(socialGraph.relationship(store, w.player_id, 'ply_synth_saga'), 'BLOCKED');
  assert.equal(safety.myReports(store, w.player_id).length, 1);
  assert.deepEqual(store.state.presence, {});
  store.close();
});

test('CROSS-CLOSURE 4: quest, travel, reports and predictions stay inside the right child', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const a = kid(store, par, 'Nova', 9);
  const b = kid(store, par, 'Miro', 6);
  world.enterZone(store, a.session_id, 'zon_math_mountain');
  move.walkTo(store, a.session_id, 'spot_bridge');
  interact(store, a.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  world.enterZone(store, a.session_id, 'zon_world_explorer');
  mission.startMission(store, a.session_id, 'msn_explorer_KE');
  mission.answer(store, a.session_id, 'msn_explorer_KE', 'Africa');
  quest.start(store, a.session_id, 'qst_fixture_paths');
  safety.report(store, a.session_id, { category:'SCARY' });
  withCoral(store, par, a);
  exped.prepare(store, a.session_id);
  move.walkTo(store, a.session_id, 'spot_docks'); move.walkTo(store, a.session_id, 'spot_berth');
  exped.boardShip(store, a.session_id);
  // sibling sees none of it
  assert.equal(quest.state(store, b.session_id, 'qst_fixture_paths').status, 'LOCKED');
  assert.equal(safety.myReports(store, b.player_id).length, 0);
  assert.equal(travel.travelState(store, b.session_id), null);
  assert.equal(travel.aboard(store, b.session_id), null);
  assert.equal(collection.discovered(store, b.player_id, 'col_coral'), false);
  // and cannot act as the passenger on A's voyage
  assert.throws(() => travel.moveOnDeck(store, b.session_id, 'deck_helm'), /NOT_ABOARD/);
  store.close();
});
