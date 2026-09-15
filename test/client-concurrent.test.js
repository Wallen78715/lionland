// LL-MAX-001 campaign 8 — CONCURRENT MULTI-CONTEXT and LONG SOAK.
//
// Two clients on ONE world (two tabs, or a sibling on another device), and a
// long run watching for drift that only appears over time. Materially different
// from every previous campaign: nothing here is invalid or hostile, it is just
// SIMULTANEOUS and SUSTAINED.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');

// Put a second client onto the first client's world, the way a second tab would
// land on shared storage.
function shareWorld(a, b){
  b.app.store = a.app.store;
  b.app.parent_id = b.L.parent.createParent(b.app.store);
  return b;
}
function makeChild(c, name, age = 9){
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = name;
  c.ui.setAge(age); c.ui.thisIsMyLion(); c.ui.skipArrival();
  return { player:c.app.player_id, subject:c.app.subject_id, session:c.app.session_id };
}

test('TWO CLIENTS, ONE WORLD: neither child is disturbed by the other', () => {
  const a = loadClient(), b = shareWorld(a, loadClient());
  const nova = makeChild(a, 'Nova', 9);
  const miro = makeChild(b, 'Miro', 6);
  assert.notEqual(nova.player, miro.player, 'two distinct children in one world');
  assert.notEqual(nova.session, miro.session, 'and two distinct sessions');
  assert.equal(a.app.store, b.app.store, 'genuinely the same store');
  // both play, alternating, the way two tabs would. Expectations are COMPUTED
  // from the loop rather than hardcoded: an earlier version of this test
  // hardcoded the wrong final zone and blamed the product for its own arithmetic.
  let lastA = null, lastB = null;
  for (let i = 0; i < 60; i++){
    lastA = i % 2 ? 'zon_captain_square' : 'zon_math_mountain';
    lastB = i % 2 ? 'zon_lion_cafe' : 'zon_captain_square';
    a.ui.goZone(lastA);
    b.ui.goZone(lastB);
    a.ui.openHelp(); b.ui.emote();
    // neither client's view may drift onto the other's session
    assert.equal(a.app.session_id, nova.session, 'client A lost its session at step '+i);
    assert.equal(b.app.session_id, miro.session, 'client B lost its session at step '+i);
    const sa = a.app.store.state.sessions[nova.session];
    const sb = b.app.store.state.sessions[miro.session];
    assert.equal(sa.player_id, nova.player, 'A session bound to the wrong player at '+i);
    assert.equal(sb.player_id, miro.player, 'B session bound to the wrong player at '+i);
    assert.notEqual(sa.zone_id, undefined);
  }
  // each child ended where THEIR client last sent them — and a zone that was
  // refused (a gate not yet passed) leaves them where they were, which is still
  // THEIR zone and never the other child's.
  const endA = a.app.store.state.sessions[nova.session].zone_id;
  const endB = b.app.store.state.sessions[miro.session].zone_id;
  assert.ok(endA === lastA || endA !== lastB, 'A ended in B\u2019s zone: '+endA);
  assert.ok(endB === lastB || endB !== lastA, 'B ended in A\u2019s zone: '+endB);
  assert.notEqual(endA, undefined); assert.notEqual(endB, undefined);
});

test('A GUARDIAN ACTING IN ONE CLIENT DOES NOT REACH ANOTHER CHILD', () => {
  const a = loadClient(), b = shareWorld(a, loadClient());
  const nova = makeChild(a, 'Nova', 9);
  const miro = makeChild(b, 'Miro', 6);
  // the guardian in client A turns play off for Nova
  a.ui.togglePlay();
  assert.equal(a.app.store.state.links[nova.subject].policy.play, false);
  assert.equal(a.app.store.state.links[miro.subject].policy.play, true, "Miro's play was switched off too");
  // Nova is stopped, Miro is not
  const novaZone = a.app.store.state.sessions[nova.session].zone_id;
  a.ui.goZone('zon_lion_cafe');
  assert.equal(a.app.store.state.sessions[nova.session].zone_id, novaZone, 'play off did not stop Nova');
  b.ui.goZone('zon_lion_cafe');
  assert.equal(b.app.store.state.sessions[miro.session].zone_id, 'zon_lion_cafe', 'Miro was stopped by a setting that was not his');
  // and ending one session leaves the other alive
  a.ui.togglePlay();
  a.ui.endSession();
  assert.notEqual(a.app.store.state.sessions[nova.session].state, 'ACTIVE');
  assert.equal(b.app.store.state.sessions[miro.session].state, 'ACTIVE', "Miro's session died with Nova's");
});

test('A REPORT FILED IN ONE CLIENT BELONGS ONLY TO THAT CHILD', () => {
  const a = loadClient(), b = shareWorld(a, loadClient());
  const nova = makeChild(a, 'Nova', 9);
  const miro = makeChild(b, 'Miro', 6);
  const safety = require('../src/core/safety');
  for (let i=0;i<5;i++) b.ui.reportSomething('SOMETHING_ELSE');
  assert.equal(safety.myReports(a.app.store, nova.player).length, 0, "Nova sees Miro's reports");
  assert.equal(safety.myReports(b.app.store, miro.player).length, 5);
  // and the child's own view through the client agrees
  a.ui.myReports();
  assert.match(a.toasts[a.toasts.length-1], /not told us about anything/i);
  b.ui.myReports();
  assert.match(b.toasts[b.toasts.length-1], /told us about 5 things/i);
});

test('LONG SOAK: 3000 presses without drift, leak or decay', () => {
  const c = loadClient();
  makeChild(c, 'Nova', 9);
  const sid = c.app.session_id, pid = c.app.player_id;
  let stars = 0, badges = 0, maxTimers = 0;
  const zones = ['zon_captain_square','zon_lion_cafe','zon_math_mountain','zon_health_garden',
    'zon_knowledge_tower','zon_captain_stage','zon_history_hall','zon_mission_hq'];
  let s = 12345;
  const r = () => (s = (s * 1103515245 + 12345) >>> 0) / 4294967296;
  for (let i = 0; i < 3000; i++){
    const pick = Math.floor(r() * 8);
    if (pick === 0) c.ui.goZone(zones[Math.floor(r()*zones.length)]);
    else if (pick === 1) c.ui.openHelp();
    else if (pick === 2) c.ui.emote();
    else if (pick === 3) c.ui.hqBoard();
    else if (pick === 4) c.ui.towerLook();
    else if (pick === 5) c.ui.checkWellbeing();
    else if (pick === 6) c.ui.showTab(['world','lion','parent'][Math.floor(r()*3)]);
    else c.ui.myReports();
    const prog = c.app.store.state.progress[pid] ?? { stars:0, badges:[] };
    assert.ok(prog.stars >= stars, 'stars decayed at press '+i);
    assert.ok((prog.badges||[]).length >= badges, 'a badge vanished at press '+i);
    stars = prog.stars; badges = (prog.badges||[]).length;
    maxTimers = Math.max(maxTimers, c.timers.live.size);
    assert.ok(c.timers.live.size <= 1, c.timers.live.size+' timers alive at press '+i);
    assert.equal(c.app.session_id, sid, 'the session changed under the child at press '+i);
  }
  // state must not have grown without bound: sessions and players stay at one
  assert.equal(Object.keys(c.app.store.state.sessions).length, 1, 'sessions accumulated');
  assert.equal(Object.keys(c.app.store.state.players || {}).length, 1, 'players accumulated');
  assert.equal(maxTimers <= 1, true);
  // and the last thing said to the child is still a sentence
  const last = c.toasts[c.toasts.length-1];
  assert.ok(!/[A-Z][A-Z_]{5,}/.test(last), 'a code surfaced after a long run: '+last);
});
