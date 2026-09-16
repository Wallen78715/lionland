#!/usr/bin/env node
// CLIENT REALITY-001 CLOSURE DOSSIER — derived from the repository.
//
// It does NOT declare closure. Closure is a Founder adjudication. This assembles
// the evidence that decision rests on, computes each prerequisite from the
// repository rather than from a builder's account, and states plainly what is
// still not claimed.
'use strict';
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const g = a => { try { return execFileSync('git', a, { encoding:'utf8' }).trim(); } catch(e){ return ''; } };
const REPAIR = 'f2b2eaa';
// Paths whose change alters what a child receives. openworld audit instruments
// are excluded by name: they are measurement, not product.
const PRODUCT = /^(src\/|dist\/|xlab\/|creation\/|platform\/|story\/|world\/|policy\/|tools\/bundle\.js|tools\/lionland\.js|openworld\/(?!census|claims|transitions))/;

function commitsSinceRepair(){
  return g(['rev-list','--reverse', REPAIR+'..HEAD']).split('\n').filter(Boolean).map(c => {
    const files = g(['show','--name-only','--format=', c]).split('\n').filter(Boolean);
    return { commit:g(['rev-parse','--short',c]), product_files:files.filter(f => PRODUCT.test(f)) };
  });
}
function findings(){
  return fs.readdirSync('docs').filter(f => /^FINDING-\d+/.test(f)).sort().map(f => {
    const b = fs.readFileSync('docs/'+f,'utf8');
    const status = (b.match(/^\*\*Status:\*\*\s*(.+)$/m) || [])[1] || 'UNSTATED';
    const campaign = (b.match(/^\*\*Campaign:\*\*\s*(.+)$/m) || [])[1] || 'UNATTRIBUTED';
    const battery = (b.match(/test\/[\w-]+\.test\.js/) || [])[0] || null;
    const closed = !/\b(NOT|never)\s+REPAIRED/i.test(status) && /\bREPAIRED\b/i.test(status);
    return { file:'docs/'+f, campaign:campaign.slice(0,48), status:status.slice(0,90),
             closed, regression_battery:battery, battery_exists: battery ? fs.existsSync(battery) : false };
  });
}
function cleanRoom(){
  const p = 'evidence/clean-room-restore.json';
  if (!fs.existsSync(p)) return { performed:false, reason:'no record in evidence/' };
  const r = JSON.parse(fs.readFileSync(p,'utf8'));
  let descendant = false;
  try { execFileSync('git',['merge-base','--is-ancestor', r.repaired_lineage.repair_commit, r.restored.commit]); descendant = true; } catch(e){}
  // an annotated tag resolves to a tag object; the commit needs ^{commit}
  const tagCommit = g(['rev-parse','--short', r.restored.tag + '^{commit}']);
  return { performed:true, result:r.result, archive:r.archive, archive_sha256:r.archive_sha256,
    manifest_exact:r.manifest.exact, gate:r.gate.verdict, tests:r.gate.tests_pass,
    restored_commit:r.restored.commit, named_tag_checkout:r.restored.named_tag_checkout,
    verified_against_git:{ is_descendant_of_repair:descendant, tag_resolves_to_commit: tagCommit === r.restored.commit },
    caveat:r.caveat };
}

const since = commitsSinceRepair();
const productTouching = since.filter(c => c.product_files.length);
const f = findings();
const cr = cleanRoom();
const ledger = fs.existsSync('docs/CLIENT-REALITY-CLOSURE.md') ? fs.readFileSync('docs/CLIENT-REALITY-CLOSURE.md','utf8') : '';

const dossier = {
  derived_at: new Date().toISOString(),
  programme: 'CLIENT REALITY-001',
  note: 'This dossier does NOT declare closure. It assembles derived evidence for Founder adjudication.',
  custody: {
    head: g(['rev-parse','HEAD']), head_short: g(['rev-parse','--short','HEAD']),
    tag: g(['tag','--points-at','HEAD']).split('\n').filter(Boolean),
    working_tree: g(['status','--porcelain']) === '' ? 'CLEAN' : 'DIRTY',
    tags_total: g(['tag']).split('\n').filter(Boolean).length,
    frozen_audit_target: { commit:'294ffaa',
      tree_matches_candidate: g(['rev-parse','294ffaa^{tree}']) === g(['rev-parse','lionland-v0.4.0-metaverse-candidate^{tree}']) }
  },
  prerequisite_quiet_confirmation: {
    repair_commit: REPAIR,
    commits_since: since.length,
    product_touching_commits: productTouching.map(c => c.commit),
    satisfied: productTouching.length === 0,
    method: 'Derived by classifying every file in every commit since the repair against product paths.'
  },
  prerequisite_clean_room_restore: cr,
  findings: { total:f.length, open:f.filter(x => !x.closed).length, detail:f },
  batteries: fs.readdirSync('test').filter(x => x.endsWith('.test.js')).length,
  campaigns_recorded_in_ledger: (ledger.match(/^\|\s*[0-9A-N]+\s*\|/gm) || []).length,
  not_claimed: [
    'independently audited', 'certified', 'production ready', 'child-tested',
    'CLIENT PERSISTENCE: not implemented, not claimed, not audited at client level',
    'suite determinism: one observed flake remains unexplained',
    'exhaustive state-space coverage: the transition census is a declared subset',
    'defect-freedom: a flattened discovery curve is not proof of absence'
  ],
  ready_for_adjudication: null
};
dossier.ready_for_adjudication =
  dossier.prerequisite_quiet_confirmation.satisfied &&
  cr.performed && cr.result === 'CLEAN' &&
  cr.verified_against_git.is_descendant_of_repair &&
  dossier.findings.open === 0 &&
  dossier.custody.working_tree === 'CLEAN' &&
  dossier.custody.frozen_audit_target.tree_matches_candidate;

const out = process.argv[2] || '/tmp/dossier.json';
fs.writeFileSync(out, JSON.stringify(dossier, null, 2));
console.log(`CLIENT REALITY-001 DOSSIER  (head ${dossier.custody.head_short}, ${dossier.custody.working_tree})`);
console.log(`  quiet confirmation : ${dossier.prerequisite_quiet_confirmation.satisfied ? 'SATISFIED' : 'NOT SATISFIED'} (${since.length} commits since repair, ${productTouching.length} product-touching)`);
console.log(`  clean-room restore : ${cr.performed ? cr.result : 'NOT PERFORMED'}${cr.performed ? ` (${cr.gate}, ${cr.tests} tests, manifest exact=${cr.manifest_exact})` : ''}`);
console.log(`  findings           : ${f.length} total, ${dossier.findings.open} open`);
console.log(`  frozen target      : ${dossier.custody.frozen_audit_target.tree_matches_candidate ? 'INTACT' : 'CHANGED'}`);
console.log(`  READY FOR ADJUDICATION: ${dossier.ready_for_adjudication}`);
console.log(`  dossier: ${out}`);
