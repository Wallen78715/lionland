// LL-MAX-001 — DIFFERENTIAL CAMPAIGN. Materially different again: instead of
// pressing wrong things, this presses RIGHT things for a long time and checks
// after EVERY step that what the client presents equals what canon holds.
//
// UI SUCCESS != DURABLE SUCCESS, applied continuously rather than at checkpoints.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');

// deterministic pseudo-random: the same sequence every run, so a failure is
// reproducible rather than a story about one unlucky afternoon
function rng(seed){ let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

const ZONES = ['zon_captain_square','zon_lion_cafe','zon_math_mountain','zon_health_garden',
  'zon_world_explorer','zon_adventure_harbor','zon_knowledge_tower','zon_creator_workshop',
  'zon_captain_stage','zon_history_hall','zon_mission_hq','zon_movement_arena'];

function invariants(c, step){
  const at = ' [step '+step+']';
  const ses = c.app.session_id ? c.app.store.state.sessions[c.app.session_id] : null;
  // 1. the client's idea of who is playing matches canon
  if (ses){
    assert.equal(ses.player_id, c.app.player_id, 'client player_id diverged from canon'+at);
    assert.equal(ses.subject_id, c.app.subject_id, 'client subject_id diverged from canon'+at);
  }
  // 2. an ended session is never presented as playable
  if (ses && ses.state !== 'ACTIVE'){
    assert.ok(!c.app.arrival, 'an arrival sequence is running on a dead session'+at);
  }
  // 3. progress never decreases: nothing a child earned may be taken away
  const prog = (c.app.player_id && c.app.store.state.progress[c.app.player_id]) || { stars:0, badges:[] };
  assert.ok(prog.stars >= c._stars, 'stars went DOWN, from '+c._stars+' to '+prog.stars+at);
  assert.ok((prog.badges||[]).length >= c._badges, 'a badge was removed'+at);
  c._stars = prog.stars; c._badges = (prog.badges||[]).length;
  // 4. the guardian setting the client shows is the one canon holds
  if (c.app.subject_id){
    const pol = c.app.store.state.links[c.app.subject_id]?.policy;
    assert.ok(pol, 'a child exists with no guardian policy'+at);
    assert.ok(['OFF','EMOTES_ONLY','PRESETS_ONLY','PRESETS_AND_PHRASES','STRUCTURED_MESSAGES'].includes(pol.communication),
      'canon holds an unrecognised communication value: '+pol.communication+at);
  }
  // 5. never more than one timer alive at once
  assert.ok(c.timers.live.size <= 1, c.timers.live.size+' timers alive at once'+at);
  // 6. nothing shown to a child is a code or a broken string
  const t = c.toasts[c.toasts.length-1];
  if (t){
    assert.ok(!/undefined|\[object Object\]|NaN/.test(t), 'broken message: '+t+at);
    assert.ok(!/[A-Z][A-Z_]{5,}/.test(t), 'engine code shown: '+t+at);
  }
}

test('DIFFERENTIAL: 400 valid presses, invariants checked after every single one', () => {
  const c = loadClient();
  c._stars = 0; c._badges = 0;
  const r = rng(20260915);
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  invariants(c, 0);

  const actions = [
    () => c.ui.goZone(ZONES[Math.floor(r()*ZONES.length)]),
    () => c.ui.useObject('obj_gate_doors','OPEN'),
    () => c.ui.openHelp(),
    () => c.ui.helpTopic('hlp_stuck'),
    () => c.ui.emote(),
    () => c.ui.hqBoard(),
    () => c.ui.hqSuggest(),
    () => c.ui.towerLook(),
    () => c.ui.hhClaims(),
    () => c.ui.stShowbill(),
    () => c.ui.arenaOffer(),
    () => c.ui.mkGather('mat_clay'),
    () => c.ui.mkPutDown(),
    () => c.ui.pickGuest('ply_synth_leo'),
    () => c.ui.say('p_hello'),
    () => c.ui.setComm('PRESETS_ONLY'),
    () => c.ui.setComm('EMOTES_ONLY'),
    () => c.ui.togglePlay(),
    () => c.ui.showTab(['world','lion','parent'][Math.floor(r()*3)]),
    () => c.ui.toggleMode(),
    () => c.ui.checkWellbeing(),
    () => c.ui.reportSomething('SOMETHING_ELSE'),
    () => c.ui.myReports()
  ];
  for (let step = 1; step <= 400; step++){
    const a = actions[Math.floor(r()*actions.length)];
    try { a(); } catch (e) { assert.fail('a VALID press threw at step '+step+': '+e.message); }
    invariants(c, step);
  }
  // after 400 presses the world is still coherent and still a world
  assert.ok(c.app.session_id, 'the child is still in a session');
  assert.ok(c.toasts.length > 50, 'the world kept talking: '+c.toasts.length+' messages');
});

test('DIFFERENTIAL: the same seed gives the same run, so a failure is reproducible', () => {
  const run = () => {
    const c = loadClient(); c._stars = 0; c._badges = 0;
    const r = rng(7);
    c.ui.newExplorer(); c.document.getElementById('nameIn').value='Nova';
    c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
    for (let i=0;i<60;i++){
      c.ui.goZone(ZONES[Math.floor(r()*ZONES.length)]);
      c.ui.emote();
    }
    return { zone: c.app.store.state.sessions[c.app.session_id].zone_id,
             toasts: c.toasts.length };
  };
  const a = run(), b = run();
  assert.deepEqual(a, b, 'the same seed produced different worlds');
});

test('DIFFERENTIAL: two children in one client never see each other, across a long run', () => {
  const c = loadClient(); c._stars = 0; c._badges = 0;
  const r = rng(99);
  // child one plays for a while
  c.ui.newExplorer(); c.document.getElementById('nameIn').value='Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  for (let i=0;i<40;i++){ c.ui.goZone(ZONES[Math.floor(r()*ZONES.length)]); c.ui.openHelp(); }
  const novaPlayer = c.app.player_id;
  const novaProgress = JSON.stringify(c.app.store.state.progress[novaPlayer] ?? {});
  // child two arrives
  c.ui.switchExplorer();
  c.ui.newExplorer(); c.document.getElementById('nameIn').value='Miro';
  c.ui.setAge(6); c.ui.thisIsMyLion(); c.ui.skipArrival();
  assert.notEqual(c.app.player_id, novaPlayer, 'two distinct children');
  for (let i=0;i<40;i++){
    c.ui.goZone(ZONES[Math.floor(r()*ZONES.length)]);
    c.ui.reportSomething('SOMETHING_ELSE');
    invariants(c, 1000+i);
  }
  // Nova's world is exactly as she left it
  assert.equal(JSON.stringify(c.app.store.state.progress[novaPlayer] ?? {}), novaProgress,
    "the second child's play changed the first child's progress");
  // and Miro's reports are his own
  const safety = require('../src/core/safety');
  const novaReports = safety.myReports(c.app.store, novaPlayer).length;
  const miroReports = safety.myReports(c.app.store, c.app.player_id).length;
  assert.equal(novaReports, 0, 'reports leaked to the wrong child');
  assert.ok(miroReports > 0, 'the second child\u2019s own reports exist');
});
