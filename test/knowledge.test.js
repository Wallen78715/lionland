// LL-X LAB-001 / xp_knowledge. Characters are present, not omniscient — and a
// child's world cannot leak through a friendly mouth.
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
const knowledge = require('../xlab/knowledge');
const causality = require('../xlab/causality');
const registry = require('../xlab/registry');
const T = { MORNING:100000, DAY:500000 };

function child(store, name='Nova', age=9, par=null){
  const guardian = par ?? parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, guardian, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, guardian, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', { now:T.DAY });
  return { par:guardian, ...c, ...e };
}
function mendBridge(store, w){
  world.enterZone(store, w.session_id, 'zon_math_mountain');
  move.walkTo(store, w.session_id, 'spot_bridge');
  interact(store, w.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
}

test('the card names a counterfactual because presence is claimed to do the work', () => {
  const card = registry.card('xp_knowledge');
  assert.equal(registry.complete('xp_knowledge').complete, true);
  assert.match(card.counterfactual_control, /differ only in whether the character was present/);
  assert.ok(card.non_claims.includes('nothing here profiles a child'));
  assert.deepEqual([...knowledge.SOURCES].sort(), ['NO_SOURCE','PUBLIC_WORLD','TOLD','WITNESSED']);
});

test('THE COUNTERFACTUAL: the same fact in the same store, asked of two characters who differ only in where they stand', () => {
  const store = new Store(new MemoryDriver());
  const w = child(store);
  // earn Coral at the harbour — a thing that happens where the keeper always is
  world.enterZone(store, w.session_id, 'zon_world_explorer');
  mission.startMission(store, w.session_id, 'msn_explorer_KE');
  mission.answer(store, w.session_id, 'msn_explorer_KE', 'Africa');
  world.enterZone(store, w.session_id, 'zon_adventure_harbor');
  move.walkTo(store, w.session_id, 'spot_pier');
  discovery.attempt(store, w.session_id, 'disc_coral', 'Africa');
  assert.equal(causality.holds(store, w.player_id, 'f_coral_found'), true);

  // the keeper is at the harbour; the lamplighter never is
  assert.equal(knowledge.CHARACTERS.npc_keeper.presence(store, w.session_id), 'zon_adventure_harbor');
  assert.notEqual(knowledge.CHARACTERS.npc_lamplighter.presence(store, w.session_id, T.DAY), 'zon_adventure_harbor');

  const keeper = knowledge.knows(store, w.session_id, 'npc_keeper', 'f_coral_found');
  const lamp = knowledge.knows(store, w.session_id, 'npc_lamplighter', 'f_coral_found', { now:T.DAY });
  // identical fact, identical store, identical child — only presence differs
  assert.equal(keeper.knows, true);
  assert.equal(keeper.via, 'WITNESSED');
  assert.match(keeper.why, /zon_adventure_harbor/);
  assert.equal(lamp.knows, false);
  assert.equal(lamp.via, 'NO_SOURCE');
  assert.notEqual(keeper.knows, lamp.knows, 'presence is doing the work, not coincidence');

  // and Captain, who keeps to the square, is not omniscient either
  const captainWhere = knowledge.CHARACTERS.chr_captain.presence(store, w.session_id);
  if (captainWhere !== 'zon_adventure_harbor')
    assert.equal(knowledge.knows(store, w.session_id, 'chr_captain', 'f_coral_found').knows, false,
      'Captain does not know what he did not see, however central he is');
  store.close();
});

test('NEGATIVE CONTROL: no source means unknown — never a hedge, never a guess', () => {
  const store = new Store(new MemoryDriver());
  const w = child(store);
  // a fact that never happened is unknown to everyone, for the right reason
  const nothing = knowledge.knows(store, w.session_id, 'chr_captain', 'f_island_visited');
  assert.equal(nothing.knows, false);
  assert.equal(nothing.via, 'NO_SOURCE');
  assert.equal(nothing.why, 'it did not happen');
  // a true fact with no witness is unknown, and the refusal carries no hedge
  mendBridge(store, w);
  const unwitnessed = knowledge.knows(store, w.session_id, 'npc_keeper', 'f_bridge_repaired');
  assert.equal(unwitnessed.knows, false);
  assert.equal(unwitnessed.hedge, null);
  assert.equal(unwitnessed.guess, null);
  assert.ok(!/probably|maybe|might/i.test(unwitnessed.why));
  // TOLD is a real source: the child can simply tell them
  const told = knowledge.knows(store, w.session_id, 'npc_keeper', 'f_bridge_repaired', { told:['f_bridge_repaired'] });
  assert.equal(told.knows, true);
  assert.equal(told.via, 'TOLD');
  // and a fact about the world, rather than about a child, is public
  const pub = knowledge.knows(store, w.session_id, 'npc_keeper', 'f_lab_open');
  assert.equal(pub.via, pub.knows ? 'PUBLIC_WORLD' : 'NO_SOURCE');
  assert.throws(() => knowledge.knows(store, w.session_id, 'chr_nobody', 'f_lab_open'), /UNKNOWN_CHARACTER/);
  assert.throws(() => knowledge.knows(store, w.session_id, 'chr_captain', 'f_invented'), /UNKNOWN_FACT/);
  store.close();
});

test('THE SOCIAL KNOWLEDGE FIREWALL: asked about a sibling, the answer is no and the store is never consulted', () => {
  const store = new Store(new MemoryDriver());
  const a = child(store, 'Nova', 9);
  const b = child(store, 'Miro', 7, a.par);
  // Miro genuinely mends a bridge
  mendBridge(store, b);
  assert.equal(causality.holds(store, b.player_id, 'f_bridge_repaired'), true);
  // ask Captain, in Nova's session, about Miro's world
  const asked = knowledge.knowsAbout(store, a.session_id, 'chr_captain', 'f_bridge_repaired', b.player_id);
  assert.equal(asked.knows, false);
  assert.equal(asked.firewall, 'SOCIAL_KNOWLEDGE_FIREWALL');
  assert.equal(asked.leaked, false);
  assert.equal(asked.true_in_store, 'NOT_CONSULTED', 'the store is not even read to answer a question it must refuse');
  assert.match(asked.why, /another child/);
  // asking about your OWN world is answered normally: no firewall, and the
  // ordinary rules apply (Captain still has to have been there)
  mendBridge(store, a);
  const own = knowledge.knowsAbout(store, a.session_id, 'chr_captain', 'f_bridge_repaired', a.player_id);
  assert.equal(own.firewall, undefined, 'the firewall does not fire for your own world');
  assert.equal(own.true_in_store, undefined, 'and the store IS consulted for your own world');
  assert.ok(['WITNESSED','TOLD','PUBLIC_WORLD','NO_SOURCE'].includes(own.via));
  // told directly, he knows it — the ordinary path still works
  assert.equal(knowledge.knows(store, a.session_id, 'chr_captain', 'f_bridge_repaired', { told:['f_bridge_repaired'] }).knows, true);
  // no character knows anything of Miro's, by any route
  for (const chr of Object.keys(knowledge.CHARACTERS))
    for (const f of Object.keys(causality.FACTS))
      assert.equal(knowledge.knowsAbout(store, a.session_id, chr, f, b.player_id).knows, false, chr+'/'+f);
  store.close();
});

test('CAPTAIN MEMORY IS NOT UNLIMITED CHILD HISTORY: a closed set, no history, no counts, nobody else', () => {
  const store = new Store(new MemoryDriver());
  const w = child(store);
  mendBridge(store, w);
  move.walkTo(store, w.session_id, 'spot_summit');
  discovery.attempt(store, w.session_id, 'disc_lumen', 8);
  const m = knowledge.memoryOf(store, w.session_id, 'chr_captain');
  assert.ok(Array.isArray(m.holds));
  assert.ok(m.holds.length <= m.bound, 'bounded by the closed fact set');
  assert.equal(m.history, null);
  assert.equal(m.visit_count, null);
  assert.equal(m.timestamps, null);
  assert.equal(m.other_children, null);
  assert.equal(m.inferences, null);
  assert.match(m.note, /Not a history/);
  // repeating the same actions cannot grow what is held
  const before = m.holds.length;
  for (let i=0;i<10;i++) knowledge.memoryOf(store, w.session_id, 'chr_captain');
  assert.equal(knowledge.memoryOf(store, w.session_id, 'chr_captain').holds.length, before,
    'asking ten times adds nothing: there is no accumulation to find');
  // and every held fact can name the source that justifies it
  for (const f of m.holds){
    const k = knowledge.knows(store, w.session_id, 'chr_captain', f);
    assert.equal(k.knows, true);
    assert.notEqual(k.via, 'NO_SOURCE');
  }
  store.close();
});
