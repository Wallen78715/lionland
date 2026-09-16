#!/usr/bin/env node
// EVIDENCE SUMMARY — assembled FROM THE REPOSITORY, not from memory. A status
// report a builder types from recollection is a claim; this one is derived, so
// a finding that is no longer documented cannot quietly vanish from the summary.
'use strict';
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
// A status is CLOSED only if it says repaired WITHOUT a negation in front of it.
function isClosed(status){
  if (/\b(NOT|never)\s+REPAIRED/i.test(status)) return false;
  if (/CLASSIFIED|Deferred|Awaiting|OPEN/i.test(status)) return false;
  // Not every finding is a code defect. FINDING 24 was a governance question —
  // which named things are Founder canon — and it closed by Founder DECISION,
  // not by repair. A closure mode the tool cannot express becomes a permanent
  // false OPEN, so it is expressed here.
  if (/\b(CLOSED|RESOLVED)\s+by\s+Founder/i.test(status)) return true;
  return /\bREPAIRED\b/i.test(status);
}
const git = a => { try { return execFileSync('git', a, { encoding:'utf8' }).trim(); } catch(e){ return ''; } };

const findings = fs.readdirSync('docs').filter(f => /^FINDING-\d+/.test(f)).sort().map(f => {
  const body = fs.readFileSync('docs/'+f, 'utf8');
  const status = (body.match(/^\*\*Status:\*\*\s*(.+)$/m) || [])[1] || 'UNSTATED';
  const title = (body.match(/^#\s*(.+)$/m) || [])[1] || f;
  const severity = (body.match(/^\*\*Severity[^:]*:\*\*\s*(.+)$/m) || [])[1] || '';
  return { file:'docs/'+f, title, status:status.replace(/\s+/g,' ').slice(0,120), severity:severity.slice(0,90) };
});
const batteries = fs.readdirSync('test').filter(f => f.endsWith('.test.js'));
const campaigns = fs.existsSync('docs/CLIENT-REALITY-CLOSURE.md')
  ? (fs.readFileSync('docs/CLIENT-REALITY-CLOSURE.md','utf8').match(/^\|\s*[0-9A-L]+\s*\|/gm) || []).length : 0;

// DISCOVERY CURVE — derived from the Campaign line each finding document
// carries, against the ordered list of campaigns actually run. It is the
// evidence a closure decision needs and the evidence a builder is least likely
// to volunteer: whether more looking is still buying anything.
const CAMPAIGN_ORDER = ['1','2','3','4','5','6','7','8','9','10','F','A','B','C','D','E','G','H','I','J','K','L','M','N','W1'];
function discovery(findings){
  const byCampaign = {};
  for (const f of findings){
    const body = fs.readFileSync(f.file,'utf8');
    const c = (body.match(/^\*\*Campaign:\*\*\s*([0-9A-Z]+)/m) || [])[1];
    if (c) (byCampaign[c] = byCampaign[c] || []).push(f.title.slice(0,60));
  }
  const lastFindingAt = CAMPAIGN_ORDER.filter(c => byCampaign[c]).pop() || null;
  const since = lastFindingAt
    ? CAMPAIGN_ORDER.slice(CAMPAIGN_ORDER.indexOf(lastFindingAt) + 1)
    : CAMPAIGN_ORDER;
  return {
    documented_findings_by_campaign: byCampaign,
    last_campaign_to_document_a_finding: lastFindingAt,
    campaigns_since: since,
    campaigns_since_count: since.length,
    caveat: 'Counts DOCUMENTED findings only (docs/FINDING-*.md). Earlier findings ' +
            'recorded in LIMITATIONS.md are not attributed per campaign and are NOT counted here, ' +
            'so this understates early discovery and must not be read as a complete history.'
  };
}
const report = {
  generated: new Date().toISOString(),
  head: git(['rev-parse','HEAD']),
  tag: git(['describe','--tags','--abbrev=0']),
  dirty: git(['status','--porcelain']) === '' ? 'CLEAN' : 'DIRTY',
  tags_total: git(['tag']).split('\n').filter(Boolean).length,
  frozen_audit_target: {
    commit: git(['rev-parse','--short','294ffaa']),
    tree_matches_candidate: git(['rev-parse','294ffaa^{tree}']) === git(['rev-parse','lionland-v0.4.0-metaverse-candidate^{tree}'])
  },
  batteries: batteries.length,
  campaigns_recorded: campaigns,
  findings,
  discovery: null,
  open_findings: findings.filter(f => !isClosed(f.status)),
  awaiting_founder: findings.filter(f => /Founder|NOT REPAIRED|Deferred/i.test(f.status)).map(f => f.title),
  not_claimed: [
    'independently audited', 'certified', 'production ready', 'child-tested',
    'CLIENT PERSISTENCE: not implemented, not claimed, not audited',
    'suite determinism (one observed flake remains unexplained)'
  ]
};
report.discovery = discovery(findings);
const out = process.argv[2] || '/tmp/evidence.json';
fs.writeFileSync(out, JSON.stringify(report, null, 2));
console.log(`head ${report.head.slice(0,7)} · ${report.dirty} · batteries ${report.batteries} · findings ${findings.length} (open ${report.open_findings.length})`);
for (const f of findings) console.log(`  ${isClosed(f.status) ? 'CLOSED' : 'OPEN  '}  ${f.title.slice(0,72)}`);
console.log('frozen target intact: ' + report.frozen_audit_target.tree_matches_candidate);
console.log('last campaign to document a finding: ' + report.discovery.last_campaign_to_document_a_finding +
  ' · campaigns since: ' + report.discovery.campaigns_since_count +
  ' (' + report.discovery.campaigns_since.join(',') + ')');
console.log('report: ' + out);
