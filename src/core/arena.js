// F-012 — THE MOVEMENT ARENA. Captain calls a routine; the child's LION answers.
// BINDING SAFETY FRAME: the lion moves, never the child. There is no camera, no
// sensor and no body data anywhere in Lion Land, so this engine measures nothing
// about a child — no calories, no fitness, no diagnosis, no speed, no ranking,
// no streaks. It cannot, and it must never look as though it could.
// ACCESSIBILITY IS THE DESIGN, not an option: every routine is turn-based with
// no timing whatsoever, so it is completable with any motor ability, at any
// pace, with a single switch if that is what a child uses.
'use strict';
const { assertPlayable } = require('./session');
const { position } = require('./movement');

const MOVES = ['HOP','SPIN','STRETCH','POUNCE','SWAY','BIG_FINISH'];
const MOVE_WORDS = { // said aloud in text so nothing depends on seeing or hearing
  HOP:'a little hop', SPIN:'a whole spin', STRETCH:'a long stretch',
  POUNCE:'a soft pounce', SWAY:'a slow sway', BIG_FINISH:'the biggest finish you have'
};
// Routines are DATA. Length adapts by age band; difficulty is length and
// nothing else — never speed, never precision, never a clock.
const ROUTINES = {
  rtn_morning_stretch: { routine_id:'rtn_morning_stretch', name:'The Morning Stretch',
    bands:{ EARLY:['STRETCH','SWAY'], MIDDLE:['STRETCH','SWAY','HOP'], OLDER:['STRETCH','SWAY','HOP','SPIN'] },
    captain:'Copy me if you like \u2014 or just watch. Your lion is doing the work!' },
  rtn_lion_shuffle:    { routine_id:'rtn_lion_shuffle', name:'The Lion Shuffle',
    bands:{ EARLY:['HOP','HOP'], MIDDLE:['HOP','SPIN','HOP'], OLDER:['HOP','SPIN','POUNCE','HOP'] },
    captain:'Feet ready? Paws ready? Off we go!' },
  rtn_big_finish:      { routine_id:'rtn_big_finish', name:'The Big Finish',
    bands:{ EARLY:['BIG_FINISH'], MIDDLE:['SWAY','BIG_FINISH'], OLDER:['SWAY','POUNCE','BIG_FINISH'] },
    captain:'Everything you have got \u2014 and then a bow.' }
};
function bandOf(store, session_id){
  const ses = store.state.sessions[session_id];
  return store.state.subjects?.[ses.subject_id]?.band ?? 'MIDDLE';
}
function key(p){ return `${p}:arena`; }
function state(store, session_id){
  const ses = assertPlayable(store, session_id);
  return store.state.arena?.[key(ses.player_id)] ?? null;
}
function emit(store, player_id, rec){ store.emit('ARENA_EVENT', 'arena', player_id, { key:key(player_id), rec }); }
function atFloor(store, session_id){
  const ses = assertPlayable(store, session_id);
  if (ses.zone_id !== 'zon_movement_arena') throw new Error('WRONG_ZONE_FOR_ARENA');
  if (position(store, session_id) !== 'spot_arena_floor') throw new Error('TOO_FAR_AWAY: step onto the arena floor');
  return ses;
}
function offer(store, session_id){
  const ses = assertPlayable(store, session_id);
  const band = bandOf(store, session_id);
  return Object.values(ROUTINES).map(r=>({ routine_id:r.routine_id, name:r.name,
    moves:r.bands[band] ?? r.bands.MIDDLE, length:(r.bands[band] ?? r.bands.MIDDLE).length }));
}
function start(store, session_id, routine_id){
  const ses = atFloor(store, session_id);
  const r = ROUTINES[routine_id]; if (!r) throw new Error('UNKNOWN_ROUTINE');
  const cur = state(store, session_id);
  if (cur && !cur.done) throw new Error('ROUTINE_ALREADY_RUNNING');
  const moves = r.bands[bandOf(store, session_id)] ?? r.bands.MIDDLE;
  emit(store, ses.player_id, { routine_id, moves, step:0, done:false });
  return { routine:r.name, captain:r.captain, first: MOVE_WORDS[moves[0]], moves_total:moves.length,
    note:'Take as long as you like. Nothing here is timed.' };
}
// The child answers one move at a time, at whatever pace they choose. A wrong
// move is not a failure: Captain simply asks again, warmly, forever if needed.
function perform(store, session_id, move){
  const ses = atFloor(store, session_id);
  const cur = state(store, session_id);
  if (!cur || cur.done) throw new Error('NO_ROUTINE_RUNNING');
  if (!MOVES.includes(move)) throw new Error('UNKNOWN_MOVE');
  const expected = cur.moves[cur.step];
  if (move !== expected){
    return { matched:false, again:true, expected_word: MOVE_WORDS[expected],
      captain:`Nearly! Try ${MOVE_WORDS[expected]} with me.`, penalty:null, step:cur.step };
  }
  const step = cur.step + 1;
  const done = step >= cur.moves.length;
  emit(store, ses.player_id, { ...cur, step, done });
  if (!done) return { matched:true, next_word: MOVE_WORDS[cur.moves[step]], step, of:cur.moves.length };
  // One badge, ever. Zero stars. No score, no time, nothing measured.
  store.emit('PROGRESS_GRANTED', ses.player_id, 'system', { player_id:ses.player_id,
    grant_id:`grant_${ses.player_id}_arena_first_routine`, stars:0, badge:'moved_together' });
  return { matched:true, routine_complete:true,
    captain:'HA! Look at us. That is exactly how it is done.',
    measured:null, score:null, time:null,
    note:'Lion Land did not time you, count anything, or compare you to anyone.' };
}
function stop(store, session_id){ // leaving mid-routine costs nothing at all
  const ses = assertPlayable(store, session_id);
  const cur = state(store, session_id);
  if (!cur || cur.done) return { stopped:false };
  emit(store, ses.player_id, { ...cur, done:true, abandoned:true });
  return { stopped:true, captain:'Good stopping. Stopping when you want to is part of it.' };
}
module.exports = { MOVES, MOVE_WORDS, ROUTINES, offer, start, perform, stop, state, bandOf };
