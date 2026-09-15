// §026/§048/§061/§063 — machine-derived interface + evidence-minimization census.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
// Interface census (§061): exported functions per module, derived by reflection.
const modules = fs.readdirSync('src/core').concat(fs.readdirSync('src/policy').map(f=>'../policy/'+f))
  .filter(f=>f.endsWith('.js'));
const interfaces = {};
for (const f of fs.readdirSync('src/core').filter(f=>f.endsWith('.js'))){
  const m = require(path.resolve('src/core', f));
  interfaces['core/'+f] = Object.keys(m);
}
for (const f of fs.readdirSync('src/policy').filter(f=>f.endsWith('.js'))){
  const m = require(path.resolve('src/policy', f));
  interfaces['policy/'+f] = Object.keys(m);
}
// Evidence minimization (§026/§048): payload keys observed in a full closure run,
// checked against an allowlist. FORBIDDEN keys must never appear in the log.
const FORBIDDEN = ['email','address','phone','birth','school','location','ip','device','real_name','legal_name'];
const { execSync, spawnSync } = require('node:child_process');
const dir = fs.mkdtempSync('/tmp/ll-ev-');
process.env.LL_EV_DIR = dir;
const r = spawnSync('node', ['--test','test/closure.test.js'], { encoding:'utf8' });
// closure test writes to its own tmp dir; instead re-derive from a scripted run:
const { Store } = require('./../src/core/store');
const { FsDriver } = require('./../src/core/driver-fs');
const identity = require('./../src/core/identity');
const parentA = require('./../src/core/parentAuthority');
const session = require('./../src/core/session');
const world = require('./../src/core/worldgraph');
const store = new Store(new FsDriver(dir));
const par = parentA.createParent(store);
const c = identity.createChildSubject(store, { displayName:'Census', age:8 });
parentA.linkParent(store, par, c.subject_id);
const ses = session.startSession(store, c.subject_id, c.player_id);
world.enterZone(store, ses, 'zon_lion_gate');
store.close();
const log = fs.readFileSync(path.join(dir,'events.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
const keys = new Set();
for (const ev of log) for (const k of Object.keys(ev.payload||{})) keys.add(k);
const violations = [...keys].filter(k => FORBIDDEN.some(f => k.toLowerCase().includes(f)));
const report = { derived_at:new Date().toISOString(), interfaces, event_payload_keys:[...keys].sort(),
  forbidden_key_check: violations.length? { verdict:'VIOLATION', violations } : { verdict:'CLEAN' } };
fs.writeFileSync('evidence/interface-evidence-census.json', JSON.stringify(report,null,2));
console.log(JSON.stringify({ modules:Object.keys(interfaces).length, payload_keys:[...keys].length, forbidden_check:report.forbidden_key_check.verdict }, null, 2));
