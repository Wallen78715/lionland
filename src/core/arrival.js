// §005/§006 — the Arrival: a governed sequence state machine. First visit and
// returning visit differ. An honest development rendition drives the UI.
'use strict';
const FIRST = ['ATMOSPHERE','WORLD_APPEARS','IDENTITY','YOUR_LION_ARRIVES','GATE_REVEALED','CAPTAIN_WELCOME','GATES_OPEN','SQUARE_REVEALED'];
const RETURNING = ['ATMOSPHERE','GATE_REVEALED','CAPTAIN_WELCOME_BACK','GATES_OPEN','SQUARE_REVEALED'];
function arrivalSequence(store, subject_id){
  const anyEnded = Object.values(store.state.sessions).some(s => s.subject_id===subject_id && s.state!=='ACTIVE');
  const anyPrior = Object.values(store.state.sessions).filter(s => s.subject_id===subject_id).length > 1;
  const returning = anyEnded || anyPrior;
  return { kind: returning ? 'RETURNING' : 'FIRST_VISIT', steps: returning ? [...RETURNING] : [...FIRST],
           rendition: 'HONEST_DEV — staged 2D scenes; no approved cinematic assets are claimed (§005)' };
}
module.exports = { arrivalSequence, FIRST, RETURNING };
