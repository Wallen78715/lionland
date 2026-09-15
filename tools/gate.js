// §084 — builder gate: tests + census + cleanliness in one verdict.
'use strict';
const { execSync, spawnSync } = require('node:child_process');
const r = spawnSync('node', ['--test','test/journey.test.js','test/invariants.test.js','test/time-events.test.js','test/hardening.test.js','test/closure.test.js','test/education.test.js','test/forge.test.js','test/golden-journey.test.js','test/entry.test.js','test/discovery.test.js','test/captain-alive.test.js','test/great-adventure.test.js','test/harbor.test.js','test/expedition.test.js','test/living-world.test.js','test/complete-world.test.js','test/garden.test.js','test/interaction-spine.test.js test/social-heart.test.js','test/social-heart.test.js'], { encoding:'utf8' });
const out = r.stdout + r.stderr;
const pass = (out.match(/# pass (\d+)/)||[])[1];
const fail = (out.match(/# fail (\d+)/)||[])[1];
const clean = execSync('git status --porcelain',{encoding:'utf8'}).trim()==='' ;
const verdict = (fail==='0' && clean) ? 'GATE_GREEN' : 'GATE_RED';
console.log(JSON.stringify({tests_pass:Number(pass), tests_fail:Number(fail), repo_clean:clean, verdict}, null, 2));
process.exit(verdict==='GATE_GREEN'?0:1);
