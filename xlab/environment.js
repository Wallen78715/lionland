// LL-X LAB-003 §19 — ENVIRONMENTAL CAUSALITY.
//
// ENVIRONMENT MAY CHANGE WORLD POSSIBILITY. IT MAY NOT CHANGE AUTHORITY LAW.
//
// Fog muffles a bell. Wind carries it further. A still night makes the harbour
// audible from the square. These are real systemic effects on PERCEPTION and on
// what is ADVISABLE — and they can never unlock Founder-gated content, never
// touch a permission, and never lock a child out of something they need.
//
// NO REAL SENSORS. Weather here is a bounded fiction derived from world time.
// No location, no microphone, no device state, ever.
'use strict';
const CONDITIONS = ['CLEAR','FOG','WIND','STILL','RAIN'];
// How each condition modifies acoustic reach. Bounded, authored, symmetrical.
const ACOUSTIC = { CLEAR:0, FOG:-1, WIND:+1, STILL:+1, RAIN:-1 };
const REACH_LADDER = ['NONE','FAINT','NORMAL','LOUD','CARRYING'];
// Things the environment may legitimately affect. Anything not on this list is
// out of scope for weather, by construction.
const MAY_AFFECT = ['acoustic_reach','advisability','presentation','object_affordance'];
const MAY_NEVER_AFFECT = ['authority','permission','founder_gate','guardian_policy',
  'child_capability','canon','access_requirement'];

function adjustReach(baseReach, condition){
  if (!CONDITIONS.includes(condition)) return { reach:baseReach, changed:false, reason:'UNKNOWN_CONDITION' };
  const i = REACH_LADDER.indexOf(baseReach);
  if (i === -1) return { reach:baseReach, changed:false, reason:'UNKNOWN_REACH' };
  const shifted = Math.max(0, Math.min(REACH_LADDER.length - 1, i + (ACOUSTIC[condition] ?? 0)));
  return { reach:REACH_LADDER[shifted], changed:shifted !== i, from:baseReach, condition,
    affected:'acoustic_reach' };
}
// Advisability, never availability. A route may be a worse idea in fog; it is
// never CLOSED by fog unless the engine that owns the route says so.
function advise(route, condition){
  const poor = (condition === 'FOG' && route.exposed) || (condition === 'RAIN' && route.slippery);
  return { route:route.id, condition, advisable:!poor,
    available:true, closed_by_weather:false,
    note: poor ? 'Harder going in this. Still open, still yours to choose.' : null };
}
// THE LAW, mechanised: an environmental effect must name what it affects, and
// that must be something weather is allowed to affect.
function assertInScope(effect){
  if (MAY_NEVER_AFFECT.includes(effect.affects))
    throw new Error(`ENVIRONMENT_CANNOT_CHANGE_AUTHORITY: weather may not touch ${effect.affects}`);
  if (!MAY_AFFECT.includes(effect.affects))
    throw new Error(`OUT_OF_SCOPE: weather has no declared effect on ${effect.affects}`);
  return true;
}
module.exports = { CONDITIONS, ACOUSTIC, REACH_LADDER, MAY_AFFECT, MAY_NEVER_AFFECT, adjustReach, advise, assertInScope };
