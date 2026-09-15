// LL-F-002C §5-§8 — REALITY BRIDGE. Architecture for future mobile/AR/VR,
// with every external capability honestly OFF today. VR is a presentation
// adapter over the SAME authority; it never becomes a second authority system.
'use strict';
const CAPABILITIES = {
  AR_ADAPTER:          { status:'DEFERRED',         reason:'No AR runtime in this programme. Interface reserved.' },
  VR_ADAPTER:          { status:'DEFERRED',         reason:'Presentation adapter only; same world authority, same missions, same parent policy.' },
  LOCATION_CAPABILITY: { status:'OFF',              reason:'Never requested in this programme. See SAFE_ZONE_POLICY.' },
  CAMERA_CAPABILITY:   { status:'OFF',              reason:'Never requested in this programme.' },
  REAL_MULTIPLAYER:    { status:'BLOCKED_EXTERNAL', reason:'Requires production identity, moderation and infrastructure.' }
};
const SAFE_ZONE_POLICY = Object.freeze({
  absolute_invariant: 'ONE CHILD MUST NEVER RECEIVE ANOTHER CHILD\u2019S PRECISE LIVE LOCATION.',
  forbidden_exposure: ['home','school','routine','precise_movement_history','parent_location','public_child_location_map'],
  future_requirements: ['purpose_bound','parent_governed','minimum_necessary','retention_limited','fail_safe']
});
function capability(name){
  const c = CAPABILITIES[name];
  if (!c) throw new Error('UNKNOWN_CAPABILITY');
  return { name, ...c };
}
function requireCapability(name){
  const c = capability(name);
  if (c.status !== 'ON') throw new Error(`CAPABILITY_${c.status}: ${name}`);
  return c;
}
// §7 — synthetic expedition harness for the future AR loop. The expedition is a
// CONTEXT around the same discovery engine, never a second authority. All
// coordinates are EXPLICITLY synthetic; real activation requires LOCATION_CAPABILITY.
function syntheticExpedition(){
  return { context:'SYNTHETIC_TEST_ONLY', coordinates:{ synthetic:true, x:0, y:0, note:'Not real GPS. LOCATION_CAPABILITY is OFF.' } };
}
function authorizedExplorationContext(store, session_id){
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state !== 'ACTIVE') throw new Error('SESSION_NOT_ACTIVE'); // same session authority as the world
  // real expeditions would additionally require: parent expedition consent + SAFE_ZONE_POLICY + LOCATION_CAPABILITY=ON
  return { expedition:'CAPTAIN_EXPEDITION', authority:'SAME_WORLD_SESSION', ...syntheticExpedition() };
}
module.exports = { CAPABILITIES, SAFE_ZONE_POLICY, capability, requireCapability, syntheticExpedition, authorizedExplorationContext };
