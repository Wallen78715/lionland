// WAVE 4 slice — EMBODIED EXPRESSION. A closed enum of safe emotes and poses.
// Expression is SESSION-TRANSIENT presentation state: it cannot smuggle text
// (enum-only), grants nothing, and dies with the session via the 002I reducer
// invariant. Animation downstream derives from this canonical intent.
'use strict';
const { assertPlayable } = require('./session');
const EMOTES = ['WAVE','NOD','CHEER','LAUGH','THINK','DANCE','POINT','CELEBRATE'];
const POSES  = ['STANDING','SITTING'];
function emit(store, session_id, rec){ store.emit('EXPRESSION_EVENT', 'expression', session_id, { session_id, rec }); }
function state(store, session_id){
  return store.state.expressions?.[session_id] ?? { pose:'STANDING', last_emote:null };
}
function emote(store, session_id, name){
  assertPlayable(store, session_id);
  if (!EMOTES.includes(name)) throw new Error('UNKNOWN_EMOTE'); // enum or nothing: no text rides through here
  const cur = state(store, session_id);
  emit(store, session_id, { ...cur, last_emote: name });
  return { verb:'EMOTE', emote:name, animation_hint: name.toLowerCase() };
}
function setPose(store, session_id, pose){
  assertPlayable(store, session_id);
  if (!POSES.includes(pose)) throw new Error('UNKNOWN_POSE');
  const cur = state(store, session_id);
  if (cur.pose === pose) return { verb:pose==='SITTING'?'SIT':'STAND', pose, already:true };
  emit(store, session_id, { ...cur, pose });
  return { verb: pose==='SITTING'?'SIT':'STAND', pose };
}
module.exports = { EMOTES, POSES, emote, setPose, state };
