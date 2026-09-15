// LL-X LAB-001 / xp_propagation — ACOUSTIC PERCEPTION + INFORMATION PROVENANCE.
//
// CHARACTERS SHOULD KNOW THE WORLD THROUGH THE WORLD, NOT BY READING THE
// DATABASE LIKE GOD.
//
// A bell rings. Who could hear it? Not everyone. Reach is bounded by where the
// sound was made and where each character actually is. Hearing creates an
// OBSERVATION. An observation can be TOLD to someone standing with you. The
// recipient then knows it — and can say why.
//
// NO MICROPHONE IS INVOLVED. This is simulated world hearing. Nothing here
// listens to anybody, and no child data reaches this module.
'use strict';
const worldtime = require('./../src/core/worldtime');
const { NPCS } = require('./../src/core/npcs');

const REACH = { LOUD:['same','adjacent'], NORMAL:['same'], FAINT:['same'] };
// Which zones are within earshot of which. Authored, bounded, small.
const EARSHOT = {
  zon_adventure_harbor:['zon_captain_square'],
  zon_captain_square:['zon_adventure_harbor','zon_lion_gate','zon_lion_cafe'],
  zon_lion_cafe:['zon_captain_square'],
  zon_lion_gate:['zon_captain_square']
};
function whereIs(npc_id, phase){ return NPCS[npc_id]?.routine?.[phase] ?? null; }
function canHear(listener_zone, source_zone, reach_class){
  if (!listener_zone || !source_zone) return false;
  const classes = REACH[reach_class] ?? REACH.NORMAL;
  if (listener_zone === source_zone) return classes.includes('same');
  if (!classes.includes('adjacent')) return false;
  return (EARSHOT[source_zone] ?? []).includes(listener_zone);
}
// An audible event. It is a world event, not a knowledge event: hearing it is
// what turns it into something a character knows.
function ring(event){
  return { event_id:event.event_id, source_zone:event.source_zone, reach:event.reach ?? 'NORMAL',
    fact:event.fact, at_phase:event.phase, heard_by:null };
}
// Who perceived it. Position decides, every time.
function perceive(audioEvent, now = Date.now()){
  const phase = audioEvent.at_phase ?? worldtime.phase(now);
  const heard = [];
  for (const id of Object.keys(NPCS)){
    const zone = whereIs(id, phase);
    if (canHear(zone, audioEvent.source_zone, audioEvent.reach))
      heard.push({ who:id, where:zone, via:'HEARD', event:audioEvent.event_id, fact:audioEvent.fact });
  }
  return { event:audioEvent.event_id, heard_by:heard.map(h=>h.who), observations:heard,
    everyone_heard:false, note:'Only those actually within earshot. Position decided this, not the event.' };
}
// KNOWLEDGE LEDGER — per run, not stored. A character knows a fact only via a
// link: WITNESSED (they were there) or TOLD_BY (someone who knew, telling them).
function newLedger(){ return { links:[] }; }
function observe(ledger, observation){
  ledger.links.push({ who:observation.who, fact:observation.fact, via:'WITNESSED',
    where:observation.where, from:null });
  return ledger;
}
function knows(ledger, who, fact){
  return ledger.links.some(l => l.who === who && l.fact === fact);
}
// Telling. The teller must ACTUALLY KNOW IT, and both must be in the same place.
// Hearsay from someone who never witnessed and was never told does not propagate.
function tell(ledger, { from, to, fact, phase }){
  if (!knows(ledger, from, fact))
    return { told:false, reason:'TELLER_DOES_NOT_KNOW_IT', note:'you cannot pass on what you never learned' };
  const a = whereIs(from, phase), b = whereIs(to, phase);
  if (!a || a !== b)
    return { told:false, reason:'NOT_TOGETHER', note:`${from} is in ${a}, ${to} is in ${b}` };
  if (knows(ledger, to, fact)) return { told:true, already:true };
  ledger.links.push({ who:to, fact, via:'TOLD_BY', where:a, from });
  return { told:true, where:a, from, to };
}
// WHY DO YOU KNOW? The chain, back to a witness. If it does not end in someone
// who was actually there, it is not knowledge.
function whyDoYouKnow(ledger, who, fact){
  const chain = [];
  let cursor = who, guard = 0;
  while (guard++ < 12){
    const link = ledger.links.find(l => l.who === cursor && l.fact === fact);
    if (!link) return { knows:false, chain:[], because:'NO_CHAIN', from_database:false };
    chain.push({ who:link.who, via:link.via, where:link.where, from:link.from });
    if (link.via === 'WITNESSED') break;
    cursor = link.from;
  }
  const rooted = chain.length && chain[chain.length-1].via === 'WITNESSED';
  return { knows:rooted, chain, rooted_in_witness:rooted, from_database:false,
    because: rooted
      ? chain.map(c => c.via === 'WITNESSED' ? `${c.who} saw it in ${c.where}` : `${c.from} told ${c.who} in ${c.where}`).reverse().join(', and then ')
      : 'NO_CHAIN' };
}
module.exports = { REACH, EARSHOT, whereIs, canHear, ring, perceive, newLedger, observe, knows, tell, whyDoYouKnow };
