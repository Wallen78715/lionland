// LL-X LAB-003 §5/§6/§9/§10 — HISTORY-SENSITIVE TRUTH.
//
// STATE EQUALITY != HISTORY EQUALITY. SAME OUTCOME != SAME CAUSE.
// LEGITIMATELY LEARNED != CURRENTLY TRUE != CURRENTLY ACTIONABLE.
// CONTRADICTION MUST NEVER BECOME INVENTED CERTAINTY.
//
// An explanation is built from what was RECORDED, never reverse-engineered from
// what is currently true. Two worlds can end identically and still have
// different histories, and this module must be able to tell them apart.
//
// ORDER is logical, not wall-clock: a bounded tick counter, never a timestamp,
// never a hash. Where order cannot be established it is UNKNOWN, not sorted
// into convenience. No child is recorded anywhere in this file.
'use strict';
const ORDERINGS = ['BEFORE','AFTER','CONCURRENT','UNKNOWN','CONFLICTING'];
const TRUTH_STATES = ['KNOWN_AT_OBSERVATION','CURRENTLY_TRUE','CURRENTLY_ACTIONABLE','STALE','CONTRADICTED'];

function newHistory(){ return { tick:0, entries:[] }; }
function record(history, { who, fact, claim = true, via, from = null, source }){
  const entry = { seq:++history.tick, who, fact, claim, via, from, source };
  history.entries.push(entry);
  return entry;
}
// §6 — ordering from recorded sequence only.
function order(history, aSeq, bSeq){
  const a = history.entries.find(e=>e.seq===aSeq), b = history.entries.find(e=>e.seq===bSeq);
  if (!a || !b) return 'UNKNOWN';
  if (a.seq === b.seq) return 'CONCURRENT';
  return a.seq < b.seq ? 'BEFORE' : 'AFTER';
}
// §9 — the three-way distinction, revalidated through the engine that owns it.
function assess(history, who, fact, revalidate){
  const learned = history.entries.filter(e => e.who === who && e.fact === fact);
  if (!learned.length)
    return { learned:false, known_at_observation:false, currently_true:null,
      currently_actionable:false, stale:false, why:'never learned' };
  const claims = [...new Set(learned.map(e=>e.claim))];
  if (claims.length > 1)
    return { learned:true, known_at_observation:true, currently_true:'UNKNOWN',
      currently_actionable:false, stale:false, contradicted:true,
      claims:learned.map(e=>({ claim:e.claim, via:e.via, from:e.from, source:e.source, seq:e.seq })),
      why:'two sources disagree and nothing here will pick a winner' };
  let currently;
  try { currently = !!revalidate(); } catch(e){ currently = null; }
  const stale = claims[0] === true && currently === false;
  return { learned:true, known_at_observation:true, currently_true:currently,
    // stale knowledge may be remembered and may be SPOKEN ABOUT, but it can
    // never authorize an action that requires the fact to be true now
    currently_actionable: currently === true,
    stale, contradicted:false,
    learned_via:learned[0].via, learned_from:learned[0].from, learned_at_seq:learned[0].seq,
    why: stale ? 'this was true when they learned it, and is not true now'
       : currently === true ? 'learned legitimately and still true'
       : currently === null ? 'cannot be revalidated, so not actionable' : 'learned, now false' };
}
// A character may speak about stale knowledge, but only with the uncertainty
// that stale knowledge deserves.
function speak(assessment){
  if (!assessment.learned) return { says:null, pretends_current:false };
  if (assessment.contradicted)
    return { says:'I have heard two different things and I do not know which is current.',
      pretends_current:false, invented_certainty:false };
  if (assessment.stale)
    return { says:'It was true when I saw it. It may have changed since.',
      pretends_current:false, invented_certainty:false };
  if (assessment.currently_true === null)
    return { says:'I knew that once. I could not tell you about now.', pretends_current:false, invented_certainty:false };
  return { says:'Yes, that is so.', pretends_current:false, invented_certainty:false };
}
// §5 — an explanation is the RECORDED chain, never a plausible story fitted to
// the present. Two worlds with identical state must explain differently.
function explain(history, fact){
  const chain = history.entries.filter(e => e.fact === fact)
    .map(e => ({ seq:e.seq, who:e.who, via:e.via, from:e.from, source:e.source, claim:e.claim }));
  return { fact, chain, derived_from:'RECORDED_HISTORY', reverse_engineered:false,
    because: chain.length ? chain.map(c => `${c.who} ${c.via === 'WITNESSED' ? 'saw it' : 'was told by '+c.from} (${c.source})`).join(', then ')
                          : 'NO_RECORDED_HISTORY' };
}
function sameStateDifferentHistory(a, b, fact, stateA, stateB){
  const ea = explain(a, fact), eb = explain(b, fact);
  return { state_equal: JSON.stringify(stateA) === JSON.stringify(stateB),
    history_equal: JSON.stringify(ea.chain.map(c=>[c.who,c.via,c.from,c.source]))
                === JSON.stringify(eb.chain.map(c=>[c.who,c.via,c.from,c.source])),
    explanation_a:ea.because, explanation_b:eb.because };
}
// §5 counterfactual probe: remove one recorded cause and see which links depend
// on it. Only dependents should disappear.
function withoutCause(history, seq){
  const removed = history.entries.find(e=>e.seq===seq);
  if (!removed) return { removed:null, remaining:history.entries.length, dependents:[] };
  const dependents = new Set([removed.who]);
  let changed = true;
  while (changed){
    changed = false;
    for (const e of history.entries)
      if (e.via === 'TOLD_BY' && dependents.has(e.from) && !dependents.has(e.who) && e.fact === removed.fact){
        dependents.add(e.who); changed = true;
      }
  }
  const surviving = history.entries.filter(e => !(e.fact === removed.fact && dependents.has(e.who)));
  return { removed:{ who:removed.who, fact:removed.fact, seq },
    dependents:[...dependents], remaining:surviving.length, surviving };
}
module.exports = { ORDERINGS, TRUTH_STATES, newHistory, record, order, assess, speak, explain, sameStateDifferentHistory, withoutCause };
