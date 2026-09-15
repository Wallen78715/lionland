// LL-MAX-001 campaign 10 — QUIET-SOAK / ADVERSARIAL OBSERVATION.
// Founder-authorized. OBSERVATION ONLY: this battery repairs nothing. If it
// finds a defect the run stops, the finding is classified, and the closure
// streak returns to zero.
//
// It combines techniques rather than lengthening a loop: mixed valid/invalid
// sequences, lifecycle interruption, timer churn, repeated child creation and
// destruction, guardian changes DURING interactions, forced error paths, rapid
// child switching, and invariants after every transition.
//
// NEGATIVE CONTROLS below prove the campaign can actually detect the six failure
// classes it claims to watch for. A campaign that cannot fail proves nothing.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');
const safety = require('../src/core/safety');

function rng(seed){ let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const ZONES = ['zon_captain_square','zon_lion_cafe','zon_math_mountain','zon_health_garden',
  'zon_knowledge_tower','zon_creator_workshop','zon_captain_stage','zon_history_hall',
  'zon_mission_hq','zon_movement_arena','zon_world_explorer','zon_adventure_harbor'];
const JUNK = [undefined, null, '', 0, -1, NaN, {}, [], 'x'.repeat(200), 'zon_nowhere', 'ply_nobody'];

function newChild(c, name, age = 9){
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = name;
  c.ui.setAge(age); c.ui.thisIsMyLion(); c.ui.skipArrival();
  return { player:c.app.player_id, subject:c.app.subject_id, session:c.app.session_id };
}

// THE SIX WATCHED FAILURE CLASSES, as pure predicates over observed state.
const WATCH = {
  identity_substitution: (c, ctx) => {
    if (!c.app.session_id) return null;
    const s = c.app.store.state.sessions[c.app.session_id];
    if (!s) return null;
    if (s.player_id !== c.app.player_id) return 'client player_id != session player_id';
    if (ctx.expectPlayer && c.app.player_id && c.app.player_id !== ctx.expectPlayer)
      return 'the client is presenting a different child than the one created';
    return null;
  },
  raw_error_leak: (c) => {
    const t = c.toasts[c.toasts.length-1];
    if (!t) return null;
    if (/[A-Z][A-Z_]{5,}/.test(t)) return 'engine code shown to a child: '+t;
    if (/undefined|\[object Object\]|NaN/.test(t)) return 'broken message: '+t;
    return null;
  },
  timer_leak: (c) => c.timers.live.size > 1 ? c.timers.live.size+' timers alive' : null,
  guardian_bypass: (c) => {
    if (!c.app.subject_id) return null;
    const pol = c.app.store.state.links[c.app.subject_id]?.policy;
    if (!pol) return 'a child with no guardian policy';
    if (!['OFF','EMOTES_ONLY','PRESETS_ONLY','PRESETS_AND_PHRASES','STRUCTURED_MESSAGES'].includes(pol.communication))
      return 'canon holds an unrecognised communication value: '+pol.communication;
    return null;
  },
  cross_child_report_leak: (c, ctx) => {
    for (const [player, expected] of Object.entries(ctx.reports ?? {})){
      const actual = safety.myReports(c.app.store, player).length;
      if (actual !== expected) return 'child '+player.slice(0,12)+' has '+actual+' reports, expected '+expected;
    }
    return null;
  },
  ended_session_resurrection: (c, ctx) => {
    for (const [sid, frozen] of Object.entries(ctx.dead ?? {})){
      const now = c.app.store.state.sessions[sid];
      if (!now) return 'an ended session vanished from canon: '+sid.slice(0,12);
      if (now.state === 'ACTIVE') return 'an ended session became ACTIVE again';
      if (JSON.stringify(now) !== frozen) return 'an ended session was modified';
    }
    return null;
  }
};
function observe(c, ctx, step){
  for (const [name, probe] of Object.entries(WATCH)){
    const finding = probe(c, ctx);
    assert.equal(finding, null, 'FINDING ['+name+'] at step '+step+': '+finding);
  }
}

test('NEGATIVE CONTROLS: the campaign can detect all six failure classes', () => {
  const c = loadClient();
  const me = newChild(c, 'Nova');
  // each control corrupts observed state and requires the matching probe to fire
  const s = c.app.store.state.sessions[me.session];
  const savedPlayer = c.app.player_id;
  c.app.player_id = 'ply_someone_else';
  assert.ok(WATCH.identity_substitution(c, {}), 'identity substitution would go unseen');
  c.app.player_id = savedPlayer;

  c.toasts.push('UNKNOWN_SESSION');
  assert.ok(WATCH.raw_error_leak(c), 'a raw code would go unseen');
  c.toasts.pop();

  c.timers.live.add(998); c.timers.live.add(999);
  assert.ok(WATCH.timer_leak(c), 'a timer leak would go unseen');
  c.timers.live.delete(998); c.timers.live.delete(999);

  const pol = c.app.store.state.links[me.subject].policy;
  const savedComm = pol.communication; pol.communication = 'ANYTHING';
  assert.ok(WATCH.guardian_bypass(c), 'a bypassed guardian value would go unseen');
  pol.communication = savedComm;

  assert.ok(WATCH.cross_child_report_leak(c, { reports:{ [me.player]: 3 } }),
    'a report-count discrepancy would go unseen');

  const frozen = JSON.stringify(s);
  s.state = 'ACTIVE';
  assert.ok(WATCH.ended_session_resurrection(c, { dead:{ [me.session]: frozen.replace('"ACTIVE"','"ENDED"') } }),
    'a resurrected session would go unseen');
  // and with nothing corrupted, every probe is silent
  observe(c, {}, 'baseline');
});

test('QUIET SOAK: 1200 mixed transitions, six invariants after every one', () => {
  const c = loadClient();
  const r = rng(20260916);
  const ctx = { reports:{}, dead:{}, expectPlayer:null };
  let current = null;
  for (let step = 1; step <= 1200; step++){
    const roll = r();
    if (!c.app.session_id || roll < 0.03){
      // repeated child creation and destruction, including rapid switching
      if (c.app.session_id && r() < 0.5){
        const sid = c.app.session_id;
        c.ui.endSession();
        ctx.dead[sid] = JSON.stringify(c.app.store.state.sessions[sid]);
      }
      c.ui.switchExplorer();
      current = newChild(c, 'Cub'+'x'.repeat(1 + (step % 5)), 6 + Math.floor(r()*6));
      ctx.expectPlayer = current.player;
      ctx.reports[current.player] = 0;
    } else if (roll < 0.10){
      // guardian policy changes DURING interaction
      const modes = ['OFF','EMOTES_ONLY','PRESETS_ONLY','PRESETS_AND_PHRASES','STRUCTURED_MESSAGES'];
      c.ui.setComm(modes[Math.floor(r()*modes.length)]);
      if (r() < 0.3) c.ui.togglePlay();
    } else if (roll < 0.16){
      // forced error paths
      const junk = JUNK[Math.floor(r()*JUNK.length)];
      c.ui.goZone(junk); c.ui.walk(junk); c.ui.useObject(junk, junk); c.ui.helpTopic(junk);
    } else if (roll < 0.22 && current){
      c.ui.reportSomething('SOMETHING_ELSE');
      if (c.app.store.state.sessions[c.app.session_id]?.state === 'ACTIVE')
        ctx.reports[current.player] = safety.myReports(c.app.store, current.player).length;
    } else if (roll < 0.30){
      // lifecycle interruption: act mid-arrival, then skip
      c.ui.goZone(ZONES[Math.floor(r()*ZONES.length)]);
      c.ui.skipArrival();
    } else {
      const acts = [() => c.ui.goZone(ZONES[Math.floor(r()*ZONES.length)]),
        () => c.ui.openHelp(), () => c.ui.emote(), () => c.ui.hqBoard(),
        () => c.ui.towerLook(), () => c.ui.hhClaims(), () => c.ui.stShowbill(),
        () => c.ui.arenaOffer(), () => c.ui.myReports(), () => c.ui.checkWellbeing(),
        () => c.ui.pickGuest('ply_synth_leo'), () => c.ui.say('p_hello'),
        () => c.ui.showTab(['world','lion','parent'][Math.floor(r()*3)])];
      acts[Math.floor(r()*acts.length)]();
    }
    observe(c, ctx, step);
  }
  // the run genuinely exercised what it claims
  assert.ok(Object.keys(ctx.dead).length >= 3, 'sessions were ended and watched: '+Object.keys(ctx.dead).length);
  assert.ok(Object.keys(ctx.reports).length >= 5, 'several children existed: '+Object.keys(ctx.reports).length);
  assert.ok(c.toasts.length > 300, 'the world kept answering: '+c.toasts.length);
  assert.ok(c.timers.live.size <= 1);
});

test('QUIET SOAK: a second seed, so the result is not one lucky sequence', () => {
  const c = loadClient();
  const r = rng(77777);
  const ctx = { reports:{}, dead:{}, expectPlayer:null };
  let current = newChild(c, 'Nova');
  ctx.expectPlayer = current.player; ctx.reports[current.player] = 0;
  for (let step = 1; step <= 600; step++){
    const roll = r();
    if (roll < 0.05){
      const sid = c.app.session_id;
      if (sid){ c.ui.endSession(); ctx.dead[sid] = JSON.stringify(c.app.store.state.sessions[sid]); }
      c.ui.switchExplorer();
      current = newChild(c, 'Cub'+'y'.repeat(1 + (step % 4)), 7);
      ctx.expectPlayer = current.player; ctx.reports[current.player] = 0;
    } else if (roll < 0.12){
      c.ui.setComm(r() < 0.5 ? 'OFF' : 'PRESETS_ONLY');
    } else {
      c.ui.goZone(ZONES[Math.floor(r()*ZONES.length)]);
      if (r() < 0.4) c.ui.emote();
      if (r() < 0.2) c.ui.say('p_hello');
    }
    observe(c, ctx, 'seed2:'+step);
  }
  assert.ok(c.toasts.length > 100);
});
