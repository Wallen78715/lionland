// EVIDENCE INTEGRITY — the summary a reviewer reads must be DERIVED, and must
// agree with the repository. Two real defects prompted this battery:
//   1. the generator matched /REPAIRED/ inside "NOT REPAIRED", so every open
//      finding was reported CLOSED — a negation read as an affirmation;
//   2. Finding 17's document still said NOT REPAIRED four releases after the
//      repair shipped, and nobody re-read it.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');

function evidence(){
  const out = '/tmp/evidence-test.json';
  execFileSync(process.execPath, ['tools/evidence.js', out], { encoding:'utf8' });
  return JSON.parse(fs.readFileSync(out,'utf8'));
}

test('A NEGATION IS NOT AN AFFIRMATION', () => {
  const src = fs.readFileSync('tools/evidence.js','utf8');
  assert.match(src, /function isClosed/, 'closure must be decided by an explicit test');
  assert.match(src, /NOT\|never/, 'and that test must handle negation');
  // behavioural proof, not just source inspection
  const mod = fs.readFileSync('tools/evidence.js','utf8');
  const fn = new Function(mod.slice(mod.indexOf('function isClosed'), mod.indexOf('const git =')) + '; return isClosed;')();
  assert.equal(fn('CLASSIFIED — NOT REPAIRED. Awaiting authorization.'), false);
  assert.equal(fn('NOT REPAIRED. Deferred to the Persistence Contract.'), false);
  assert.equal(fn('CLASSIFIED — Deferred'), false);
  assert.equal(fn('REPAIRED (Founder-authorized) at tag x'), true);
});

test('EVERY FINDING DOCUMENT AGREES WITH THE REPOSITORY', () => {
  const e = evidence();
  assert.ok(e.findings.length >= 4, 'findings must travel with the package: '+e.findings.length);
  for (const f of e.findings){
    assert.notEqual(f.status, 'UNSTATED', f.file+' has no Status line');
    assert.ok(f.title.length > 10, f.file+' has no title');
  }
  // a finding claimed REPAIRED must have a regression battery that exists
  const closed = e.findings.filter(f => !e.open_findings.some(o => o.file === f.file));
  for (const f of closed){
    const body = fs.readFileSync(f.file,'utf8');
    const battery = (body.match(/test\/[\w-]+\.test\.js/) || [])[0];
    assert.ok(battery, f.file+' claims REPAIRED but names no regression battery');
    assert.ok(fs.existsSync(battery), f.file+' names '+battery+' which does not exist');
  }
});

test('THE SUMMARY IS DERIVED, NOT TYPED', () => {
  const e = evidence();
  assert.equal(e.head, execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim());
  assert.equal(e.batteries, fs.readdirSync('test').filter(f => f.endsWith('.test.js')).length);
  assert.equal(e.frozen_audit_target.tree_matches_candidate, true);
  // and it must state what is NOT claimed, including the unexplained flake
  const not = e.not_claimed.join(' ');
  for (const must of [/independently audited/i, /certified/i, /PERSISTENCE/i, /flake/i])
    assert.match(not, must, 'a required disclaimer is missing from the summary');
});

test('THE OPEN/CLOSED SPLIT MATCHES EACH DOCUMENT\'S EXPLICIT STATUS', () => {
  // This previously hard-coded Findings 20 and 21 as open, so repairing them
  // turned a correct result into a red gate. A snapshot of today's findings is
  // not an invariant; agreement between the summary and the documents is.
  const e = evidence();
  for (const f of e.findings){
    const body = fs.readFileSync(f.file,'utf8');
    const says = /^\*\*Status:\*\*\s*(?:NOT\s+REPAIRED|CLASSIFIED)/mi.test(body) ? 'OPEN' : 'CLOSED';
    const reported = e.open_findings.some(o => o.file === f.file) ? 'OPEN' : 'CLOSED';
    assert.equal(reported, says, f.file+' reads '+says+' but the summary says '+reported);
  }
  // whatever is open must be listed as awaiting a decision
  for (const o of e.open_findings)
    assert.ok(e.awaiting_founder.some(t => t === o.title),
      'an open finding is not listed as awaiting adjudication: '+o.title);
  // and the counts must agree with each other
  assert.equal(e.findings.length - e.open_findings.length,
    e.findings.filter(f => !e.open_findings.some(o => o.file === f.file)).length);
});

test('THE DISCOVERY CURVE IS DERIVED AND HONEST ABOUT ITS LIMITS', () => {
  const e = evidence();
  assert.ok(e.discovery, 'the summary must report whether more looking is still buying anything');
  assert.ok(e.discovery.last_campaign_to_document_a_finding, 'no last-finding campaign identified');
  assert.ok(Array.isArray(e.discovery.campaigns_since));
  // it must count DOCUMENTED findings only, and say so — the early findings live
  // in LIMITATIONS.md without per-campaign attribution and cannot be counted here
  assert.match(e.discovery.caveat, /DOCUMENTED findings only/);
  assert.match(e.discovery.caveat, /understates early discovery/);
  assert.match(e.discovery.caveat, /not be read as a complete history/);
  // every documented finding must be attributed to a campaign
  const attributed = Object.values(e.discovery.documented_findings_by_campaign).flat().length;
  assert.equal(attributed, e.findings.length,
    'a finding document carries no Campaign line: '+attributed+' attributed of '+e.findings.length);
});
