// EXTENSION A §78 — WORLD REACTION ENGINE. Canonical events in, authorized
// reactions out, in four clearly separated layers. The law: a PRESENTATION
// reaction can never promote itself into a canonical world fact. This module
// therefore READS canonical state and RETURNS descriptors; it writes nothing.
'use strict';
const LAYERS = ['DURABLE_WORLD_CONSEQUENCE','SESSION_REACTION','AMBIENT_PRESENTATION','DERIVED_VIEW'];
// Each rule names the canonical fact it reads. A rule with no canonical source
// is not a reaction, it is decoration pretending to be one.
const RULES = [
  { rule_id:'rx_bridge_repaired', layer:'DURABLE_WORLD_CONSEQUENCE',
    reads:(store,ctx)=> store.state.objects?.[`${ctx.player_id}:obj_star_bridge`]?.state === 'REPAIRED',
    describe:()=>({ zone:'zon_math_mountain', change:'the Star Bridge still shines where you mended it',
      visual:'bridge_lit', durable:true }) },
  { rule_id:'rx_lab_open', layer:'DURABLE_WORLD_CONSEQUENCE',
    reads:(store)=> store.state.zoneOverrides?.['zon_science_lab']?.state === 'OPEN',
    describe:()=>({ zone:'zon_captain_square', change:'the lab door stands open because you opened it',
      visual:'lab_door_open', durable:true }) },
  { rule_id:'rx_island_visited', layer:'DURABLE_WORLD_CONSEQUENCE',
    reads:(store,ctx)=> store.state.destinations?.[`${ctx.player_id}:zon_isle_whispers`]?.status === 'VISITED',
    describe:()=>({ zone:'zon_adventure_harbor', change:'sailors nod at you now — you have been out past the headland',
      visual:'harbor_nod', durable:true }) },
  { rule_id:'rx_companion_ecology', layer:'SESSION_REACTION',
    reads:(store,ctx)=>{ try { return require('../src/core/companions').present(store, ctx.session_id).length > 0; } catch(e){ return false; } },
    describe:()=>({ change:'a discovered lion moves with the world around you', visual:'companion_present', durable:false }) },
  { rule_id:'rx_phase_dressing', layer:'AMBIENT_PRESENTATION',
    reads:()=>true,
    describe:(store,ctx)=>{ const wt = require('../src/core/worldtime');
      return { change:`the light is ${wt.phase(ctx.now).toLowerCase()}`, visual:'phase_'+wt.phase(ctx.now).toLowerCase(), durable:false }; } },
  { rule_id:'rx_play_off', layer:'SESSION_REACTION',
    reads:(store,ctx)=>{ const ses = store.state.sessions[ctx.session_id];
      return !!ses && store.state.links[ses.subject_id]?.policy?.play === false; },
    describe:()=>({ change:'the world goes quiet and waits', visual:'quiet_world', durable:false,
      authority_note:'presentation only — the refusal itself happens in the engine' }) }
];
function react(store, ctx){
  const out = [];
  for (const r of RULES){
    let on = false;
    try { on = !!r.reads(store, ctx); } catch(e){ on = false; } // a broken rule shows nothing; it never guesses
    if (!on) continue;
    const d = typeof r.describe === 'function' ? r.describe(store, ctx) : r.describe;
    out.push({ rule_id:r.rule_id, layer:r.layer, ...d, canonical: r.layer === 'DURABLE_WORLD_CONSEQUENCE' });
  }
  return out;
}
// §78 law, made mechanical: nothing this engine returns may be written back.
function assertNoWriteback(reactions){
  for (const r of reactions)
    if (r.promote || r.write || r.grants) throw new Error('REACTION_CANNOT_PROMOTE_ITSELF');
  return true;
}
module.exports = { LAYERS, RULES, react, assertNoWriteback };
