// §042/§040/§041 — healthy-use architecture: time policy with an INJECTABLE
// clock, calm transitions, no endless-play design.
//
// TRUTH CORRECTION (Finding 20). This header previously read "client clocks
// never authoritative". That is what the ENGINE makes possible — the Store
// accepts a clock — but it is NOT what the shipped client does: it constructs
// its store with the default `() => Date.now()`, so in the demo runtime the
// guardian's daily limit is measured by the child's own device and winding that
// clock back extends play. The capability exists and is not used.
//
// Where time authority should live is an open Founder decision, recorded in
// docs/FINDING-20-CLOCK-BYPASS.md. Until it is made, this file states what is
// true rather than what was intended.
'use strict';
function minutesActive(store, session_id, now){
  const ses = store.state.sessions[session_id];
  if (!ses || !ses.started_at) return 0;
  return Math.floor((now - ses.started_at) / 60000);
}
// Called at the authoritative boundary before/while play. Returns advisory + enforces limit.
function checkTimePolicy(store, session_id, now = store.clock()){
  const ses = store.state.sessions[session_id];
  if (!ses) throw new Error('UNKNOWN_SESSION');
  if (ses.state !== 'ACTIVE') return { state: ses.state, action:'NONE' };
  const policy = store.state.links[ses.subject_id]?.policy;
  const limit = policy?.daily_minutes ?? 60;
  const mins = minutesActive(store, session_id, now);
  if (mins >= limit){
    store.emit('SESSION_EVENT', session_id, 'system', { session_id, state:'ENDING', ending_reason:'TIME_POLICY' });
    store.emit('SESSION_EVENT', session_id, 'system', { session_id, state:'ENDED', ended_by:'TIME_POLICY', ended_at: now });
    return { state:'ENDED', action:'ENDED_BY_TIME_POLICY', calm:true,
             child_message:'What an adventure! Time to rest your paws. Lion Land will be here tomorrow.' };
  }
  if (mins >= limit - 5) return { state:'ACTIVE', action:'BREAK_SOON',
             child_message:'Almost time for a break, brave lion — let us finish this adventure.' };
  return { state:'ACTIVE', action:'NONE' };
}
// §040 — stale sessions expire on observation; no reliance on background timers.
function expireIfStale(store, session_id, now = store.clock(), maxIdleMs = 6*3600*1000){
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state !== 'ACTIVE') return ses?.state ?? 'UNKNOWN';
  if (now - ses.started_at > maxIdleMs){
    store.emit('SESSION_EVENT', session_id, 'system', { session_id, state:'EXPIRED', ended_at: now });
    return 'EXPIRED';
  }
  return 'ACTIVE';
}
module.exports = { checkTimePolicy, expireIfStale, minutesActive };
