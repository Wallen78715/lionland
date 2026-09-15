// WAVE 12/16 — COOPERATIVE PLAY ENGINE + THE LION CAFÉ BAND (name:
// CREATIVE_PROPOSAL). Contribution authority: the child contributes ONLY as
// themselves (player id derived from the session — impersonation is
// architecturally impossible through this API); synthetic contributions are
// engine-driven, honestly labeled. No winners, no scores, no leaderboard.
// The activity is SESSION_TRANSIENT; the durable residue is one modest fact:
// "this player has made music with friends" (idempotent, zero stars).
'use strict';
const { assertPlayable } = require('./session');
const presence = require('./presence');
const communication = require('./communication');

const PARTS = ['DRUM_TA','DRUM_TUM','SHAKER_SH','BELL_DING','HUM_LA']; // enum-only; no text rides here
const ACTIVITY = { activity_id:'act_cafe_band', title:'The Lion Caf\u00e9 Band', title_status:'CREATIVE_PROPOSAL', venue:'zon_lion_cafe' };

function key(session_id){ return session_id; }
function state(store, session_id){
  return store.state.coop?.[key(session_id)] ?? null;
}
function start(store, session_id){
  const ses = assertPlayable(store, session_id);
  if (communication.tierOf(store, ses.subject_id) === 'OFF') throw new Error('SOCIAL_OFF'); // co-op is social
  if (!presence.isPresent(store, session_id)) throw new Error('NOT_IN_A_SOCIAL_VENUE');
  if (state(store, session_id)) throw new Error('ACTIVITY_ALREADY_RUNNING');
  // block bites here too: a lion the child blocked is not in the band at all
  const socialGraph = require('./socialGraph');
  const ros = presence.roster(store, session_id)
    .filter(r => r.is_self || socialGraph.relationship(store, ses.player_id, r.participant_id) !== 'BLOCKED');
  store.emit('COOP_EVENT', 'act_cafe_band', session_id, { session_id,
    rec:{ activity_id:ACTIVITY.activity_id, participants: ros.map(r=>({ id:r.participant_id, cls:r.cls, name:r.displayName })), contributions:[], completed:false } });
  return { started:ACTIVITY.title, participants: ros.length,
    captain:'Captain taps a paw: "Everyone pick a sound \u2014 and ONE, two, three!"' };
}
function contribute(store, session_id, part){
  const ses = assertPlayable(store, session_id); // the child's contribution is bound to THEIR player id, full stop
  const st = state(store, session_id);
  if (!st || st.completed) throw new Error('NO_ACTIVITY_RUNNING');
  if (!PARTS.includes(part)) throw new Error('UNKNOWN_PART');
  store.emit('COOP_EVENT', 'act_cafe_band', session_id, { session_id,
    rec:{ ...st, contributions:[...st.contributions, { by:ses.player_id, cls:'REAL_PLAYER', part }] } });
  return { contributed:part, by:'you' };
}
function syntheticTurn(store, session_id){
  // engine-owned: deterministic synthetic contributions; a client cannot pick
  // WHO — the engine walks the roster. Synthetic lions stay synthetic in the record.
  assertPlayable(store, session_id);
  const st = state(store, session_id);
  if (!st || st.completed) throw new Error('NO_ACTIVITY_RUNNING');
  const synths = st.participants.filter(p=>p.cls==='SYNTHETIC_PLAYER');
  const done = new Set(st.contributions.map(c=>c.by));
  const next = synths.find(p=>!done.has(p.id));
  if (!next) return { all_played:true };
  const part = PARTS[(st.contributions.length) % PARTS.length];
  store.emit('COOP_EVENT', 'act_cafe_band', session_id, { session_id,
    rec:{ ...st, contributions:[...st.contributions, { by:next.id, cls:'SYNTHETIC_PLAYER', part }] } });
  return { contributed:part, by:next.name, synthetic:true };
}
function finish(store, session_id){
  const ses = assertPlayable(store, session_id);
  const st = state(store, session_id);
  if (!st || st.completed) throw new Error('NO_ACTIVITY_RUNNING');
  const played = new Set(st.contributions.map(c=>c.by));
  if (!played.has(ses.player_id)) throw new Error('YOU_HAVENT_PLAYED_YET');
  const song = st.contributions.map(c=>c.part);
  store.emit('COOP_EVENT', 'act_cafe_band', session_id, { session_id, rec:{ ...st, completed:true } });
  store.emit('PROGRESS_GRANTED', ses.player_id, 'system', { player_id:ses.player_id,
    grant_id:`grant_${ses.player_id}_band_together`, stars:0, badge:'made_music_together' }); // WE made something. That's the whole reward.
  return { completed:true, song,
    captain:'Captain conducts the last beat and beams: "THAT, little lions, was OURS."' };
}
module.exports = { PARTS, ACTIVITY, state, start, contribute, syntheticTurn, finish };
