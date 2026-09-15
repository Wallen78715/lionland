// LL-PLUG-001 — deployability batteries: config contract, secrets boundary,
// adapter fabric, diagnostics honesty, live server, and the §5 attacks on the
// battery-population self-guard.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'); const path = require('node:path'); const os = require('node:os');
const { execFileSync, spawnSync } = require('node:child_process');
const schema = require('../config/schema');
const fabric = require('../adapters/fabric');
const { diagnose } = require('../tools/diagnose');
const ROOT = path.join(__dirname,'..');

// independent populations (hand-written)
const EXPECTED_COMMANDS = ['bootstrap','build','dev','serve','test','gate','diagnose','package','restore','clean','version'];
const EXPECTED_PROFILES = ['local','test','demo','staging-contract','production-disabled'];
const EXPECTED_ADAPTERS = ['adp_multiplayer','adp_report','adp_auth','adp_captain','adp_client3d','adp_reality',
  'adp_bridge_cyberkidz','adp_bridge_healthkidz','adp_bridge_captaintv','adp_bridge_hollywoodzero','adp_bridge_whitebox'];
const EXPECTED_CAPABILITY_KEYS = ['cap_real_multiplayer','cap_external_report','cap_production_auth','cap_captain_service',
  'cap_3d_runtime','cap_gps','cap_camera','cap_ar','cap_vr','cap_money','cap_bridge_cyberkidz','cap_bridge_healthkidz',
  'cap_bridge_captaintv','cap_bridge_hollywoodzero','cap_bridge_whitebox'];

test('populations: commands, profiles, adapters and capability switches match independent lists', () => {
  const cli = fs.readFileSync(path.join(ROOT,'tools','lionland.js'),'utf8');
  const declared = [...cli.matchAll(/^  (\w+):\s*'/gm)].map(m=>m[1]);
  assert.deepEqual(declared.sort(), [...EXPECTED_COMMANDS].sort());
  for (const c of EXPECTED_COMMANDS) assert.ok(new RegExp(`case '${c}'`).test(cli), c+' is declared but not implemented');
  assert.deepEqual([...schema.PROFILES].sort(), [...EXPECTED_PROFILES].sort());
  assert.deepEqual(Object.keys(fabric.REGISTRY).sort(), [...EXPECTED_ADAPTERS].sort());
  assert.deepEqual(Object.keys(schema.SCHEMA).filter(k=>k.startsWith('cap_')).sort(), [...EXPECTED_CAPABILITY_KEYS].sort());
});

test('CONFIG: every external capability defaults off, cannot be switched ON here, and kernel laws are not settings', () => {
  const d = schema.defaults();
  for (const k of EXPECTED_CAPABILITY_KEYS) assert.notEqual(d[k], 'ON', k+' must not default ON');
  for (const k of EXPECTED_CAPABILITY_KEYS){
    const r = schema.validate({ [k]:'ON' });
    assert.equal(r.ok, false, k+' must refuse ON');
    assert.match(r.errors[0], /REQUIRES_EXTERNAL_AUTHORIZATION/);
  }
  for (const law of schema.KERNEL_LAWS){
    const r = schema.validate({ [law]: false });
    assert.equal(r.ok, false, law+' must not be configurable');
    assert.match(r.errors[0], /KERNEL_LAW_NOT_CONFIGURABLE/);
  }
  assert.equal(schema.defaults().host, '127.0.0.1', 'the default bind is loopback, never a wildcard');
  assert.notEqual(schema.defaults().host, '0.0.0.0');
  assert.equal(schema.validate({ port: 80 }).ok, false, 'privileged ports refused');
  assert.equal(schema.validate({ nonsense_key: 1 }).ok, false, 'unknown keys diagnosed in strict mode');
  assert.match(schema.validate({ host:'0.0.0.0' }, { strict:false }).warnings.join(' '), /NON_LOOPBACK_BIND/);
  assert.match(schema.validate({ profile:'production-disabled' }, { strict:false }).warnings.join(' '), /PROFILE_NOT_SERVABLE/);
});

test('SECRETS: no real credential material in repo, client bundle or example file; example names values only', () => {
  const env = fs.readFileSync(path.join(ROOT,'.env.example'),'utf8');
  for (const n of schema.SECRET_NAMES) assert.ok(env.includes(n), n+' documented by name');
  assert.ok(!/=\s*\S+/.test(env.split('\n').filter(l=>!l.startsWith('#')).join('\n')), 'no assigned values');
  const page = fs.readFileSync(path.join(ROOT,'dist','lionland-first-playable.html'),'utf8');
  for (const n of schema.SECRET_NAMES) assert.ok(!page.includes(n), 'client bundle must not mention '+n);
  for (const rx of [/AKIA[0-9A-Z]{16}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /Bearer\s+[A-Za-z0-9._-]{20,}/, /sk-[A-Za-z0-9]{20,}/]){
    assert.ok(!rx.test(page), 'credential pattern in client bundle: '+rx);
  }
  const d = diagnose({});
  for (const s of d.secrets) assert.deepEqual(Object.keys(s).sort(), ['name','present'], 'diagnostics expose names and presence only, never values');
});

test('ADAPTERS: contract-only fabric cannot fake success, and an unavailable adapter is never delivered', () => {
  const { cfg } = schema.validate({});
  for (const a of Object.values(fabric.REGISTRY)){
    const r = fabric.invoke(a, cfg, { anything:'x' });
    assert.equal(r.ok, false, a.adapter_id+' must not succeed');
    assert.equal(r.delivered, false, a.adapter_id+' must never report delivery');
    assert.ok(['BLOCKED_EXTERNAL','OFF','DEFERRED','UNKNOWN'].includes(r.state), a.adapter_id+' state: '+r.state);
    assert.ok(r.provenance.startsWith('adapter:'), 'provenance recorded');
    assert.match(r.message, /nothing was sent anywhere|Refusing rather than inventing/);
  }
  // even a hypothetically ON capability with no provider refuses rather than inventing
  const forced = { ...cfg, cap_external_report:'ON' };
  const r = fabric.invoke(fabric.REGISTRY.adp_report, forced, { report_id:'r1' });
  assert.equal(r.ok, false);
  assert.equal(r.failure, 'NOT_AUTHORIZED');
  assert.equal(r.delivered, false);
  // health never claims ready
  for (const h of fabric.healthAll(cfg)) assert.equal(h.ready, false, h.adapter_id+' cannot be READY');
});

test('DIAGNOSTICS: read-only, honest readiness, UNKNOWN dependency is not ready, non-servable profile is not ready', () => {
  const before = JSON.stringify(fs.readdirSync(ROOT).sort());
  const d = diagnose({ profile:'local' });
  assert.equal(d.liveness, true);
  assert.equal(d.readiness, true);
  assert.equal(d.runtime.external_deps, 0);
  assert.equal(JSON.stringify(fs.readdirSync(ROOT).sort()), before, 'diagnostics mutate nothing');
  const contract = diagnose({ profile:'staging-contract' });
  assert.equal(contract.readiness, false);
  assert.ok(contract.readiness_reasons.includes('profile_not_servable'));
  // an adapter in an UNKNOWN state must block readiness (UNKNOWN is not READY)
  const fab = require('../adapters/fabric');
  const saved = fab.REGISTRY.adp_report.health;
  fab.REGISTRY.adp_report.health = () => ({ state:'UNKNOWN', ready:false, reason:'probe failed' });
  try {
    const unknownDep = diagnose({ profile:'local' });
    assert.equal(unknownDep.readiness, false, 'UNKNOWN dependency state is not ready');
    assert.ok(unknownDep.readiness_reasons.includes('dependency_unknown'));
  } finally { fab.REGISTRY.adp_report.health = saved; }
  const bad = diagnose({ profile:'local', data_dir:'/proc/lionland-nope' });
  assert.ok(bad.readiness === false || bad.store.state === 'EMPTY');
  // no child content, ever
  assert.ok(!JSON.stringify(d).match(/displayName|player_id|subject_id/), 'diagnostics carry no child data');
});

test('LIVE SERVER: boots on loopback, serves the world, health split is real, second start refuses the port', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'ll-serve-'));
  const port = 45000 + Math.floor(Math.random()*500);
  const env = { ...process.env, LIONLAND_PORT:String(port), LIONLAND_DATA_DIR:dir, LIONLAND_PROFILE:'local' };
  const { spawn } = require('node:child_process');
  const logPath = path.join(dir,'server.log');
  const log = fs.openSync(logPath,'a');
  const srv = spawn('node',[path.join(ROOT,'tools','serve.js')],{ env, cwd:ROOT, stdio:['ignore',log,log] });
  const poll = (p) => { try { return JSON.parse(execFileSync('node',['-e',
      `const h=require('node:http');h.get({host:'127.0.0.1',port:${port},path:'${p}'},r=>{let b='';r.on('data',c=>b+=c);r.on('end',()=>{console.log(JSON.stringify({code:r.statusCode,body:b}))})}).on('error',()=>console.log('{"code":0,"body":""}'))`],
      {encoding:'utf8', timeout:3000})); } catch(e){ return { code:0, body:'' }; } };
  try{
    let up = { code:0 };
    for (let i=0; i<40 && up.code !== 200; i++){ up = poll('/healthz'); if (up.code !== 200) execFileSync('sleep',['0.1']); }
    assert.equal(up.code, 200, 'server came up on loopback');
    const banner = fs.readFileSync(logPath,'utf8');
    assert.match(banner, new RegExp(`http://127.0.0.1:${port}`));
    assert.match(banner, /every external capability is off/);
    const get = poll;
    assert.equal(get('/healthz').code, 200);
    const ready = get('/readyz'); assert.equal(ready.code, 200);
    assert.equal(JSON.parse(ready.body).readiness, true);
    const diag = get('/diagnostics'); assert.equal(diag.code, 200);
    assert.ok(!diag.body.includes('LIONLAND_ADAPTER_TOKEN=') );
    const home = poll('/'); assert.equal(home.code, 200); assert.ok(home.body.length > 10000, 'the world is served');
    // second start must refuse, not corrupt
    const second = spawnSync('node',[path.join(ROOT,'tools','serve.js')],{ env, encoding:'utf8' });
    assert.equal(second.status, 3);
    assert.match(second.stderr, /PORT_IN_USE/);
  } finally { srv.kill('SIGTERM'); }
});

test('SERVE REFUSES a contract-only profile: staging-contract and production-disabled describe a contract, not a running product', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'ll-prof-'));
  for (const profile of ['staging-contract','production-disabled']){
    const r = spawnSync('node',[path.join(ROOT,'tools','serve.js')],
      { env:{ ...process.env, LIONLAND_PROFILE:profile, LIONLAND_DATA_DIR:dir, LIONLAND_PORT:'45999' }, encoding:'utf8', timeout:8000 });
    assert.equal(r.status, 2, profile+' must not serve');
    assert.match(r.stderr, /PROFILE_NOT_SERVABLE/);
  }
});

test('§5 POPULATION SHRINKAGE: the gate self-guard notices deleted, renamed, concatenated and extension-changed batteries', () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(),'ll-shrink-'));
  execFileSync('bash',['-c',`cp -r ${ROOT}/tools ${ROOT}/test ${ROOT}/src ${ROOT}/world ${ROOT}/policy ${work}/ 2>/dev/null || true`]);
  const gate = path.join(work,'tools','gate.js');
  const gateSrc = fs.readFileSync(gate,'utf8');
  const run = () => spawnSync('node',[gate],{ cwd:work, encoding:'utf8' });
  // attack 1: delete a battery from the wiring but leave it on disk
  fs.writeFileSync(gate, gateSrc.replace("'test/garden.test.js',",''));
  let r = run(); assert.equal(r.status, 2, 'unwired battery must fail the gate');
  assert.match(r.stderr, /HARNESS_DEFECT/);
  assert.match(r.stderr, /garden/, 'and must name the battery it lost');
  // attack 2: space-concatenated paths (the historical 77-vs-81 defect).
  // derive a genuinely adjacent pair from the file rather than assuming one —
  // an attack that fails to apply is not evidence.
  const pair = gateSrc.match(/'(test\/[^']+)','(test\/[^']+)'/);
  assert.ok(pair, 'found an adjacent battery pair to concatenate');
  fs.writeFileSync(gate, gateSrc.replace(`'${pair[1]}','${pair[2]}'`, `'${pair[1]} ${pair[2]}'`));
  r = run();
  assert.equal(r.status, 2, 'concatenated paths must fail the gate');
  assert.match(r.stderr, /HARNESS_DEFECT/);
  // attack 3: nonexistent path added (population inflated with a ghost)
  fs.writeFileSync(gate, gateSrc.replace("const BATTERIES = [","const BATTERIES = ['test/ghost.test.js',"));
  r = run(); assert.notEqual(r.status, 0, 'a ghost battery must not pass');
  // and the gate stays usable outside a git workspace instead of crashing
  fs.writeFileSync(gate, gateSrc);
  const noGit = run();
  assert.ok(noGit.stdout.includes('UNKNOWN_NOT_A_GIT_WORKSPACE'), 'missing git is reported, not crashed');
  assert.ok(!noGit.stdout.includes('"verdict": "GATE_GREEN"'), 'unknown cleanliness is not green');
  // attack 4: battery renamed on disk so the wiring points at nothing
  fs.writeFileSync(gate, gateSrc);
  fs.renameSync(path.join(work,'test','garden.test.js'), path.join(work,'test','garden.test.js.disabled'));
  r = run(); assert.notEqual(r.status, 0, 'renamed/disabled battery must not silently vanish');
  fs.rmSync(work, { recursive:true, force:true });
});

test('BUILD FRESHNESS: the committed build artifacts match a fresh build from source', () => {
  // A clean-room restore runs bootstrap, which rebuilds. If the committed
  // artifacts are stale, the restored workspace fails its own cleanliness gate
  // and the archive looks broken to a fresh engineer. This asserts that the
  // build is both DETERMINISTIC and COMMITTED-CURRENT.
  const crypto = require('node:crypto');
  const artifacts = ['dist/lionland-engine.js','dist/lionland-first-playable.html'];
  const before = artifacts.map(f => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT,f))).digest('hex'));
  const r = spawnSync('node',[path.join(ROOT,'tools','lionland.js'),'build'],{ cwd:ROOT, encoding:'utf8' });
  assert.equal(r.status, 0, 'build succeeds');
  const after = artifacts.map(f => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT,f))).digest('hex'));
  assert.deepEqual(after, before, 'a rebuild from source must reproduce the committed artifacts exactly');
});
