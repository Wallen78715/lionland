// LL-X LAB-001 / xp_causality — THE CAUSAL WORLD MODEL + CONSEQUENCE LEDGER.
//
// The world can say WHY something is true, and what would NOT be true had a
// cause never happened. That is the difference between consequence that feels
// coherent and consequence that feels scripted.
//
// IT OWNS NOTHING AND EXPLAINS ONLY THE WORLD. There is no store here: the
// ledger is DERIVED from canonical state, so a behaviour profile has nowhere to
// live. It never explains a child — only facts about the world they changed.
'use strict';
const { assertPlayable } = require('./../src/core/session');

// Each fact: who owns it, how to read it, and what caused it. Causes are
// DECLARED, never inferred — this model discovers nothing on its own.
const FACTS = {
  f_bridge_repaired: { id:'f_bridge_repaired', owner:'objects', because:[],
    reads:(s,p)=> s.state.objects?.[`${p}:obj_star_bridge`]?.state === 'REPAIRED',
    says:'the Star Bridge shines again' },
  f_lumen_found: { id:'f_lumen_found', owner:'collection', because:['f_bridge_repaired'],
    reads:(s,p)=> require('./../src/core/collection').discovered(s, p, 'col_lumen'),
    says:'Lumen was found at the summit' },
  f_adventure_done: { id:'f_adventure_done', owner:'adventure', because:['f_lumen_found'],
    reads:(s,p)=> s.state.adventures?.[`${p}:adv_starlight`]?.status === 'COMPLETED',
    says:'the Secret of the Starlight was uncovered' },
  f_lab_open: { id:'f_lab_open', owner:'worldgraph', because:['f_lumen_found'],
    reads:(s)=> s.state.zoneOverrides?.['zon_science_lab']?.state === 'OPEN',
    says:'the Wonder Lab door stands open' },
  f_coral_found: { id:'f_coral_found', owner:'collection', because:['f_explored_country'],
    reads:(s,p)=> require('./../src/core/collection').discovered(s, p, 'col_coral'),
    says:'Coral surfaced at the pier' },
  f_explored_country: { id:'f_explored_country', owner:'mission', because:[],
    reads:(s,p)=> Object.entries(s.state.missions ?? {}).some(([k,v])=>k.startsWith(p+':msn_explorer_') && v.status==='COMPLETED'),
    says:'a country was explored on the great globe' },
  f_island_visited: { id:'f_island_visited', owner:'travel', because:['f_coral_found'],
    reads:(s,p)=> s.state.destinations?.[`${p}:zon_isle_whispers`]?.status === 'VISITED',
    says:'the Island of Whispers was reached' },
  f_orrery_woken: { id:'f_orrery_woken', owner:'tower', because:[],
    reads:(s,p)=> !!s.state.tower?.[`${p}:tower`]?.orrery,
    says:'the orrery turns at the top of the Tower' }
};
function fact(id){ const f = FACTS[id]; if (!f) throw new Error('UNKNOWN_FACT'); return f; }
function holds(store, player_id, id){ try { return !!fact(id).reads(store, player_id); } catch(e){ return false; } }

// WHY is this true? A chain back through declared causes, every link checked
// against the real store. A fact with no declared cause says so plainly.
function why(store, session_id, fact_id){
  const ses = assertPlayable(store, session_id);
  const f = fact(fact_id);
  if (!holds(store, ses.player_id, fact_id))
    return { fact:fact_id, holds:false, chain:[], because:'that is not true in your world yet' };
  const chain = [];
  const walk = (id, depth) => {
    if (depth > 8) return;
    const cur = fact(id);
    for (const cause of cur.because){
      const true_now = holds(store, ses.player_id, cause);
      chain.push({ effect:id, cause, cause_says:fact(cause).says, owner:fact(cause).owner, true_now });
      if (true_now) walk(cause, depth + 1);
    }
  };
  walk(fact_id, 0);
  return { fact:fact_id, holds:true, says:f.says, chain,
    root: chain.length ? chain[chain.length-1].cause : null,
    because: chain.length ? chain.map(c=>c.cause_says).join(', which happened because ') : 'NO_KNOWN_CAUSE',
    invented:false, explains_child:false,
    note: chain.length ? 'Every link was checked against your world.' : 'Nothing caused this that the world knows about; it will not invent one.' };
}
// WHAT WOULD NOT BE TRUE without this cause? A prediction, which the battery
// then checks empirically against a world where the cause never happened.
function counterfactual(store, session_id, cause_id){
  const ses = assertPlayable(store, session_id);
  fact(cause_id);
  const dependents = [];
  const depends = (id, target, depth = 0) => {
    if (depth > 8) return false;
    const f = fact(id);
    if (f.because.includes(target)) return true;
    return f.because.some(b => depends(b, target, depth + 1));
  };
  for (const id of Object.keys(FACTS)){
    if (id === cause_id) continue;
    if (depends(id, cause_id) && holds(store, ses.player_id, id))
      dependents.push({ fact:id, says:fact(id).says, would_not_hold:true });
  }
  return { without:cause_id, without_says:fact(cause_id).says, predicts:dependents,
    testable:true, note:'A prediction. Build a world where this never happened and it should be absent there.' };
}
// The consequence ledger: what is true, and why — derived, never stored.
function ledger(store, session_id){
  const ses = assertPlayable(store, session_id);
  const entries = Object.keys(FACTS).filter(id => holds(store, ses.player_id, id))
    .map(id => ({ fact:id, says:FACTS[id].says, owner:FACTS[id].owner,
      caused_by:FACTS[id].because.filter(b=>holds(store, ses.player_id, b)) }));
  return { entries, derived:true, stored:false, about:'THE_WORLD', about_child:false,
    behaviour_profile:null, traits:null, habits:null,
    note:'This is a list of things that are true in the world because of what was done. It is rebuilt every time it is asked for, so there is nowhere for a profile to accumulate.' };
}
module.exports = { FACTS, fact, holds, why, counterfactual, ledger };
