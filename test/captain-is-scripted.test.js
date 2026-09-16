// CAPTAIN NEVER CLAIMS TO BE MORE THAN HE IS.
//
// The contract is explicit: "Governed, scripted; architecture ready for future
// governed AI. Live AI provider: BLOCKED_EXTERNAL. AI output would NOT be canon."
// Every word Captain says comes from a closed script table. He does not generate,
// does not reach outside, and does not pretend to.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');
const captain = require('../src/core/captain');

function child(age = 9){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(age); c.ui.thisIsMyLion(); c.ui.skipArrival();
  return c;
}

test('EVERY WORD CAPTAIN SAYS COMES FROM THE CLOSED SCRIPT TABLE', () => {
  const src = fs.readFileSync('src/core/captain.js','utf8');
  const scripts = src.slice(src.indexOf('const SCRIPTS'), src.indexOf('function interact'));
  const c = child();
  for (const cap of captain.CAPABILITIES){
    const r = c.L.captain.interact(c.app.store, c.app.session_id, cap);
    assert.ok(r.text && r.text.length > 10, cap+' produced no text');
    assert.ok(scripts.includes(r.text),
      cap+' said something that is not in the script table: '+r.text.slice(0,60));
  }
});

test('THE RESPONSE DECLARES ITS OWN PROVENANCE, HONESTLY', () => {
  const c = child();
  const r = c.L.captain.interact(c.app.store, c.app.session_id, 'GREETING');
  assert.equal(r.authority, 'SCRIPTED_CATALOG', 'Captain claims an authority he does not have');
  assert.equal(r.input_provenance, 'SYSTEM', 'Captain misreports where his words came from');
  assert.equal(r.response_type, 'TEXT', 'Captain claims a response type he cannot produce');
  assert.equal(r.safety_state, 'NORMAL');
  assert.equal(r.policy_result, 'ALLOWED');
});

test('NO LIVE AI, NO EXTERNAL REACH, AND THE CONTRACT SAYS SO', () => {
  const src = fs.readFileSync('src/core/captain.js','utf8');
  assert.match(src, /Live AI provider: BLOCKED_EXTERNAL/,
    'the block on a live AI provider is gone');
  assert.match(src, /AI output would NOT be canon/i,
    'the rule that AI output is not canon is gone');
  // and nothing in the engine reaches outside
  const code = src.replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n');
  for (const rx of [/fetch\s*\(/, /http[s]?:\/\//, /require\(['"]node:https?['"]\)/, /openai/i, /anthropic/i])
    assert.ok(!rx.test(code), 'Captain reaches outside the product: '+rx);
});

test('AN UNKNOWN CAPABILITY IS REFUSED, NOT IMPROVISED', () => {
  const c = child();
  for (const junk of ['CHAT', 'ANSWER_ANYTHING', '', null, 'greeting']){
    assert.throws(() => c.L.captain.interact(c.app.store, c.app.session_id, junk),
      /UNKNOWN_CAPABILITY|CAPABILITY/i,
      'Captain improvised a response for an undeclared capability: '+String(junk));
  }
});

test('CAPTAIN NEVER CLAIMS A SENSE HE DOES NOT HAVE', () => {
  const src = fs.readFileSync('src/core/captain.js','utf8');
  const spoken = Object.values(JSON.parse(JSON.stringify(
    // pull every scripted line out of the table
    (() => { const out = {}; for (const m of src.matchAll(/'([^']{15,})'/g)) out[m[1]] = m[1]; return out; })()
  )));
  assert.ok(spoken.length >= 10, 'the script table should hold many lines');
  for (const line of spoken)
    for (const rx of [/I can see you/i, /I heard you say/i, /I am listening/i,
                      /I know what you are thinking/i, /I will always be here/i,
                      /I am your best friend/i, /I love you/i])
      assert.ok(!rx.test(line), 'Captain claims something untrue: '+line.slice(0,60));
});

test('THE ART IS STILL LABELLED DEVELOPMENT ART', () => {
  // The production Captain is an external dependency. Nothing may present the
  // placeholder as the real thing.
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  const labels = (app.match(/development art/gi) || []).length;
  assert.ok(labels >= 2,
    'the development-art label has been thinned out: '+labels+' occurrence(s)');
  // and nothing may claim the placeholder IS the production asset
  for (const rx of [/production art/i, /final art/i, /goodbye kansas/i])
    assert.ok(!rx.test(app), 'the client claims production artwork it does not have: '+rx);
});
