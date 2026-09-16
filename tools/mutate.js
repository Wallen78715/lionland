// §064/§065 — mutation programme. Applies one source mutation at a time in an
// isolated copy of the repo, runs the full battery, classifies with meta-evidence.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execSync, spawnSync } = require('node:child_process');

const TARGETS = [
  'src/core/session.js','src/core/parentAuthority.js','src/core/worldgraph.js',
  'src/core/socialGraph.js','src/core/mission.js','src/core/wellbeing.js',
  'src/policy/communication.js','src/core/store.js'
];
// operator mutations: [regex, replacement, label]
const OPERATORS = [
  [/!==/g, '===', 'neq_to_eq'],
  [/>=/g, '>', 'gte_to_gt'],
  [/\bthrow new Error\(/g, 'void(', 'throw_removed'],
  [/\.includes\(/g, '.startsWith(', 'includes_to_startswith'],
  [/!== 'ACTIVE'/g, "=== 'ACTIVE'", 'active_check_flipped']
];
function battery(cwd){
  // HARNESS REPAIR — the battery list was built by string substitution and had
  // collapsed into single argv entries holding many space-separated paths, e.g.
  // 'test/a.test.js test/b.test.js' as ONE filename. Node treated each as a file
  // that does not exist, so those batteries NEVER RAN and every mutant they
  // would have killed was scored SURVIVED or passed silently. The list is now
  // DERIVED FROM DISK, one path per argument, so it cannot drift again.
  const fs2 = require('fs'), p2 = require('path');
  // Batteries that require REPOSITORY CONTEXT the isolated sandbox does not have
  // (git refs, packaging, the outputs directory). Excluded EXPLICITLY, by name,
  // with a reason, and recorded in the report — never dropped silently. They run
  // in the full gate, which is where they belong.
  const SANDBOX_EXCLUDED = {
    'test/campaign-l-handoff.test.js': 'needs git refs to confirm the frozen target',
    'test/campaign-m-reproducible.test.js': 'needs the outputs directory to package',
    'test/evidence-integrity.test.js': 'needs git to derive HEAD and tags'
  };
  const batteries = fs2.readdirSync(p2.join(cwd,'test'))
    .filter(f => f.endsWith('.test.js')).map(f => 'test/'+f)
    .filter(f => !SANDBOX_EXCLUDED[f]).sort();
  battery.excluded = SANDBOX_EXCLUDED;
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT; delete env.NODE_OPTIONS;
  const r = spawnSync('node', ['--test', ...batteries], { cwd, encoding:'utf8', timeout:270000, env });
  if (r.error && r.error.code==='ETIMEDOUT') return { verdict:'TIMEOUT', batteries:batteries.length };
  const out = (r.stdout||'')+(r.stderr||'');
  const fail = Number((out.match(/# fail (\d+)/)||[])[1] ?? NaN);
  const pass = Number((out.match(/# pass (\d+)/)||[])[1] ?? NaN);
  if (Number.isNaN(fail)||Number.isNaN(pass)) return { verdict:'HARNESS_ERROR', batteries:batteries.length };
  return { verdict: fail>0 ? 'KILLED' : 'SURVIVED', pass, fail, batteries:batteries.length };
}

function syntaxOk(file, cwd){
  return spawnSync('node',['--check',file],{cwd}).status===0;
}
const SLICE = process.env.LL_MUT_SLICE || '';
const [SLICE_I, SLICE_N] = SLICE ? SLICE.split('/').map(Number) : [0, 1];
const work = fs.mkdtempSync('/tmp/ll-mut-');
execSync(`git archive HEAD | tar -x -C ${work}`);
// sanity: pristine copy must be green (harness control, §068)
const base = battery(work);
if (base.verdict!=='SURVIVED'){ console.error('BASELINE_NOT_GREEN', base); process.exit(1); }
const results = [];
const SLICE_TARGETS = SLICE ? TARGETS.filter((_, idx) => idx % SLICE_N === SLICE_I) : TARGETS;
for (const target of SLICE_TARGETS){
  const orig = fs.readFileSync(path.join(work,target),'utf8');
  for (const [re, rep, label] of OPERATORS){
    const matches = [...orig.matchAll(re)];
    matches.slice(0,3).forEach((m, i) => { // cap per-operator per-file for budget
      let count=-1;
      const mutated = orig.replace(re, s => { count++; return count===i ? rep : s; });
      if (mutated===orig) return;
      fs.writeFileSync(path.join(work,target), mutated);
      const meta = { target, operator:label, occurrence:i, anchor_found:true, bytes_changed: Math.abs(mutated.length-orig.length)||1 };
      if (!syntaxOk(target, work)){
        results.push({ ...meta, verdict:'MALFORMED_MUTANT' });
      } else {
        const r = battery(work);
        results.push({ ...meta, syntax_valid:true, battery_executed: r.verdict!=='HARNESS_ERROR', ...r });
      }
      fs.writeFileSync(path.join(work,target), orig); // §065 original restored
      results[results.length-1].original_restored = fs.readFileSync(path.join(work,target),'utf8')===orig;
    });
  }
}
const tally = {};
for (const r of results) tally[r.verdict]=(tally[r.verdict]||0)+1;
const survivors = results.filter(r=>r.verdict==='SURVIVED').map(r=>`${r.target}#${r.operator}@${r.occurrence}`);
const report = { derived_at:new Date().toISOString(), baseline:'GREEN', sandbox_excluded: battery.excluded ?? {}, population:results.length, tally, survivors, results,
  slice: SLICE || 'FULL', slice_targets: SLICE_TARGETS };
const OUT = SLICE ? 'evidence/mutation-slice-' + SLICE_I + '-of-' + SLICE_N + '.json' : 'evidence/mutation-report.json';
fs.writeFileSync(OUT, JSON.stringify(report,null,2));
console.log(JSON.stringify({ population:results.length, tally, survivors }, null, 2));
