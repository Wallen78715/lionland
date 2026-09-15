// LL-CONSOLE-001 §4/§10/§19/§20 — PLATFORM PORTABILITY LAYER. One interface;
// a working LOCAL implementation; console targets are CONTRACT_ONLY until a
// real SDK, dev kit and account exist. The hard law of this file: a platform
// NEVER grants in-world progression. Trophies mirror the world; they cannot
// mint it, and a platform user is not a parent.
'use strict';
const TARGETS = ['local','pc','playstation','xbox','nintendo'];
const SERVICE_STATES = ['AVAILABLE','UNAVAILABLE','UNKNOWN','BLOCKED_EXTERNAL'];
const EXTERNAL_GATES = {
  playstation:['partner account','authorized SDK + dev kit','TRC certification pass','age rating','store contract'],
  xbox:       ['partner account','GDK + dev kit','XR certification pass','age rating','store contract'],
  nintendo:   ['developer authorization','NintendoSDK + dev kit','lotcheck pass','age rating','store contract'],
  pc:         ['store account (if published)','signing certificate','age rating where required'],
  local:      []
};
function localPlatform(){
  let users = [{ platform_user:'pu_local_1', label:'Player 1', signed_in:true }];
  return {
    target:'local', state:'AVAILABLE', synthetic:false,
    signIn(){ return { ok:true, user:users[0] }; },
    currentUser(){ return users[0] ?? null; },
    // §19: achievements MIRROR canonical badges. They never write world state.
    unlockAchievement(id, evidence){
      if (!evidence || !evidence.canonical_badge) return { ok:false, failure:'NO_CANONICAL_EVIDENCE', grants_world_state:false };
      return { ok:true, achievement:id, mirrors:evidence.canonical_badge, grants_world_state:false };
    },
    // §20/§21: no entitlement exists, and none can unlock world content here.
    entitlement(){ return { state:'BLOCKED_EXTERNAL', owned:false, grants_world_state:false,
      note:'No store, no DLC, no currency. REAL_MONEY=OFF.' }; },
    storage:{ writable:true, quota_bytes:50*1024*1024 }
  };
}
function contractPlatform(target){
  const gates = EXTERNAL_GATES[target];
  const blocked = (fn) => () => ({ ok:false, state:'BLOCKED_EXTERNAL', failure:'NO_SDK',
    grants_world_state:false, external_gates:gates,
    message:`${target}: ${fn} requires the real platform SDK, dev kit and account. Nothing was called.` });
  return { target, state:'BLOCKED_EXTERNAL', synthetic:false, external_gates:gates,
    signIn:blocked('sign-in'), currentUser:()=>null,
    unlockAchievement:blocked('achievement unlock'), entitlement:blocked('entitlement check'),
    storage:{ writable:false, quota_bytes:0 } };
}
function forTarget(target){
  if (!TARGETS.includes(target)) throw new Error('UNKNOWN_PLATFORM_TARGET');
  return target === 'local' ? localPlatform() : contractPlatform(target);
}
function readiness(){
  return TARGETS.map(t=>({ target:t, state: t==='local' ? 'AVAILABLE' : 'BLOCKED_EXTERNAL',
    external_gates: EXTERNAL_GATES[t], certified:false, submitted:false }));
}
module.exports = { TARGETS, SERVICE_STATES, EXTERNAL_GATES, forTarget, readiness, localPlatform, contractPlatform };
