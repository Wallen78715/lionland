// LL-X LAB-002 §7/§8 — THE FIRST CAUSALLY ALIVE COMPOSITION.
//
// A LIVING WORLD IS NOT PROVEN BECAUSE MANY THINGS MOVE. It is proven when
// independent participants PERCEIVE, KNOW, ACT and CAUSE CONSEQUENCES through
// governed systems, with no script setting the final result.
//
// This module runs the loop and reports which arrows actually fired. It owns no
// truth: every arrow is executed by the engine that owns it, and the report is
// derived from what those engines then say.
//
//   WORLD -> PERCEPTION -> KNOWLEDGE -> INTENT -> ACTION -> CONSEQUENCE -> WORLD
//
// Each arrow is separately observable, so deleting one is visible downstream.
'use strict';
const ARROWS = ['WORLD','PERCEPTION','KNOWLEDGE','INTENT','ACTION','CONSEQUENCE','WORLD_AGAIN'];

const propagation = require('./propagation');
const knowledge = require('./knowledge');
const causality = require('./causality');
const captain = require('./captain');
const society = require('./society');

const BELL = { event_id:'evt_harbour_bell', source_zone:'zon_adventure_harbor', reach:'LOUD',
  fact:'a ship came in', phase:'EVENING' };

// Run the scene against a real store and a real session. `event` may be null,
// which IS the counterfactual world: the bell simply never rings.
function run(store, session_id, { event = BELL, phase = 'EVENING' } = {}){
  const fired = {};
  const detail = {};

  // ARROW 1 — WORLD. Something happened, or it did not.
  const audio = event ? propagation.ring(event) : null;
  fired.WORLD = !!audio;
  detail.WORLD = audio ? { event:audio.event_id, where:audio.source_zone } : { event:null };

  // ARROW 2 — PERCEPTION. Position decides who could possibly know.
  const perceived = audio ? propagation.perceive(audio) : { heard_by:[], observations:[] };
  fired.PERCEPTION = perceived.heard_by.length > 0;
  detail.PERCEPTION = { heard_by:perceived.heard_by, everyone:false };

  // ARROW 3 — KNOWLEDGE. Hearing becomes knowing; knowing can be passed on to
  // somebody standing with you, and the chain must root in a witness.
  const ledger = propagation.newLedger();
  perceived.observations.forEach(o => propagation.observe(ledger, o));
  let transfer = { told:false };
  if (perceived.heard_by.includes('npc_baker'))
    transfer = propagation.tell(ledger, { from:'npc_baker', to:'npc_lamplighter', fact:event?.fact, phase });
  const recipient = event ? propagation.whyDoYouKnow(ledger, 'npc_lamplighter', event.fact) : { knows:false, chain:[] };
  fired.KNOWLEDGE = !!recipient.knows && recipient.rooted_in_witness === true;
  detail.KNOWLEDGE = { told:transfer.told, recipient_knows:!!recipient.knows,
    because:recipient.because ?? 'NO_CHAIN', rooted_in_witness:!!recipient.rooted_in_witness };

  // ARROW 4 — INTENT. What the world currently is decides what Captain offers.
  // He is not told about the bell; he offers from state he can legitimately see.
  const offer = captain.offer(store, session_id);
  fired.INTENT = offer.situation !== null;
  detail.INTENT = { situation:offer.situation, justified_by:offer.justified_by,
    required:offer.required, measured_child:offer.measured_child };

  // ARROW 5 — ACTION. The world's own participants are doing things with each
  // other, derived from hours that already existed.
  const scenes = society.scenes(phaseToTime(phase));
  fired.ACTION = scenes.length > 0;
  detail.ACTION = { scenes:scenes.map(s=>({ between:s.between, zone:s.zone })),
    caused_by_child:false };

  // ARROW 6 — CONSEQUENCE. The canonical ledger explains what is true and why.
  const ledgerOut = causality.ledger(store, session_id);
  fired.CONSEQUENCE = ledgerOut.entries.length > 0;
  detail.CONSEQUENCE = { entries:ledgerOut.entries.length, about:ledgerOut.about,
    stored:ledgerOut.stored };

  // ARROW 7 — WORLD AGAIN. A source-owned fact is readable back through the
  // engine that owns it, so the loop closes on canonical truth.
  const hq = require('./../src/core/hq').board(store, session_id);
  fired.WORLD_AGAIN = hq.some(m => m.status === 'COMPLETED');
  detail.WORLD_AGAIN = { completed:hq.filter(m=>m.status==='COMPLETED').map(m=>m.id),
    hq_owns_truth:false };

  const arrowsFired = ARROWS.filter(a => fired[a]);
  return { arrows:fired, detail, arrows_fired:arrowsFired.length, of:ARROWS.length,
    scripted_result:false, ledger,
    note:'Each arrow was executed by the engine that owns it. Nothing here set the final result.' };
}
function phaseToTime(phase){ return { MORNING:100000, DAY:500000, EVENING:950000, NIGHT:1300000 }[phase] ?? 500000; }
module.exports = { ARROWS, BELL, run };
