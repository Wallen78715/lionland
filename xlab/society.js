// LL-X LAB-001 / xp_society — LIVING NPC MICRO-SOCIETIES.
//
// The residents already keep hours. This gives them relationships with EACH
// OTHER, so that when two routines happen to coincide, something passes between
// them — and the child walks into a world that was already busy.
//
// THE CHILD IS NOT PART OF THIS. No child data reaches this module: it reads
// character routines and authored affinities, nothing else. There is no store,
// so there is nothing to accumulate about anyone.
//
// NOBODY IS SIMULATED. Affinities are authored, meetings are derived from hours
// that already existed, and no character learns anything.
'use strict';
const worldtime = require('./../src/core/worldtime');
const { NPCS } = require('./../src/core/npcs');

const PHASES = ['MORNING','DAY','EVENING','NIGHT'];
// Authored relationships between residents. Not learned, not inferred, not about
// any child. Each names what passes between them when their hours coincide.
const AFFINITIES = [
  { pair:['npc_baker','npc_gardener'], kind:'SUPPLY',
    scene:'Wren hands Fennel something wrapped in a leaf. Fennel smells it, nods once, and says nothing at all.' },
  { pair:['npc_lamplighter','npc_archivist'], kind:'OLD_ARGUMENT',
    scene:'Mo and Quill are still disagreeing about whether the tower clock was ever right. Neither is winning. Both are enjoying it.' },
  { pair:['npc_keeper','npc_busker'], kind:'TOLERATED',
    scene:'The busker plays three chords at the harbour. Odd Jansen does not look up, but he does not ask them to stop.' },
  { pair:['npc_baker','npc_lamplighter'], kind:'EVENING_HABIT',
    scene:'Fennel leaves a heel of bread on the wall. Mo takes it on the way past, as if by accident, as always.' },
  { pair:['npc_gardener','npc_archivist'], kind:'SHARED_CURIOSITY',
    scene:'Quill is asking Wren what the oldest thing in the garden is. Wren is thinking about it properly.' }
];
function affinityFor(a, b){
  return AFFINITIES.find(x => (x.pair[0]===a && x.pair[1]===b) || (x.pair[0]===b && x.pair[1]===a)) ?? null;
}
function whereAt(npc_id, phase){ return NPCS[npc_id]?.routine?.[phase] ?? null; }
// Who is with whom, right now, and what passes between them. Derived entirely
// from hours that already existed.
function scenes(now = Date.now()){
  const phase = worldtime.phase(now);
  const out = [];
  const ids = Object.keys(NPCS);
  for (let i=0;i<ids.length;i++) for (let j=i+1;j<ids.length;j++){
    const a = ids[i], b = ids[j];
    const here = whereAt(a, phase);
    if (!here || here !== whereAt(b, phase)) continue;   // no overlap, no scene
    const aff = affinityFor(a, b);
    if (!aff) continue;                                   // together but nothing between them
    out.push({ zone:here, phase, between:[a,b], kind:aff.kind, scene:aff.scene,
      involves_child:false, about_child:null, caused_by_child:false });
  }
  return out;
}
// What a child would witness standing in a particular place. They are an
// audience here, never a participant and never the cause.
function witnessable(zone_id, now = Date.now()){
  return scenes(now).filter(s => s.zone === zone_id)
    .map(s => ({ ...s, you_caused_this:false, note:'This was happening anyway.' }));
}
// The society as a whole, for inspection: who knows whom, and when they meet.
function map(){
  const meetings = [];
  for (const aff of AFFINITIES){
    const when = PHASES.filter(p => whereAt(aff.pair[0], p) && whereAt(aff.pair[0], p) === whereAt(aff.pair[1], p));
    meetings.push({ between:aff.pair, kind:aff.kind, meets_at:when,
      never_meets: when.length === 0 });
  }
  return { residents:Object.keys(NPCS).length, relationships:AFFINITIES.length, meetings,
    derived:true, stored:false, child_data:'NONE',
    note:'Rebuilt whenever asked. Nobody is simulated and nothing is remembered.' };
}
module.exports = { PHASES, AFFINITIES, affinityFor, whereAt, scenes, witnessable, map };
