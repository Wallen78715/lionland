// §017 — canonical mission engine; activities resolved via the education engine (§015).
'use strict';
const crypto = require('node:crypto');
const education = require('./education');
require('./activities-catalog');
const MISSIONS = {
  msn_first_adventure: {
    mission_id:'msn_first_adventure', title:'The Star Bridge', purpose:'First guided learning adventure',
    zone:'zon_math_mountain', age_bands:['EARLY','MIDDLE','OLDER'], learning_domain:'MATHEMATICS',
    steps:['brief','solve_stars','celebrate'], prerequisites:[], participants:'solo_captain_guided',
    captain_role:'GUIDE', reward:{ stars:3, badge:'first_explorer' }, safety_profile:'standard', version:1,
    activity_ref:'act_star_bridge'
  },
  msn_explorer_JP: mkExplorer('JP'), msn_explorer_KE: mkExplorer('KE'), msn_explorer_BR: mkExplorer('BR'),
  msn_explorer_SE: mkExplorer('SE'), msn_explorer_EG: mkExplorer('EG'), msn_explorer_MX: mkExplorer('MX')
};
function mkExplorer(cc){
  return { mission_id:'msn_explorer_'+cc, title:'World Explorer: '+cc, purpose:'Discover a country',
    zone:'zon_world_explorer', age_bands:['EARLY','MIDDLE','OLDER'], learning_domain:'GEOGRAPHY',
    steps:['brief','answer','celebrate'], prerequisites:[], participants:'solo_captain_guided',
    captain_role:'GUIDE', reward:{ stars:1, badge:null }, safety_profile:'standard', version:1,
    activity_ref:'act_explorer_'+cc };
}
function startMission(store, session_id, mission_id) {
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state!=='ACTIVE') throw new Error('SESSION_NOT_ACTIVE');
  const m = MISSIONS[mission_id]; if (!m) throw new Error('UNKNOWN_MISSION');
  if (ses.zone_id !== m.zone) throw new Error('WRONG_ZONE_FOR_MISSION');
  const band = store.state.subjects[ses.subject_id].band;
  const act = education.getActivity(m.activity_ref);
  const k = `${ses.player_id}:${mission_id}`;
  if (store.state.missions[k]?.status==='COMPLETED') return { status:'COMPLETED', already:true };
  store.emit('MISSION_EVENT', k, ses.player_id, { player_id:ses.player_id, mission_id, status:'ACTIVE', step:'brief' });
  return { status:'ACTIVE', brief: education.promptFor(act, band), title:m.title, activity_id:act.activity_id };
}
function answer(store, session_id, mission_id, value) {
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state!=='ACTIVE') throw new Error('SESSION_NOT_ACTIVE');
  const m = MISSIONS[mission_id]; const k = `${ses.player_id}:${mission_id}`;
  const cur = store.state.missions[k];
  if (!cur || cur.status!=='ACTIVE') throw new Error('MISSION_NOT_ACTIVE');
  const band = store.state.subjects[ses.subject_id].band;
  const act = education.getActivity(m.activity_ref);
  const correct = education.checkAnswer(act, band, value);
  if (!correct) return { correct:false, feedback:'Not yet — have another look with Captain!' };
  store.emit('MISSION_EVENT', k, ses.player_id, { player_id:ses.player_id, mission_id, status:'COMPLETED', step:'celebrate' });
  // §057 idempotent reward grant — grant_id deterministic per player+mission
  const grant_id = `grant_${ses.player_id}_${mission_id}`;
  const payload = { player_id:ses.player_id, grant_id, stars:m.reward.stars };
  if (m.reward.badge) payload.badge = m.reward.badge;
  store.emit('PROGRESS_GRANTED', ses.player_id, 'system', payload);
  return { correct:true, reward:m.reward };
}
module.exports = { MISSIONS, startMission, answer };
