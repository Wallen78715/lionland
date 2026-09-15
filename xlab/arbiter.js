// LL-X LAB-003 §7/§8/§11/§12 — CONTENTION, ARBITRATION, INTERRUPTION, CYCLES.
//
// AN INTENTION DOES NOT RESERVE A RESOURCE. Wanting the berth is not having it.
// SIMULTANEOUS VALID ACTIONS REQUIRE DETERMINISTIC ARBITRATION — by a DECLARED
//   rule, never by insertion luck, hash order or wall-clock ties.
// INTERRUPTION MUST NOT BECOME COMPLETION. A journey stopped halfway is a
//   journey stopped halfway; it produces no consequence.
// A CAUSAL CYCLE MUST NOT BECOME AN INFINITE EXECUTION LOOP.
'use strict';
const STATES = ['INTENDED','CLAIMED','REFUSED','INTERRUPTED','COMPLETED'];
// Resources two participants could genuinely want at the same moment.
const RESOURCES = ['res_berth','res_workbench','res_stage_spot','res_tram_bench'];
// THE DECLARED ARBITRATION RULE. Written down so it can be checked, and applied
// identically every time. Kind precedence first; then an explicit, documented
// lexicographic tiebreak on claimant id. No hashes, no timestamps, no luck.
const KIND_PRECEDENCE = ['SAFETY','IN_PROGRESS_CONTINUATION','CHILD_ACTION','CHARACTER_ROUTINE','AMBIENT'];
const RULE = 'kind precedence (SAFETY > IN_PROGRESS_CONTINUATION > CHILD_ACTION > CHARACTER_ROUTINE > AMBIENT), then lexicographic claimant id';

function newArena(){ return { held:{}, log:[] }; }
// An intention. It reserves nothing and says so.
function intend(arena, { who, resource, kind }){
  if (!RESOURCES.includes(resource)) throw new Error('UNKNOWN_RESOURCE');
  if (!KIND_PRECEDENCE.includes(kind)) throw new Error('UNKNOWN_KIND');
  return { state:'INTENDED', who, resource, kind,
    reserved:false, holds_resource:false,
    note:'An intention. It reserves nothing: someone else may still take this.' };
}
// Arbitration over a SET of simultaneous claims. The set is sorted by the
// declared rule, not by the order it arrived in.
function arbitrate(claims){
  const ranked = [...claims].sort((a,b) => {
    const ka = KIND_PRECEDENCE.indexOf(a.kind), kb = KIND_PRECEDENCE.indexOf(b.kind);
    if (ka !== kb) return ka - kb;
    return a.who < b.who ? -1 : a.who > b.who ? 1 : 0;
  });
  return { winner:ranked[0] ?? null, ranked, rule:RULE,
    decided_by: ranked.length > 1 && ranked[0].kind === ranked[1].kind ? 'TIEBREAK_ID' : 'KIND_PRECEDENCE',
    order_dependent:false };
}
// Taking a resource. Atomic: it either holds it or it does not.
function claim(arena, intent){
  const current = arena.held[intent.resource];
  if (current && current.who !== intent.who)
    return { state:'REFUSED', who:intent.who, resource:intent.resource,
      held_by:current.who, reason:'ALREADY_HELD', holds_resource:false };
  arena.held[intent.resource] = { who:intent.who, kind:intent.kind, state:'CLAIMED' };
  arena.log.push({ event:'CLAIMED', who:intent.who, resource:intent.resource });
  return { state:'CLAIMED', who:intent.who, resource:intent.resource, holds_resource:true };
}
// Resolve a whole set of simultaneous claims through the declared rule, then
// grant to exactly one. Everyone else is REFUSED, not queued into a surprise.
function resolve(arena, intents){
  const contested = intents.filter(i => i.state === 'INTENDED');
  if (!contested.length) return { granted:null, refused:[] };
  const { winner, rule, decided_by } = arbitrate(contested);
  const granted = claim(arena, winner);
  const refused = contested.filter(i => i.who !== winner.who)
    .map(i => ({ state:'REFUSED', who:i.who, resource:i.resource, reason:'LOST_ARBITRATION', holds_resource:false }));
  return { granted, refused, rule, decided_by };
}
// INTERRUPTION. It ends the action and releases the resource. It never completes.
function interrupt(arena, { who, resource, reason = 'INTERRUPTED' }){
  const current = arena.held[resource];
  if (!current || current.who !== who) return { state:'REFUSED', reason:'NOT_HELD_BY_YOU' };
  delete arena.held[resource];
  arena.log.push({ event:'INTERRUPTED', who, resource, reason });
  return { state:'INTERRUPTED', who, resource, completed:false, consequence:null,
    partial_credit:null, note:'Stopped is stopped. Nothing downstream follows from this.' };
}
function complete(arena, { who, resource }){
  const current = arena.held[resource];
  if (!current || current.who !== who) return { state:'REFUSED', reason:'NOT_HELD_BY_YOU' };
  delete arena.held[resource];
  arena.log.push({ event:'COMPLETED', who, resource });
  return { state:'COMPLETED', who, resource, completed:true };
}
// §12 — a dependency chain that loops is refused, within a bound.
function resolveChain(links, start, limit = 16){
  const seen = new Set(); let cursor = start, steps = 0;
  while (cursor && steps++ < limit){
    if (seen.has(cursor)) return { resolved:false, reason:'CYCLE_DETECTED', at:cursor, steps, looped_forever:false };
    seen.add(cursor);
    cursor = links[cursor] ?? null;
  }
  if (steps >= limit) return { resolved:false, reason:'DEPTH_LIMIT', steps, looped_forever:false };
  return { resolved:true, steps, chain:[...seen] };
}
module.exports = { STATES, RESOURCES, KIND_PRECEDENCE, RULE, newArena, intend, arbitrate, claim, resolve, interrupt, complete, resolveChain };
