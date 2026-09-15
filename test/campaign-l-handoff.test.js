// CAMPAIGN L — HANDOFF LITERALISM. Documentation is a claim like any other, and
// the only honest test is to follow it exactly and see whether it works.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');

const DOC = fs.readFileSync('handoff/RESTORE.md','utf8');

test('EVERY FILE AND COMMAND THE DOCUMENT NAMES ACTUALLY EXISTS', () => {
  const named = ['handoff/verify.sh','dist/lionland-first-playable.html','tools/mutate.js','tools/flakehunt.js'];
  for (const f of named){
    assert.ok(DOC.includes(f.split('/').pop()) || DOC.includes(f), f+' is not mentioned in RESTORE.md');
    assert.ok(fs.existsSync(f), 'RESTORE.md names '+f+' which does not exist');
  }
  // MANIFEST.sha256 is named but lives in the PACKAGE, not the repo — the
  // document must say where to run it from, which is the Campaign L finding.
  assert.match(DOC, /MANIFEST\.sha256/);
  assert.match(DOC, /NOT from inside the clone|package root/i,
    'the document must say WHERE to verify the manifest');
});

test('THE DOCUMENT INSTRUCTS A NAMED-TAG CHECKOUT, not whatever branch appears', () => {
  // Finding: a clone lands on the branch that was current when the bundle was
  // written. Auditing the wrong commit is a silent way to audit nothing.
  assert.match(DOC, /git checkout <tag>|git checkout \w/, 'no checkout step');
  assert.match(DOC, /whatever branch was current|not the same as the tag/i,
    'the document must warn that a clone does not land on the tag under review');
});

test('THE DOCUMENT REQUIRES THE FROZEN TARGET TO BE CONFIRMED', () => {
  assert.match(DOC, /294ffaa/, 'the frozen audit target must be named');
  assert.match(DOC, /\^\{tree\}/, 'and confirmed by TREE, not only by commit id');
  // and the instruction must actually be true right now
  const a = execFileSync('git',['rev-parse','294ffaa^{tree}'],{encoding:'utf8'}).trim();
  const b = execFileSync('git',['rev-parse','lionland-v0.4.0-metaverse-candidate^{tree}'],{encoding:'utf8'}).trim();
  assert.equal(a, b, 'the document tells a reviewer to check something that is not true');
});

test('THE DOCUMENT TELLS A REVIEWER WHAT TO DO WHEN VERIFICATION FAILS', () => {
  assert.match(DOC, /STOP\. Do not proceed/i, 'no failure instruction');
  assert.match(DOC, /do not repair/i, 'a reviewer must be told not to repair');
});

test('THE DOCUMENT STATES WHAT THE PACKAGE DOES NOT CLAIM', () => {
  for (const claim of [/NOT independently audited/i, /NOT.*certified/i,
                       /PERSISTENCE is NOT IMPLEMENTED/i, /FINDING-\*\.md|FINDING-/])
    assert.match(DOC, claim, 'a required disclaimer is missing: '+claim);
  // open findings must actually travel with the package
  const findings = fs.readdirSync('docs').filter(f => /^FINDING-\d+/.test(f));
  assert.ok(findings.length >= 3, 'findings must exist to be shipped: '+findings.join(', '));
});

test('THE VERIFY SCRIPT RUNS AND REPORTS THE MANIFEST STEP EITHER WAY', () => {
  const out = execFileSync('bash',['handoff/verify.sh'],{encoding:'utf8',timeout:280000});
  assert.match(out, /manifest: (intact and exact|NOT PRESENT)/,
    'verify.sh must always say something about the manifest, even outside a package');
  assert.match(out, /GATE_GREEN/);
});
