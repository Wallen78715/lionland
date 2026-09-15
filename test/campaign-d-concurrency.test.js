// CAMPAIGN D — COMPOSED MULTI-CHILD / MULTI-GUARDIAN CONCURRENCY.
//
// Campaign 8 ran two clients on one store under ONE guardian, alternating
// cleanly. This adds what it never had: TWO FAMILIES on one device, operations
// interleaved mid-flow, and invariants checked across EVERY child after EVERY
// step rather than only the one that acted.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');
const safety = require('../src/core/safety');

// Put a client onto an existing world under its OWN guardian — a second family
// sharing the same device.
function joinWorld(host, guardianOf){
  const c = loadClient();
  c.app.store = host.app.store;
  c.app.parent_id = guardianOf ?? c.L.parent.createParent(c.app.store);
  return c;
}
function mk(c, name, age = 9){
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = name;
  c.ui.setAge(age); c.ui.thisIsMyLion(); c.ui.skipArrival();
  return { name, player:c.app.player_id, subject:c.app.subject_id,
           session:c.app.session_id, guardian:c.app.parent_id };
}
// Everything about a child that another child's actions must never touch.
function snapshot(store, who){
  return JSON.stringify({
    session: store.state.sessions[who.session],
    policy: store.state.links[who.subject]?.policy,
    progress: store.state.progress[who.player] ?? null,
    reports: safety.myReports(store, who.player).length,
    objects: Object.entries(store.state.objects ?? {}).filter(([k]) => k.startsWith(who.player)).length,
    collections: store.state.collections?.[who.player] ?? null
  });
}
function checkAll(store, children, acting, step){
  for (const who of children){
    if (who.name === acting) continue;
    assert.equal(snapshot(store, who), who._snap,
      'step '+step+': '+acting+' acting changed '+who.name+"'s world");
  }
}
function resnap(store, children){ for (const w of children) w._snap = snapshot(store, w); }

test('TWO FAMILIES ON ONE DEVICE: a guardian reaches only their own children', () => {
  const famA = loadClient();
  const a1 = mk(famA, 'Nova', 9);
  const famAsecond = joinWorld(famA, famA.app.parent_id);   // same guardian, second child
  const a2 = mk(famAsecond, 'Miro', 6);
  const famB = joinWorld(famA);                              // a DIFFERENT guardian
  const b1 = mk(famB, 'Sanne', 8);
  const store = famA.app.store;
  assert.notEqual(famA.app.parent_id, famB.app.parent_id, 'two distinct guardians');
  assert.equal(store.state.links[a1.subject].parent_id, a1.guardian);
  assert.equal(store.state.links[b1.subject].parent_id, b1.guardian);

  const children = [a1, a2, b1]; resnap(store, children);
  // guardian A switches play off — it must reach both of A's children? No: the
  // control is per CHILD, so it reaches only the child that client presents.
  famA.ui.togglePlay();
  assert.equal(store.state.links[a1.subject].policy.play, false, "guardian A's own child was not affected");
  assert.equal(store.state.links[a2.subject].policy.play, true, 'a sibling was switched off by proxy');
  assert.equal(store.state.links[b1.subject].policy.play, true, "another FAMILY's child was switched off");
  // guardian B cannot reach family A at all, even by aiming directly
  assert.throws(() => famB.L.parent.setPolicy(store, famB.app.parent_id, a1.subject, { play:false }),
    /UNAUTHORIZED/, 'a guardian reached another family\u2019s child');
  assert.equal(store.state.links[a1.subject].policy.play, false, 'and nothing changed by the attempt');
});

test('INTERLEAVED OPERATIONS: 300 steps, every child checked after every step', () => {
  const host = loadClient();
  const nova = mk(host, 'Nova', 9);
  const c2 = joinWorld(host, host.app.parent_id);
  const miro = mk(c2, 'Miro', 6);
  const c3 = joinWorld(host);
  const sanne = mk(c3, 'Sanne', 8);
  const store = host.app.store;
  const actors = [{ c:host, who:nova }, { c:c2, who:miro }, { c:c3, who:sanne }];
  const children = [nova, miro, sanne];
  let s = 31337;
  const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const ZONES = ['zon_captain_square','zon_lion_cafe','zon_math_mountain','zon_knowledge_tower','zon_health_garden'];

  for (let step = 1; step <= 300; step++){
    resnap(store, children);
    const pick = actors[Math.floor(r()*actors.length)];
    const roll = r();
    if (roll < 0.12){ pick.c.ui.setComm(r() < 0.5 ? 'OFF' : 'PRESETS_ONLY'); }
    else if (roll < 0.20){ pick.c.ui.togglePlay(); }
    else if (roll < 0.26){ pick.c.ui.reportSomething('SOMETHING_ELSE'); }
    else if (roll < 0.30){ pick.c.ui.endSession(); }
    else if (roll < 0.36){ pick.c.ui.goZone('zon_math_mountain'); pick.c.ui.walk('spot_bridge'); pick.c.ui.placeStars(3); }
    else { pick.c.ui.goZone(ZONES[Math.floor(r()*ZONES.length)]); pick.c.ui.emote(); pick.c.ui.openHelp(); }
    checkAll(store, children, pick.who.name, step);
    // and every child's session still belongs to that child
    for (const a of actors){
      if (!a.c.app.session_id) continue;
      const ses = store.state.sessions[a.c.app.session_id];
      if (!ses) continue;
      assert.equal(ses.player_id, a.c.app.player_id, 'step '+step+': a client drifted onto another session');
    }
  }
  // each child kept their own reports
  const counts = children.map(w => safety.myReports(store, w.player).length);
  assert.equal(counts.reduce((a,b)=>a+b,0), Object.keys(store.state.safetyReports ?? {}).length,
    'reports went missing or were double-counted across children');
});

test('A GUARDIAN ENDING ONE SESSION MID-FLOW LEAVES THE OTHERS UNTOUCHED', () => {
  const host = loadClient();
  const nova = mk(host, 'Nova', 9);
  const c2 = joinWorld(host, host.app.parent_id);
  const miro = mk(c2, 'Miro', 6);
  const store = host.app.store;
  // Miro is mid-adventure when Nova's guardian ends Nova's session
  c2.ui.goZone('zon_captain_square'); c2.ui.goZone('zon_math_mountain'); c2.ui.walk('spot_bridge');
  const miroBefore = snapshot(store, miro);
  host.ui.endSession();
  assert.notEqual(store.state.sessions[nova.session].state, 'ACTIVE');
  assert.equal(snapshot(store, miro), miroBefore, "ending Nova's session touched Miro");
  // Miro finishes what he was doing
  c2.ui.placeStars(3);
  assert.equal(c2.L.objects.objectState(store, miro.player, 'obj_star_bridge'), 'REPAIRED',
    'Miro could not finish after a sibling\u2019s session ended');
  // and Nova's ended session is still inert however hard her client is pressed
  const novaAfter = snapshot(store, nova);
  for (let i=0;i<20;i++){ host.ui.goZone('zon_lion_cafe'); host.ui.placeStars(3); host.ui.reportSomething('SCARY'); }
  assert.equal(snapshot(store, nova), novaAfter, 'an ended session was revived by pressing');
});

test('NEGATIVE CONTROLS: this campaign can detect each failure it watches for', () => {
  const host = loadClient();
  const nova = mk(host, 'Nova', 9);
  const c2 = joinWorld(host, host.app.parent_id);
  const miro = mk(c2, 'Miro', 6);
  const store = host.app.store;
  const children = [nova, miro]; resnap(store, children);

  // cross-child mutation would be caught
  store.state.progress[miro.player] = { stars:99, badges:['forged'], grants:{} };
  assert.throws(() => checkAll(store, children, 'Nova', 'control'), /changed Miro/);
  delete store.state.progress[miro.player];
  resnap(store, children);
  assert.doesNotThrow(() => checkAll(store, children, 'Nova', 'control'));

  // a client drifting onto another child's session would be caught
  const drifted = c2.app.session_id;
  c2.app.session_id = nova.session;
  const ses = store.state.sessions[c2.app.session_id];
  assert.notEqual(ses.player_id, c2.app.player_id, 'the drift fixture is real');
  c2.app.session_id = drifted;

  // a report attributed to the wrong child would be caught by the count check
  const before = safety.myReports(store, nova.player).length;
  c2.ui.reportSomething('SOMETHING_ELSE');
  assert.equal(safety.myReports(store, nova.player).length, before, 'a report leaked to another child');
  assert.ok(safety.myReports(store, miro.player).length > 0, 'and the right child has it');
});
