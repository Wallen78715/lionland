// CAMPAIGN I — CLAIM INTEGRITY. Every claim the codebase makes about itself
// must be true of the SHIPPED ARTIFACT, or be marked as an open decision.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const claims = require('../openworld/claims');

test('EVERY CLAIM HOLDS, OR IS RECORDED AS AN OPEN DECISION', () => {
  const a = claims.audit();
  assert.ok(a.checked >= 9, 'the census covers the claims it declares: '+a.checked);
  assert.equal(a.exhaustive, false, 'it must never claim completeness');
  for (const row of a.rows){
    assert.equal(row.error, null, row.id+' could not be checked: '+row.error);
    const decl = claims.CLAIMS.find(c => c.id === row.id);
    if (!row.holds)
      assert.ok(decl.open_decision, 'BROKEN CLAIM with no open decision recorded: '+row.id+' — '+row.text);
  }
  // exactly one open decision is outstanding, and it is Finding 20
  const open = claims.CLAIMS.filter(c => c.open_decision).map(c => c.open_decision);
  assert.deepEqual(open, ['FINDING-20']);
});

test('THE FALSE CLAIM IS CORRECTED IN THE SOURCE ITSELF', () => {
  // The header used to assert something untrue of the shipped client. A comment
  // that lies is a defect even when the behaviour beneath it is acceptable.
  const w = fs.readFileSync('src/core/wellbeing.js','utf8');
  assert.ok(!w.includes('clock (client clocks never authoritative)'),
    'the false claim is still asserted in the source');
  assert.match(w, /TRUTH CORRECTION \(Finding 20\)/, 'the correction must be stated where the claim was');
  assert.match(w, /docs\/FINDING-20-CLOCK-BYPASS\.md/, 'and must point at the open decision');
});

test('THE CENSUS CHECKS CODE, NOT PROHIBITIONS (fifth occurrence of that error)', () => {
  // npcs.js contains the words REAL_PLAYER inside the comment that FORBIDS it.
  // An earlier version of this census read that as a violation.
  const src = fs.readFileSync('src/core/npcs.js','utf8');
  assert.match(src, /REAL_PLAYER/, 'the prohibition is written down');
  const stripped = src.replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n');
  assert.ok(!/REAL_PLAYER/.test(stripped), 'and appears nowhere in code');
  const a = claims.audit();
  assert.ok(a.rows.find(r => r.id === 'c_synthetic_only').holds,
    'the census must not read a prohibition as a violation');
});

test('NEGATIVE CONTROL: the census can detect a claim that stops being true', () => {
  const a = claims.audit();
  const decl = claims.CLAIMS.find(c => c.id === 'c_no_storage');
  const original = decl.check;
  decl.check = () => false;                 // pretend the client started storing
  try {
    const broken = claims.audit();
    assert.ok(broken.broken.some(b => b.id === 'c_no_storage'), 'a broken claim went unreported');
    assert.ok(!decl.open_decision, 'and it has no open-decision excuse');
  } finally { decl.check = original; }
  assert.equal(claims.audit().broken.length, a.broken.length, 'the fixture was restored');
});
