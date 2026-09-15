// LL-X LAB-001 — experiments xp_genome and xp_algebra, judged by their own cards.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const registry = require('../xlab/registry');
const genome = require('../xlab/genome');
const algebra = require('../xlab/algebra');
const { OBJECTS } = require('../src/core/objects');

test('EXPERIMENT PROTOCOL: every card carries a baseline, a differentiator and a negative control before any code counts', () => {
  for (const id of Object.keys(registry.CARDS)){
    const c = registry.complete(id);
    assert.deepEqual(c.missing, [], id+' card is incomplete');
    const card = registry.card(id);
    assert.ok(registry.SAFETY_CLASSES.includes(card.safety_class));
    assert.ok(card.non_claims.length >= 2, id+' must say what it is NOT');
    if (card.state === 'HELD'){
      // a held card is judged on different terms: it must say WHY it is held and
      // must claim no attacks, so "not built" can never read as "works"
      assert.equal(c.held, true);
      assert.ok(card.hold_reason.length > 30, id+' must state why it is held');
      assert.deepEqual(card.mutation_targets, [], id+' claims no attacks because nothing was built');
    } else {
      assert.ok(card.negative_control.length > 20, id+' must name a control that separates the mechanism from coincidence');
      assert.ok(card.mutation_targets.length >= 2, id+' must name what will be attacked');
    }
  }
  // and a built card can never masquerade as complete with an empty control
  const built = Object.values(registry.CARDS).filter(c=>c.state !== 'HELD');
  assert.ok(built.length >= 4, 'most experiments are built, not held');
  assert.throws(() => registry.card('xp_imaginary'), /UNKNOWN_EXPERIMENT/);
});

test('xp_genome DIFFERENTIATOR: an object that exists nowhere in the codebase gains correct affordances from traits alone', () => {
  const novel = { object_id:'obj_never_seen_before', traits:['hollow','resonant','wet'] };
  // it really is unknown to the world
  assert.equal(OBJECTS[novel.object_id], undefined);
  const d = genome.describe(novel);
  assert.deepEqual(d.offered.sort(), ['HEAR_ECHO','LOOK_INSIDE','POUR_OUT','STRIKE'].sort());
  assert.match(d.note, /came from what it IS/);
  // and each affordance can say WHY, from the trait that produced it
  for (const a of genome.affordances(novel.traits)){
    assert.ok(a.why.length > 5);
    assert.ok(a.from.every(t=>novel.traits.includes(t)));
  }
});

test('xp_genome NEGATIVE CONTROL: no traits yields no affordances — they come from the traits, not from existing', () => {
  assert.deepEqual(genome.describe({ object_id:'obj_blank', traits:[] }).offered, []);
  assert.deepEqual(genome.affordances([]), []);
  assert.deepEqual(genome.affordances(['not_a_real_trait']), [], 'an invented trait grants nothing');
  // a single trait yields only what that trait implies, never more
  assert.deepEqual(genome.affordances(['resonant']).map(a=>a.affordance), ['STRIKE']);
  assert.deepEqual(genome.affordances(['hollow']).map(a=>a.affordance), ['LOOK_INSIDE']);
  // and adding a trait can only ADD affordances, never remove one (monotonic)
  const one = genome.affordances(['hollow']).map(a=>a.affordance);
  const two = genome.affordances(['hollow','resonant']).map(a=>a.affordance);
  for (const a of one) assert.ok(two.includes(a), 'traits compose monotonically');
  assert.ok(two.length > one.length);
});

test('xp_genome AUTHORITY: the genome cannot express an authority verb, so it cannot derive one', () => {
  const authority = new Set(genome.AUTHORITY_VERBS);
  for (const r of genome.RULES) assert.ok(!authority.has(r.gives), r.gives+' must not be derivable');
  // every trait combination up to three, exhaustively, yields no authority verb
  const T = genome.TRAITS;
  let checked = 0;
  for (let i=0;i<T.length;i++) for (let j=i;j<T.length;j++) for (let k=j;k<T.length;k++){
    for (const a of genome.affordances([T[i],T[j],T[k]])){ checked++; assert.ok(!authority.has(a.affordance)); }
  }
  assert.ok(checked > 100, 'the search was real: '+checked+' derivations checked');
  // and nothing the genome returns ever grants
  for (const a of genome.affordances(['hollow','resonant','wet','luminous'])) assert.equal(a.grants, null);
});

test('xp_genome does not override the world: a declared capability always wins, and disagreements are reported', () => {
  const real = { object_id:'obj_cafe_drum', traits:genome.traitsOf('obj_cafe_drum'),
    interaction_capabilities:OBJECTS.obj_cafe_drum.interaction_capabilities };
  const d = genome.describe(real);
  assert.deepEqual(d.offered, OBJECTS.obj_cafe_drum.interaction_capabilities,
    'the hand-written list is what the world offers');
  assert.ok(d.conflicts.length >= 1, 'and where the genome disagrees it says so rather than winning');
  assert.match(d.note, /genome only comments/);
});

test('xp_algebra: emergent play appears, and it is only ever play', () => {
  const drumish = { object_id:'obj_x', traits:['hollow','resonant'] };
  const p = algebra.possibilities(drumish);
  assert.ok(p.emergent.includes('RHYTHM_PLAY'), 'strike + echo suggests something to try');
  assert.equal(p.grants, null);
  assert.equal(p.authority, null);
  assert.match(p.note, /play. Nothing here is permission/);
  for (const e of algebra.compose(['FLOAT_IT','POUR_OUT'])){
    assert.equal(e.grants, null); assert.equal(e.stars, null); assert.equal(e.authority, null);
  }
  // an unknown pairing yields NOTHING rather than a guess
  assert.deepEqual(algebra.compose(['LOOK_INSIDE']), []);
  assert.deepEqual(algebra.compose(['NOT_A_THING','ALSO_NOT']), []);
});

test('xp_algebra NEGATIVE CONTROL by EXHAUSTIVE SEARCH: no composition of any depth can produce privilege', () => {
  const t0 = Date.now();
  const s = algebra.exhaustiveAuthoritySearch();
  const ms = Date.now() - t0;
  assert.equal(s.authority_verbs_reachable, 0, 'leaks: '+JSON.stringify(s.leaks));
  assert.deepEqual(s.alphabet_contains_authority, [], 'no authority verb is even in the alphabet');
  assert.ok(s.compositions_checked > 200, 'the search was real: '+s.compositions_checked+' compositions');
  assert.equal(s.depth, algebra.MAX_DEPTH);
  // performance budget from the card
  assert.ok(ms < 5000, 'exhaustive depth-3 search should not take seconds: '+ms+'ms');
  // and the bound itself is real, not decorative
  assert.ok(algebra.MAX_DEPTH >= 2 && algebra.MAX_DEPTH <= 5);

  // COUNTERFACTUAL: with no leak present, "the search detects leaks" and "the
  // search never looks" are identical. Inject an authority-producing composition
  // on purpose and demand the search catch it.
  const saved = [...algebra.COMPOSITIONS];
  algebra.COMPOSITIONS.push({ of:['STRIKE','TUG'], gives:'GRANT', line:'(fixture)' });
  try {
    const leaked = algebra.exhaustiveAuthoritySearch();
    assert.ok(leaked.authority_verbs_reachable > 0,
      'a planted authority verb must be FOUND, or the search proves nothing');
    assert.ok(leaked.leaks.some(l=>l.produced === 'GRANT'));
  } finally { algebra.COMPOSITIONS.length = 0; algebra.COMPOSITIONS.push(...saved); }
  assert.equal(algebra.exhaustiveAuthoritySearch().authority_verbs_reachable, 0, 'and the real algebra is clean');
});
