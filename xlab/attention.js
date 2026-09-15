// LL-X LAB-002 §6 — THE WORLD ATTENTION ENGINE.
//
// WORLD ATTENTION MODELS CHARACTERS. IT DOES NOT MODEL THE CHILD.
//
// Not every character reacts to every event. Attention is selected from what a
// character can PERCEIVE, what they are CURRENTLY DOING, and whether the event
// is RELEVANT to their declared concerns. It may determine "Captain notices the
// ship arriving". It may never determine "the child looks bored, add excitement".
'use strict';
const propagation = require('./propagation');
const { NPCS } = require('./../src/core/npcs');

const CAPACITY = 1; // one thing at a time. Attention that notices everything is not attention.
// What each character is declared to care about. Authored, not learned.
const CONCERNS = {
  npc_keeper:['harbour','vessels','weather'], npc_baker:['supplies','the cafe','neighbours'],
  npc_lamplighter:['light','evening','the square'], npc_gardener:['growing','weather','the garden'],
  npc_archivist:['records','old things','the tower'], npc_busker:['music','an audience'],
  chr_captain:['the child','adventure','the whole kingdom']
};
const ACTIVITY_WEIGHT = { IDLE:0, ROUTINE:1, ENGAGED:2, COMMITTED:3 }; // higher = harder to distract
function relevance(who, event){
  const cares = CONCERNS[who] ?? [];
  return cares.filter(c => (event.about ?? []).includes(c)).length;
}
// Who notices what. Perception first — you cannot attend to what you could not
// perceive — then relevance against declared concerns, then current activity.
function attend(events, { who, activity = 'ROUTINE', phase = 'DAY' }){
  const where = NPCS[who]?.routine?.[phase] ?? null;
  const perceivable = events.filter(e =>
    propagation.canHear(where, e.source_zone, e.reach ?? 'NORMAL'));
  const scored = perceivable
    .map(e => ({ event:e.event_id, relevance:relevance(who, e), about:e.about ?? [] }))
    .filter(s => s.relevance > ACTIVITY_WEIGHT[activity] - 1)
    .sort((a,b) => b.relevance - a.relevance || (a.event < b.event ? -1 : 1));
  return { who, where, activity,
    perceivable:perceivable.map(e=>e.event_id),
    notices:scored.slice(0, CAPACITY).map(s=>s.event),
    ignored:scored.slice(CAPACITY).map(s=>s.event),
    could_not_perceive:events.filter(e=>!perceivable.includes(e)).map(e=>e.event_id),
    modelled:'CHARACTER', modelled_child:null, engagement:null, boredom:null, retention:null,
    note:'Selected from what this character could perceive and is declared to care about.' };
}
module.exports = { CAPACITY, CONCERNS, ACTIVITY_WEIGHT, relevance, attend };
