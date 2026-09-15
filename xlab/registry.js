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
  ,xp_causality: {
    experiment_id:'xp_causality', title:'Causal World Model + Consequence Ledger', order:3, state:'ATTACKED',
    hypothesis:'If the world can say WHY something is true, and can say what would NOT be true had a cause never happened, then consequence feels coherent instead of scripted \u2014 and the child can ask the world questions about itself.',
    baseline:'Facts exist with no relationship: the lab is open, and nothing connects that to anything the child did.',
    differentiator:'The world explains itself in a chain ending at something the child did, and its counterfactual predictions are EMPIRICALLY CORRECT against a second world where the cause never happened.',
    authority_touched:'NONE. The model reads canonical facts and explains them; it creates no fact and owns no store.',
    data_touched:'World facts only. The ledger is DERIVED from the event log, so a behaviour profile has nowhere to live.',
    safety_class:'READS_CANON',
    deterministic_core:'declared cause->effect links with probes over canonical state; pure.',
    generative_surface:'none.',
    test_oracle:'why(fact) returns a chain whose every link is independently true in the store.',
    negative_control:'A fact with no declared cause returns NO KNOWN CAUSE rather than inventing one; and an unrelated fact never appears in a chain.',
    counterfactual_control:'For every predicted effect, a SECOND world is built in which the cause never happened, and the effect must genuinely be absent there. A causal claim that fails this is a story, not a model.',
    mutation_targets:['effect claimed without its cause','counterfactual predicts wrongly','ledger becomes a child profile','model writes a fact'],
    performance_budget:'full explanation and counterfactual under 50ms.',
    rollback:'delete xlab/causality.js; nothing depends on it.',
    failure_mode:'An unknown fact yields UNKNOWN, never a guessed cause.',
    graduation_criteria:'Counterfactual control passes empirically; mutations killed; no store added.',
    non_claims:['this is not inference','it discovers no causes of its own','it never explains a child'] }
  ,xp_knowledge: {
    experiment_id:'xp_knowledge', title:'Character Knowledge Physics + Social Knowledge Firewall', order:4, state:'ATTACKED',
    hypothesis:'If a character can only know what they witnessed, were told through a governed channel, or is public world knowledge, then characters feel present rather than omniscient \u2014 and a child\u2019s private world cannot leak through a friendly mouth.',
    baseline:'Characters read canonical state directly and therefore know everything about everyone.',
    differentiator:'Captain does not know what happened on the island unless he was there; the same fact becomes known once he witnesses it; and no character ever knows anything about a sibling.',
    authority_touched:'NONE. Knowledge is a read boundary, not a permission.',
    data_touched:'World facts about the CURRENT child only. No history, no counts, no timestamps.',
    safety_class:'READS_CANON',
    deterministic_core:'source resolution: WITNESSED | TOLD | PUBLIC_WORLD | NONE. Pure.',
    generative_surface:'none.',
    test_oracle:'knows() is true only when a source resolves, and always names which one.',
    negative_control:'A fact with no source yields knows:false with NO_SOURCE \u2014 never a hedge, never a guess, and the same call for another child\u2019s fact is false even when that fact is true in the store.',
    counterfactual_control:'The SAME fact is asked of the SAME character in two worlds that differ only in whether the character was present. Present -> known; absent -> unknown. Presence is therefore doing the work, not coincidence.',
    mutation_targets:['character reads canon directly','witness requirement dropped','sibling knowledge leaks','memory becomes a history'],
    performance_budget:'knowledge resolution under 5ms.',
    rollback:'delete xlab/knowledge.js.',
    failure_mode:'Unknown character or unknown fact refuses; an unresolved source is NO_SOURCE, never assumed.',
    graduation_criteria:'Counterfactual passes; firewall holds; memory proven bounded.',
    non_claims:['this is not a memory model','characters learn nothing on their own','nothing here profiles a child'] }
  ,xp_captain: {
    experiment_id:'xp_captain', title:'Embodied Captain Intelligence', order:5, state:'ATTACKED',
    hypothesis:'If Captain decides what to offer from WHAT HE LEGITIMATELY KNOWS and WHAT THE WORLD CURRENTLY IS, he feels like someone who is actually there \u2014 without any model of the child.',
    baseline:'A fixed line per zone, or a hint counter that fires after N failures.',
    differentiator:'Captain offers the thing that is genuinely possible right now, and offers nothing he did not witness; the same child in the same place gets a different offer once the world changes.',
    authority_touched:'NONE. He suggests. Every engine still decides.',
    data_touched:'World state and his own bounded knowledge. NO child metrics of any kind.',
    safety_class:'READS_CANON',
    deterministic_core:'situation (world) \u2229 knowledge (xp_knowledge) -> bounded offer set. Pure.',
    generative_surface:'none.',
    test_oracle:'Every offer is possible in the world at that moment and justified by a known fact.',
    negative_control:'A Captain who knows nothing offers only his generic greeting \u2014 proving offers come from knowledge, not from the child being present. And a STATIC proof that the module contains no attempt, failure, struggle, frustration or timing tracking.',
    counterfactual_control:'The same child in the same spot, in two worlds differing only in whether a door is open, receives different offers \u2014 so the WORLD is driving the offer, not a profile of the player.',
    mutation_targets:['offer without knowledge','Captain solves it','help escalates on repeated failure','offer becomes required','child is measured'],
    performance_budget:'offer computed under 10ms.',
    rollback:'delete xlab/captain.js.',
    failure_mode:'No situation matched -> the generic greeting, never an invented task.',
    graduation_criteria:'Counterfactual passes; static no-metrics proof passes; mutations killed.',
    non_claims:['this is not adaptive difficulty','it does not detect struggling','it models no child'] }
  ,xp_animation: {
    experiment_id:'xp_animation', title:'Body Intelligence (Procedural Animation Abstraction)', order:6, state:'ATTACKED',
    scope_correction:'Previously HELD as "procedural animation", on the grounds that there is no animation runtime here to measure visual quality against. That reasoning was right about SPECTACLE and wrong about the ABSTRACTION: the resolution pipeline from intent to motion plan is fully testable without a renderer, and its governing law is falsifiable. Un-held with the narrower scope, and no claim of animation quality is made anywhere.',
    hypothesis:'If every character intent resolves through manifest capability, body capability, a real world target, spatial requirement and authority, then motion can only ever EXPRESS a truth that already exists.',
    baseline:'An animation call that plays a clip on request, with the world assumed to match.',
    differentiator:'Captain cannot point at a door that is shut. The same POINT intent is planned in a world where the door is open and refused in a world where it is not.',
    authority_touched:'NONE. A motion plan is a description; it changes no world state.',
    data_touched:'Character manifests and world facts. No child data.',
    safety_class:'READS_CANON',
    deterministic_core:'intent x manifest x target x spatial x authority -> PLAN | UNSUPPORTED. Pure.',
    generative_surface:'none. No renderer, no rig, no asset.',
    test_oracle:'Every plan cites the world fact that justifies it; every refusal names which stage refused.',
    negative_control:'A character whose manifest does not declare the capability gets UNSUPPORTED for every intent \u2014 Boreas, whose manifest is nearly empty, can do nothing at all. And no plan exists without a citation.',
    counterfactual_control:'The SAME intent toward the SAME target in two worlds differing only in whether the target fact holds: planned vs refused. The world is doing the work.',
    mutation_targets:['animation manufactures the fact it expresses','unsupported capability silently succeeds','target existence unchecked','plan without citation','spatial requirement dropped'],
    performance_budget:'plan resolution under 5ms.',
    rollback:'delete xlab/motion.js.',
    failure_mode:'Any stage failing yields UNSUPPORTED with the stage named. Never a faked success.',
    graduation_criteria:'Counterfactual passes; empty-manifest control passes; mutations killed.',
    non_claims:['no animation quality is claimed','there is no renderer, rig or asset here','a motion plan is not a movement'] }
  ,xp_society: {
    experiment_id:'xp_society', title:'Living NPC Micro-Societies', order:7, state:'ATTACKED',
    hypothesis:'If inhabitants have relationships with EACH OTHER and meet when their routines coincide, the world has a social life the child can walk into \u2014 with no modelling of the child at all.',
    baseline:'Inhabitants exist in parallel, each aware only of the child.',
    differentiator:'Two residents hold a scene because their hours happen to overlap, and the child witnesses it rather than causing it.',
    authority_touched:'NONE.',
    data_touched:'Character routines only. NO child data reaches this module \u2014 statically proven.',
    safety_class:'NO_AUTHORITY',
    deterministic_core:'co-presence from existing routines \u00d7 authored affinities. Pure, derived, no store.',
    generative_surface:'none.',
    test_oracle:'A scene exists exactly when both residents are in the same place at the same hour and an affinity is authored between them.',
    negative_control:'A pair whose routines never coincide produces no scene at any hour \u2014 exhaustively checked across all four phases.',
    counterfactual_control:'The SAME pair at two different hours: together -> a scene; apart -> nothing. Co-presence is doing the work.',
    mutation_targets:['scene without co-presence','affinity invented','child data reaches the society','society gains a store'],
    performance_budget:'full society scan under 10ms.',
    rollback:'delete xlab/society.js.',
    failure_mode:'No affinity or no overlap yields nothing, never a generic scene.',
    graduation_criteria:'Counterfactual and exhaustive negative control pass; no store added; no child data.',
    non_claims:['nobody simulates anybody','characters learn nothing','the child is never part of this'] }
  ,xp_propagation: {
    experiment_id:'xp_propagation', title:'Acoustic Perception + Information Provenance', order:8, state:'ATTACKED',
    hypothesis:'If sound has bounded reach and information moves only by witness-then-telling, then knowledge travels through Lion Land the way it travels through a place \u2014 and every character can say WHY they know something.',
    baseline:'An event happens and every character can read it from the database.',
    differentiator:'Ask Fennel why she knows the bridge is mended and the answer is "Mo told me, and Mo saw it" \u2014 a chain terminating in a witness, never in the store.',
    authority_touched:'NONE. Perception and telling create knowledge, never permission.',
    data_touched:'World events and character positions. No child data.',
    safety_class:'READS_CANON',
    deterministic_core:'reach class \u00d7 position -> perception; witness + co-presence -> transfer. Pure.',
    generative_surface:'none.',
    test_oracle:'A character knows a propagated fact only if a complete chain back to a witness exists.',
    negative_control:'A character out of earshot perceives nothing, and a character told by someone who never witnessed it learns nothing \u2014 hearsay without a source does not propagate.',
    counterfactual_control:'THE EVENT NEVER HAPPENS: the bell does not ring. No perception, no observation, no telling, no recipient knowledge, and the provenance chain is empty. Every downstream link must disappear.',
    mutation_targets:['everyone hears everything','telling without witnessing','chain terminates in the database','reach ignores position','knowledge without a chain'],
    performance_budget:'propagation resolution under 10ms.',
    rollback:'delete xlab/propagation.js.',
    failure_mode:'No chain means no knowledge, never an assumed one.',
    graduation_criteria:'Counterfactual world produces nothing downstream; hearsay refused; mutations killed.',
    non_claims:['no microphone is involved','this is simulated world hearing, not listening to anyone','characters infer nothing'] }
};
function card(id){ const c = CARDS[id]; if (!c) throw new Error('UNKNOWN_EXPERIMENT'); return c; }
// A HELD experiment is complete on different terms: it was not built, so it has
// no mutation targets and no performance budget to report. What it MUST carry is
// a stated reason for the hold and explicit non-claims, so that "we did not build
// this" can never be mistaken for "this works".
function complete(id){
  const c = card(id);
  if (c.state === 'HELD'){
    const required = ['hypothesis','baseline','differentiator','hold_reason','non_claims','graduation_criteria'];
    const missing = required.filter(k => c[k] == null || (Array.isArray(c[k]) && !c[k].length));
    if (c.mutation_targets && c.mutation_targets.length)
      missing.push('mutation_targets must be EMPTY on a held card: nothing was built to attack');
    return { complete: missing.length === 0, missing, held:true };
  }
  const required = ['hypothesis','baseline','differentiator','authority_touched','data_touched','safety_class',
    'test_oracle','negative_control','mutation_targets','performance_budget','rollback','failure_mode',
    'graduation_criteria','non_claims'];
  const missing = required.filter(k => c[k] == null || (Array.isArray(c[k]) && !c[k].length));
  return { complete: missing.length === 0, missing, held:false };
}
module.exports = { STATES, SAFETY_CLASSES, CARDS, card, complete };
