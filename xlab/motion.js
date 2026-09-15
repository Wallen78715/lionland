// LL-X LAB-002 §2 — BODY INTELLIGENCE. The abstraction beneath animation.
//
// ANIMATION EXPRESSES TRUTH. ANIMATION DOES NOT CREATE TRUTH.
//
// If Captain points at the open Wonder Lab door, the door must actually be open.
// If he reaches for an object, that object must exist and expose a compatible
// affordance. If he cannot physically do a thing, the answer is UNSUPPORTED —
// never a faked success.
//
// FOUR LAYERS, NOT SYNONYMS:
//   ACTION INTENT       — what a character means to do.
//   WORLD ACTION        — what the owning engine actually does (not here).
//   CHARACTER MOTION    — the plan this module produces.
//   VISUAL PRESENTATION — a renderer, which does not exist in this build.
//
// A MOTION PLAN IS NOT A MOVEMENT. Nothing in this file changes world state.
'use strict';
const characters = require('./../src/core/characters');
const genome = require('./genome');
const causality = require('./causality');

const INTENTS = ['LOOK','TURN','APPROACH','FOLLOW','REACH','TOUCH','PICK_UP','PLACE','POINT',
                 'SIT','STAND','BOARD','DISEMBARK','REACT','HELP','PERFORM'];
const STAGES = ['MANIFEST','BODY','TARGET','SPATIAL','AUTHORITY','PLAN'];
// Which manifest dimension each intent draws on. An undeclared dimension is
// UNKNOWN in the manifest, and UNKNOWN is never permitted.
const NEEDS = {
  LOOK:'expressions', TURN:'locomotion', APPROACH:'locomotion', FOLLOW:'locomotion',
  REACH:'interaction_capabilities', TOUCH:'interaction_capabilities', PICK_UP:'interaction_capabilities',
  PLACE:'interaction_capabilities', POINT:'animation_sets', SIT:'animation_sets', STAND:'animation_sets',
  BOARD:'traversal', DISEMBARK:'traversal', REACT:'expressions', HELP:'interaction_capabilities',
  PERFORM:'animation_sets'
};
// Intents that assert something about the world must cite the fact that makes
// them true. Pointing at a shut door is a lie told with a body.
const ASSERTS_WORLD_FACT = ['POINT','LOOK','REACT'];
function refuse(stage, reason, extra = {}){
  return { planned:false, stage, reason, plan:null, cites:null, changed_world:false, ...extra };
}
function plan(store, session_id, { character_id, intent, target = null, requires_fact = null, spatial = {} }){
  // STAGE 1 — MANIFEST. Does this character declare anything at all here?
  if (!INTENTS.includes(intent)) return refuse('MANIFEST','UNKNOWN_INTENT');
  let m;
  try { m = characters.manifest(character_id); } catch(e){ return refuse('MANIFEST','UNKNOWN_CHARACTER'); }
  const dimension = NEEDS[intent];
  if (m[dimension] === characters.UNKNOWN)
    return refuse('MANIFEST', `UNSUPPORTED: ${character_id} declares no ${dimension}`, { unsupported:true });

  // STAGE 2 — BODY. Does the declared body actually offer this motion?
  const declared = Array.isArray(m[dimension]) ? m[dimension] : [m[dimension]];
  const bodyOk = declared.length > 0;
  if (!bodyOk) return refuse('BODY', `UNSUPPORTED: ${character_id} has no ${dimension} to move with`, { unsupported:true });

  // STAGE 3 — TARGET. Does the thing exist, and for a reach, does it afford it?
  if (['REACH','TOUCH','PICK_UP','PLACE'].includes(intent)){
    if (!target) return refuse('TARGET','NO_TARGET');
    const traits = genome.traitsOf(target);
    if (!traits.length) return refuse('TARGET', `UNKNOWN_TARGET: ${target} has no traits to reach for`);
    const affords = genome.affordances(traits).map(a=>a.affordance);
    if (!affords.length) return refuse('TARGET', `NO_COMPATIBLE_AFFORDANCE on ${target}`);
  }

  // STAGE 4 — SPATIAL. Bounded, deterministic, and honest about being bounded.
  if (['APPROACH','REACH','TOUCH','PICK_UP','SIT','BOARD'].includes(intent)){
    if (spatial.reachable === false)
      return refuse('SPATIAL', 'OUT_OF_REACH: the plan would require moving through something');
  }

  // STAGE 5 — AUTHORITY / TRUTH. An intent that asserts a world fact must cite a
  // fact that actually holds. THIS is the law: expression, never manufacture.
  let cites = null;
  if (ASSERTS_WORLD_FACT.includes(intent)){
    if (!requires_fact) return refuse('AUTHORITY','NO_CITATION: a gesture that asserts something must say what');
    const ses = store.state.sessions[session_id];
    if (!ses) return refuse('AUTHORITY','NO_SESSION');
    // an invented fact is UNKNOWN, not a lie: distinguish "there is no such fact"
    // from "that fact is not true", because they are different failures
    try { causality.fact(requires_fact); } catch(e){ return refuse('AUTHORITY','UNKNOWN_FACT'); }
    const holds = causality.holds(store, ses.player_id, requires_fact);
    if (!holds)
      return refuse('AUTHORITY', `WOULD_MANUFACTURE_TRUTH: ${character_id} cannot ${intent} at ${requires_fact}, which is not true`,
        { would_have_lied:true });
    cites = requires_fact;
  }

  // STAGE 6 — PLAN. A description of motion. It moves nothing.
  return { planned:true, stage:'PLAN', reason:null,
    plan:{ character:character_id, intent, target, uses:dimension, body:declared.slice(0,3),
      layers:{ action_intent:intent, world_action:'OWNED_ELSEWHERE',
        character_motion:`${intent.toLowerCase()} toward ${target ?? 'nothing in particular'}`,
        visual_presentation:'NO_RENDERER_IN_THIS_BUILD' } },
    cites, changed_world:false, animation_quality_claimed:false };
}
module.exports = { INTENTS, STAGES, NEEDS, ASSERTS_WORLD_FACT, plan };
