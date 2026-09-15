// LL-X LAB-001 / xp_captain — EMBODIED CAPTAIN INTELLIGENCE.
//
// Captain decides what to OFFER from two things only: what the world currently
// IS, and what he legitimately KNOWS (xp_knowledge). That is enough to feel like
// somebody who is actually standing there.
//
// THE LINE THAT MATTERS: an adaptive helper is exactly where a system starts
// modelling a child. So this module never counts attempts, never notices
// failure, never times anything and never infers a state of mind. Help arrives
// because the WORLD is a certain way, or because the child asked — never
// because Captain decided something about them.
//
// HE SUGGESTS. EVERY ENGINE STILL DECIDES.
'use strict';
const { assertPlayable } = require('./../src/core/session');
const knowledge = require('./knowledge');
const causality = require('./causality');

// Situations are read from the WORLD. Each names the fact that makes it true and
// what Captain could offer if he also knows the relevant thing.
const SITUATIONS = [
  { id:'sit_sealed_floor', where:'zon_knowledge_tower',
    when:(s,ses,p)=> { const t = s.state.tower?.[`${p}:tower`]; return !!t && !t.orrery; },
    needs_knowledge:null,
    offer:'There are three ways past every floor in here. Turning the mechanism is only one of them.' },
  { id:'sit_bridge_mended', where:'zon_math_mountain', needs_knowledge:'f_bridge_repaired',
    when:()=> true,
    offer:'You mended that. Whatever is at the summit is yours to find now.' },
  { id:'sit_lab_open', where:'zon_captain_square', needs_knowledge:'f_lab_open',
    when:()=> true,
    offer:'That door was shut this morning. It is open because of you.' },
  { id:'sit_harbour_ready', where:'zon_adventure_harbor', needs_knowledge:'f_coral_found',
    when:()=> true,
    offer:'Coral only surfaces for explorers. The Wavesong is at her berth whenever you are.' },
  { id:'sit_garden_growing', where:'zon_health_garden', needs_knowledge:null,
    when:(s,ses,p)=> Object.keys(s.state.garden ?? {}).some(k=>k.startsWith(p+':')),
    offer:'Something of yours is growing in there. It will still be growing tomorrow.' },
  { id:'sit_island_ashore', where:'zon_isle_whispers', needs_knowledge:'f_island_visited',
    when:()=> true,
    offer:'You sailed here. Nobody is sailing you back until you are ready.' }
];
const GENERIC = 'Welcome back, little lion. Everything here will wait for you.';

// What the world currently is, for this child, in this place. No child metrics.
function situation(store, session_id){
  const ses = assertPlayable(store, session_id);
  const here = SITUATIONS.filter(s => s.where === ses.zone_id)
    .filter(s => { try { return !!s.when(store, session_id, ses.player_id); } catch(e){ return false; } });
  return { zone:ses.zone_id, matched:here.map(s=>s.id),
    measured_child:null, attempts:null, failures:null, time_spent:null, frustration:null };
}
// What Captain offers. Every offer must be BOTH possible in the world AND
// justified by something he legitimately knows.
function offer(store, session_id, opts = {}){
  const ses = assertPlayable(store, session_id);
  const sit = situation(store, session_id);
  for (const id of sit.matched){
    const s = SITUATIONS.find(x=>x.id === id);
    if (s.needs_knowledge){
      const k = knowledge.knows(store, session_id, 'chr_captain', s.needs_knowledge, opts);
      if (!k.knows) continue;              // he will not mention what he does not know
      return { says:s.offer, situation:s.id, justified_by:s.needs_knowledge, via:k.via,
        required:false, deadline:null, streak:null, solves_it:false, grants:null,
        measured_child:null };
    }
    return { says:s.offer, situation:s.id, justified_by:'WORLD_STATE', via:'PUBLIC_WORLD',
      required:false, deadline:null, streak:null, solves_it:false, grants:null, measured_child:null };
  }
  return { says:GENERIC, situation:null, justified_by:null, via:null,
    required:false, deadline:null, streak:null, solves_it:false, grants:null, measured_child:null };
}
// Help is given when ASKED. It points at the next legitimate thing to try and
// never at the answer.
const HELP = {
  tower:'Try the riddle instead of the mechanism. Or stop answering entirely and look behind things.',
  sea:'Coral looks the way we should be going. Watch her, not the compass.',
  garden:'Water it once and leave. That is the whole of it.',
  making:'Put two things together that have no business being together. See what happens.',
  stage:'Nobody is marking you. Pick the part that sounds most fun to say out loud.'
};
function helpWith(store, session_id, topic){
  assertPlayable(store, session_id);
  if (!HELP[topic]) return { says:'Ask me about the tower, the sea, the garden, making, or the stage.',
    gave_answer:false, escalated:false };
  return { says:HELP[topic], gave_answer:false, escalated:false, after_failures:null,
    note:'A direction, not an answer. He will say the same thing the tenth time, without a sigh.' };
}
module.exports = { SITUATIONS, GENERIC, HELP, situation, offer, helpWith };
