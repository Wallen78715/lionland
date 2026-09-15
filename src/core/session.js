// §041 — controlled session lifecycle. Parent termination has actual effect.
'use strict';
const crypto = require('node:crypto');
const STATES = ['CREATED','ACTIVE','PAUSED','RESTRICTED','ENDING','ENDED','EXPIRED'];
const LEGAL = { CREATED:['ACTIVE','ENDED'], ACTIVE:['PAUSED','RESTRICTED','ENDING','ENDED','EXPIRED'], PAUSED:['ACTIVE','ENDED','EXPIRED'], RESTRICTED:['ENDED'], ENDING:['ENDED'], ENDED:[], EXPIRED:[] };

function startSession(store, subject_id, player_id) {
  const policy = store.state.links[subject_id]?.policy;
  if (!policy) throw new Error('NO_GUARDIAN_LINK: play requires linked guardian'); // §007
  if (!policy.play) throw new Error('PLAY_NOT_PERMITTED');
  const safety = store.state.safety[subject_id];
  if (safety && safety.state !== 'NORMAL') throw new Error(`BLOCKED_BY_SAFETY_STATE: ${safety.state}`);
  const session_id = `ses_${crypto.randomUUID()}`;
  store.emit('SESSION_EVENT', session_id, subject_id, { session_id, subject_id, player_id, state:'ACTIVE', started_at: store.clock(), zone_history: [] });
  return session_id;
}
function transition(store, session_id, next, actor) {
  const ses = store.state.sessions[session_id];
  if (!ses) throw new Error('UNKNOWN_SESSION');
  if (!LEGAL[ses.state]?.includes(next)) throw new Error(`ILLEGAL_TRANSITION: ${ses.state}→${next}`);
  store.emit('SESSION_EVENT', session_id, actor, { session_id, state: next });
}
// Parent termination — server-authoritative, immediate (§041, recorded ≠ enforced is forbidden).
function parentTerminate(store, actor_parent_id, session_id) {
  const ses = store.state.sessions[session_id];
  if (!ses) throw new Error('UNKNOWN_SESSION');
  const link = store.state.links[ses.subject_id];
  if (!link || link.parent_id !== actor_parent_id) throw new Error('UNAUTHORIZED');
  if (!LEGAL[ses.state]?.includes('ENDED')) throw new Error(`ILLEGAL_TRANSITION: ${ses.state}→ENDED`);
  store.emit('SESSION_EVENT', session_id, actor_parent_id, { session_id, state:'ENDED', ended_by:'PARENT', ended_at: store.clock() });
}
function assertActive(store, session_id) {
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state !== 'ACTIVE') throw new Error(`SESSION_NOT_ACTIVE: ${ses ? ses.state : 'UNKNOWN'}`);
  return ses;
}
// LL-F-002D §16 — live policy enforcement: parent flipping play OFF bites
// immediately at every world boundary, not just at the next session start.
function assertPlayable(store, session_id){
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state !== 'ACTIVE') throw new Error('SESSION_NOT_ACTIVE');
  const policy = store.state.links[ses.subject_id]?.policy;
  if (policy && !policy.play) throw new Error('PLAY_NOT_PERMITTED');
  return ses;
}
module.exports = { assertPlayable, STATES, startSession, transition, parentTerminate, assertActive };
