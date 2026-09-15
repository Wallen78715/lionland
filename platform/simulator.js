// LL-CONSOLE-001 §45 — PLATFORM SIMULATOR. EXPLICITLY SYNTHETIC. This exists to
// attack state transitions before any dev kit exists. It is not certification
// evidence, and every object it produces says so.
'use strict';
const SYNTHETIC = true;
const EVENTS = ['SIGN_IN','SIGN_OUT','USER_SWITCH','CONTROLLER_CONNECT','CONTROLLER_DISCONNECT',
  'NETWORK_ONLINE','NETWORK_OFFLINE','SUSPEND','RESUME','ENTITLEMENT_OWNED','ENTITLEMENT_NOT_OWNED',
  'ENTITLEMENT_UNKNOWN','CLOUD_SAVE_OK','CLOUD_SAVE_CONFLICT','CLOUD_SAVE_FAIL','ACHIEVEMENT_OK',
  'ACHIEVEMENT_FAIL','STORAGE_FULL','LOCALE_CHANGE'];
function create(){ return { synthetic:SYNTHETIC, evidence_class:'SYNTHETIC_SIMULATION_NOT_CERTIFICATION',
  user:'pu_local_1', online:true, controller:true, storage_ok:true, locale:'en', log:[] }; }
function fire(sim, event, payload = {}){
  if (!EVENTS.includes(event)) throw new Error('UNKNOWN_SIMULATOR_EVENT');
  const s = { ...sim, log:[...sim.log, { event, at:sim.log.length }] };
  switch(event){
    case 'SIGN_IN':  return { ...s, user: payload.user ?? 'pu_local_1' };
    case 'SIGN_OUT': return { ...s, user:null };
    case 'USER_SWITCH': return { ...s, user: payload.user ?? 'pu_local_2' };
    case 'CONTROLLER_CONNECT':    return { ...s, controller:true };
    case 'CONTROLLER_DISCONNECT': return { ...s, controller:false };
    case 'NETWORK_ONLINE':  return { ...s, online:true };
    case 'NETWORK_OFFLINE': return { ...s, online:false };
    case 'STORAGE_FULL':    return { ...s, storage_ok:false };
    case 'LOCALE_CHANGE':   return { ...s, locale: payload.locale ?? 'sv' };
    default: return s;
  }
}
// Simulated service results carry their synthetic provenance so no report,
// matrix or battery can quietly promote them to real platform evidence.
function serviceResult(sim, event){
  const base = { synthetic:true, evidence_class:'SYNTHETIC_SIMULATION_NOT_CERTIFICATION', event };
  switch(event){
    case 'ENTITLEMENT_OWNED':     return { ...base, state:'AVAILABLE', owned:true, grants_world_state:false };
    case 'ENTITLEMENT_NOT_OWNED': return { ...base, state:'AVAILABLE', owned:false, grants_world_state:false };
    case 'ENTITLEMENT_UNKNOWN':   return { ...base, state:'UNKNOWN', owned:false, grants_world_state:false };
    case 'CLOUD_SAVE_OK':         return { ...base, ok:true };
    case 'CLOUD_SAVE_CONFLICT':   return { ...base, ok:false, failure:'CLOUD_CONFLICT', resolve:'ASK_PLAYER' };
    case 'CLOUD_SAVE_FAIL':       return { ...base, ok:false, failure:'UNAVAILABLE' };
    case 'ACHIEVEMENT_OK':        return { ...base, ok:true, grants_world_state:false };
    case 'ACHIEVEMENT_FAIL':      return { ...base, ok:false, failure:'UNAVAILABLE', grants_world_state:false };
    default: return { ...base, state:'UNKNOWN' };
  }
}
module.exports = { SYNTHETIC, EVENTS, create, fire, serviceResult };
