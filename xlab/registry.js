// LL-X LAB-001 — EXPERIMENT REGISTRY. Every experiment carries a card before it
// carries code. A cool demo without a distinguishing test is a demo, not a
// proven technology, so each card names its baseline, its differentiator, and
// the negative control that separates the claimed mechanism from coincidence.
'use strict';
const STATES = ['PROPOSED','PROTOTYPE','PROBED','ATTACKED','MUTATED','COMPOSED','GRADUATED','HELD','KILLED'];
const SAFETY_CLASSES = ['NO_AUTHORITY','READS_CANON','WRITES_WORLD','TOUCHES_CHILD_DATA'];
const CARDS = {
  xp_genome: {
    experiment_id:'xp_genome', title:'Semantic Object Genome', order:1, state:'ATTACKED',
    hypothesis:'If objects describe WHAT THEY ARE rather than WHAT THEY DO, then a new object gains correct affordances with no new interaction code, and the world appears to have anticipated the child.',
    baseline:'Affordances hand-written per object (the current objects.js: each verb explicitly listed).',
    differentiator:'A brand-new object, never mentioned anywhere in code, yields correct affordances purely from its traits.',
    authority_touched:'NONE — the genome proposes affordances; the interaction engine still decides.',
    data_touched:'NONE — no child data of any kind.',
    safety_class:'NO_AUTHORITY',
    deterministic_core:'trait -> affordance rules, pure functions, no randomness.',
    generative_surface:'none in this slice.',
    test_oracle:'A new object with traits gains exactly the affordances its traits imply, and no others.',
    negative_control:'An object with NO traits yields NO affordances — proving affordances come from traits and not from the object merely existing.',
    mutation_targets:['trait ignored','affordance invented','authority verb derived'],
    performance_budget:'affordance derivation under 1ms for the whole object registry.',
    rollback:'delete xlab/genome.js; nothing else depends on it.',
    failure_mode:'If traits disagree with hand-written capabilities, the HAND-WRITTEN ones win and the disagreement is reported.',
    graduation_criteria:'Differentiator demonstrated, negative control holds, mutations killed, no authority surface added.',
    non_claims:['this is not AI','this does not generate content','this grants nothing'] },
  xp_algebra: {
    experiment_id:'xp_algebra', title:'Capability Algebra for Safe Emergence', order:2, state:'ATTACKED',
    hypothesis:'If capabilities compose by explicit algebra, children get surprising legitimate play while privilege stays impossible to synthesise.',
    baseline:'Every interaction enumerated by hand; nothing composes.',
    differentiator:'Unlisted-but-sensible combinations become available (hot + hollow + water = steam play), while no composition of any length yields an authority-bearing capability.',
    authority_touched:'NONE by construction — authority verbs are excluded from the algebra\u2019s alphabet.',
    data_touched:'NONE.',
    safety_class:'NO_AUTHORITY',
    deterministic_core:'closed composition table over traits; pure.',
    generative_surface:'none.',
    test_oracle:'Composition yields exactly the authored emergent affordances.',
    negative_control:'EXHAUSTIVE SEARCH: every composition up to depth 3 over the full trait alphabet is enumerated and none produces an authority verb — the claim is proven by search, not by assertion.',
    mutation_targets:['authority verb enters the alphabet','composition depth unbounded','emergent result grants progression'],
    performance_budget:'exhaustive depth-3 search under 250ms.',
    rollback:'delete xlab/algebra.js.',
    failure_mode:'Unknown composition yields NOTHING rather than a guess.',
    graduation_criteria:'Exhaustive negative control passes; mutations killed.',
    non_claims:['this is not emergence in the AI sense','no capability is ever created at runtime'] }
};
function card(id){ const c = CARDS[id]; if (!c) throw new Error('UNKNOWN_EXPERIMENT'); return c; }
function complete(id){
  const c = card(id);
  const required = ['hypothesis','baseline','differentiator','authority_touched','data_touched','safety_class',
    'test_oracle','negative_control','mutation_targets','performance_budget','rollback','failure_mode',
    'graduation_criteria','non_claims'];
  const missing = required.filter(k => c[k] == null || (Array.isArray(c[k]) && !c[k].length));
  return { complete: missing.length === 0, missing };
}
module.exports = { STATES, SAFETY_CLASSES, CARDS, card, complete };
