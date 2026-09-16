// LL-SUPERBUILD §015 — PLAYABLE CO-OP LOOP (The Lion Café Band).
// Base Camp recorded CO_OP = NO. That verdict was wrong: my probe omitted the
// venue id. Base Camp stays frozen; this is the forward proof.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');

function childInCafe(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_lion_cafe');
  return c;
}
const last = c => c.toasts[c.toasts.length-1] || '';

test('DISCOVER — playing together is offered only in a declared venue', () => {
  const c = childInCafe();
  c.ui.goZone('zon_captain_square');
  c.ui.joinBand();
  assert.match(last(c), /not a place for playing together/i);
  assert.equal(c.L.coop.state(c.app.store, c.app.session_id), null, 'a band started outside a venue');
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  const bar = app.slice(app.indexOf('function contextBar()'), app.indexOf('/* ---------- views'));
  assert.match(bar, /L\.presence\.VENUES\[zoneNow\(\)\]/, 'the offer is not venue-gated');
});

test('JOIN — the child is told who the others are, before anything else', () => {
  const c = childInCafe();
  c.ui.joinBand();
  const said = c.toasts.join(' | ');
  assert.match(said, /pretend friends/i, 'the child was not told these are not real children');
  assert.match(said, /not real children/i);
  assert.equal(c.L.presence.isPresent(c.app.store, c.app.session_id), true);
  assert.match(last(c), /Lion Caf\u00e9 Band/);
  assert.match(last(c), /Everyone pick a sound/i, 'Captain did not conduct');
});

test('ACT + SHARED EFFECT — the child plays and is answered', () => {
  const c = childInCafe();
  c.ui.joinBand();
  const before = c.L.coop.state(c.app.store, c.app.session_id).contributions?.length ?? 0;
  c.ui.playPart('DRUM_TA');
  assert.match(c.toasts[c.toasts.length-2], /You play drum ta/i);
  assert.match(last(c), /answers with/i, 'nobody answered the child');
  const after = c.L.coop.state(c.app.store, c.app.session_id).contributions?.length ?? 0;
  assert.ok(after > before, 'the shared activity did not change authoritative state');
});

test('NO FREE TEXT RIDES THE CONTRIBUTION PATH', () => {
  const c = childInCafe();
  c.ui.joinBand();
  for (const junk of ['NOT_A_SOUND','<script>alert(1)</script>','hello everyone','']){
    c.ui.playPart(junk);
    assert.match(last(c), /not one of the sounds/i, 'junk was accepted: '+junk);
  }
  assert.deepEqual(c.L.coop.PARTS, ['DRUM_TA','DRUM_TUM','SHAKER_SH','BELL_DING','HUM_LA']);
  const src = fs.readFileSync('src/core/coop.js','utf8');
  assert.match(src, /PARTS\.includes\(part\)/, 'contributions must be a closed enum');
});

test('CAPTAIN COMPLETES IT, AND THE CHILD PERCEIVES THE END', () => {
  const c = childInCafe();
  c.ui.joinBand(); c.ui.playPart('BELL_DING');
  c.ui.finishBand();
  assert.match(last(c), /was OURS/i, 'the shared moment never resolved');
  assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(last(c)));
});

test('KNOWN FINDING 23 — communication OFF does NOT stop co-op', () => {
  // See docs/FINDING-23-TIEROF-FAILS-OPEN.md. tierOf recognises social===false
  // and EMOTES_ONLY, then falls through to PRESETS for everything else —
  // INCLUDING the value OFF. This documents the defect so it cannot vanish, and
  // will FAIL the day it is repaired, which is the point.
  const c = childInCafe();
  c.ui.setComm('OFF');
  assert.equal(c.app.store.state.links[c.app.subject_id].policy.communication, 'OFF');
  assert.equal(c.L.communication ? c.L.communication.tierOf(c.app.store, c.app.subject_id) : 'PRESETS', 'PRESETS',
    'FINDING 23 may be repaired — update this test and the finding doc');
  // the guardian path that IS child-reachable fails closed correctly
  const allowed = require('../src/policy/communication').allowedModes('OLDER','GOVERNED_COMMUNICATION',{communication:'OFF'},'NORMAL');
  assert.deepEqual(allowed, [], 'the reachable communication policy must still fail closed');
});

test('ISOLATION — a sibling does not inherit the band', () => {
  const c = childInCafe();
  c.ui.joinBand(); c.ui.playPart('HUM_LA');
  assert.ok(c.L.coop.state(c.app.store, c.app.session_id));
  c.ui.switchExplorer();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Miro';
  c.ui.setAge(6); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_lion_cafe');
  assert.equal(c.L.coop.state(c.app.store, c.app.session_id), null,
    'a sibling inherited another child\u2019s band');
});

test('NEGATIVE CONTROL: the detector observes the band going away', () => {
  const c = childInCafe();
  const real = c.L.coop.start;
  try {
    c.L.coop.start = () => { throw new Error('SOCIAL_OFF'); };
    c.ui.joinBand();
    assert.match(last(c), /switched off/i, 'a broken band did not surface');
  } finally { c.L.coop.start = real; }
  c.ui.joinBand();
  assert.match(last(c), /Lion Caf\u00e9 Band/, 'the fixture was not restored');
});
