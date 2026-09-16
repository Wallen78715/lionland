#!/usr/bin/env node
// RELEASE GUARD — a red-gate release should be IMPOSSIBLE, not merely against
// the rules. I shipped one by hand-chaining commands with && and piping a test
// step through grep, whose exit status is success whenever it matches a line —
// including the line that reads "# fail 1". Discipline failed; this is the
// mechanism that replaces it.
//
// Usage: node tools/release.js <tag-name> "<tag message>" [archive-prefix]
'use strict';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');

// THE DECISION TABLE, pure and exported so it can be tested exhaustively rather
// than trusted. Nothing else in this file decides anything.
function decide({ suiteFails, repoClean, gateVerdicts, frozenIntact }){
  if (suiteFails === null || suiteFails === undefined)
    return { proceed:false, reason:'SUITE_RESULT_UNREADABLE' };
  if (suiteFails > 0) return { proceed:false, reason:`SUITE_RED: ${suiteFails} failing` };
  if (!repoClean) return { proceed:false, reason:'REPO_DIRTY: commit before releasing' };
  if (!Array.isArray(gateVerdicts) || gateVerdicts.length < 3)
    return { proceed:false, reason:'GATE_NOT_RUN_THREE_TIMES' };
  if (gateVerdicts.some(v => v !== 'GATE_GREEN'))
    return { proceed:false, reason:`GATE_NOT_GREEN: ${gateVerdicts.join(',')}` };
  if (!frozenIntact) return { proceed:false, reason:'FROZEN_TARGET_CHANGED' };
  return { proceed:true, reason:'ALL_CHECKS_PASSED' };
}

function sh(cmd, args, opts = {}){
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT; delete env.NODE_OPTIONS;
  try { return { ok:true, out:execFileSync(cmd, args, { encoding:'utf8', timeout:280000, env, ...opts }) }; }
  catch (e) { return { ok:false, out:(e.stdout||'')+(e.stderr||''), status:e.status }; }
}
function suiteFailures(){
  const batteries = fs.readdirSync('test').filter(f => f.endsWith('.test.js')).map(f => 'test/'+f).sort();
  const r = sh(process.execPath, ['--test', ...batteries]);
  const m = r.out.match(/^# fail (\d+)/m);
  return m ? Number(m[1]) : null;          // unreadable is NOT zero
}
function gateVerdict(){
  const r = sh(process.execPath, ['tools/gate.js']);
  const m = r.out.match(/"verdict":\s*"([A-Z_]+)"/);
  return m ? m[1] : 'UNREADABLE';
}
function frozenIntact(){
  const a = sh('git', ['rev-parse', '294ffaa^{tree}']);
  const b = sh('git', ['rev-parse', 'lionland-v0.4.0-metaverse-candidate^{tree}']);
  return a.ok && b.ok && a.out.trim() === b.out.trim();
}

if (require.main === module){
  const [tag, message, prefix] = process.argv.slice(2);
  if (!tag || !message){ console.error('usage: release.js <tag> "<message>" [prefix]'); process.exit(2); }
  console.log('suite...');      const suiteFails = suiteFailures();
  console.log('repo...');       const repoClean = sh('git',['status','--porcelain']).out.trim() === '';
  console.log('gate x3...');    const gateVerdicts = [gateVerdict(), gateVerdict(), gateVerdict()];
  console.log('custody...');    const fi = frozenIntact();
  const d = decide({ suiteFails, repoClean, gateVerdicts, frozenIntact:fi });
  console.log(`suite fails=${suiteFails} clean=${repoClean} gates=${gateVerdicts.join(',')} frozen=${fi}`);
  if (!d.proceed){ console.error('RELEASE REFUSED — ' + d.reason); process.exit(1); }
  execFileSync('git', ['tag','-a',tag,'-m',message], { stdio:'inherit' });
  execFileSync(process.execPath, ['tools/lionland.js','package'], { stdio:'ignore' });
  const head = sh('git',['rev-parse','--short','HEAD']).out.trim();
  const made = fs.readdirSync('/mnt/user-data/outputs').filter(f => /^LIONLAND-PLUG-.*\.tar\.gz$/.test(f));
  if (made.length && prefix){
    const from = '/mnt/user-data/outputs/' + made[0];
    const to = `/mnt/user-data/outputs/${prefix}-${head}.tar.gz`;
    fs.renameSync(from, to);
    console.log('archive: ' + to);
  }
  console.log('RELEASED ' + tag + ' at ' + head);
}
module.exports = { decide };
