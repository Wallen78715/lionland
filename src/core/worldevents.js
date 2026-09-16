// WAVE 14 — GOVERNED WORLD EVENTS, distinct from ambient decoration.
// THE LION LANTERN MOMENT (name: CREATIVE_PROPOSAL). Anti-FOMO by design:
// the event is ALWAYS AVAILABLE at its zone (no clock window, no countdown,
// no "last chance"), repeatable forever, and grants nothing but a keepsake
// memory that is idempotent. Missing it is impossible; that is the point.
'use strict';
const { assertPlayable } = require('./session');
const { position } = require('./movement');

// FINDING 28 — `events` is a declared guardian control and nothing read it.
// An unset policy means allowed, because events defaults to true in the declared
// values; only an explicit false withdraws it.
function eventsPermitted(store, subject_id){
  const pol = store.state.links?.[subject_id]?.policy;
  return (pol?.events ?? true) !== false;
}

const EVENTS = {
  evt_lantern_moment: {
    event_id:'evt_lantern_moment', title:'The Lion Lantern Moment', title_status:'CREATIVE_PROPOSAL',
    type:'SCHEDULED_EVENT', scope:'zone', zone_id:'zon_captain_square', spot:'spot_stage_steps',
    availability:'ALWAYS_AVAILABLE_NO_FOMO', repeatable:true,
    host:'CANON_CHARACTER:captain',
    invite:'Captain lifts a paper lantern. "Every lion who comes gets a light. Shall we?"',
    beat:'You hold your lantern up. Captain counts \u2014 three, two, one \u2014 and every light lifts at once.',
    close:'The lanterns drift over the square like slow gold fireflies. Captain says: "Same again whenever you like, little lion."'
  }
};
function state(store, session_id){ return store.state.events2?.[session_id] ?? null; }
function available(store, session_id){
  { const ses = store.state.sessions?.[session_id];
    if (ses && !eventsPermitted(store, ses.subject_id)) return []; }
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state !== 'ACTIVE') return [];
  return Object.values(EVENTS).filter(e => e.zone_id === ses.zone_id)
    .map(e => ({ event_id:e.event_id, title:e.title, status:'AVAILABLE', no_fomo:true }));
}
function join(store, session_id, event_id){
  { const s0 = store.state.sessions?.[session_id];
    if (s0 && !eventsPermitted(store, s0.subject_id)) throw new Error('EVENTS_NOT_PERMITTED'); }
  const ses = assertPlayable(store, session_id);
  const e = EVENTS[event_id]; if (!e) throw new Error('UNKNOWN_EVENT');
  if (ses.zone_id !== e.zone_id) throw new Error('WRONG_ZONE_FOR_EVENT');
  if (position(store, session_id) !== e.spot) throw new Error('TOO_FAR_AWAY: walk to the stage steps');
  if (state(store, session_id)) throw new Error('ALREADY_IN_EVENT');
  store.emit('WORLD_EVENT2', event_id, session_id, { session_id, rec:{ event_id, stage:'JOINED' } });
  return { joined:e.title, invite:e.invite };
}
function participate(store, session_id){
  const ses = assertPlayable(store, session_id);
  const st = state(store, session_id);
  if (!st) throw new Error('NOT_IN_EVENT');
  const e = EVENTS[st.event_id];
  store.emit('WORLD_EVENT2', st.event_id, session_id, { session_id, rec:{ ...st, stage:'PARTICIPATED' } });
  return { beat:e.beat };
}
function leave(store, session_id){
  const ses = assertPlayable(store, session_id);
  const st = state(store, session_id);
  if (!st) throw new Error('NOT_IN_EVENT');
  const e = EVENTS[st.event_id];
  const participated = st.stage === 'PARTICIPATED';
  store.emit('WORLD_EVENT2', st.event_id, session_id, { session_id, rec:null }); // transient participation ends
  if (participated){
    store.emit('PROGRESS_GRANTED', ses.player_id, 'system', { player_id:ses.player_id,
      grant_id:`grant_${ses.player_id}_lantern_memory`, stars:0, badge:'lantern_memory' }); // a memory, not a prize
  }
  return { left:true, participated, close: participated ? e.close : null };
}
module.exports = { EVENTS, available, join, participate, leave, state };
