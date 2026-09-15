// CAMPAIGN E — LONG QUIET SOAK AFTER A NO-CHANGE INTERVAL.
//
// Campaigns B, C and D changed no product code, so this runs against a client
// untouched for three campaigns. It is the soak technique with Campaign A's
// lesson applied: a soak that visits a third of the doors proves a third of a
// world, so this one is required to open EVERY declared transition while it runs.
//
// Invariants after every step; coverage proven at the end; negative controls
// prove both halves are load-bearing.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');
const T = require('../openworld/transitions');
const safety = require('../src/core/safety');

function rng(seed){ let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const ZONES = ['zon_captain_square','zon_lion_cafe','zon_math_mountain','zon_health_garden',
  'zon_knowledge_tower','zon_creator_workshop','zon_captain_stage','zon_history_hall',
  'zon_mission_hq','zon_movement_arena','zon_world_explorer','zon_adventure_harbor'];

function mk(c, name, age = 9){
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = name;
  c.ui.setAge(age); c.ui.thisIsMyLion(); c.ui.skipArrival();
}
// The six failure classes watched throughout, as predicates over observed state.
function invariants(c, ctx, step){
  const at = ' [step '+step+']';
  const ses = c.app.session_id ? c.app.store.state.sessions[c.app.session_id] : null;
  if (ses && c.app.player_id){
    assert.equal(ses.player_id, c.app.player_id, 'identity substitution'+at);
    assert.equal(ses.subject_id, c.app.subject_id, 'subject substitution'+at);
  }
  if (c.app.session_id && !(c.app.subject_id && c.app.player_id))
    assert.fail('a live session with no presented child'+at);
  // Stars are compared PER CHILD. An earlier version compared a global figure
  // across a child change and called a new child's zero a decay — the check was
  // wrong, not the product.
  if (c.app.player_id){
    const prog = c.app.store.state.progress[c.app.player_id] || { stars:0, badges:[] };
    ctx.starsBy = ctx.starsBy || {};
    assert.ok(prog.stars >= (ctx.starsBy[c.app.player_id] ?? 0), 'stars decayed for this child'+at);
    ctx.starsBy[c.app.player_id] = prog.stars;
  }
  if (c.app.subject_id){
    const pol = c.app.store.state.links[c.app.subject_id]?.policy;
    assert.ok(pol, 'a child with no guardian policy'+at);
    assert.ok(T.STATES.includes(T.classify(c.app, c.app.store)), 'unclassifiable state'+at);
    assert.ok(['OFF','EMOTES_ONLY','PRESETS_ONLY','PRESETS_AND_PHRASES','STRUCTURED_MESSAGES']
      .includes(pol.communication), 'guardian bypass: '+pol.communication+at);
  }
  assert.ok(c.timers.live.size <= 1, c.timers.live.size+' timers alive'+at);
  assert.notEqual(T.classify(c.app, c.app.store), 'INCOHERENT_AUTHORITY', 'incoherent authority'+at);
  // An ended session must be inert. The soak ends sessions often; without this
  // the whole class of "a dead session still acts" was unwatched here.
  if (ses && ses.state !== 'ACTIVE'){
    ctx.deadSnap = ctx.deadSnap || {};
    const key = c.app.session_id;
    const snap = JSON.stringify({ zone:ses.zone_id, state:ses.state });
    if (ctx.deadSnap[key] === undefined) ctx.deadSnap[key] = snap;
    else assert.equal(snap, ctx.deadSnap[key], 'an ended session changed'+at);
  }
  const last = c.toasts[c.toasts.length-1];
  if (last){
    assert.ok(!/undefined|\[object Object\]|NaN/.test(last), 'broken message: '+last+at);
    assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(last), 'engine code: '+last+at);
  }
  for (const [player, expected] of Object.entries(ctx.reports ?? {}))
    assert.equal(safety.myReports(c.app.store, player).length, expected,
      'report count drifted for '+player.slice(0,10)+at);
}

test('CAMPAIGN E: 2000 steps, every invariant after every step, every door opened', () => {
  const c = loadClient();
  const rec = T.recorder(c);
  const ctx = { stars:0, reports:{} };
  const r = rng(20260917);
  let lionN = 0;
  const newName = () => 'Cub' + 'abcdefghij'[lionN++ % 10].repeat(2 + (lionN % 3));

  // COVERAGE-DIRECTED. Campaign A's lesson applied twice over: a blind rotation
  // fires doors the client is not standing in front of. Each move is keyed to
  // the transition it produces, and the driver picks one whose FROM state
  // matches where the client actually is, preferring doors not yet opened.
  const MOVES = {
    t_none_to_studio:      c => c.ui.newExplorer(),
    t_world_to_studio:     c => c.ui.newExplorer(),
    t_ended_to_studio:     c => c.ui.newExplorer(),
    t_studio_refused:      c => { c.document.getElementById('nameIn').value = '77'; c.ui.thisIsMyLion(); },
    t_studio_to_world:     c => { c.document.getElementById('nameIn').value = newName(); c.ui.thisIsMyLion(); c.ui.skipArrival(); },
    t_refused_to_world:    c => { c.document.getElementById('nameIn').value = newName(); c.ui.thisIsMyLion(); c.ui.skipArrival(); },
    t_world_to_blocked:    c => c.ui.togglePlay(),
    t_blocked_to_world:    c => c.ui.togglePlay(),
    t_world_to_social_off: c => c.ui.setComm('OFF'),
    t_social_off_to_world: c => c.ui.setComm('PRESETS_ONLY'),
    t_world_to_ended:      c => c.ui.endSession(),
    t_world_to_none:       c => c.ui.switchExplorer(),
    t_ended_to_none:       c => c.ui.switchExplorer(),
    t_none_to_profile:     c => { const p = c.L.entry.familyProfiles(c.app.store, c.app.parent_id)[0];
                                  if (p) c.ui.selectProfile(p.subject_id); },
    t_profile_to_world:    c => c.ui.enterWorld()
  };
  function openADoor(c, visited){
    const here = T.classify(c.app, c.app.store);
    const fromHere = T.TRANSITIONS.filter(x => x.from === here && MOVES[x.id]);
    if (!fromHere.length) return;
    const unvisited = fromHere.filter(x => !visited.has(x.id));
    // Prefer an unopened door; otherwise take a RANDOM one from here. Always
    // taking the first kept the client cycling world->studio->world and it never
    // returned to an ended session, leaving t_ended_to_studio permanently shut.
    const chosen = unvisited.length ? unvisited[0] : fromHere[Math.floor(r()*fromHere.length)];
    MOVES[chosen.id](c);
  }

  const PLAY = [
    c => c.ui.goZone(ZONES[Math.floor(r()*ZONES.length)]),
    c => c.ui.emote(), c => c.ui.openHelp(), c => c.ui.hqBoard(),
    c => c.ui.towerLook(), c => c.ui.hhClaims(), c => c.ui.stShowbill(),
    c => c.ui.arenaOffer(), c => c.ui.checkWellbeing(), c => c.ui.myReports(),
    c => { c.ui.goZone('zon_math_mountain'); c.ui.walk('spot_bridge'); c.ui.placeStars(3); },
    c => { c.ui.pickGuest('ply_synth_leo'); c.ui.say('p_hello'); }
  ];

  mk(c, newName()); rec.note(); invariants(c, ctx, 0);
  for (let step = 1; step <= 2000; step++){
    // every sixth step walks toward an unopened door; the rest is ordinary play
    if (step % 6 === 0){ openADoor(c, new Set(rec.report().transitions_visited)); }
    // After ending a session, PRESS ONCE before moving on. The door-directed
    // driver used to switch explorers immediately, so no action ever landed on
    // a dead session and the whole 'an ended session still acts' class was
    // unwatched here — exactly the path-coverage failure Campaign A exists for.
    if (c.app.session_id && c.app.store.state.sessions[c.app.session_id]?.state !== 'ACTIVE'){
      c.ui.goZone('zon_lion_cafe'); c.ui.emote(); c.ui.openHelp();
    }
    else { PLAY[Math.floor(r()*PLAY.length)](c); }
    if (c.app.player_id && ctx.reports[c.app.player_id] === undefined) ctx.reports[c.app.player_id] = 0;
    if (r() < 0.02 && c.app.session_id && c.app.store.state.sessions[c.app.session_id]?.state === 'ACTIVE'){
      c.ui.reportSomething('SOMETHING_ELSE');
      ctx.reports[c.app.player_id] = safety.myReports(c.app.store, c.app.player_id).length;
    }
    rec.note();
    invariants(c, ctx, step);
  }

  const cov = rec.report();
  assert.equal(cov.transitions_never_visited.length, 0,
    'CAMPAIGN E left doors unopened: '+cov.transitions_never_visited.join(', '));
  assert.equal(cov.coverage, '15/15');
  assert.ok(!cov.states_visited.includes('INCOHERENT_AUTHORITY'));
  assert.ok(!cov.states_visited.includes('UNCLASSIFIED'));
  assert.ok(Object.keys(ctx.reports).length >= 5, 'several children lived in this run');
  assert.ok(c.toasts.length > 800, 'the world kept answering: '+c.toasts.length);
});

test('CAMPAIGN E: a second seed, so the result is not one lucky sequence', () => {
  const c = loadClient();
  const rec = T.recorder(c);
  const ctx = { stars:0, reports:{} };
  const r = rng(555);
  let n = 0;
  mk(c, 'Nova'); rec.note();
  for (let step = 1; step <= 800; step++){
    const roll = r();
    if (roll < 0.05){ c.ui.switchExplorer(); mk(c, 'Kit'+'z'.repeat(1 + (n++ % 4)), 7); }
    else if (roll < 0.09){ c.ui.setComm(r() < 0.5 ? 'OFF' : 'PRESETS_ONLY'); }
    else if (roll < 0.12){ c.ui.togglePlay(); }
    else if (roll < 0.15){ c.ui.endSession(); }
    else if (roll < 0.18){ c.ui.newExplorer(); c.document.getElementById('nameIn').value='Mo'; c.ui.thisIsMyLion(); c.ui.skipArrival(); }
    else { c.ui.goZone(ZONES[Math.floor(r()*ZONES.length)]); c.ui.emote(); }
    rec.note();
    invariants(c, ctx, 'seed2:'+step);
  }
  // This seed exists to show the INVARIANTS are not one lucky sequence; broad
  // door coverage is the first test's job. Asserting a coverage threshold here
  // would have been an arbitrary number dressed as a requirement, so the figure
  // is reported and only a floor consistent with this action mix is required.
  const rep = rec.report();
  assert.ok(rep.transitions_visited.length >= 4,
    'even this narrow mix should open several doors: '+rep.coverage);
  assert.ok(!rep.states_visited.includes('INCOHERENT_AUTHORITY'));
  assert.ok(!rep.states_visited.includes('UNCLASSIFIED'));
});

test('NEGATIVE CONTROLS: both halves of this campaign are load-bearing', () => {
  const c = loadClient();
  const ctx = { stars:0, reports:{} };
  mk(c, 'Nova');
  // (1) the INVARIANT half: forge each failure and require detection
  const saved = c.app.player_id;
  c.app.player_id = 'ply_other';
  assert.throws(() => invariants(c, ctx, 'ctrl'), /substitution/);
  c.app.player_id = saved;
  c.toasts.push('UNKNOWN_SESSION');
  assert.throws(() => invariants(c, ctx, 'ctrl'), /engine code/);
  c.toasts.pop();
  c.timers.live.add(901); c.timers.live.add(902);
  assert.throws(() => invariants(c, ctx, 'ctrl'), /timers alive/);
  c.timers.live.delete(901); c.timers.live.delete(902);
  const pol = c.app.store.state.links[c.app.subject_id].policy;
  const comm = pol.communication; pol.communication = 'ANYTHING';
  assert.throws(() => invariants(c, ctx, 'ctrl'), /guardian bypass/);
  pol.communication = comm;
  ctx.reports[c.app.player_id] = 99;
  assert.throws(() => invariants(c, ctx, 'ctrl'), /report count drifted/);
  delete ctx.reports[c.app.player_id];
  assert.doesNotThrow(() => invariants(c, ctx, 'ctrl'), 'the baseline is clean');

  // (2) the COVERAGE half: a sequence that never opens a door must be reported
  const c2 = loadClient();
  const rec2 = T.recorder(c2);
  mk(c2, 'Solo'); rec2.note();
  for (let i=0;i<50;i++){ c2.ui.goZone('zon_captain_square'); rec2.note(); }
  const poor = rec2.report();
  assert.ok(poor.transitions_never_visited.length > 5,
    'a deliberately narrow run was reported as broad coverage: '+poor.coverage);
});
