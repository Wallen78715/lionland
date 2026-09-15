// F-017 — THE HISTORY HALL. Doors into reconstructed rooms a child can walk
// around, handle and investigate.
//
// BINDING LAW: this hall never tests whether a child remembers history. It lets
// them enter it, handle it, and work out why it mattered.
//
// THE HARD EPISTEMIC BOUNDARY: every single claim in this file carries exactly
// one provenance class. Nothing is asserted without one, and the classes are
// never blended in presentation.
//   HISTORICAL_FACT           — well established, and still labelled as
//                               builder-written rather than peer-reviewed.
//   HISTORICAL_INTERPRETATION — people who study this disagree.
//   FICTIONAL_RECONSTRUCTION  — we built this room to be walked through.
//   LION_LAND_STORY           — our own invention, and it says so.
//   UNKNOWN                   — nobody knows, and Captain says nobody knows.
//
// NO FABRICATED HISTORY: no researched era content was supplied to this build.
// The rooms are reconstructions of ordinary human activities, and every
// specific-era slot below is AWAITING_SOURCED_HISTORY.
'use strict';
const { assertPlayable } = require('./session');
const { position } = require('./movement');

const PROVENANCE = ['HISTORICAL_FACT','HISTORICAL_INTERPRETATION','FICTIONAL_RECONSTRUCTION','LION_LAND_STORY','UNKNOWN'];
const SOURCE_NOTE = 'BUILDER_WRITTEN_NOT_PEER_REVIEWED';

// Era slots that would need real research. Deliberately empty.
const ERA_SLOTS = {
  era_bronze:   { era_id:'era_bronze', name:'(a bronze-working age)', status:'AWAITING_SOURCED_HISTORY', claims:[] },
  era_sail:     { era_id:'era_sail', name:'(an age of sail)', status:'AWAITING_SOURCED_HISTORY', claims:[] },
  era_printing: { era_id:'era_printing', name:'(an age of printing)', status:'AWAITING_SOURCED_HISTORY', claims:[] }
};
// Rooms. Each is a reconstruction; each holds handleable things; each thing
// yields OBSERVATIONS rather than answers.
const ROOMS = {
  rm_oven: { room_id:'rm_oven', spot:'spot_oven_room', name:'The Bread Room',
    reconstruction:'A room built around one question: how did people eat before shops?',
    captain:'Touch things. I would rather you noticed something than remembered something.',
    handleables:{
      h_quern:   { id:'h_quern', name:'a hand quern', observation:'obs_grinding',
        says:'Two stones. Turn the top one and grain becomes flour, slowly, and your arms complain.',
        provenance:'HISTORICAL_FACT', claim:'People ground grain between stones by hand long before machines did it.', source:SOURCE_NOTE },
      h_oven:    { id:'h_oven', name:'a clay oven', observation:'obs_heat',
        says:'Thick clay. It holds heat long after the fire is out \u2014 that is the whole trick.',
        provenance:'HISTORICAL_FACT', claim:'Clay ovens store heat and keep baking after the fire dies down.', source:SOURCE_NOTE },
      h_loaf:    { id:'h_loaf', name:'a loaf, reconstructed', observation:'obs_daily',
        says:'Dense, dark, and heavier than you expected.',
        provenance:'FICTIONAL_RECONSTRUCTION', claim:'This particular loaf is our guess, built to be handled. We do not know what any specific loaf tasted like.' },
      h_mark:    { id:'h_mark', name:'a mark pressed into the crust', observation:'obs_mark',
        says:'Someone pressed a shape into the top before baking. Nobody agrees why.',
        provenance:'HISTORICAL_INTERPRETATION', claim:'Marks on bread are read as bakers\u2019 signatures, blessings, or portion guides. People who study this disagree.' }
    },
    understanding:{ id:'und_bread', needs:['obs_grinding','obs_heat'],
      line:'Bread was not a thing you bought. It was a thing your whole day was built around.',
      opens:'rm_rigging' } },
  rm_rigging: { room_id:'rm_rigging', spot:'spot_rigging_room', name:'The Rigging Room',
    reconstruction:'Ropes, a spar, and the problem of moving something enormous with wind.',
    captain:'Pull that. Now pull it with the pulley. Feel the difference? That is the whole of it.',
    handleables:{
      h_rope:    { id:'h_rope', name:'a coil of rope', observation:'obs_rope',
        says:'Rough, heavy, and longer than the room.',
        provenance:'FICTIONAL_RECONSTRUCTION', claim:'Our rope, our room. Built to be pulled.' },
      h_pulley:  { id:'h_pulley', name:'a wooden pulley', observation:'obs_pulley',
        says:'With it, the spar lifts. Without it, the spar does not.',
        provenance:'HISTORICAL_FACT', claim:'Pulleys let a person lift far more than they could unaided.', source:SOURCE_NOTE },
      h_knot:    { id:'h_knot', name:'a knot nobody can name', observation:'obs_knot',
        says:'It holds. That is all anyone can tell you about it.',
        provenance:'UNKNOWN', claim:'We do not know what this knot was called or who tied it first. Captain will say so.' }
    },
    understanding:{ id:'und_rigging', needs:['obs_pulley','obs_rope'],
      line:'A ship is not strong because sailors were strong. A ship is clever.',
      opens:'rm_waterclock' } },
  rm_waterclock: { room_id:'rm_waterclock', spot:'spot_waterclock_room', name:'The Dripping Room',
    reconstruction:'A room about the oldest problem: how do you agree what time it is?',
    captain:'Before clocks ticked, they dripped. Watch it for a bit.',
    handleables:{
      h_bowl:    { id:'h_bowl', name:'a bowl that drips', observation:'obs_drip',
        says:'A steady drip. Mark the water level and you have marked the hour.',
        provenance:'HISTORICAL_FACT', claim:'Water clocks measured time by how much water had flowed.', source:SOURCE_NOTE },
      h_marks:   { id:'h_marks', name:'scratched level marks', observation:'obs_marks',
        says:'Someone scratched these. They are not evenly spaced.',
        provenance:'HISTORICAL_INTERPRETATION', claim:'Uneven marks are read as seasonal hours, or as a repair, or as a mistake. Nobody has settled it.' },
      h_lion:    { id:'h_lion', name:'a lion carved on the rim', observation:'obs_lion',
        says:'Small, worn, and unmistakably grinning.',
        provenance:'LION_LAND_STORY', claim:'We put the lion there. It is ours, not history\u2019s.' }
    },
    understanding:{ id:'und_time', needs:['obs_drip','obs_marks'],
      line:'Agreeing what time it is turns out to be an invention, and a hard one.',
      opens:null } }
};
function key(p){ return `${p}:history`; }
function state(store, session_id){
  const ses = assertPlayable(store, session_id);
  return store.state.history?.[key(ses.player_id)] ?? { observations:[], understandings:[], opened:['rm_oven'] };
}
function emit(store, player_id, rec){ store.emit('HISTORY_EVENT', 'history', player_id, { key:key(player_id), rec }); }
function inHall(store, session_id){
  const ses = assertPlayable(store, session_id);
  if (ses.zone_id !== 'zon_history_hall') throw new Error('WRONG_ZONE_FOR_HISTORY');
  return ses;
}
function roomAt(spot){ return Object.values(ROOMS).find(r=>r.spot === spot) ?? null; }

// Handling a thing gives you an OBSERVATION and the claim's provenance, always
// together. There is no way to receive a claim without its label.
function handle(store, session_id, thing_id){
  const ses = inHall(store, session_id);
  const room = roomAt(position(store, session_id));
  if (!room) throw new Error('NOT_IN_A_ROOM');
  if (!state(store, session_id).opened.includes(room.room_id)) throw new Error('ROOM_NOT_OPEN_YET');
  const h = room.handleables[thing_id];
  if (!h) throw new Error('NOTHING_LIKE_THAT_HERE');
  const st = state(store, session_id);
  emit(store, ses.player_id, { ...st, observations:[...new Set([...st.observations, h.observation])] });
  return { handled:h.name, says:h.says, claim:h.claim, provenance:h.provenance,
    source: h.source ?? null, certain: h.provenance === 'HISTORICAL_FACT',
    captain: h.provenance === 'UNKNOWN' ? 'Nobody knows. I am not going to pretend otherwise.'
           : h.provenance === 'HISTORICAL_INTERPRETATION' ? 'People who study this disagree, and that is allowed.'
           : h.provenance === 'LION_LAND_STORY' ? 'That one is ours. I put it there.'
           : room.captain };
}
// Understanding is not an answer you type. It is what you have noticed, and it
// is what opens the next door.
function reflect(store, session_id){
  const ses = inHall(store, session_id);
  const room = roomAt(position(store, session_id));
  if (!room) throw new Error('NOT_IN_A_ROOM');
  const st = state(store, session_id);
  const u = room.understanding;
  const missing = u.needs.filter(n=>!st.observations.includes(n));
  if (missing.length)
    return { understood:false, still_to_notice:missing.length, penalty:null, wrong:null,
      captain:'Not yet. Have another look at what is in here \u2014 there is no hurry and no wrong answer.' };
  if (st.understandings.includes(u.id)) return { understood:true, already:true, line:u.line };
  const opened = u.opens ? [...new Set([...st.opened, u.opens])] : st.opened;
  emit(store, ses.player_id, { ...st, understandings:[...st.understandings, u.id], opened });
  return { understood:true, line:u.line, opened_room:u.opens, score:null, marks:null,
    captain:'There it is. Now the next door will open, because you know why it matters.' };
}
// Every claim in the hall, with its label. Used by the truth battery.
function claims(){
  const out = [];
  for (const room of Object.values(ROOMS))
    for (const h of Object.values(room.handleables))
      out.push({ room:room.room_id, thing:h.id, provenance:h.provenance, claim:h.claim, source:h.source ?? null });
  return out;
}
// A player's telling of their own adventure can never touch a claim of fact.
function assertTimelineCannotRewrite(change){
  if (change && change.canon_class === 'PLAYER_TIMELINE' && change.targets_provenance === 'HISTORICAL_FACT')
    throw new Error('PLAYER_TIMELINE_CANNOT_REWRITE_HISTORICAL_FACT');
  return true;
}
function eraSlots(){ return Object.values(ERA_SLOTS).map(e=>({ ...e, playable:false })); }
module.exports = { PROVENANCE, ROOMS, ERA_SLOTS, SOURCE_NOTE, state, handle, reflect, claims, eraSlots, assertTimelineCannotRewrite };
