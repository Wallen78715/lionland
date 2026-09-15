// LL-PLUG-001 §8 — machine-readable diagnostics. Read-only: never mutates
// product state, never echoes secret VALUES, never contains child content.
'use strict';
const fs = require('node:fs'); const path = require('node:path');
const schema = require('../config/schema');
const fabric = require('../adapters/fabric');
function diagnose(input = {}){
  const { cfg, errors, warnings, ok } = schema.validate(input, { strict:false });
  const nodeOk = Number(process.versions.node.split('.')[0]) >= 20;
  const dataDir = cfg.data_dir;
  const storeState = (()=>{
    try{
      if (!fs.existsSync(dataDir)) return { state:'EMPTY', ready:true, note:'no local world yet; bootstrap creates it' };
      const log = path.join(dataDir,'events.jsonl');
      if (!fs.existsSync(log)) return { state:'EMPTY', ready:true };
      const lines = fs.readFileSync(log,'utf8').split('\n').filter(Boolean);
      const locked = fs.existsSync(path.join(dataDir,'WRITER.lock'));
      return { state: locked ? 'LOCKED_BY_WRITER' : 'REPLAYABLE', ready: !locked, events: lines.length, bytes: fs.statSync(log).size };
    }catch(e){ return { state:'UNKNOWN', ready:false, reason:'store unreadable' }; }
  })();
  const secrets = schema.SECRET_NAMES.map(n=>({ name:n, present: !!process.env[n] })); // names + presence ONLY
  const adapters = fabric.healthAll(cfg);
  // §8: UNKNOWN dependency state is NOT ready.
  const dependenciesReady = adapters.every(a=>a.state === 'BLOCKED_EXTERNAL' || a.ready === true);
  const servable = ['local','test','demo'].includes(cfg.profile);
  return {
    product:'lionland', schema_version:1, generated_at:new Date().toISOString(),
    runtime:{ node:process.versions.node, supported:nodeOk, platform:process.platform, external_deps:0 },
    profile:cfg.profile, servable_profile:servable,
    config:{ ok, errors, warnings, public: schema.publicConfig(cfg) },
    capabilities: Object.fromEntries(Object.entries(cfg).filter(([k])=>k.startsWith('cap_'))),
    store: storeState, secrets, adapters,
    liveness: true,
    readiness: !!(ok && nodeOk && storeState.ready && dependenciesReady && servable),
    readiness_reasons: [
      ...(ok?[]:['config_invalid']), ...(nodeOk?[]:['unsupported_node']),
      ...(storeState.ready?[]:['store_'+String(storeState.state).toLowerCase()]),
      ...(dependenciesReady?[]:['dependency_unknown']), ...(servable?[]:['profile_not_servable'])
    ]
  };
}
if (require.main === module){
  const out = diagnose({ profile: process.env.LIONLAND_PROFILE || 'local',
    data_dir: process.env.LIONLAND_DATA_DIR || './.lionland-data' });
  console.log(JSON.stringify(out, null, 2));
  process.exit(out.readiness ? 0 : 1);
}
module.exports = { diagnose };
