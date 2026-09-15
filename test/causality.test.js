// LL-X LAB-001 / xp_causality. A claim of causality that is not checked against
// a world where the cause never happened is a story, not a model.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { Store } = require('../src/core/store');
const { MemoryDriver } = require('../src/core/driver-memory');
const identity = require('../src/core/identity');
const parentA = require('../src/core/parentAuthority');
const world = require('../src/core/worldgraph');
const move = require('../src/core/movement');
const { interact } = require('../src/core/interact');
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const mission = require('../src/core/mission');
const discovery = require('../src/core/discovery');
const adventure = require('../src/core/adventure');
const causality = require('../xlab/causality');
const registry = require('../xlab/registry');
const DAY = { now: 500000 };

function child(store){
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:9 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  return { par, ...c, ...e };
}
// A world where the bridge WAS mended, and the whole chain followed.
function worldWithCause(){
  const store = new Store(new MemoryDriver());
  const w = child(store);
  world.enterZone(store, w.session_id, 'zon_math_mountain');
  move.walkTo(store, w.session_id, 'spot_bridge');
  interact(store, w.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  move.walkTo(store, w.session_id, 'spot_summit');
  discovery.attempt(store, w.session_id, 'disc_lumen', 8);
  world.enterZone(store, w.session_id, 'zon_captain_square', DAY);
  adventure.discover(store, w.session_id); adventure.start(store, w.session_id);
  move.walkTo(store, w.session_id, 'spot_fountain');
  adventure.stageAction(store, w.session_id, 'COMFORT_LUMEN');
  world.enterZone(store, w.session_id, 'zon_math_mountain');
  move.walkTo(store, w.session_id, 'spot_bridge');
  adventure.stageAction(store, w.session_id, 'HEAR_PATTERN');
  return { store, w };
}
// The SAME world, lived the same way, except the bridge was never mended.
function worldWithoutCause(){
  const store = new Store(new MemoryDriver());
  const w = child(store);
  world.enterZone(store, w.session_id, 'zon_math_mountain');
  move.walkTo(store, w.session_id, 'spot_bridge');
  interact(store, w.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:9 }); // wrong, so it stays broken
  move.walkTo(store, w.session_id, 'spot_summit');
  try { discovery.attempt(store, w.session_id, 'disc_lumen', 8); } catch(e){ /* not eligible: that is the point */ }
  return { store, w };
}

test('the experiment card names a counterfactual control, because causality is claimed', () => {
  const card = registry.card('xp_causality');
  assert.equal(registry.complete('xp_causality').complete, true);
  assert.ok(card.counterfactual_control.length > 40);
  assert.match(card.counterfactual_control, /SECOND world/);
  assert.equal(card.safety_class, 'READS_CANON');
  assert.ok(card.non_claims.includes('it never explains a child'));
});

test('THE WORLD EXPLAINS ITSELF: why() returns a chain ending at something the child did, every link true', () => {
  const { store, w } = worldWithCause();
  const t0 = Date.now();
  const explanation = causality.why(store, w.session_id, 'f_lab_open');
  const ms = Date.now() - t0;
  assert.equal(explanation.holds, true);
  assert.ok(explanation.chain.length >= 2, 'the door is open for a reason with a history: '+JSON.stringify(explanation.chain));
  for (const link of explanation.chain){
    assert.equal(link.true_now, true, 'every link must be independently true: '+link.cause);
    assert.ok(link.owner, 'and must name the engine that owns it');
  }
  assert.equal(explanation.root, 'f_bridge_repaired', 'the chain ends at what the child actually did');
  assert.match(explanation.because, /which happened because/);
  assert.equal(explanation.invented, false);
  assert.equal(explanation.explains_child, false, 'it explains the world, never the child');
  assert.ok(ms < 2000, 'causal resolution should not take seconds: '+ms+'ms');
  store.close();
});

test('NEGATIVE CONTROL: a fact with no declared cause says so, and an untrue fact is never explained', () => {
  const { store, w } = worldWithCause();
  // the bridge is a root cause: nothing in the world caused it but the child
  const root = causality.why(store, w.session_id, 'f_bridge_repaired');
  assert.equal(root.holds, true);
  assert.deepEqual(root.chain, []);
  assert.equal(root.because, 'NO_KNOWN_CAUSE');
  assert.match(root.note, /will not invent one/);
  // a fact that is not true gets no story at all
  const untrue = causality.why(store, w.session_id, 'f_island_visited');
  assert.equal(untrue.holds, false);
  assert.deepEqual(untrue.chain, []);
  assert.match(untrue.because, /not true in your world yet/);
  // an unrelated fact never appears in an unrelated chain
  const chainFacts = causality.why(store, w.session_id, 'f_lab_open').chain.map(c=>c.cause);
  assert.ok(!chainFacts.includes('f_coral_found'), 'Coral has nothing to do with the lab door');
  assert.ok(!chainFacts.includes('f_orrery_woken'));
  assert.throws(() => causality.why(store, w.session_id, 'f_invented'), /UNKNOWN_FACT/);

  // COUNTERFACTUAL: when every declared cause happens to be true, "check the
  // link" and "assume the link" are indistinguishable. Give an effect a cause
  // that is NOT true and demand the chain say so rather than assert it.
  const lab = causality.FACTS.f_lab_open;
  const savedBecause = [...lab.because];
  lab.because = [...savedBecause, 'f_island_visited']; // false in this world
  try {
    const mixed = causality.why(store, w.session_id, 'f_lab_open');
    const planted = mixed.chain.find(c=>c.cause === 'f_island_visited');
    assert.ok(planted, 'the declared cause appears in the chain');
    assert.equal(planted.true_now, false,
      'and it must be reported as NOT true, rather than asserted because it was declared');
    assert.ok(!mixed.chain.some(c=>c.effect === 'f_island_visited'),
      'and the walk must not continue through a cause that did not happen');
  } finally { lab.because = savedBecause; }
  assert.equal(causality.why(store, w.session_id, 'f_lab_open').chain.every(c=>c.true_now), true, 'real world clean again');
  store.close();
});

test('THE COUNTERFACTUAL CONTROL: predictions are checked against a world where the cause never happened', () => {
  const A = worldWithCause();
  const B = worldWithoutCause();
  // what does the model predict would not be true without the mended bridge?
  const predicted = causality.counterfactual(A.store, A.w.session_id, 'f_bridge_repaired');
  assert.ok(predicted.predicts.length >= 2, 'it predicts several things depend on it');
  // EMPIRICAL CHECK: in world B, where the bridge was never mended, each of those
  // must genuinely be absent. A prediction that fails here is a story.
  for (const p of predicted.predicts){
    assert.equal(causality.holds(A.store, A.w.player_id, p.fact), true, p.fact+' holds where the cause happened');
    assert.equal(causality.holds(B.store, B.w.player_id, p.fact), false,
      p.fact+' must be ABSENT in the world where the bridge was never mended — otherwise the causal claim is false');
  }
  // and the cause itself really did differ between the two worlds
  assert.equal(causality.holds(A.store, A.w.player_id, 'f_bridge_repaired'), true);
  assert.equal(causality.holds(B.store, B.w.player_id, 'f_bridge_repaired'), false);
  // a cause nothing depends on predicts nothing, rather than guessing
  const lonely = causality.counterfactual(A.store, A.w.session_id, 'f_orrery_woken');
  assert.deepEqual(lonely.predicts, []);
  A.store.close(); B.store.close();
});

test('THE LEDGER IS DERIVED, NOT A PROFILE: rebuilt on every ask, about the world, with nowhere for habits to live', () => {
  const { store, w } = worldWithCause();
  const l = causality.ledger(store, w.session_id);
  assert.equal(l.derived, true);
  assert.equal(l.stored, false);
  assert.equal(l.about, 'THE_WORLD');
  assert.equal(l.about_child, false);
  assert.equal(l.behaviour_profile, null);
  assert.equal(l.traits, null);
  assert.equal(l.habits, null);
  assert.ok(l.entries.length >= 3);
  for (const e of l.entries){ assert.ok(e.says && e.owner); }
  // there is no store: asking a hundred times accumulates nothing anywhere
  const before = JSON.stringify(store.state);
  for (let i=0;i<100;i++) causality.ledger(store, w.session_id);
  assert.equal(JSON.stringify(store.state), before, 'a hundred questions leave no trace');
  assert.equal('causality' in store.state, false);
  assert.equal('ledger' in store.state, false);
  // and it never names the child or anything about them
  assert.ok(!JSON.stringify(l).includes(w.player_id));
  assert.ok(!JSON.stringify(l).includes('Nova'));
  store.close();
});
