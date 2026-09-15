// WAVE 8 — SOCIAL PRESENCE. Every visible participant carries an explicit
// class. This local build can NEVER produce REAL_PLAYER network presence:
// real networking does not exist (REAL_MULTIPLAYER=BLOCKED_EXTERNAL), so the
// roster generator is architecturally incapable of minting that class.
// Presence is SESSION_TRANSIENT: it dies with the session (002I invariant).
'use strict';
const { assertPlayable } = require('./session');
const PARTICIPANT_CLASSES = ['REAL_PLAYER','SYNTHETIC_PLAYER','NPC','SYSTEM_CHARACTER','CANON_CHARACTER'];
// Deterministic synthetic roster per venue. lang drives Language Bridge demos.
const VENUES = {
  zon_lion_cafe: [
    { participant_id:'ply_synth_saga',  displayName:'Saga',  cls:'SYNTHETIC_PLAYER', lang:'sv', truth_cue:'pretend friend' },
    { participant_id:'ply_synth_mateo', displayName:'Mateo', cls:'SYNTHETIC_PLAYER', lang:'es', truth_cue:'pretend friend' },
    { participant_id:'ply_synth_yuki',  displayName:'Yuki',  cls:'SYNTHETIC_PLAYER', lang:'ja', truth_cue:'pretend friend' },
    { participant_id:'npc_cafe_host',   displayName:'Barista Bo', cls:'NPC', lang:'en', truth_cue:'caf\u00e9 host' }
  ]
};
function joinVenue(store, session_id, venue_id){
  const ses = assertPlayable(store, session_id);
  if (!VENUES[venue_id]) throw new Error('NOT_A_SOCIAL_VENUE');
  if (ses.zone_id !== venue_id) throw new Error('WRONG_ZONE');
  store.emit('PRESENCE_EVENT', venue_id, session_id, { session_id, rec:{ venue_id, joined:true } });
  return { joined:venue_id, notice:'The lions here are pretend friends \u2014 practice pals, not real children.' };
}
function leaveVenue(store, session_id){
  assertPlayable(store, session_id);
  store.emit('PRESENCE_EVENT', 'presence', session_id, { session_id, rec:null });
  return { left:true };
}
function roster(store, session_id){
  const ses = store.state.sessions[session_id];
  const pres = store.state.presence?.[session_id];
  if (!ses || ses.state !== 'ACTIVE' || !pres) return [];
  const synth = VENUES[pres.venue_id] ?? [];
  // the child appears as the ONLY REAL_PLAYER — themselves, locally
  return [{ participant_id: ses.player_id, displayName:'You', cls:'REAL_PLAYER', lang:'en', is_self:true }, ...synth];
}
function isPresent(store, session_id){ return !!store.state.presence?.[session_id]; }
module.exports = { PARTICIPANT_CLASSES, VENUES, joinVenue, leaveVenue, roster, isPresent };
