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

test('GUARDIAN AUTHORITY — communication OFF means no band (FINDING 23 repaired)', () => {
  const cm = require('../src/core/communication');
  const c = childInCafe();
  c.ui.setComm('OFF');
  assert.equal(cm.tierOf(c.app.store, c.app.subject_id), 'OFF',
    'FINDING 23: tierOf must recognise OFF');
  c.ui.joinBand();
  assert.match(last(c), /switched off/i, 'a guardian setting did not stop co-op');
  assert.equal(c.L.coop.state(c.app.store, c.app.session_id), null);
});

test('EVERY DECLARED POLICY VALUE MAPS, AND ANYTHING ELSE FAILS CLOSED', () => {
  const cm = require('../src/core/communication');
  const parentA = require('../src/core/parentAuthority');
  const c = childInCafe();
  const pol = c.app.store.state.links[c.app.subject_id].policy;
  // every value the guardian may legitimately set has an explicit tier
  for (const v of parentA.POLICY_VALUES.communication){
    pol.communication = v;
    const tier = cm.tierOf(c.app.store, c.app.subject_id);
    assert.ok(['OFF','EMOTES','PRESETS'].includes(tier), v+' produced no tier');
    if (v === 'OFF') assert.equal(tier, 'OFF');
    if (v === 'EMOTES_ONLY') assert.equal(tier, 'EMOTES');
  }
  // anything unrecognised NARROWS authority rather than widening it
  for (const junk of ['SOMETHING_NEW','', null, undefined, 'presets_only', 42]){
    pol.communication = junk;
    assert.equal(cm.tierOf(c.app.store, c.app.subject_id), 'OFF',
      'an unrecognised setting widened authority: '+JSON.stringify(junk));
  }
  // and social:false still overrides everything
  pol.communication = 'STRUCTURED_MESSAGES'; pol.social = false;
  assert.equal(cm.tierOf(c.app.store, c.app.subject_id), 'OFF');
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
