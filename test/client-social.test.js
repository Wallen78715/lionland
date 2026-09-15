// CLIENT REALITY-001 §8/§13 — the social surface and cross-child isolation,
// audited THROUGH THE SCREEN.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');

function child(c, name, opts = {}){
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = name;
  c.ui.setAge(opts.age ?? 9);
  if (opts.fur) c.ui.pick('fur', opts.fur);
  if (opts.flag) c.ui.pickFlag(opts.flag);
  c.ui.thisIsMyLion(); c.ui.skipArrival();
  return c;
}

test('CROSS-CHILD ISOLATION AT THE SCREEN: nothing of one child survives a switch', () => {
  const c = loadClient();
  child(c, 'Nova', { fur:'copper', flag:'KE' });
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_lion_cafe');
  c.ui.pickGuest('ply_synth_leo');
  c.ui.openHelp();
  const nova = { name:c.app.name, fur:c.app.look.fur, flag:c.app.flag,
    guest:c.app.cafeGuest, help:c.app.helpPanel, subject:c.app.subject_id };
  assert.equal(nova.name, 'Nova');
  assert.equal(nova.flag, 'KE', 'a country flag is personal');
  // the button a family actually presses
  c.ui.switchExplorer();
  assert.notEqual(c.app.name, nova.name, 'the next child must not see a name that is not theirs');
  assert.notEqual(c.app.look.fur, nova.fur, 'nor a lion that is not theirs');
  assert.equal(c.app.flag, null, 'nor a country flag that is not theirs');
  assert.equal(c.app.cafeGuest, null, 'nor a chosen friend');
  assert.equal(c.app.helpPanel, null, 'nor an open help panel');
  assert.equal(c.app.session_id, null);
  assert.equal(c.app.subject_id, null);
  // and the second child genuinely starts clean, end to end
  child(c, 'Miro', { age:6 });
  assert.equal(c.app.name, 'Miro');
  assert.notEqual(c.app.subject_id, nova.subject);
  assert.notEqual(c.app.player_id, null);
  // engine isolation still holds underneath: two distinct children exist
  const subjects = Object.keys(c.app.store.state.subjects || {});
  assert.ok(subjects.length >= 2, 'both children exist in canon');
});

test('AN EMOTE MAY NOT CLAIM A RESPONSE THE WORLD DID NOT GIVE', () => {
  const c = loadClient();
  child(c, 'Nova');
  // alone: nobody waves back, and the client says so
  c.ui.emote();
  const alone = c.toasts[c.toasts.length-1];
  assert.match(alone, /wave/i);
  assert.ok(!/Everyone waves back/i.test(alone), 'no invented crowd: '+alone);
  // with communication off, the square is honestly quiet
  c.ui.setComm('OFF');
  c.ui.emote();
  assert.match(c.toasts[c.toasts.length-1], /quiet/i);
  // and any number it reports must match the real roster
  c.ui.setComm('PRESETS_ONLY');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_lion_cafe');
  c.ui.emote();
  const said = c.toasts[c.toasts.length-1];
  const claimed = Number((said.match(/(\d+) pretend friend/) ?? [])[1] ?? 0);
  const real = (() => { try { return c.L.presence.roster(c.app.store, c.app.session_id).filter(r=>!r.is_self).length; } catch(e){ return 0; } })();
  assert.equal(claimed, real, 'the client claimed '+claimed+' friends; the world has '+real);
  assert.ok(!/real|other children|players online/i.test(said), 'never dressed as real children: '+said);
});

test('THE COMMUNICATION MODE A GUARDIAN CHOOSES IS ENFORCED WHEN THE CHILD SPEAKS', () => {
  const c = loadClient();
  child(c, 'Nova');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_lion_cafe');
  // speaking with nobody chosen is handled kindly, not by crashing
  c.ui.say('p_hello');
  assert.match(c.toasts[c.toasts.length-1], /Tap a friend first/i);
  c.ui.pickGuest('ply_synth_leo');
  // with communication OFF the engine must refuse, and the child hears why
  c.ui.setComm('OFF');
  const beforeBubble = c.app.lastBubble;
  c.ui.say('p_hello');
  assert.equal(c.app.lastBubble, beforeBubble, 'nothing was said');
  const refusal = c.toasts[c.toasts.length-1];
  assert.ok(!/^[A-Z_]+$/.test(refusal), 'and not in a raw code: '+refusal);
  // with presets allowed, a preset goes through and is a CLOSED choice
  c.ui.setComm('PRESETS_ONLY');
  c.ui.say('p_hello');
  assert.ok(c.app.lastBubble, 'a preset was delivered');
  // an invented policy value is REFUSED rather than silently widening permission
  const P = require('../src/core/parentAuthority');
  assert.throws(() => P.validatePolicyPatch({ communication:'ANYTHING' }), /INVALID_POLICY_VALUE/);
  assert.throws(() => P.validatePolicyPatch({ not_a_key:1 }), /UNKNOWN_POLICY_KEY/);
  // and every value the CLIENT can offer is one the engine recognises
  const clientSrc = require('node:fs').readFileSync('dist/first-playable-app.js','utf8');
  const offered = [...new Set([...clientSrc.matchAll(/setComm\('([A-Z_]+)'\)/g)].map(m=>m[1]))];
  for (const v of offered) assert.ok(P.POLICY_VALUES.communication.includes(v), 'client offers unknown mode: '+v);

  // there is no free-text path anywhere in the client's social surface
  const src = require('node:fs').readFileSync('dist/first-playable-app.js','utf8');
  assert.ok(!/sendText|freeText|message\s*:\s*input|\.value\s*\)\s*;?\s*\/\/\s*message/i.test(src),
    'no free-text channel may exist in the client');
});

test('MALFORMED INPUT AT THE SCREEN IS REFUSED KINDLY, NOT CRASHED THROUGH', () => {
  const c = loadClient();
  c.ui.newExplorer();
  const nasty = ['', '   ', 'x'.repeat(500), '<script>alert(1)</script>', 'Nova\u0000', '0912345678',
                 'my address is 12 Elm St', '\uD83E\uDD81\uD83E\uDD81\uD83E\uDD81'];
  for (const n of nasty){
    c.document.getElementById('nameIn').value = n;
    c.ui.thisIsMyLion();   // must never throw
    if (c.app.subject_id){
      // if it WAS accepted, the stored name must not be the raw hostile string
      assert.notEqual(c.app.name, n, 'a hostile name was stored verbatim: '+JSON.stringify(n));
      c.ui.switchExplorer();
    } else {
      assert.ok(c.app.nameNote, 'a refusal must tell the child something: '+JSON.stringify(n));
      assert.ok(!/^[A-Z_]+$/.test(c.app.nameNote), 'and not in a code: '+c.app.nameNote);
    }
  }
  // unknown ids passed to social buttons are handled, not thrown
  child(c, 'Nova');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_lion_cafe');
  c.ui.pickGuest('ply_does_not_exist');
  c.ui.say('p_not_a_preset');
  c.ui.say('p_hello');
  for (const t of c.toasts){
    assert.ok(!/undefined|\[object Object\]|NaN/.test(t), 'broken message: '+t);
    assert.ok(!/[A-Z][A-Z_]{5,}/.test(t), 'an engine code reached a child: '+t);
  }
  // FORCE an unmapped engine failure and prove the child still gets plain words.
  // Without this, restoring the old "that did not work: "+message fallback was
  // invisible, because nothing in the suite reached that branch.
  // walking to a spot that does not exist reaches the TRUE fallback: no branch
  // in friendly() names it, which is exactly the path that used to print the
  // engine's own message to a child.
  c.ui.walk('spot_definitely_not_a_place');
  const unmapped = c.toasts[c.toasts.length-1];
  assert.ok(!/[A-Z][A-Z_]{5,}/.test(unmapped), 'an unmapped error leaked a code: '+unmapped);
  assert.ok(unmapped.length > 12 && /[a-z]/.test(unmapped), 'and still says something human: '+unmapped);
});
