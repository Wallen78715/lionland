// LL-X LAB-002 §2 — BODY INTELLIGENCE. Animation expresses truth; it does not create it.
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
const discovery = require('../src/core/discovery');
const adventure = require('../src/core/adventure');
const motion = require('../xlab/motion');
const characters = require('../src/core/characters');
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
function openTheLab(store, w){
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
}

test('the scope correction is recorded, not quietly reversed', () => {
  const card = registry.card('xp_animation');
  assert.equal(card.state, 'ATTACKED');
  assert.ok(card.scope_correction.length > 100, 'the earlier hold and why it was wrong must be written down');
  assert.match(card.scope_correction, /right about SPECTACLE and wrong about the ABSTRACTION/);
  assert.ok(card.non_claims.includes('no animation quality is claimed'));
  assert.ok(card.non_claims.includes('a motion plan is not a movement'));
  assert.equal(registry.complete('xp_animation').complete, true);
  assert.deepEqual([...motion.STAGES], ['MANIFEST','BODY','TARGET','SPATIAL','AUTHORITY','PLAN']);
  // every intent draws on a declared manifest dimension
  for (const i of motion.INTENTS) assert.ok(motion.NEEDS[i], i+' must name what it needs');
});

test('THE COUNTERFACTUAL: the same POINT at the same door, in two worlds differing only in whether it is open', () => {
  // World A — the lab door is shut.
  const A = new Store(new MemoryDriver());
  const a = child(A);
  const shut = motion.plan(A, a.session_id, { character_id:'chr_captain', intent:'POINT', requires_fact:'f_lab_open' });
  assert.equal(shut.planned, false);
  assert.equal(shut.stage, 'AUTHORITY');
  assert.equal(shut.would_have_lied, true);
  assert.match(shut.reason, /WOULD_MANUFACTURE_TRUTH/);
  assert.equal(shut.plan, null);

  // World B — identical, except the child opened the door.
  const B = new Store(new MemoryDriver());
  const b = child(B);
  openTheLab(B, b);
  const open = motion.plan(B, b.session_id, { character_id:'chr_captain', intent:'POINT', requires_fact:'f_lab_open' });
  assert.equal(open.planned, true, 'now the gesture is honest: '+open.reason);
  assert.equal(open.cites, 'f_lab_open', 'and it cites the fact that makes it honest');
  assert.equal(open.changed_world, false, 'while changing nothing');
  A.close(); B.close();
});

test('NEGATIVE CONTROL: an undeclared body can do nothing, and no plan exists without a citation', () => {
  const store = new Store(new MemoryDriver());
  const w = child(store);
  // Boreas has almost nothing declared, so every intent is UNSUPPORTED
  for (const intent of motion.INTENTS){
    const r = motion.plan(store, w.session_id, { character_id:'chr_boreas', intent, target:'obj_cafe_drum', requires_fact:'f_lab_open' });
    assert.equal(r.planned, false, 'Boreas must not be able to '+intent);
    assert.equal(r.stage, 'MANIFEST');
    assert.equal(r.unsupported, true);
  }
  assert.equal(characters.manifest('chr_boreas').animation_sets, characters.UNKNOWN);
  // an assertive gesture with no citation is refused outright
  const uncited = motion.plan(store, w.session_id, { character_id:'chr_captain', intent:'LOOK' });
  assert.equal(uncited.planned, false);
  assert.match(uncited.reason, /NO_CITATION/);
  // unknown character, unknown intent, unknown fact
  assert.equal(motion.plan(store, w.session_id, { character_id:'chr_nobody', intent:'LOOK', requires_fact:'f_lab_open' }).reason, 'UNKNOWN_CHARACTER');
  assert.equal(motion.plan(store, w.session_id, { character_id:'chr_captain', intent:'BACKFLIP' }).reason, 'UNKNOWN_INTENT');
  assert.equal(motion.plan(store, w.session_id, { character_id:'chr_captain', intent:'LOOK', requires_fact:'f_invented' }).reason, 'UNKNOWN_FACT');
  store.close();
});

test('REACHING USES THE OBJECT GENOME: a target must exist and afford something', () => {
  const store = new Store(new MemoryDriver());
  const w = child(store);
  // a real object with traits affords a reach
  const drum = motion.plan(store, w.session_id, { character_id:'chr_captain', intent:'REACH', target:'obj_cafe_drum' });
  assert.equal(drum.planned, true);
  assert.equal(drum.plan.uses, 'interaction_capabilities');
  // a target that does not exist cannot be reached for
  const ghost = motion.plan(store, w.session_id, { character_id:'chr_captain', intent:'REACH', target:'obj_imaginary' });
  assert.equal(ghost.planned, false);
  assert.equal(ghost.stage, 'TARGET');
  assert.match(ghost.reason, /has no traits to reach for/);
  // no target at all
  assert.equal(motion.plan(store, w.session_id, { character_id:'chr_captain', intent:'PICK_UP' }).reason, 'NO_TARGET');
  // spatial requirement is real: something unreachable is refused at SPATIAL
  const far = motion.plan(store, w.session_id, { character_id:'chr_captain', intent:'REACH',
    target:'obj_cafe_drum', spatial:{ reachable:false } });
  assert.equal(far.planned, false);
  assert.equal(far.stage, 'SPATIAL');
  assert.match(far.reason, /OUT_OF_REACH/);
  store.close();
});

test('THE FOUR LAYERS STAY SEPARATE, and a plan is never a movement', () => {
  const store = new Store(new MemoryDriver());
  const w = child(store);
  const before = JSON.stringify(store.state);
  const p = motion.plan(store, w.session_id, { character_id:'chr_captain', intent:'APPROACH', target:'spot_fountain' });
  assert.equal(p.planned, true);
  assert.equal(p.plan.layers.action_intent, 'APPROACH');
  assert.equal(p.plan.layers.world_action, 'OWNED_ELSEWHERE', 'the world action belongs to another engine');
  assert.ok(p.plan.layers.character_motion.length > 5);
  assert.equal(p.plan.layers.visual_presentation, 'NO_RENDERER_IN_THIS_BUILD');
  assert.equal(p.animation_quality_claimed, false);
  // planning a hundred motions changes nothing at all
  for (let i=0;i<100;i++) motion.plan(store, w.session_id, { character_id:'chr_captain', intent:'APPROACH', target:'spot_fountain' });
  assert.equal(JSON.stringify(store.state), before, 'a motion plan is a description, not a movement');
  store.close();
});
