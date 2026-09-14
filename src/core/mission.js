// §017 — canonical mission engine + §015/§016 first learning activity (math through play).
'use strict';
const crypto = require('node:crypto');
const MISSIONS = {
  msn_first_adventure: {
    mission_id:'msn_first_adventure', title:'The Star Bridge', purpose:'First guided learning adventure',
    zone:'zon_math_mountain', age_bands:['EARLY','MIDDLE','OLDER'], learning_domain:'MATHEMATICS',
    steps:['brief','solve_stars','celebrate'], prerequisites:[], participants:'solo_captain_guided',
    captain_role:'GUIDE', reward:{ stars:3, badge:'first_explorer' }, safety_profile:'standard', version:1,
    activity: { // story problem, not worksheet-with-cartoon (§016)
      prompt_by_band: { EARLY:'Captain sees 2 stars, then 1 more star lands. How many stars light the bridge?', MIDDLE:'The bridge needs 7 stars. 4 are shining. How many more stars do we need?', OLDER:'Each arch holds 3 stars and there are 4 arches. How many stars light the whole bridge?' },
      answer_by_band: { EARLY:3, MIDDLE:3, OLDER:12 },
      concept:'addition_multiplication_foundations', evidence_source:'builder-authored activity; not externally validated (§077)'
    }
  }
};
function startMission(store, session_id, mission_id) {
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state!=='ACTIVE') throw new Error('SESSION_NOT_ACTIVE');
  const m = MISSIONS[mission_id]; if (!m) throw new Error('UNKNOWN_MISSION');
  if (ses.zone_id !== m.zone) throw new Error('WRONG_ZONE_FOR_MISSION');
  const band = store.state.subjects[ses.subject_id].band;
  const k = `${ses.player_id}:${mission_id}`;
  if (store.state.missions[k]?.status==='COMPLETED') return { status:'COMPLETED', already:true };
  store.emit('MISSION_EVENT', k, ses.player_id, { player_id:ses.player_id, mission_id, status:'ACTIVE', step:'brief' });
  return { status:'ACTIVE', brief: m.activity.prompt_by_band[band==='UNKNOWN'?'EARLY':band], title:m.title };
}
function answer(store, session_id, mission_id, value) {
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state!=='ACTIVE') throw new Error('SESSION_NOT_ACTIVE');
  const m = MISSIONS[mission_id]; const k = `${ses.player_id}:${mission_id}`;
  const cur = store.state.missions[k];
  if (!cur || cur.status!=='ACTIVE') throw new Error('MISSION_NOT_ACTIVE');
  const band = store.state.subjects[ses.subject_id].band;
  const correct = value === m.activity.answer_by_band[band==='UNKNOWN'?'EARLY':band];
  if (!correct) return { correct:false, feedback:'Not yet — try counting again with Captain!' };
  store.emit('MISSION_EVENT', k, ses.player_id, { player_id:ses.player_id, mission_id, status:'COMPLETED', step:'celebrate' });
  // §057 idempotent reward grant — grant_id deterministic per player+mission
  const grant_id = `grant_${ses.player_id}_${mission_id}`;
  store.emit('PROGRESS_GRANTED', ses.player_id, 'system', { player_id:ses.player_id, grant_id, stars:m.reward.stars, badge:m.reward.badge });
  return { correct:true, reward:m.reward };
}
module.exports = { MISSIONS, startMission, answer };
