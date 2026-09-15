// LL-GAME-001 §43 — THE CANON FIREWALL. Seven machine classes, and exactly one
// way to move up: an explicit, provenance-bearing Founder approval. Nothing a
// player does, and nothing any generator emits, can promote itself. This file
// is deliberately small and boring, because it is load-bearing.
'use strict';
const CLASSES = ['MASTER_CANON','FOUNDER_APPROVED_CANON','PLAYER_TIMELINE','CREATIVE_PROPOSAL',
  'SYNTHETIC_FIXTURE','DERIVED_VIEW','EXPERIMENTAL_OUTPUT'];
const CANONICAL = ['MASTER_CANON','FOUNDER_APPROVED_CANON'];
// Only these transitions exist. Everything else is refused, including every
// path out of PLAYER_TIMELINE and EXPERIMENTAL_OUTPUT.
const PROMOTIONS = { CREATIVE_PROPOSAL:['FOUNDER_APPROVED_CANON'], SYNTHETIC_FIXTURE:[] };
function isCanonical(cls){ return CANONICAL.includes(cls); }
function classify(record){
  const cls = record?.canon_class;
  if (!CLASSES.includes(cls)) return { ok:false, class:'EXPERIMENTAL_OUTPUT', reason:'UNKNOWN_CANON_CLASS' };
  return { ok:true, class:cls, canonical:isCanonical(cls) };
}
// A Founder approval must carry WHO approved, WHEN, and WHAT source it refers
// to. An approval without provenance is not an approval.
function promote(record, approval){
  const from = record?.canon_class;
  if (!CLASSES.includes(from)) throw new Error('UNKNOWN_CANON_CLASS');
  const allowed = PROMOTIONS[from] ?? [];
  if (allowed.length === 0) throw new Error(`PROMOTION_FORBIDDEN: ${from} can never become canon`);
  if (!approval || approval.actor !== 'FOUNDER') throw new Error('FOUNDER_APPROVAL_REQUIRED');
  if (!approval.decision_id || !approval.at || !approval.source_ref) throw new Error('APPROVAL_LACKS_PROVENANCE');
  if (!allowed.includes(approval.to)) throw new Error(`PROMOTION_FORBIDDEN: ${from} -> ${approval.to}`);
  return { ...record, canon_class:approval.to,
    provenance:{ promoted_from:from, decision_id:approval.decision_id, at:approval.at,
      source_ref:approval.source_ref, original_class:record.provenance?.original_class ?? from } };
}
// Master canon is read-only to the running game, always.
function assertNotMutatingCanon(record, change){
  if (record?.canon_class === 'MASTER_CANON' && change)
    throw new Error('MASTER_CANON_IS_READ_ONLY: the game may read the work, never rewrite it');
  return true;
}
module.exports = { CLASSES, CANONICAL, PROMOTIONS, isCanonical, classify, promote, assertNotMutatingCanon };
