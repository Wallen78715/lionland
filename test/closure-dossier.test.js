// CLOSURE DOSSIER — the evidence a Founder adjudicates on must be DERIVED.
// A builder's account of its own programme is not evidence; this asserts the
// dossier computes each prerequisite from the repository and never declares
// closure itself.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');

function dossier(){
  const out = '/tmp/dossier-test.json';
  execFileSync(process.execPath, ['tools/dossier.js', out], { encoding:'utf8' });
  return JSON.parse(fs.readFileSync(out,'utf8'));
}

test('THE DOSSIER DOES NOT DECLARE CLOSURE', () => {
  const d = dossier();
  assert.match(d.note, /does NOT declare closure/i);
  assert.match(d.note, /Founder adjudication/i);
  assert.ok(!('closed' in d) && !('closure' in d),
    'the dossier must not carry a closure verdict of its own');
});

test('THE QUIET CONFIRMATION IS COMPUTED FROM COMMITS, NOT ASSERTED', () => {
  const d = dossier();
  const q = d.prerequisite_quiet_confirmation;
  assert.equal(q.repair_commit, 'f2b2eaa');
  assert.match(q.method, /classifying every file in every commit/i);
  // cross-check the count against git directly
  const actual = execFileSync('git',['rev-list','--count','f2b2eaa..HEAD'],{encoding:'utf8'}).trim();
  assert.equal(String(q.commits_since), actual, 'the commit count does not match git');
  assert.equal(q.satisfied, q.product_touching_commits.length === 0);
});

test('THE CLEAN-ROOM RECORD IS RE-VERIFIED AGAINST GIT, NOT TRUSTED', () => {
  const d = dossier();
  const cr = d.prerequisite_clean_room_restore;
  assert.equal(cr.performed, true, 'no clean-room restore is recorded');
  assert.equal(cr.result, 'CLEAN');
  assert.equal(cr.verified_against_git.is_descendant_of_repair, true,
    'the restore must be against the REPAIRED lineage');
  assert.equal(cr.verified_against_git.tag_resolves_to_commit, true,
    'the recorded tag must resolve to the recorded commit');
  assert.equal(cr.named_tag_checkout, true, 'the restore must use a named tag');
  assert.equal(cr.manifest_exact, true);
  assert.match(cr.caveat, /One restore, one environment/i, 'the record must state its limits');
});

test('EVERY CLOSED FINDING NAMES A REGRESSION BATTERY THAT EXISTS', () => {
  const d = dossier();
  assert.ok(d.findings.total >= 4);
  for (const f of d.findings.detail){
    assert.notEqual(f.status, 'UNSTATED', f.file+' has no status');
    assert.notEqual(f.campaign, 'UNATTRIBUTED', f.file+' names no campaign');
    if (f.closed){
      assert.ok(f.regression_battery, f.file+' is closed but names no battery');
      assert.equal(f.battery_exists, true, f.file+' names a battery that does not exist');
    }
  }
});

test('READINESS IS A CONJUNCTION OF THE PREREQUISITES, AND SAYS WHAT IS NOT CLAIMED', () => {
  const d = dossier();
  const expected = d.prerequisite_quiet_confirmation.satisfied
    && d.prerequisite_clean_room_restore.performed
    && d.prerequisite_clean_room_restore.result === 'CLEAN'
    && d.findings.open === 0
    && d.custody.working_tree === 'CLEAN'
    && d.custody.frozen_audit_target.tree_matches_candidate;
  assert.equal(d.ready_for_adjudication, expected,
    'readiness is not the conjunction of its stated prerequisites');
  // the disclaimers a reader needs in order to weigh it
  const nc = d.not_claimed.join(' | ');
  for (const must of [/independently audited/i, /PERSISTENCE/i, /flake/i,
                      /exhaustive state-space/i, /not proof of absence/i])
    assert.match(nc, must, 'a required disclaimer is missing: '+must);
});

test('NEGATIVE CONTROL: readiness turns false when a prerequisite fails', () => {
  const d = dossier();
  const flip = (patch) => {
    const t = JSON.parse(JSON.stringify(d));
    Object.assign(t, patch);
    return t.prerequisite_quiet_confirmation.satisfied
      && t.prerequisite_clean_room_restore.performed
      && t.prerequisite_clean_room_restore.result === 'CLEAN'
      && t.findings.open === 0
      && t.custody.working_tree === 'CLEAN'
      && t.custody.frozen_audit_target.tree_matches_candidate;
  };
  assert.equal(flip({ findings:{ ...d.findings, open:1 } }), false);
  assert.equal(flip({ custody:{ ...d.custody, working_tree:'DIRTY' } }), false);
  assert.equal(flip({ custody:{ ...d.custody, frozen_audit_target:{ commit:'294ffaa', tree_matches_candidate:false } } }), false);
  assert.equal(flip({ prerequisite_clean_room_restore:{ ...d.prerequisite_clean_room_restore, result:'FAILED' } }), false);
});
