// NAMING YOUR LION IS THE FIRST THING A CHILD DOES.
//
// It is also the first place a product can make a child feel wrong. And it is
// the only free-text field in Lion Land — everything else is a closed
// vocabulary — so it is the only place contact details could ever be typed.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const naming = require('../src/core/naming');
const { loadClient } = require('./helpers/client-harness.js');

test('A GOOD NAME IS ACCEPTED, INCLUDING ONE THAT IS NOT ENGLISH', () => {
  for (const good of ['Nova','Björn','Amara','Léo','Zaid','Mei']){
    const r = naming.checkLionName(good);
    assert.equal(r.ok, true, good+' was refused');
    assert.equal(r.name, good, good+' was altered');
  }
});

test('A REFUSAL IS PLAYFUL AND NEVER MAKES A CHILD FEEL WRONG', () => {
  const refusals = ['', 'a', 'X'.repeat(40), '12345', '<script>'].map(n => naming.checkLionName(n));
  for (const r of refusals){
    assert.equal(r.ok, false);
    assert.ok(r.child_message && r.child_message.length > 15, 'a curt refusal');
    for (const rx of [/invalid/i, /illegal/i, /error/i, /not allowed/i, /bad /i,
                      /wrong/i, /rejected/i, /forbidden/i, /you must/i])
      assert.ok(!rx.test(r.child_message), 'the naming refusal is harsh: '+r.child_message);
    assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(r.child_message), 'an engine code: '+r.child_message);
  }
});

test('THE ONLY FREE-TEXT FIELD IN THE WORLD REFUSES CONTACT DETAILS', () => {
  // Everything else a child can "say" is a closed vocabulary. This is the one
  // place an address, a number or a handle could ever be typed — and the
  // letters-only rule refuses all of them.
  for (const pii of ['my email is x@y.com', '0721234567', '+46701234567',
                     'snap: novalion', 'www.example.com', 'nova@home',
                     '12 Oak Street', 'discord#4417']){
    const r = naming.checkLionName(pii);
    assert.equal(r.ok, false, 'a lion name accepted contact details: '+pii);
  }
});

test('THE IDENTITY GUARD CATCHES WHAT A CHILD MIGHT INNOCENTLY TYPE', () => {
  // A dedicated layer beneath letters-only: emails, long digit runs (phones and
  // birth years) and place words a child might write without meaning to.
  for (const leak of ['nova@home', 'Nova 2016', 'Oak Street Nova',
                      'Nova School', 'Nova Road']){
    const r = naming.checkLionName(leak);
    assert.equal(r.ok, false, 'a name carrying private information was accepted: '+leak);
    if (r.reason === 'IDENTITY_LEAK')
      assert.match(r.child_message, /private information/i,
        'the identity refusal does not explain itself');
  }
});

test('THE BLOCKLIST IS HONEST ABOUT BEING A DEVELOPMENT LIST', () => {
  // It is labelled in the source as a dev list with the production list
  // external. That honesty matters more than the list's contents: "poo" passes
  // it today, and pretending otherwise would be the failure.
  const src = fs.readFileSync('src/core/naming.js','utf8');
  assert.match(src, /dev blocklist; production list is external/i,
    'the blocklist no longer admits it is a development list');
  assert.equal(naming.checkLionName('stupidlion').ok, false, 'the dev list stopped working');
  assert.match(naming.checkLionName('stupidlion').child_message, /kinder name/i,
    'the blocklist refusal is no longer gentle');
  // and it is recorded as an external dependency, not quietly assumed solved
  const reg = fs.readFileSync('docs/LIONLAND_EXTERNAL_DEPENDENCY_REGISTER.md','utf8');
  assert.match(reg, /moderation/i, 'external moderation is not in the dependency register');
});

test('NO OTHER FREE-TEXT PATH EXISTS FOR A CHILD', () => {
  // If a second one is ever added, this should fail and be reconsidered.
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  const inputs = [...app.matchAll(/<input[^>]*id="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(inputs, ['nameIn'],
    'a new free-text field exists for a child: '+inputs.join(', '));
  assert.ok(!/contenteditable|prompt\(/i.test(app), 'another free-text path was added');
});

test('THE NAME A CHILD CHOOSES IS THE NAME THEY GET', () => {
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Björn';
  c.ui.setAge(9); c.ui.thisIsMyLion();
  assert.equal(c.app.name, 'Björn', 'the chosen name was changed');
  // and it is never silently truncated or "corrected"
  const r = naming.checkLionName('Amara');
  assert.equal(r.name, 'Amara');
});

test('A REFUSED NAME DOES NOT LOSE WHAT THE CHILD TYPED', () => {
  // Being told to try again is fine. Wiping their attempt is not.
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = '12345';
  c.ui.setAge(9); c.ui.thisIsMyLion();
  assert.ok(c.app.nameNote, 'no note was shown for a refused name');
  assert.equal(c.app.name, '12345', 'the child\u2019s attempt was thrown away');
  assert.ok(!c.app.subject_id, 'a lion was created from a refused name');
});
