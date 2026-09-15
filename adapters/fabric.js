// LL-PLUG-001 §12-§19 — GOVERNED ADAPTER FABRIC. Boundaries, not integrations.
// Every adapter declares identity/version/capabilities/health and passes through
// identity -> domain -> purpose -> minimum data -> policy -> capability ->
// provenance -> envelope -> destination. An unavailable adapter is
// BLOCKED_EXTERNAL or UNKNOWN. It is NEVER fake success.
'use strict';
const { SECRET_NAMES } = require('../config/schema');
const FAILURE_CLASSES = ['UNAVAILABLE','TIMEOUT','REFUSED_BY_POLICY','MALFORMED_RESPONSE','NOT_AUTHORIZED','UNKNOWN'];
const DOMAINS = ['multiplayer','moderation','identity','captain_runtime','client_runtime','reality_bridge','cross_system'];

function contractOf(a){
  return { adapter_id:a.adapter_id, version:a.version, domain:a.domain, purpose:a.purpose,
    capabilities:a.capabilities, minimum_data:a.minimum_data, state:a.state };
}
// The one call site. No adapter may bypass it, and it cannot return success
// for a capability whose config state is not ON.
function invoke(adapter, cfg, req = {}){
  const started = Date.now();
  const base = { adapter_id:adapter.adapter_id, domain:adapter.domain, version:adapter.version,
    provenance:`adapter:${adapter.adapter_id}@${adapter.version}`, requested_at:started };
  const capState = cfg[adapter.capability_key];
  if (capState !== 'ON'){
    return { ...base, ok:false, state:capState ?? 'UNKNOWN', failure:'UNAVAILABLE',
      delivered:false, message:`${adapter.domain} is ${capState ?? 'UNKNOWN'} in this build; nothing was sent anywhere.` };
  }
  // Reaching here would require a genuinely configured provider. There is none,
  // and a fabricated success would be the worst possible lie — so we refuse.
  if (!adapter.provider_configured){
    return { ...base, ok:false, state:'UNKNOWN', failure:'NOT_AUTHORIZED', delivered:false,
      message:'Capability is ON but no provider is configured. Refusing rather than inventing a result.' };
  }
  try{
    const payload = adapter.minimise(req); // minimum data, enforced by the adapter
    for (const k of Object.keys(payload)) if (SECRET_NAMES.includes(k)) throw new Error('SECRET_IN_PAYLOAD');
    const res = adapter.send(payload, cfg.request_timeout_ms);
    if (!res || typeof res !== 'object') return { ...base, ok:false, state:'UNKNOWN', failure:'MALFORMED_RESPONSE', delivered:false };
    return { ...base, ok:true, state:'ON', delivered:!!res.delivered, response:res };
  }catch(e){
    return { ...base, ok:false, state:'UNKNOWN', failure: FAILURE_CLASSES.includes(e.message) ? e.message : 'UNKNOWN', delivered:false };
  }
}
// Reference adapters: contracts with no providers behind them (§13-§19).
function stub(adapter_id, domain, capability_key, purpose, minimum_data){
  return { adapter_id, version:'0.1.0-contract', domain, capability_key, purpose, minimum_data,
    capabilities:['describe','health'], state:'CONTRACT_ONLY', provider_configured:false,
    minimise:(req)=>({ ...Object.fromEntries(minimum_data.map(k=>[k, req[k] ?? null])) }),
    send(){ throw new Error('UNAVAILABLE'); },
    health(){ return { state:'BLOCKED_EXTERNAL', ready:false, reason:'no provider configured' }; } };
}
const REGISTRY = {
  adp_multiplayer:   stub('adp_multiplayer','multiplayer','cap_real_multiplayer','Server-authoritative shared world sessions',['session_id','player_id','action']),
  adp_report:        stub('adp_report','moderation','cap_external_report','Hand a child safety report to a human review service',['report_id','category','occurred_at']),
  adp_auth:          stub('adp_auth','identity','cap_production_auth','Verify a real guardian and link real family accounts',['guardian_ref','subject_ref']),
  adp_captain:       stub('adp_captain','captain_runtime','cap_captain_service','Production Captain asset/voice runtime',['utterance_intent','age_band']),
  adp_client3d:      stub('adp_client3d','client_runtime','cap_3d_runtime','3D presentation runtime',['scene_id','avatar_state']),
  adp_reality:       stub('adp_reality','reality_bridge','cap_ar','Lion Quest AR bridge',['zone_id']),
  adp_bridge_cyberkidz:  stub('adp_bridge_cyberkidz','cross_system','cap_bridge_cyberkidz','Cross-system port (separate trust domain)',['envelope']),
  adp_bridge_healthkidz: stub('adp_bridge_healthkidz','cross_system','cap_bridge_healthkidz','Cross-system port (special-category data must never flow)',['envelope']),
  adp_bridge_captaintv:  stub('adp_bridge_captaintv','cross_system','cap_bridge_captaintv','Cross-system port',['envelope']),
  adp_bridge_hollywoodzero: stub('adp_bridge_hollywoodzero','cross_system','cap_bridge_hollywoodzero','Cross-system port',['envelope']),
  adp_bridge_whitebox:   stub('adp_bridge_whitebox','cross_system','cap_bridge_whitebox','Cross-system port',['envelope'])
};
function registry(){ return Object.values(REGISTRY).map(contractOf); }
function healthAll(cfg){
  return Object.values(REGISTRY).map(a=>({ adapter_id:a.adapter_id, configured_state: cfg[a.capability_key] ?? 'UNKNOWN', ...a.health() }));
}
module.exports = { REGISTRY, FAILURE_CLASSES, DOMAINS, invoke, registry, healthAll, contractOf, stub };
