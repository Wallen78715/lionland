// §084 — builder gate: tests + census + cleanliness in one verdict.
'use strict';
const { execSync, spawnSync } = require('node:child_process');
const BATTERIES = ['test/accessibility-firewall.test.js','test/arbiter.test.js','test/arena.test.js','test/attention.test.js','test/campaign-a-coverage.test.js','test/campaign-b-perceptual.test.js','test/campaign-c-runtime.test.js','test/campaign-d-concurrency.test.js','test/campaign-e-quietsoak.test.js','test/campaign-h-temporal.test.js','test/campaign-i-claims.test.js','test/campaign-j-child-speech.test.js','test/campaign-k-faults.test.js','test/campaign-l-handoff.test.js','test/campaign-m-reproducible.test.js','test/campaign-n-operability.test.js','test/captain-alive.test.js','test/captain-intel.test.js','test/causality.test.js','test/census.test.js','test/client-accessibility.test.js','test/client-concurrent.test.js','test/client-differential.test.js','test/client-hostile.test.js','test/client-journey.test.js','test/client-quietsoak.test.js','test/client-reality.test.js','test/client-social.test.js','test/closure-dossier.test.js','test/closure.test.js','test/complete-world.test.js','test/console.test.js','test/couch.test.js','test/discovery.test.js','test/education.test.js','test/entry.test.js','test/environment-dream.test.js','test/evidence-integrity.test.js','test/expedition.test.js','test/family-hostile.test.js','test/finding17-authority.test.js','test/finding20-clock.test.js','test/finding21-write-order.test.js','test/flakehunt.test.js','test/forge.test.js','test/four-gaps.test.js','test/garden.test.js','test/golden-journey.test.js','test/grand-kingdom.test.js','test/graphlaw.test.js','test/great-adventure.test.js','test/harbor.test.js','test/hardening.test.js','test/history-truth.test.js','test/history.test.js','test/hq.test.js','test/interaction-spine.test.js','test/invariants.test.js','test/journey.test.js','test/knowledge.test.js','test/living-world.test.js','test/makery.test.js','test/metaverse-systems.test.js','test/motion.test.js','test/npcs.test.js','test/ocean.test.js','test/openworld.test.js','test/platform-governance.test.js','test/plug.test.js','test/population-scale.test.js','test/propagation.test.js','test/release-guard.test.js','test/scene.test.js','test/scheduler.test.js','test/social-heart.test.js','test/society.test.js','test/stage.test.js','test/story.test.js','test/time-events.test.js','test/tower.test.js','test/transport.test.js','test/ui-integrity.test.js','test/xlab.test.js'];
const r = spawnSync('node', ['--test', ...BATTERIES], { encoding:'utf8' });
const out = r.stdout + r.stderr;
const pass = (out.match(/# pass (\d+)/)||[])[1];
const fail = (out.match(/# fail (\d+)/)||[])[1];
const onDisk = require('node:fs').readdirSync('test').filter(f=>f.endsWith('.test.js')).map(f=>'test/'+f).sort();
const wired = [...BATTERIES].sort();
const unwired = onDisk.filter(f=>!wired.includes(f));
if (unwired.length){ console.error('HARNESS_DEFECT: batteries on disk but not wired into the gate: '+unwired.join(', ')); process.exit(2); }
let clean, cleanState;
try { clean = execSync('git status --porcelain',{encoding:'utf8', stdio:['pipe','pipe','pipe']}).trim()===''; cleanState = clean ? 'CLEAN' : 'DIRTY'; }
catch (e) { clean = false; cleanState = 'UNKNOWN_NOT_A_GIT_WORKSPACE'; } // unknown is not clean
const verdict = (fail==='0' && clean) ? 'GATE_GREEN' : 'GATE_RED';
console.log(JSON.stringify({tests_pass:Number(pass), tests_fail:Number(fail), repo_clean:clean, repo_state:cleanState, batteries:BATTERIES.length, verdict}, null, 2));
process.exit(verdict==='GATE_GREEN'?0:1);
