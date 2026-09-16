// RELEASE GUARD — the mechanism that replaces my discipline.
//
// I shipped a red-gate release by hand-chaining commands with && and piping a
// test step through grep, which exits SUCCESS whenever it matches a line —
// including "# fail 1". The decision is now a pure function, tested exhaustively.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { decide } = require('../tools/release.js');

const GREEN3 = ['GATE_GREEN','GATE_GREEN','GATE_GREEN'];
const OK = { suiteFails:0, repoClean:true, gateVerdicts:GREEN3, frozenIntact:true };

test('A COMPLETE, GREEN STATE IS THE ONLY STATE THAT RELEASES', () => {
  assert.equal(decide(OK).proceed, true);
  assert.equal(decide(OK).reason, 'ALL_CHECKS_PASSED');
});

test('EVERY FAILURE MODE REFUSES, AND SAYS WHY', () => {
  const cases = [
    [{ ...OK, suiteFails:1 }, /SUITE_RED/],
    [{ ...OK, suiteFails:99 }, /SUITE_RED/],
    [{ ...OK, repoClean:false }, /REPO_DIRTY/],
    [{ ...OK, gateVerdicts:['GATE_GREEN','GATE_RED','GATE_GREEN'] }, /GATE_NOT_GREEN/],
    [{ ...OK, gateVerdicts:['GATE_GREEN','GATE_GREEN'] }, /GATE_NOT_RUN_THREE_TIMES/],
    [{ ...OK, gateVerdicts:[] }, /GATE_NOT_RUN_THREE_TIMES/],
    [{ ...OK, gateVerdicts:['UNREADABLE','UNREADABLE','UNREADABLE'] }, /GATE_NOT_GREEN/],
    [{ ...OK, frozenIntact:false }, /FROZEN_TARGET_CHANGED/]
  ];
  for (const [state, rx] of cases){
    const d = decide(state);
    assert.equal(d.proceed, false, 'released on: '+JSON.stringify(state));
    assert.match(d.reason, rx);
  }
});

test('AN UNREADABLE RESULT IS NOT TREATED AS SUCCESS', () => {
  // The exact shape of my failure: a result that could not be read was allowed
  // to pass for zero. Absence of a failure count is not absence of failures.
  for (const bad of [null, undefined])
    assert.equal(decide({ ...OK, suiteFails:bad }).reason, 'SUITE_RESULT_UNREADABLE');
  assert.equal(decide({ ...OK, gateVerdicts:['GATE_GREEN','GATE_GREEN','UNREADABLE'] }).proceed, false);
});

test('THE SCRIPT ACTUALLY USES THE DECISION AND EXITS NON-ZERO ON REFUSAL', () => {
  const src = fs.readFileSync('tools/release.js','utf8');
  assert.match(src, /if \(!d\.proceed\)\{[^}]*process\.exit\(1\)/,
    'the script must exit non-zero when the decision refuses');
  // it must not tag before deciding
  const decideAt = src.indexOf('const d = decide(');
  const tagAt = src.indexOf("execFileSync('git', ['tag'");
  assert.ok(decideAt > 0 && tagAt > decideAt, 'the tag is created before the decision is made');
  // and it must read a COUNT, never a pipeline exit status
  assert.match(src, /# fail \(\\d\+\)/, 'the failure count must be parsed');
  assert.match(src, /unreadable is NOT zero/i, 'the unreadable case must be explicit');
  // the child env must be cleaned, or a nested run reports nothing (flakehunt lesson)
  assert.match(src, /delete env\.NODE_TEST_CONTEXT/);
});

test('THE GUARD REFUSES A DIRTY REPOSITORY EVEN WITH EVERYTHING ELSE PERFECT', () => {
  // A release from an uncommitted tree produces a tag that points at code nobody
  // has, which is the quietest way to ship something unreproducible.
  assert.equal(decide({ ...OK, repoClean:false }).proceed, false);
});
