// LL-X LAB-001 / xp_genome — THE SEMANTIC OBJECT GENOME.
//
// Objects currently say WHAT THEY DO ("this supports LIGHT"). The genome lets
// them say WHAT THEY ARE ("hollow, rigid, holds water"), and derives what can
// be done with them. That is the difference between a world that was programmed
// for you and a world that appears to have anticipated you.
//
// IT GRANTS NOTHING. The genome PROPOSES affordances; the interaction engine
// still decides, and the hand-written capability list always wins a disagreement.
'use strict';
const TRAITS = ['rigid','hollow','soft','heavy','light','buoyant','fragile','hot','cold','wet',
                'luminous','resonant','fibrous','transparent','living','mechanical','inscribed'];
// Each rule: traits required -> affordance offered. Closed, authored, pure.
const RULES = [
  { needs:['hollow'],                gives:'LOOK_INSIDE',  why:'a hollow thing has an inside' },
  { needs:['hollow','wet'],          gives:'POUR_OUT',     why:'a hollow wet thing can be emptied' },
  { needs:['resonant'],              gives:'STRIKE',       why:'a resonant thing answers when struck' },
  { needs:['resonant','hollow'],     gives:'HEAR_ECHO',    why:'a hollow resonant thing carries an echo' },
  { needs:['buoyant','wet'],         gives:'FLOAT_IT',     why:'a buoyant thing floats on water' },
  { needs:['luminous'],              gives:'LOOK_AT_LIGHT',why:'a luminous thing can be looked into' },
  { needs:['luminous','transparent'],gives:'CAST_COLOUR',  why:'light through a transparent thing colours the room' },
  { needs:['fibrous'],               gives:'TUG',          why:'a fibrous thing can be pulled' },
  { needs:['fibrous','soft'],        gives:'WEAVE_WITH',   why:'soft fibres can be woven' },
  { needs:['mechanical'],            gives:'TURN_IT',      why:'a mechanical thing turns' },
  { needs:['inscribed'],             gives:'READ_MARKS',   why:'an inscribed thing carries marks to read' },
  { needs:['hot','hollow'],          gives:'WATCH_STEAM',  why:'a hot hollow thing steams' },
  { needs:['cold','transparent'],    gives:'WATCH_FROST',  why:'frost forms on cold clear things' },
  { needs:['fragile'],               gives:'HANDLE_GENTLY',why:'a fragile thing asks for care' },
  { needs:['living'],                gives:'WATCH_IT',     why:'a living thing is worth watching' }
];
// AUTHORITY VERBS ARE NOT IN THE ALPHABET. The genome cannot express them, so it
// cannot derive them; this list exists so a test can prove the absence.
const AUTHORITY_VERBS = ['GRANT','UNLOCK','APPROVE','PROMOTE','AWARD','ENTER_LOCKED_ZONE',
  'SET_POLICY','END_SESSION','BEFRIEND','PUBLISH','SPEND'];
function affordances(traits = []){
  const have = new Set(traits.filter(t=>TRAITS.includes(t)));
  return RULES.filter(r => r.needs.every(n => have.has(n)))
    .map(r => ({ affordance:r.gives, from:r.needs, why:r.why, grants:null, authority:null }));
}
// Describe any object — including one the code has never seen — from traits alone.
function describe(object){
  const derived = affordances(object.traits ?? []);
  const declared = object.interaction_capabilities ?? [];
  // the hand-written list always wins a disagreement, and the disagreement is reported
  const conflicts = derived.filter(d => declared.length && !declared.includes(d.affordance))
    .map(d => ({ derived:d.affordance, not_declared:true }));
  return { object_id:object.object_id ?? '(unregistered)', traits:object.traits ?? [],
    derived:derived.map(d=>d.affordance), declared,
    offered: declared.length ? declared : derived.map(d=>d.affordance),
    conflicts, grants:null,
    note: declared.length
      ? 'This object states its own capabilities; the genome only comments.'
      : 'No capabilities were written for this object. Everything offered came from what it IS.' };
}
function traitsOf(object_id){
  // traits for the existing registry, added without touching objects.js
  const MAP = {
    obj_square_fountain:['hollow','wet','resonant'], obj_square_telescope:['mechanical','rigid'],
    obj_gate_lantern:['luminous','hollow','fragile'], obj_gate_ledger:['inscribed','fibrous'],
    obj_cafe_drum:['resonant','hollow','rigid'], obj_cafe_chair:['soft','rigid'],
    obj_harbor_water:['wet','cold'], obj_ship_ropes:['fibrous','heavy'],
    obj_garden_tree:['living','fibrous'], obj_lab_prism:['transparent','rigid','fragile'],
    obj_wonder_machine:['mechanical','resonant'], obj_arena_drum:['resonant','hollow'],
    obj_arena_rings:['fibrous','heavy'], obj_explorer_compass:['mechanical','inscribed'],
    obj_explorer_maptable:['inscribed','rigid'], obj_gate_doors:['rigid','heavy','mechanical'],
    obj_star_bridge:['rigid','luminous']
  };
  return MAP[object_id] ?? [];
}
module.exports = { TRAITS, RULES, AUTHORITY_VERBS, affordances, describe, traitsOf };
