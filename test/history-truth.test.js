// LL-X LAB-003 — history-sensitive truth. Same outcome is not the same cause.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const h = require('../xlab/history');

test('populations: orderings and truth states are closed, and no child is recordable', () => {
  assert.deepEqual([...h.ORDERINGS].sort(), ['AFTER','BEFORE','CONCURRENT','CONFLICTING','UNKNOWN']);
  assert.ok(h.TRUTH_STATES.includes('KNOWN_AT_OBSERVATION'));
  assert.ok(h.TRUTH_STATES.includes('CURRENTLY_ACTIONABLE'));
  // ordering is logical, never wall-clock and never a hash
  const raw = fs.readFileSync('xlab/history.js','utf8');
  const code = raw.replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n');
  for (const rx of [/Date\.now/, /new Date/, /timestamp/i, /createHash/, /player_id/, /session_id/, /subject_id/])
    assert.ok(!rx.test(code), 'must not contain '+rx);
});

test('LEGITIMATELY LEARNED != CURRENTLY TRUE != CURRENTLY ACTIONABLE', () => {
  const H = h.newHistory();
  h.record(H, { who:'npc_keeper', fact:'ship_in', via:'WITNESSED', source:'harbour' });
  // still true: learned, true, and actionable
  const fresh = h.assess(H, 'npc_keeper', 'ship_in', () => true);
  assert.equal(fresh.learned, true);
  assert.equal(fresh.currently_true, true);
  assert.equal(fresh.currently_actionable, true);
  assert.equal(fresh.stale, false);
  // the world moves on: the ship leaves. The memory is NOT erased...
  const stale = h.assess(H, 'npc_keeper', 'ship_in', () => false);
  assert.equal(stale.learned, true, 'legitimate historical knowledge is not deleted by the world changing');
  assert.equal(stale.known_at_observation, true);
  assert.equal(stale.currently_true, false);
  // ...but it can no longer authorize anything
  assert.equal(stale.currently_actionable, false, 'stale knowledge must never silently authorize an action');
  assert.equal(stale.stale, true);
  assert.match(stale.why, /was true when they learned it/);
  // and when it cannot be revalidated at all, it is still not actionable
  const unknowable = h.assess(H, 'npc_keeper', 'ship_in', () => { throw new Error('engine unavailable'); });
  assert.equal(unknowable.currently_true, null);
  assert.equal(unknowable.currently_actionable, false, 'doubt withholds');
  // never learned means never learned
  const never = h.assess(H, 'npc_gardener', 'ship_in', () => true);
  assert.equal(never.learned, false);
  assert.equal(never.currently_actionable, false);
});

test('A CHARACTER MAY SPEAK OF STALE KNOWLEDGE, BUT NEVER PRETEND IT IS CURRENT', () => {
  const H = h.newHistory();
  h.record(H, { who:'npc_baker', fact:'ship_in', via:'TOLD_BY', from:'npc_keeper', source:'square' });
  const stale = h.speak(h.assess(H, 'npc_baker', 'ship_in', () => false));
  assert.equal(stale.pretends_current, false);
  assert.equal(stale.invented_certainty, false);
  assert.match(stale.says, /may have changed since/);
  const current = h.speak(h.assess(H, 'npc_baker', 'ship_in', () => true));
  assert.match(current.says, /that is so/);
  const unknowable = h.speak(h.assess(H, 'npc_baker', 'ship_in', () => { throw new Error('x'); }));
  assert.match(unknowable.says, /could not tell you about now/);
  assert.equal(unknowable.pretends_current, false);
});

test('CONTRADICTION IS RETAINED, NEVER RESOLVED BY CONFIDENCE OR POPULARITY', () => {
  const H = h.newHistory();
  h.record(H, { who:'npc_baker', fact:'ship_in', claim:true, via:'TOLD_BY', from:'npc_keeper', source:'harbour' });
  h.record(H, { who:'npc_baker', fact:'ship_in', claim:false, via:'TOLD_BY', from:'npc_busker', source:'square' });
  const a = h.assess(H, 'npc_baker', 'ship_in', () => true);
  assert.equal(a.contradicted, true);
  assert.equal(a.currently_true, 'UNKNOWN', 'contradiction is not quietly collapsed into a winner');
  assert.equal(a.currently_actionable, false);
  assert.equal(a.claims.length, 2, 'both claims are retained with their provenance');
  assert.deepEqual(a.claims.map(c=>c.from).sort(), ['npc_busker','npc_keeper']);
  assert.match(a.why, /nothing here will pick a winner/);
  // and the character says so, rather than inventing certainty
  const said = h.speak(a);
  assert.match(said.says, /do not know which is current/);
  assert.equal(said.invented_certainty, false);
});

test('STATE EQUALITY IS NOT HISTORY EQUALITY: two worlds end the same and explain differently', () => {
  // World A — the bakery has flour because a delivery was witnessed and told on.
  const A = h.newHistory();
  h.record(A, { who:'npc_keeper', fact:'flour_available', via:'WITNESSED', source:'harbour_delivery' });
  h.record(A, { who:'npc_baker', fact:'flour_available', via:'TOLD_BY', from:'npc_keeper', source:'harbour_delivery' });
  // World B — the bakery has flour because local stock was already authorized.
  const B = h.newHistory();
  h.record(B, { who:'npc_baker', fact:'flour_available', via:'WITNESSED', source:'local_stock' });

  const finalState = { bakery:'OPEN', flour:true };
  const cmp = h.sameStateDifferentHistory(A, B, 'flour_available', finalState, finalState);
  assert.equal(cmp.state_equal, true, 'the visible outcome is identical');
  assert.equal(cmp.history_equal, false, 'and the explanation must not be');
  assert.match(cmp.explanation_a, /npc_keeper saw it/);
  assert.match(cmp.explanation_a, /npc_baker was told by npc_keeper/);
  assert.match(cmp.explanation_b, /local_stock/);
  assert.ok(!cmp.explanation_b.includes('npc_keeper'), 'world B must not borrow world A\u2019s history');
  // the explanation is built from what was recorded, not fitted to the outcome
  assert.equal(h.explain(A,'flour_available').reverse_engineered, false);
  assert.equal(h.explain(A,'flour_available').derived_from, 'RECORDED_HISTORY');
  // a fact with no recorded history gets no story at all
  assert.equal(h.explain(A,'something_else').because, 'NO_RECORDED_HISTORY');
});

test('THE COUNTERFACTUAL PROBE removes only dependents, not everything', () => {
  const H = h.newHistory();
  h.record(H, { who:'npc_keeper', fact:'ship_in', via:'WITNESSED', source:'harbour' });
  h.record(H, { who:'npc_baker', fact:'ship_in', via:'TOLD_BY', from:'npc_keeper', source:'square' });
  h.record(H, { who:'npc_lamplighter', fact:'ship_in', via:'TOLD_BY', from:'npc_baker', source:'square' });
  // an UNRELATED fact that must survive the probe
  h.record(H, { who:'npc_gardener', fact:'seeds_arrived', via:'WITNESSED', source:'garden' });
  assert.equal(H.entries.length, 4);
  const probe = h.withoutCause(H, 1);
  // the whole told-chain collapses...
  assert.deepEqual(probe.dependents.sort(), ['npc_baker','npc_keeper','npc_lamplighter']);
  // ...and the unrelated fact survives, which is what makes the probe meaningful
  assert.equal(probe.remaining, 1);
  assert.equal(probe.surviving[0].fact, 'seeds_arrived');
  // ordering comes from recorded sequence, never from convenience
  assert.equal(h.order(H, 1, 2), 'BEFORE');
  assert.equal(h.order(H, 3, 2), 'AFTER');
  assert.equal(h.order(H, 1, 99), 'UNKNOWN', 'an unknown entry gives UNKNOWN, not a guess');
});
