// F-020 — NPC SOCIETY. The kingdom has people in it: a baker, a harbour keeper,
// a lamplighter, a gardener, an archivist. They live somewhere, they work, they
// move with the world's hours, and they notice what a child has actually done.
//
// BINDING LAWS:
//   NPC != REAL CHILD. The class is NPC or BACKGROUND_CHARACTER, always. There
//     is no code path in this file that can emit REAL_PLAYER.
//   NEVER FABRICATE LIVE PRESENCE. Nothing here says "children are here".
//   RELATIONSHIP WITHOUT REPUTATION. An inhabitant remembers WHAT A CHILD DID —
//     specific permitted world actions — and never scores them. A number would
//     be a judgement of a person; a memory is just a memory.
//   BOUNDED KNOWLEDGE. An NPC knows only canonical facts about the child in
//     front of them. Another child's world is invisible to them.
//   NPCs GRANT NOTHING. They react. Engines award.
'use strict';
const { assertPlayable } = require('./session');
const worldtime = require('./worldtime');

const CLASSES = ['NPC','BACKGROUND_CHARACTER'];
// What an inhabitant may notice about the child in front of them. Each is a
// canonical world fact, read live. Nothing here is a trait, a rating or a mood.
const NOTICEABLE = {
  bridge_mended:  (store,p)=> store.state.objects?.[`${p}:obj_star_bridge`]?.state === 'REPAIRED',
  island_visited: (store,p)=> store.state.destinations?.[`${p}:zon_isle_whispers`]?.status === 'VISITED',
  // FINDING 25 — this looked for keys 'player:lion', but collections are keyed
  // by player id directly, so it returned false for every child who had ever
  // found one. A world fact nobody consulted could not be observed to be broken.
  lion_found:     (store,p)=> Object.keys(store.state.collections?.[p] ?? {}).length > 0,
  something_grown:(store,p)=> (store.state.progress?.[p]?.badges ?? []).includes('garden_grower'),
  // FINDING 26 — this read state.makery while the workshop a child can reach
  // writes state.creations, so a made thing was never noticed. Both are real
  // systems, so both count rather than moving the bug from one to the other.
  something_made: (store,p)=> !!store.state.makery?.[`${p}:makery`]?.gallery?.length
    || Object.values(store.state.creations ?? {}).some(c => c.owner === p),
  tower_climbed:  (store,p)=> !!store.state.tower?.[`${p}:tower`]?.orrery,
  // WAVE 3 — geography is REMEMBERED, not quizzed. Derived from missions the
  // child already completed; this reads existing state and grants nothing.
  country_explored:(store,p)=> Object.entries(store.state.missions ?? {})
    .some(([k,v]) => k.startsWith(p+':msn_explorer_') && v.status === 'COMPLETED'),
  // Movement is noticed for HAPPENING, never for finishing. The arena praises
  // stopping — "Stopping when you want to is part of it" — so the world fact
  // must not require completion, or the resident would quietly contradict it.
  moved_in_the_arena:(store,p)=> !!store.state.arena?.[`${p}:arena`],
  // WAVE 6 — the ONE object connection that is already true in the fiction: the
  // Shell of One Note comes from the island, and the island is reached only by
  // sailing from Odd Jansen's harbour. He sent you out; you came back with
  // something. This is not a key-and-lock mechanic — nothing is gated on it.
  brought_something_back:(store,p)=>
    (store.state.progress?.[p]?.badges ?? []).includes('shell_of_one_note')
};
const NPCS = {
  // WAVE 3 — LION LAND NATIVE residents for zones that were empty at every hour.
  // Created inside the build process, marked as such from birth, and carrying no
  // system authority: they notice what a child did and say something true.
  npc_quartermaster: { provenance:'LION_LAND_NATIVE',
    npc_id:'npc_quartermaster', home:'zon_mission_hq', name:'Pim the quartermaster', cls:'NPC',
    job:'keeps the mission board at HQ',
    routine:{ MORNING:'zon_mission_hq', DAY:'zon_mission_hq', EVENING:'zon_mission_hq', NIGHT:'zon_mission_hq' },
    greet:'Every mission that ever went out went out from this room. Take your time reading.',
    notices:{ bridge_mended:'I wrote the bridge down as mended. That is a good line to write.',
              island_visited:'The island! I have pinned it on the board. Not many pins on that one.' } },
  npc_coach: { provenance:'LION_LAND_NATIVE',
    npc_id:'npc_coach', home:'zon_movement_arena', name:'Bramble the arena keeper', cls:'NPC',
    job:'sets out the running lanes',
    routine:{ MORNING:'zon_movement_arena', DAY:'zon_movement_arena', EVENING:'zon_movement_arena', NIGHT:'zon_movement_arena' },
    greet:'Stretch first, then go as fast or as slow as you like. Both count.',
    notices:{ moved_in_the_arena:'You moved today. However much you did was the right amount.',
              something_grown:'Growing something takes the same patience as running does. I noticed.' } },
  npc_cartographer: { provenance:'LION_LAND_NATIVE',
    npc_id:'npc_cartographer', home:'zon_world_explorer', name:'Juniper the mapmaker', cls:'NPC',
    job:'draws the countries as explorers describe them',
    routine:{ MORNING:'zon_world_explorer', DAY:'zon_world_explorer', EVENING:'zon_world_explorer', NIGHT:'zon_world_explorer' },
    greet:'Tell me where you have been and I will draw it. That is the whole job.',
    notices:{ country_explored:'You have been somewhere real. I have started your map \u2014 come back and it grows.',
              island_visited:'You have seen the Island of Whispers? Sit down. I want every detail for the map.' } },
  npc_baker:      { provenance:'LION_LAND_NATIVE', npc_id:'npc_baker', name:'Fennel the baker', cls:'NPC',
    home:'zon_lion_cafe', job:'bakes for the caf\u00e9',
    routine:{ MORNING:'zon_lion_cafe', DAY:'zon_lion_cafe', EVENING:'zon_captain_square', NIGHT:'zon_lion_cafe' },
    greet:'Morning! Mind the tray, it is hotter than it looks.',
    notices:{ something_grown:'You have been growing things! Bring me a moon-melon and I will do something reckless with it.',
              something_made:'I heard you made something. Everyone here makes something eventually.' } },
  npc_keeper:     { provenance:'LION_LAND_NATIVE', npc_id:'npc_keeper', name:'Odd Jansen, harbour keeper', cls:'NPC',
    home:'zon_adventure_harbor', job:'keeps the harbour ropes and the bell',
    routine:{ MORNING:'zon_adventure_harbor', DAY:'zon_adventure_harbor', EVENING:'zon_adventure_harbor', NIGHT:'zon_adventure_harbor' },
    greet:'Tide is doing what tides do. Bell needs polishing. Always does.',
    notices:{ brought_something_back:'You came back with a shell from out there. Not many do. Keep it somewhere safe.', island_visited:'You have been out past the headland. Not many have. How were the stones?' } },
  npc_lamplighter:{ provenance:'LION_LAND_NATIVE', npc_id:'npc_lamplighter', name:'Mo the lamplighter', cls:'NPC',
    home:'zon_captain_square', job:'lights the square at dusk',
    routine:{ MORNING:'zon_lion_gate', DAY:'zon_captain_square', EVENING:'zon_captain_square', NIGHT:'zon_lion_gate' },
    greet:'Evening comes whether we are ready or not. I try to be ready.',
    notices:{ bridge_mended:'The bridge is shining again. That was you, was it? Good. It was dark up there.' } },
  npc_gardener:   { provenance:'LION_LAND_NATIVE', npc_id:'npc_gardener', name:'Wren the gardener', cls:'NPC',
    home:'zon_health_garden', job:'tends the orchard rings',
    routine:{ MORNING:'zon_health_garden', DAY:'zon_health_garden', EVENING:'zon_health_garden', NIGHT:'zon_lion_cafe' },
    greet:'Do not water it twice. It will not grow faster and it will sulk.',
    notices:{ something_grown:'Ah \u2014 a fellow grower. You know the secret already: come back.' } },
  npc_archivist:  { provenance:'LION_LAND_NATIVE', npc_id:'npc_archivist', name:'Quill the archivist', cls:'NPC',
    home:'zon_history_hall', job:'labels what is known and what is guessed',
    routine:{ MORNING:'zon_history_hall', DAY:'zon_history_hall', EVENING:'zon_knowledge_tower', NIGHT:'zon_history_hall' },
    greet:'Everything in here is labelled. Even the things we had to label "nobody knows".',
    notices:{ tower_climbed:'You saw the orrery turn. I have only read about it. Was it as good as they say?' } },
  npc_busker:     { provenance:'LION_LAND_NATIVE', npc_id:'npc_busker', name:'a busker', cls:'BACKGROUND_CHARACTER',
    home:'zon_captain_square', job:'plays three chords, badly, happily',
    routine:{ MORNING:'zon_captain_square', DAY:'zon_captain_square', EVENING:'zon_captain_stage', NIGHT:'zon_captain_square' },
    greet:'(They nod at you mid-chord and lose their place.)',
    // Lumen, Coral and Boreas are FOUNDER canon. This acknowledges the CHILD'S
    // DEED and asserts nothing new about who those lions are.
    notices:{ lion_found:'You found one of the hidden ones, didn\u2019t you? I can hear it in how you walk.' } }
};
// NPC MEMORY != CHILD PROFILE. An inhabitant may remember authorized world
// facts and nothing else. The memory is bounded by the closed NOTICEABLE set,
// holds no timestamps, no visit counts and no frequencies, and cannot grow past
// that set however many times a child comes back. A dossier is impossible here
// because there is nowhere to put one.
const MEMORY_BOUND = () => Object.keys(NOTICEABLE);
function assertNotADossier(record){
  const allowed = new Set(MEMORY_BOUND());
  for (const [npc_id, mem] of Object.entries(record ?? {})){
    const keys = Object.keys(mem);
    for (const k of keys)
      if (!['met','remembers'].includes(k))
        throw new Error(`NPC_MEMORY_IS_NOT_A_PROFILE: ${npc_id} would store '${k}'`);
    for (const f of mem.remembers ?? [])
      if (!allowed.has(f))
        throw new Error(`NPC_MEMORY_IS_NOT_A_PROFILE: ${npc_id} would remember '${f}', which is not an authorized world fact`);
  }
  return true;
}
function key(p){ return `${p}:npcs`; }
function memory(store, player_id){ return store.state.npcs?.[key(player_id)] ?? {}; }
function emit(store, player_id, rec){ store.emit('NPC_EVENT', 'npcs', player_id, { key:key(player_id), rec }); }

// Who is here now — derived from the world's hour, never stored, never a count
// of people that could be mistaken for real ones.
function here(store, session_id, now = Date.now()){
  const ses = assertPlayable(store, session_id);
  const phase = worldtime.phase(now);
  return Object.values(NPCS)
    .filter(n => n.routine[phase] === ses.zone_id)
    .map(n => ({ npc_id:n.npc_id, name:n.name, participant_class:n.cls, job:n.job,
      synthetic:true, is_real_child:false, live_children_here:null }));
}
// What this inhabitant has noticed about THIS child. Bounded, live, and never a score.
function noticed(store, session_id, npc_id){
  const ses = assertPlayable(store, session_id);
  const n = NPCS[npc_id]; if (!n) throw new Error('UNKNOWN_NPC');
  return Object.keys(n.notices ?? {}).filter(k => NOTICEABLE[k]?.(store, ses.player_id));
}
function talk(store, session_id, npc_id, now = Date.now()){
  const ses = assertPlayable(store, session_id);
  const n = NPCS[npc_id]; if (!n) throw new Error('UNKNOWN_NPC');
  if (!here(store, session_id, now).some(x=>x.npc_id === npc_id)) throw new Error('NOT_HERE_RIGHT_NOW');
  const seen = noticed(store, session_id, npc_id);
  const mem = memory(store, ses.player_id);
  const met = mem[npc_id]?.met ?? false;
  // remember THAT we met and WHAT was noticed — never a rating of the child
  const next = { ...mem, [npc_id]:{ met:true, remembers:seen } };
  assertNotADossier(next); // refuses to write anything that is not a world fact
  emit(store, ses.player_id, next);
  return { name:n.name, participant_class:n.cls, synthetic:true,
    says: met && seen.length ? n.notices[seen[0]] : n.greet,
    remembers: seen, reputation:null, score:null, level:null, standing:null, popularity:null,
    grants:null, stars:null,
    note:'This is a pretend neighbour. They remember what you did here, not what you are like.' };
}
// What an inhabitant remembers of a child — a list of world facts, never a number.
function relationship(store, session_id, npc_id){
  const ses = assertPlayable(store, session_id);
  const mem = memory(store, ses.player_id)[npc_id] ?? { met:false, remembers:[] };
  return { npc_id, met:mem.met, remembers:mem.remembers ?? [],
    reputation:null, score:null, rank:null,
    note:'A memory of specific things you did. There is no number here and there never will be.' };
}
function census(){ // for the world report: pretend people, counted as pretend
  return { inhabitants:Object.keys(NPCS).length,
    classes:Object.fromEntries(CLASSES.map(c=>[c, Object.values(NPCS).filter(n=>n.cls===c).length])),
    real_players:0, live_children:null,
    note:'Every inhabitant is synthetic. Lion Land has no networked players at all.' };
}
module.exports = { CLASSES, NPCS, NOTICEABLE, MEMORY_BOUND, assertNotADossier, here, talk, noticed, relationship, census };
