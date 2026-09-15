#!/usr/bin/env node
// LL-PLUG-001 §4/§7 — THE ONE COMMAND. Every canonical operation, no tribal
// knowledge, no absolute paths, no builder-only caches. Run from anywhere.
'use strict';
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs'); const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const run = (cmd, args) => spawnSync(cmd, args, { cwd:ROOT, stdio:'inherit' }).status ?? 1;
const COMMANDS = {
  bootstrap:'prepare a fresh local world (checks runtime, creates synthetic data dir, builds the page)',
  build:    'rebuild the engine bundle and the playable page from source',
  dev:      'build then serve the local world',
  serve:    'serve the already-built local world',
  test:     'run every battery',
  gate:     'run the builder gate (tests + battery completeness + clean tree)',
  diagnose: 'print machine-readable diagnostics and exit non-zero if not ready',
  package:  'produce a clean-room archive with a SHA-256 manifest',
  restore:  'verify an archive restores and passes its own gate',
  clean:    'remove local synthetic world data (never touches source)',
  version:  'print product, runtime and candidate identity'
};
function requireNode(){
  const maj = Number(process.versions.node.split('.')[0]);
  if (maj < 20){ console.error(`UNSUPPORTED_NODE: found ${process.versions.node}, need >= 20.`); process.exit(2); }
}
const cmd = process.argv[2];
const dataDir = process.env.LIONLAND_DATA_DIR || path.join(ROOT, '.lionland-data');
switch (cmd){
  case 'bootstrap': {
    requireNode();
    fs.mkdirSync(dataDir, { recursive:true });
    console.log(`runtime  : node ${process.versions.node} (0 external dependencies)`);
    console.log(`data dir : ${dataDir}`);
    process.exit(run('node', ['tools/lionland.js','build']));
  }
  case 'build': { requireNode();
    if (run('node', ['tools/bundle.js'])) process.exit(1);
    const head = path.join(ROOT,'dist','first-playable-head.html');
    const out = path.join(ROOT,'dist','lionland-first-playable.html');
    fs.writeFileSync(out, fs.readFileSync(head,'utf8') + '\n<script>\n' +
      fs.readFileSync(path.join(ROOT,'dist','lionland-engine.js'),'utf8') + '\n</script><script>\n' +
      fs.readFileSync(path.join(ROOT,'dist','first-playable-app.js'),'utf8') + '\n</script></body></html>\n');
    console.log(`built ${path.relative(ROOT,out)} (${fs.statSync(out).size} bytes)`); process.exit(0);
  }
  case 'dev': { if (run('node',['tools/lionland.js','build'])) process.exit(1); process.exit(run('node',['tools/serve.js'])); }
  case 'serve': process.exit(run('node', ['tools/serve.js']));
  case 'test': { requireNode(); const files = fs.readdirSync(path.join(ROOT,'test')).filter(f=>f.endsWith('.test.js')).map(f=>'test/'+f);
    process.exit(run('node', ['--test', ...files])); }
  case 'gate': process.exit(run('node', ['tools/gate.js']));
  case 'diagnose': process.exit(run('node', ['tools/diagnose.js']));
  case 'clean': {
    if (!fs.existsSync(dataDir)){ console.log('nothing to clean'); process.exit(0); }
    fs.rmSync(dataDir, { recursive:true, force:true });
    console.log(`removed ${dataDir} (synthetic local world only; source untouched)`); process.exit(0);
  }
  case 'package': process.exit(run('node', ['tools/package.js']));
  case 'restore': process.exit(run('bash', ['handoff/verify.sh']));
  case 'version': {
    let sha='unknown', tag='unknown';
    try{ sha = execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim();
         tag = execFileSync('git',['tag','--points-at','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim() || '(untagged)'; }catch(e){}
    console.log(JSON.stringify({ product:'lionland', node:process.versions.node, external_dependencies:0,
      commit:sha, tag, frozen_audit_target:'294ffaaf226bcf30173df0b62c2d460f3d582b5f',
      independently_audited:false }, null, 2)); process.exit(0);
  }
  default:
    console.log('lionland <command>\n');
    for (const [c,d] of Object.entries(COMMANDS)) console.log(`  ${c.padEnd(10)} ${d}`);
    console.log('\nenv: LIONLAND_PROFILE LIONLAND_HOST LIONLAND_PORT LIONLAND_DATA_DIR (see .env.example)');
    process.exit(cmd ? 2 : 0);
}
