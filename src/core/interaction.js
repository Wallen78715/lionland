// LL-METAVERSE-001 WAVE 1 — CANONICAL INTERACTION ENGINE 2.0
// One spine for every intent: intent → target → context → capability →
// authority/policy → transition → event → world-response → presentation.
// Absence of a declared capability means REFUSAL, not guess. Every refusal
// returns a child-appropriate line WITHOUT leaking hidden policy internals.
'use strict';
const { assertPlayable } = require('./session');
const movement = require('./movement');
const { interact: objectInteract } = require('./interact');
const { OBJECTS } = require('./objects');
const expression = require('./expression');

// Canonical verb registry. Deliberately explicit: a verb absent here does not
// exist in Lion Land, no matter what a client sends.
const VERBS = {
  WALK:      { kind:'locomotion' },
  RUN:       { kind:'locomotion' },
  STOP:      { kind:'locomotion' },       // arriving at where you are: always succeeds, changes nothing
  SIT:       { kind:'expression' },
  STAND:     { kind:'expression' },
  EMOTE:     { kind:'expression' },
  INSPECT:   { kind:'object' },           // every registered object is inspectable — looking is always allowed
  USE:       { kind:'object' },           // dispatches to the object's own declared verb set
  APPROACH:  { kind:'locomotion' },       // alias of WALK to a spot
  FOLLOW:    { kind:'captain' },
  BOARD:     { kind:'travel' },
  DISEMBARK: { kind:'travel' }
};

// Child-appropriate refusal presentation: reason codes map to gentle lines.
// The code stays machine-exact for evidence; the line never exposes internals.
const CHILD_LINES = {
  SESSION_NOT_ACTIVE:      'Time to rest, little lion. Ask a grown-up to start a new adventure!',
  PLAY_NOT_PERMITTED:      'Lion Land is having quiet time right now.',
  TOO_FAR_AWAY:            'Pad a little closer first!',
  UNKNOWN_VERB:            'Hmm, lions can\u2019t quite do that here.',
  VERB_NOT_SUPPORTED:      'That doesn\u2019t seem to work on this. Try looking at it!',
  UNKNOWN_OBJECT:          'There\u2019s nothing like that here.',
  OBJECT_NOT_IN_THIS_ZONE: 'That\u2019s somewhere else in Lion Land!',
  UNKNOWN_EMOTE:           'Your lion tilts its head, puzzled.',
  DEFAULT:                 'Not this way, explorer \u2014 but there\u2019s lots else to try!'
};
function refusal(err){
  const code = String(err.message).split(':')[0].trim();
  return { refused:true, reason_code: code,
    child_line: CHILD_LINES[code] ?? CHILD_LINES.DEFAULT };
}

// The spine. Uniform result: either an engine result (act-specific) or a
// uniform refusal envelope. It never throws to the presentation layer.
function act(store, session_id, intent){
  try{
    const v = VERBS[intent.verb];
    if (!v) throw new Error('UNKNOWN_VERB');
    ;
    switch (v.kind){
      case 'locomotion': {
        if (intent.verb === 'STOP') return { ok:true, verb:'STOP', spot: movement.position(store, session_id) };
        const mode = intent.verb === 'RUN' ? 'RUN' : 'WALK';
        return { ok:true, verb:intent.verb, ...movement.walkTo(store, session_id, intent.target, mode) };
      }
      case 'expression': {
        if (intent.verb === 'SIT')   return { ok:true, ...expression.setPose(store, session_id, 'SITTING') };
        if (intent.verb === 'STAND') return { ok:true, ...expression.setPose(store, session_id, 'STANDING') };
        return { ok:true, ...expression.emote(store, session_id, intent.emote) };
      }
      case 'object': {
        if (intent.verb === 'INSPECT'){
          const o = OBJECTS[intent.target];
          if (!o) throw new Error('UNKNOWN_OBJECT');
          const ses = store.state.sessions[session_id];
          if (o.zone_id !== ses.zone_id) throw new Error('OBJECT_NOT_IN_THIS_ZONE');
          // looking never needs proximity, never changes state, never rewards
          return { ok:true, verb:'INSPECT', object_id:o.object_id, object_type:o.object_type,
            description:`A ${o.object_type.replace(/_/g,' ')}. ${o.interaction_capabilities.length? 'It looks like you could: '+o.interaction_capabilities.join(', ').toLowerCase()+'.':'It is part of the world.'}` };
        }
        return { ok:true, ...objectInteract(store, session_id, intent.target, intent.object_verb, intent.args ?? {}) };
      }
      case 'captain': {
        const cap = require('./captain-presence');
        return { ok:true, ...cap.follow(store, session_id) };
      }
      case 'travel': {
        const exped = require('./expedition');
        const travel = require('./travel');
        if (intent.verb === 'BOARD') return { ok:true, ...exped.boardShip(store, session_id) };
        return { ok:true, ...travel.returnVoyage(store, session_id) };
      }
    }
  }catch(e){ return refusal(e); }
}
module.exports = { VERBS, act, CHILD_LINES };
