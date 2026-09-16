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

test('EVERY LANGUAGE A CHILD CAN MEET IS COVERED BY EVERY PRESET', () => {
  // renderPreset falls back to English SILENTLY and still reports ok:true. That
  // is defensible for delivery — better English than nothing — but the client
  // names the language to the child ("Saga heard 'Hej!' in Swedish"). If a guest
  // ever spoke a language no preset covers, the child would be told a phrase was
  // heard in a language it was never rendered into. No such guest exists today;
  // this makes adding one impossible without also adding the phrases.
  const pc = require('../src/policy/communication');
  const cafe = require('../src/core/cafe');
  const spoken = [...new Set(cafe.SYNTHETIC_GUESTS.map(g => g.lang))];
  assert.ok(spoken.length >= 2, 'the cafe should be multilingual');
  for (const lang of spoken)
    for (const preset of pc.PRESETS)
      assert.ok(preset.text[lang],
        preset.id+' has no '+lang+' phrase, but a guest speaks it — a child would be '
        +'told they were heard in '+lang+' when they were heard in English');
});

test('THE ENGLISH FALLBACK IS DELIVERY, NOT A TRANSLATION CLAIM', () => {
  const pc = require('../src/policy/communication');
  // an unsupported language still delivers — that is deliberate
  const de = pc.renderPreset('p_hello','de');
  assert.equal(de.ok, true, 'delivery should not fail for an unknown language');
  assert.equal(de.text, pc.PRESETS.find(p=>p.id==='p_hello').text.en,
    'the fallback should be the English phrase');
  // but nothing anywhere may claim it was rendered INTO that language
  assert.ok(!de.rendered_lang || de.rendered_lang === 'en',
    'the fallback claims to be a language it is not');
});

test('FINDING 29 — a refusal names the setting the grown-up actually chose', () => {
  // One engine error, two different guardian settings. Saying "emotes only" when
  // a grown-up chose OFF tells a child something untrue about their own parent.
  const cases = [
    ['OFF',         /chatting switched off/i, /emotes only/i],
    ['EMOTES_ONLY', /emotes only/i,           /chatting switched off/i]
  ];
  for (const [setting, expected, forbidden] of cases){
    const c = childInCafe();
    c.app.store.state.links[c.app.subject_id].policy.communication = setting;
    c.ui.pickGuest('ply_synth_saga');
    const n = c.toasts.length;
    c.ui.say('p_hello');
    const said = c.toasts.slice(n)[0] || '';
    assert.match(said, expected, setting+' was described wrongly: '+said);
    assert.ok(!forbidden.test(said), setting+' was described as the other setting: '+said);
  }
});

test('ONLY THE EMOTES-ONLY CASE INVITES A WAVE', () => {
  // Under OFF a wave reaches nobody — the emote path says so itself — so
  // pointing a child at one would send them somewhere quiet on purpose.
  const c = childInCafe();
  c.app.store.state.links[c.app.subject_id].policy.communication = 'OFF';
  c.ui.pickGuest('ply_synth_saga');
  const n = c.toasts.length;
  c.ui.say('p_hello');
  assert.ok(!/try a wave/i.test(c.toasts.slice(n)[0] || ''),
    'a child with chatting off was invited to wave at nobody');
  // and emotes are NOT a bypass: with OFF a wave reaches no one
  const pc = require('../src/policy/communication');
  assert.deepEqual(pc.allowedModes('MIDDLE','GOVERNED_COMMUNICATION',{communication:'OFF'},'NORMAL'), [],
    'OFF now allows a communication mode');
  const app = require('node:fs').readFileSync('dist/first-playable-app.js','utf8');
  const seg = app.slice(app.indexOf('  emote(){'), app.indexOf('  emote(){') + 700);
  assert.match(seg, /quiet square/i, 'a wave under OFF no longer goes to a quiet square');
});

test('A MISSING PHRASE IS NOT A MISSING FRIEND', () => {
  // Third instance of the FINDING 29/30 class, caught in the same audit: one
  // message for two causes. Not child-reachable today because presets come from
  // buttons, so this was fixed as a latent mismatch rather than recorded as a
  // finding — the distinction between a defect that EXISTS and one that is one
  // plausible edit away.
  const c = childInCafe();
  c.ui.pickGuest('ply_not_a_guest');
  let n = c.toasts.length; c.ui.say('p_hello');
  assert.match(c.toasts.slice(n)[0] || '', /friend is not here/i);
  c.ui.pickGuest('ply_synth_saga');
  n = c.toasts.length; c.ui.say('p_not_a_preset');
  const said = c.toasts.slice(n)[0] || '';
  assert.match(said, /way of saying it/i, 'a missing phrase still blames the friend: '+said);
  assert.ok(!/friend is not here/i.test(said), 'a present friend was reported absent');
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
