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
  open_findings: findings.filter(f => !isClosed(f.status)),
  awaiting_founder: findings.filter(f => /Founder|NOT REPAIRED|Deferred/i.test(f.status)).map(f => f.title),
  not_claimed: [
    'independently audited', 'certified', 'production ready', 'child-tested',
    'CLIENT PERSISTENCE: not implemented, not claimed, not audited',
    'suite determinism (one observed flake remains unexplained)'
  ]
};
const out = process.argv[2] || '/tmp/evidence.json';
fs.writeFileSync(out, JSON.stringify(report, null, 2));
console.log(`head ${report.head.slice(0,7)} · ${report.dirty} · batteries ${report.batteries} · findings ${findings.length} (open ${report.open_findings.length})`);
for (const f of findings) console.log(`  ${isClosed(f.status) ? 'CLOSED' : 'OPEN  '}  ${f.title.slice(0,72)}`);
console.log('frozen target intact: ' + report.frozen_audit_target.tree_matches_candidate);
console.log('report: ' + out);
