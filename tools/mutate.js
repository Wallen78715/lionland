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
  const r = spawnSync('node',['--test','test/journey.test.js','test/invariants.test.js','test/time-events.test.js','test/hardening.test.js','test/closure.test.js','test/education.test.js','test/forge.test.js','test/golden-journey.test.js','test/entry.test.js','test/discovery.test.js','test/captain-alive.test.js','test/great-adventure.test.js','test/harbor.test.js','test/expedition.test.js','test/living-world.test.js','test/complete-world.test.js','test/garden.test.js','test/interaction-spine.test.js','test/social-heart.test.js test/metaverse-systems.test.js test/family-hostile.test.js test/accessibility-firewall.test.js test/population-scale.test.js test/four-gaps.test.js test/plug.test.js test/console.test.js test/couch.test.js test/story.test.js test/openworld.test.js test/arena.test.js test/graphlaw.test.js test/tower.test.js test/makery.test.js test/stage.test.js test/history.test.js test/hq.test.js test/platform-governance.test.js test/npcs.test.js test/transport.test.js test/ocean.test.js test/grand-kingdom.test.js test/xlab.test.js test/causality.test.js test/knowledge.test.js test/captain-intel.test.js test/society.test.js test/propagation.test.js test/scene.test.js test/motion.test.js test/history-truth.test.js test/arbiter.test.js test/attention.test.js test/scheduler.test.js test/environment-dream.test.js test/census.test.js test/ui-integrity.test.js test/client-journey.test.js test/client-reality.test.js test/client-social.test.js test/client-hostile.test.js test/client-differential.test.js test/client-concurrent.test.js test/client-quietsoak.test.js test/finding17-authority.test.js test/campaign-a-coverage.test.js test/campaign-b-perceptual.test.js test/campaign-c-runtime.test.js test/campaign-d-concurrency.test.js test/campaign-h-temporal.test.js test/campaign-i-claims.test.js test/flakehunt.test.js test/campaign-j-child-speech.test.js test/campaign-k-faults.test.js test/campaign-l-handoff.test.js test/release-guard.test.js test/evidence-integrity.test.js test/campaign-m-reproducible.test.js test/campaign-n-operability.test.js test/finding21-write-order.test.js test/finding20-clock.test.js test/campaign-e-quietsoak.test.js test/client-accessibility.test.js','test/metaverse-systems.test.js test/family-hostile.test.js test/accessibility-firewall.test.js test/population-scale.test.js test/four-gaps.test.js test/plug.test.js test/console.test.js test/couch.test.js test/story.test.js test/openworld.test.js test/arena.test.js test/graphlaw.test.js test/tower.test.js test/makery.test.js test/stage.test.js test/history.test.js test/hq.test.js test/platform-governance.test.js test/npcs.test.js test/transport.test.js test/ocean.test.js test/grand-kingdom.test.js test/xlab.test.js test/causality.test.js test/knowledge.test.js test/captain-intel.test.js test/society.test.js test/propagation.test.js test/scene.test.js test/motion.test.js test/history-truth.test.js test/arbiter.test.js test/attention.test.js test/scheduler.test.js test/environment-dream.test.js test/census.test.js test/ui-integrity.test.js test/client-journey.test.js test/client-reality.test.js test/client-social.test.js test/client-hostile.test.js test/client-differential.test.js test/client-concurrent.test.js test/client-quietsoak.test.js test/finding17-authority.test.js test/campaign-a-coverage.test.js test/campaign-b-perceptual.test.js test/campaign-c-runtime.test.js test/campaign-d-concurrency.test.js test/campaign-h-temporal.test.js test/campaign-i-claims.test.js test/flakehunt.test.js test/campaign-j-child-speech.test.js test/campaign-k-faults.test.js test/campaign-l-handoff.test.js test/release-guard.test.js test/evidence-integrity.test.js test/campaign-m-reproducible.test.js test/campaign-n-operability.test.js test/finding21-write-order.test.js test/finding20-clock.test.js test/campaign-e-quietsoak.test.js test/client-accessibility.test.js','test/social-heart.test.js test/metaverse-systems.test.js test/family-hostile.test.js test/accessibility-firewall.test.js test/population-scale.test.js test/four-gaps.test.js test/plug.test.js test/console.test.js test/couch.test.js test/story.test.js test/openworld.test.js test/arena.test.js test/graphlaw.test.js test/tower.test.js test/makery.test.js test/stage.test.js test/history.test.js test/hq.test.js test/platform-governance.test.js test/npcs.test.js test/transport.test.js test/ocean.test.js test/grand-kingdom.test.js test/xlab.test.js test/causality.test.js test/knowledge.test.js test/captain-intel.test.js test/society.test.js test/propagation.test.js test/scene.test.js test/motion.test.js test/history-truth.test.js test/arbiter.test.js test/attention.test.js test/scheduler.test.js test/environment-dream.test.js test/census.test.js test/ui-integrity.test.js test/client-journey.test.js test/client-reality.test.js test/client-social.test.js test/client-hostile.test.js test/client-differential.test.js test/client-concurrent.test.js test/client-quietsoak.test.js test/finding17-authority.test.js test/campaign-a-coverage.test.js test/campaign-b-perceptual.test.js test/campaign-c-runtime.test.js test/campaign-d-concurrency.test.js test/campaign-h-temporal.test.js test/campaign-i-claims.test.js test/flakehunt.test.js test/campaign-j-child-speech.test.js test/campaign-k-faults.test.js test/campaign-l-handoff.test.js test/release-guard.test.js test/evidence-integrity.test.js test/campaign-m-reproducible.test.js test/campaign-n-operability.test.js test/finding21-write-order.test.js test/finding20-clock.test.js test/campaign-e-quietsoak.test.js test/client-accessibility.test.js','test/metaverse-systems.test.js test/family-hostile.test.js test/accessibility-firewall.test.js test/population-scale.test.js test/four-gaps.test.js test/plug.test.js test/console.test.js test/couch.test.js test/story.test.js test/openworld.test.js test/arena.test.js test/graphlaw.test.js test/tower.test.js test/makery.test.js test/stage.test.js test/history.test.js test/hq.test.js test/platform-governance.test.js test/npcs.test.js test/transport.test.js test/ocean.test.js test/grand-kingdom.test.js test/xlab.test.js test/causality.test.js test/knowledge.test.js test/captain-intel.test.js test/society.test.js test/propagation.test.js test/scene.test.js test/motion.test.js test/history-truth.test.js test/arbiter.test.js test/attention.test.js test/scheduler.test.js test/environment-dream.test.js test/census.test.js test/ui-integrity.test.js test/client-journey.test.js test/client-reality.test.js test/client-social.test.js test/client-hostile.test.js test/client-differential.test.js test/client-concurrent.test.js test/client-quietsoak.test.js test/finding17-authority.test.js test/campaign-a-coverage.test.js test/campaign-b-perceptual.test.js test/campaign-c-runtime.test.js test/campaign-d-concurrency.test.js test/campaign-h-temporal.test.js test/campaign-i-claims.test.js test/flakehunt.test.js test/campaign-j-child-speech.test.js test/campaign-k-faults.test.js test/campaign-l-handoff.test.js test/release-guard.test.js test/evidence-integrity.test.js test/campaign-m-reproducible.test.js test/campaign-n-operability.test.js test/finding21-write-order.test.js test/finding20-clock.test.js test/campaign-e-quietsoak.test.js test/client-accessibility.test.js'],{cwd,encoding:'utf8',timeout:60000});
  if (r.error && r.error.code==='ETIMEDOUT') return { verdict:'TIMEOUT' };
  const out = (r.stdout||'')+(r.stderr||'');
  const fail = Number((out.match(/# fail (\d+)/)||[])[1] ?? NaN);
  const pass = Number((out.match(/# pass (\d+)/)||[])[1] ?? NaN);
  if (Number.isNaN(fail)||Number.isNaN(pass)) return { verdict:'HARNESS_ERROR' };
  return { verdict: fail>0 ? 'KILLED' : 'SURVIVED', pass, fail };
}
function syntaxOk(file, cwd){
  return spawnSync('node',['--check',file],{cwd}).status===0;
}
const work = fs.mkdtempSync('/tmp/ll-mut-');
execSync(`git archive HEAD | tar -x -C ${work}`);
// sanity: pristine copy must be green (harness control, §068)
const base = battery(work);
if (base.verdict!=='SURVIVED'){ console.error('BASELINE_NOT_GREEN', base); process.exit(1); }
const results = [];
for (const target of TARGETS){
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
const report = { derived_at:new Date().toISOString(), baseline:'GREEN', population:results.length, tally, survivors, results };
fs.writeFileSync('evidence/mutation-report.json', JSON.stringify(report,null,2));
console.log(JSON.stringify({ population:results.length, tally, survivors }, null, 2));
