// LL-SUPERBUILD §013 — THE LANGUAGE BRIDGE, MADE PERCEIVABLE.
// This is GOVERNED PRESET MAPPING, not live translation. The café already
// rendered into the listener's language; the child was never told.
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
  c.ui.setComm('PRESETS_ONLY');
  return c;
}
const last = c => c.toasts[c.toasts.length-1] || '';

test('BEING UNDERSTOOD IS VISIBLE — the child is told what was heard', () => {
  const c = childInCafe();
  c.ui.pickGuest('ply_synth_saga');
  c.ui.say('p_hello');
  assert.match(last(c), /Saga heard/i, 'the child is not told they were understood');
  assert.match(last(c), /Hej!/, 'the rendered phrase is not shown');
  assert.match(last(c), /Swedish/i, 'the language is not named');
  assert.equal(c.app.lastBubble.receiver_language, 'sv');
});

test('EVERY GUEST LANGUAGE ROUTES THROUGH THE GOVERNED PHRASEBOOK', () => {
  const c = childInCafe();
  const cafe = require('../src/core/cafe');
  for (const g of cafe.SYNTHETIC_GUESTS){
    c.ui.pickGuest(g.player_id);
    c.ui.say('p_hello');
    assert.equal(c.app.lastBubble.receiver_language, g.lang, g.displayName+' got the wrong language');
    assert.equal(c.app.lastBubble.provenance, 'PRESET_CATALOG', 'provenance must be preserved');
    assert.equal(c.app.lastBubble.synthetic, true, 'a pretend friend must be labelled');
    assert.ok(last(c).includes(g.displayName), 'the listener is not named');
  }
});

test('THIS IS PRESET MAPPING, NOT LIVE TRANSLATION', () => {
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  const seg = app.slice(app.indexOf('  say(presetId){'), app.indexOf('  emote(){'));
  // no claim of translating arbitrary text, and no free-text path
  assert.ok(!/translat/i.test(seg), 'the client claims translation');
  assert.ok(!/<input|prompt\(/i.test(seg), 'a free-text speech path exists');
  assert.match(seg, /L\.cafe\.sendPreset/, 'speech must go through the governed preset path');
  // the renderer is a CLOSED phrasebook keyed by preset id
  const lb = require('../src/policy/communication');
  assert.ok(Array.isArray(lb.PRESETS) && lb.PRESETS.length >= 5);
  const r = lb.renderPreset('p_hello','sv');
  assert.ok(r.ok, 'a declared preset must render');
  assert.equal(lb.renderPreset('anything the child types','sv').ok, false,
    'arbitrary text must NOT render');
});

test('SAFETY MEANING SURVIVES THE BRIDGE', () => {
  const lb = require('../src/policy/communication');
  // a refusal must never come back as permission, in any supported language
  for (const lang of ['en','sv','ar']){
    const bad = lb.renderPreset('p_definitely_not_a_preset', lang);
    assert.equal(bad.ok, false, 'an unsupported preset rendered in '+lang);
    assert.ok(!bad.text, 'a failed render produced text in '+lang);
  }
  // and a governed preset keeps its identity across languages
  const en = lb.renderPreset('p_hello','en'), sv = lb.renderPreset('p_hello','sv');
  assert.ok(en.ok && sv.ok);
  assert.notEqual(en.text, sv.text, 'the bridge did not actually render');
});

test('GUARDIAN AUTHORITY STILL BITES ON SPEECH', () => {
  const c = childInCafe();
  c.ui.pickGuest('ply_synth_saga');
  c.ui.setComm('OFF');
  const before = c.app.lastBubble;
  c.ui.say('p_hello');
  assert.equal(c.app.lastBubble, before, 'speech went through with communication OFF');
  assert.ok(!/Hej/.test(last(c)), 'a rendered phrase leaked while communication was off');
});

test('NEGATIVE CONTROL: the detector observes the bridge going silent', () => {
  const c = childInCafe();
  c.ui.pickGuest('ply_synth_saga');
  const real = c.L.cafe.sendPreset;
  try {
    c.L.cafe.sendPreset = () => ({ delivered_to:'Saga', rendered_text:null, receiver_language:'sv' });
    const n = c.toasts.length;
    c.ui.say('p_hello');
    assert.ok(!/heard/.test(c.toasts.slice(n).join(' ')), 'a silent bridge still claimed to be heard');
  } finally { c.L.cafe.sendPreset = real; }
  c.ui.say('p_hello');
  assert.match(last(c), /Hej!/, 'the fixture was not restored');
});
