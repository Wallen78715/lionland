// §1/§9/§10/§16 — METAVERSE ENTRY. Authentication is the authority boundary
// underneath; entering Lion Land is the experience above it. Profile selection
// is NEVER authorization: the engine verifies parent authority every time.
'use strict';
const session = require('./session');
const { arrivalSequence } = require('./arrival');
const parent = require('./parentAuthority');

function playerOf(store, subject_id){
  const hit = Object.values(store.state.players).find(p => p.subject_id === subject_id);
  return hit ? hit.player_id : null;
}
function authorizedSubjects(store, parent_id){
  return Object.entries(store.state.links)
    .filter(([,l]) => l.parent_id === parent_id)
    .map(([subject_id]) => subject_id);
}
function familyProfiles(store, parent_id){
  return authorizedSubjects(store, parent_id).map(subject_id => {
    const player_id = playerOf(store, subject_id);
    const player = player_id ? store.state.players[player_id] : null;
    const avatar = player_id ? (store.state.avatars[player_id] ?? null) : null;
    return { subject_id, player_id,
      displayName: player?.displayName ?? null, hasAvatar: !!avatar,
      avatar: avatar ? { look: avatar.look, country_flag: avatar.country_flag } : null };
  });
}
function returningSummary(store, subject_id){
  // appropriate info only, no FOMO/streak mechanics (§8)
  const player_id = playerOf(store, subject_id);
  const missions = Object.entries(store.state.missions)
    .filter(([k])=>k.startsWith(player_id+':'));
  const unfinished = missions.filter(([,v])=>v.status==='ACTIVE').map(([k])=>k.split(':')[1]);
  const completed = missions.filter(([,v])=>v.status==='COMPLETED').length;
  const badges = store.state.progress[player_id]?.badges ?? [];
  return { unfinished_mission: unfinished[0] ?? null, missions_completed: completed, badges };
}
function enterLionLand(store, parent_id, subject_id){
  if (!authorizedSubjects(store, parent_id).includes(subject_id)) throw new Error('NOT_AUTHORIZED_FOR_PROFILE'); // §9: engine verifies
  const player_id = playerOf(store, subject_id);
  if (!player_id) throw new Error('UNKNOWN_SUBJECT');
  if (!store.state.avatars[player_id]) throw new Error('NO_AVATAR_YET'); // avatar before world (§10)
  const seq = arrivalSequence(store, subject_id);
  const session_id = session.startSession(store, subject_id, player_id); // policy checks live here
  return { session_id, arrival: seq, player_id };
}
module.exports = { playerOf, familyProfiles, returningSummary, enterLionLand };
