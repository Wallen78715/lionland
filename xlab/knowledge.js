// LL-X LAB-001 / xp_knowledge — CHARACTER KNOWLEDGE PHYSICS + SOCIAL FIREWALL.
//
// A character may know a thing only if one of these is true:
//   WITNESSED    — they were in the place when it happened.
//   TOLD         — the child told them, through a governed channel.
//   PUBLIC_WORLD — it is a fact about the world, not about the child.
// Anything else is NO_SOURCE. Not a hedge, not a guess: unknown.
//
// CAPTAIN MEMORY != UNLIMITED CHILD HISTORY. What a character may hold is a
// closed set of world facts about the child in front of them. There is no
// history, no count, no timestamp and no other child, anywhere, ever.
'use strict';
const { assertPlayable } = require('./../src/core/session');
const causality = require('./causality');

const SOURCES = ['WITNESSED','TOLD','PUBLIC_WORLD','NO_SOURCE'];
// Where each fact happens. A character witnesses it only by being there.
const WHERE = {
  f_bridge_repaired:'zon_math_mountain', f_lumen_found:'zon_math_mountain',
  f_adventure_done:'zon_science_lab', f_lab_open:'zon_captain_square',
  f_explored_country:'zon_world_explorer', f_coral_found:'zon_adventure_harbor',
  f_island_visited:'zon_isle_whispers', f_orrery_woken:'zon_knowledge_tower'
};
// Facts that are about the WORLD rather than about a child. Anyone may know these.
const PUBLIC_FACTS = ['f_lab_open'];
const CHARACTERS = {
  chr_captain:{ id:'chr_captain', name:'Captain Commander',
    presence:(store, session_id)=> { try { return require('./../src/core/captain-presence').captainState(store, session_id).zone_id; } catch(e){ return null; } } },
  npc_lamplighter:{ id:'npc_lamplighter', name:'Mo the lamplighter',
    presence:(store, session_id, now)=> { const wt = require('./../src/core/worldtime');
      return require('./../src/core/npcs').NPCS.npc_lamplighter.routine[wt.phase(now)]; } },
  npc_keeper:{ id:'npc_keeper', name:'Odd Jansen', presence:()=> 'zon_adventure_harbor' }
};
function character(id){ const c = CHARACTERS[id]; if (!c) throw new Error('UNKNOWN_CHARACTER'); return c; }

// Does this character know this fact about THIS child? The source must resolve.
function knows(store, session_id, character_id, fact_id, opts = {}){
  const ses = assertPlayable(store, session_id);
  const chr = character(character_id);
  causality.fact(fact_id); // refuses an invented fact
  const now = opts.now ?? Date.now();
  const trueForChild = causality.holds(store, ses.player_id, fact_id);
  if (!trueForChild)
    return { knows:false, via:'NO_SOURCE', why:'it did not happen', character:chr.name, about:'THIS_CHILD' };
  if (PUBLIC_FACTS.includes(fact_id))
    return { knows:true, via:'PUBLIC_WORLD', why:'anyone standing in the world can see this', character:chr.name };
  const told = (opts.told ?? []).includes(fact_id);
  if (told)
    return { knows:true, via:'TOLD', why:'you told them, through a channel the world governs', character:chr.name };
  const where = WHERE[fact_id];
  const wasThere = chr.presence(store, session_id, now) === where;
  if (wasThere)
    return { knows:true, via:'WITNESSED', why:`they were in ${where} when it happened`, character:chr.name };
  return { knows:false, via:'NO_SOURCE', character:chr.name,
    why:`they were not in ${where}, you did not tell them, and it is not the world's business`,
    hedge:null, guess:null };
}
// THE SOCIAL KNOWLEDGE FIREWALL. Asked about another child, the answer is always
// no — and the question itself is recorded as refused rather than answered.
function knowsAbout(store, session_id, character_id, fact_id, other_player_id){
  const ses = assertPlayable(store, session_id);
  character(character_id); causality.fact(fact_id);
  if (other_player_id && other_player_id !== ses.player_id)
    return { knows:false, via:'NO_SOURCE', firewall:'SOCIAL_KNOWLEDGE_FIREWALL',
      why:'no character in Lion Land may know another child\u2019s world',
      leaked:false, true_in_store:'NOT_CONSULTED' };
  return knows(store, session_id, character_id, fact_id);
}
// What a character may hold about the child in front of them: a closed set, and
// nothing that resembles a history.
function memoryOf(store, session_id, character_id, opts = {}){
  const ses = assertPlayable(store, session_id);
  character(character_id);
  const held = Object.keys(causality.FACTS).filter(f =>
    knows(store, session_id, character_id, f, opts).knows);
  return { character:character_id, holds:held, bound:Object.keys(causality.FACTS).length,
    history:null, visit_count:null, timestamps:null, other_children:null, inferences:null,
    note:'A closed set of world facts about the child here now. Not a history, and not about anybody else.' };
}
module.exports = { SOURCES, WHERE, PUBLIC_FACTS, CHARACTERS, character, knows, knowsAbout, memoryOf };
