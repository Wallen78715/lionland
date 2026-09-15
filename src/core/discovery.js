// LL-F-002C §4 — DISCOVERY ENGINE. Opportunity → eligibility → interaction →
// challenge → authoritative result → collection transition → world event →
// Captain response. Animation grants nothing; client state grants nothing.
'use strict';
const collection = require('./collection');
const { position } = require('./movement');

const OPPORTUNITIES = {
  disc_lumen: {
    opportunity_id:'disc_lumen', lion_id:'col_lumen',
    zone_id:'zon_math_mountain', spot:'spot_summit',
    eligibility: (store, ses) => {
      const m = store.state.missions[`${ses.player_id}:msn_first_adventure`];
      return m?.status === 'COMPLETED'; // the bridge must shine first
    },
    clue: 'Strange... ever since you repaired the Star Bridge, something has been glittering near the summit. Shall we look?',
    encounter: 'A small lion made of starlight peeks out! It hums: "2... 4... 6..." and waits for you.',
    challenge: { kind:'PATTERN', prompt:'What number comes next? 2, 4, 6, ...', answer: 8, wrong:'The little lion tilts its head. Try counting by twos!' },
    captain_reaction: 'LUMEN! I have not seen a Star Lion since I was a cub! It likes you.'
  }
  ,disc_coral: {
    opportunity_id:'disc_coral', lion_id:'col_coral',
    zone_id:'zon_adventure_harbor', spot:'spot_pier',
    eligibility: (store, ses) => Object.entries(store.state.missions)
      .some(([k,v]) => k.startsWith(ses.player_id+':msn_explorer_') && v.status==='COMPLETED'),
    clue: 'The sailors at the harbor say something splashes under the pier whenever an explorer walks by. You HAVE explored... shall we look?',
    encounter: 'A blue-green lion surfaces with a happy splash, balancing a lost button on its nose! It hums a sailing song about a hot, golden land of savannas and drums.',
    challenge: { kind:'COMPASS', prompt:'Where do the savanna ships sail? Which continent is Coral singing about?', answer:'Africa', wrong:'Coral splashes you gently. Think of lions, savannas and the great drum songs!' },
    captain_reaction: 'CORAL! The harbor lion of a hundred voyages! It only surfaces for true explorers.',
    truth_note:'LION_LAND_FICTION: the savanna song is one voyage\u2019s story \u2014 Africa holds 54 countries and countless landscapes.'
  }
};
function activeClue(store, session_id){
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state!=='ACTIVE') return null;
  for (const op of Object.values(OPPORTUNITIES)){
    if (collection.discovered(store, ses.player_id, op.lion_id)) continue;
    if (op.eligibility(store, ses)) return { opportunity_id:op.opportunity_id, clue:op.clue, zone_id:op.zone_id };
  }
  return null;
}
function encounter(store, session_id, opportunity_id){
  const { op, ses } = ctx(store, session_id, opportunity_id);
  return { encounter: op.encounter, challenge: { kind:op.challenge.kind, prompt:op.challenge.prompt } }; // answer never leaves the engine
}
function attempt(store, session_id, opportunity_id, value){
  const { op } = ctx(store, session_id, opportunity_id);
  if (value !== op.challenge.answer) return { correct:false, feedback:op.challenge.wrong }; // no grant, no state change
  const grant = collection.grantDiscovery(store, session_id, op.lion_id); // authority lives in the collection engine
  return { correct:true, grant, captain_reaction: op.captain_reaction,
    world_response:{ animation:'starlion_appears', sound:'gentle_chimes' } };
}
function ctx(store, session_id, opportunity_id){
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state!=='ACTIVE') throw new Error('SESSION_NOT_ACTIVE');
  const op = OPPORTUNITIES[opportunity_id];
  if (!op) throw new Error('UNKNOWN_OPPORTUNITY');
  if (ses.zone_id !== op.zone_id) throw new Error('NOT_AT_DISCOVERY_SITE');
  if (position(store, session_id) !== op.spot) throw new Error('TOO_FAR_AWAY: walk closer first');
  if (!op.eligibility(store, ses)) throw new Error('NOT_ELIGIBLE_YET');
  return { op, ses };
}
module.exports = { OPPORTUNITIES, activeClue, encounter, attempt };
