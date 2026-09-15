// LL-PLUG-001 §5 — CONFIGURATION CONTRACT. Types, defaults, applicability.
// Every externally-dependent capability defaults OFF/BLOCKED_EXTERNAL.
// Configuration CANNOT rewrite kernel safety/authority laws (§5, enforced in
// validate(): KERNEL_LAWS are not configurable keys at all).
'use strict';
const PROFILES = ['local','test','demo','staging-contract','production-disabled'];
const SCHEMA = {
  profile:            { type:'enum', values:PROFILES, default:'local', required:true, scope:'server', desc:'Environment profile.' },
  host:               { type:'string', default:'127.0.0.1', scope:'server', desc:'Bind address. Conservative by default; never 0.0.0.0 implicitly.' },
  port:               { type:'int', default:4173, min:1024, max:65535, scope:'server', desc:'Local port.' },
  data_dir:           { type:'path', default:'./.lionland-data', scope:'server', desc:'Writable store location. Synthetic data only.' },
  log_level:          { type:'enum', values:['silent','error','info','debug'], default:'info', scope:'server', desc:'Operator logging. Never logs child content.' },
  request_timeout_ms: { type:'int', default:5000, min:100, max:60000, scope:'server', desc:'Adapter/request timeout ceiling.' },
  // ---- capability switches: all externally dependent, all OFF ----
  cap_real_multiplayer:   { type:'capability', default:'BLOCKED_EXTERNAL', scope:'server', desc:'Real networked multiplayer. Requires a genuine backend + separate authorization.' },
  cap_external_report:    { type:'capability', default:'BLOCKED_EXTERNAL', scope:'server', desc:'Delivery of child safety reports to an external human service.' },
  cap_production_auth:    { type:'capability', default:'BLOCKED_EXTERNAL', scope:'server', desc:'Real family accounts / production identity provider.' },
  cap_captain_service:    { type:'capability', default:'BLOCKED_EXTERNAL', scope:'server', desc:'Production Captain runtime (voice/model/asset service).' },
  cap_3d_runtime:         { type:'capability', default:'DEFERRED', scope:'server', desc:'3D client runtime. Architecture only.' },
  cap_gps:                { type:'capability', default:'OFF', scope:'server', desc:'Device location. Never enabled in this programme.' },
  cap_camera:             { type:'capability', default:'OFF', scope:'server', desc:'Camera access.' },
  cap_ar:                 { type:'capability', default:'DEFERRED', scope:'server', desc:'AR presentation.' },
  cap_vr:                 { type:'capability', default:'DEFERRED', scope:'server', desc:'VR presentation.' },
  cap_money:              { type:'capability', default:'OFF', scope:'server', desc:'Real money / economy. No store, no currency.' },
  cap_bridge_cyberkidz:   { type:'capability', default:'BLOCKED_EXTERNAL', scope:'server', desc:'Cross-system port. Separate trust domain.' },
  cap_bridge_healthkidz:  { type:'capability', default:'BLOCKED_EXTERNAL', scope:'server', desc:'Cross-system port. Special-category health data must never flow here.' },
  cap_bridge_captaintv:   { type:'capability', default:'BLOCKED_EXTERNAL', scope:'server', desc:'Cross-system port.' },
  cap_bridge_hollywoodzero:{ type:'capability', default:'BLOCKED_EXTERNAL', scope:'server', desc:'Cross-system port.' },
  cap_bridge_whitebox:    { type:'capability', default:'BLOCKED_EXTERNAL', scope:'server', desc:'Cross-system port.' },
  // ---- public client config (never contains secrets) ----
  public_world_name:  { type:'string', default:'Lion Land', scope:'public', desc:'Shown in the client.' },
  public_reduced_motion_default:{ type:'bool', default:false, scope:'public', desc:'Start in reduced-motion presentation.' }
};
const CAPABILITY_STATES = ['ON','OFF','DEFERRED','BLOCKED_EXTERNAL','UNKNOWN'];
// §5: these are laws, not settings. No config key may address them.
const KERNEL_LAWS = ['parent_authority','session_authority','player_isolation','no_child_free_text',
  'transient_death_on_session_end','reward_requires_canonical_evidence','no_popularity_metrics','no_streaks'];
const SECRET_NAMES = ['LIONLAND_ADAPTER_TOKEN','LIONLAND_REPORT_ENDPOINT_KEY','LIONLAND_AUTH_CLIENT_SECRET'];

function defaults(){ const o={}; for (const [k,s] of Object.entries(SCHEMA)) o[k]=s.default; return o; }
function validate(input = {}, { strict = true } = {}){
  const cfg = defaults(); const errors = []; const warnings = [];
  for (const [k,v] of Object.entries(input)){
    if (KERNEL_LAWS.includes(k)){ errors.push(`KERNEL_LAW_NOT_CONFIGURABLE: ${k} is a law, not a setting`); continue; }
    const s = SCHEMA[k];
    if (!s){ (strict ? errors : warnings).push(`UNKNOWN_CONFIG_KEY: ${k}`); continue; }
    if (s.type === 'enum' && !s.values.includes(v)) { errors.push(`BAD_VALUE: ${k} must be one of ${s.values.join('|')}`); continue; }
    if (s.type === 'capability'){
      if (!CAPABILITY_STATES.includes(v)) { errors.push(`BAD_CAPABILITY_STATE: ${k}`); continue; }
      if (v === 'ON'){ errors.push(`CAPABILITY_REQUIRES_EXTERNAL_AUTHORIZATION: ${k} cannot be switched ON in this build; no provider is configured and none is authorized`); continue; }
    }
    if (s.type === 'int'){ const n = Number(v);
      if (!Number.isInteger(n) || (s.min!=null && n<s.min) || (s.max!=null && n>s.max)) { errors.push(`BAD_VALUE: ${k} must be an integer in [${s.min},${s.max}]`); continue; }
      cfg[k]=n; continue; }
    if (s.type === 'bool'){ cfg[k] = v === true || v === 'true'; continue; }
    cfg[k]=v;
  }
  if (cfg.profile === 'production-disabled' || cfg.profile === 'staging-contract'){
    // §9: production stays disabled until external requirements are satisfied
    warnings.push('PROFILE_NOT_SERVABLE: this profile describes a contract, not a running product; local launch is refused.');
  }
  if (cfg.host !== '127.0.0.1' && cfg.host !== 'localhost'){
    warnings.push('NON_LOOPBACK_BIND: binding beyond loopback exposes a build that has never been independently audited.');
  }
  return { cfg, errors, warnings, ok: errors.length === 0 };
}
function publicConfig(cfg){ const o={}; for (const [k,s] of Object.entries(SCHEMA)) if (s.scope==='public') o[k]=cfg[k]; return o; }
module.exports = { SCHEMA, PROFILES, CAPABILITY_STATES, KERNEL_LAWS, SECRET_NAMES, defaults, validate, publicConfig };
