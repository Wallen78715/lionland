// EVERY REFUSAL A CHILD SEES MUST BE TRUE AND USEFUL.
//
// Three defects of one shape came out of one audit — FINDING 29 (two guardian
// settings sharing a message), FINDING 30 (thirteen zones and an island sharing
// a message), and a latent preset/guest mismatch. The audit was simply: read
// every branch of the error mapper and ask which could fire for more than one
// reason.
//
// This makes that audit standing.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

const SRC = fs.readFileSync('dist/first-playable-app.js','utf8');
const MAPPER = SRC.slice(SRC.indexOf('function friendly'), SRC.indexOf('\n}', SRC.indexOf('function friendly')) + 2);

test('NO BRANCH IS UNREACHABLE', () => {
  const codes = [...MAPPER.matchAll(/m\.includes\('([A-Z_]+)'\)/g)].map(x => x[1]);
  const seen = new Set(), dupes = [];
  for (const c of codes){ if (seen.has(c)) dupes.push(c); seen.add(c); }
  assert.deepEqual(dupes, [], 'unreachable duplicate branches: '+dupes.join(', '));
});

test('NO BRANCH COVERS TWO CAUSES WITH ONE UNCONDITIONAL SENTENCE', () => {
  // A branch testing several codes must either say something true of ALL of
  // them, or narrow further inside. These pairs were checked by hand and are
  // recorded here so a new one cannot be added silently.
  const KNOWN_SAFE = {
    'NOT_HERE|WRONG_ZONE': 'both mean "not in this place" and the sentence says exactly that',
    'UNKNOWN_SESSION|NO_SESSION': 'both mean there is no session yet',
    'INVALID_POLICY_VALUE|UNKNOWN_POLICY_KEY': 'both mean the setting was not understood and nothing changed'
  };
  const multi = [...MAPPER.matchAll(/if\s*\(\s*m\.includes\('([A-Z_]+)'\)\s*\|\|\s*m\.includes\('([A-Z_]+)'\)\s*\)/g)]
    .map(x => x[1]+'|'+x[2]);
  for (const pair of multi)
    assert.ok(KNOWN_SAFE[pair],
      'a new branch covers two causes with one sentence and has not been reasoned about: '+pair);
});

test('NO REFUSAL SHOWS A CHILD AN ENGINE CODE', () => {
  const sentences = [...MAPPER.matchAll(/return '([^']+)'/g)].map(x => x[1]);
  assert.ok(sentences.length >= 10, 'the mapper should carry many sentences');
  for (const s of sentences){
    assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(s), 'an engine code reaches a child: '+s);
    assert.ok(s.length > 15, 'a curt refusal: '+s);
  }
});

test('THE FALLBACK STILL EXISTS AND STILL OFFERS A WAY ON', () => {
  // An unmapped failure is still a failure a child must be able to make sense of.
  assert.match(MAPPER, /Nothing is broken/i, 'the fallback no longer reassures');
  assert.match(MAPPER, /try something else/i, 'the fallback no longer offers a way on');
});

test('THE REFUSALS THAT WERE WRONG STAY RIGHT', () => {
  // FINDING 29
  assert.match(MAPPER, /chatting switched off/i, 'the OFF case lost its own sentence');
  // FINDING 30
  assert.match(MAPPER, /out at sea/i, 'the island refusal lost its own sentence');
  assert.match(MAPPER, /Walk through Lion Gate first/i, 'the gate refusal was lost');
  // the latent preset/guest mismatch
  assert.match(MAPPER, /way of saying it/i, 'a missing phrase again blames the friend');
});
