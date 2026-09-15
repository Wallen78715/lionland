// WAVE 1/4 batteries — the canonical spine: independent verb population,
// uniform refusals that never leak internals, enum-only expression that dies
// with the session, and inspect-is-free-everywhere.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const { FsDriver } = require('../src/core/driver-fs');
const { MemoryDriver } = require('../src/core/driver-memory');
const identity = require('../src/core/identity');
const parentA = require('../src/core/parentAuthority');
const session = require('../src/core/session');
const world = require('../src/core/worldgraph');
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const spine = require('../src/core/interaction');
const expression = require('../src/core/expression');
const { OBJECTS } = require('../src/core/objects');

// WAVE 30 seed — INDEPENDENT EXPECTED POPULATION, hand-written, NOT derived
// from the implementation. If the engine drops a verb, this list catches it.
const EXPECTED_VERBS = ['WALK','RUN','STOP','SIT','STAND','EMOTE','INSPECT','USE','APPROACH','FOLLOW','BOARD','DISEMBARK'];
const EXPECTED_EMOTES = ['WAVE','NOD','CHEER','LAUGH','THINK','DANCE','POINT','CELEBRATE'];

function enter(store){
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', { now: 500000 });
  return { par, ...c, ...e };
}

test('WAVE 30: implementation covers the independent verb + emote populations exactly', () => {
  assert.deepEqual(Object.keys(spine.VERBS).sort(), [...EXPECTED_VERBS].sort());
  assert.deepEqual([...expression.EMOTES].sort(), [...EXPECTED_EMOTES].sort());
});

test('the spine dispatches real engines and returns uniform refusals with child lines, never internals', () => {
  const store = new Store(new MemoryDriver());
  const w = enter(store);
  // locomotion through the spine
  const mv = spine.act(store, w.session_id, { verb:'RUN', target:'spot_fountain' });
  assert.equal(mv.ok, true); assert.equal(mv.pos, 'spot_fountain'); // walkTo returns {pos, verb:mode}
  assert.equal(spine.act(store, w.session_id, { verb:'STOP' }).spot, 'spot_fountain');
  // unknown verb: refusal envelope, gentle line, machine code
  const r1 = spine.act(store, w.session_id, { verb:'FLY' });
  assert.equal(r1.refused, true); assert.equal(r1.reason_code, 'UNKNOWN_VERB');
  assert.ok(!JSON.stringify(r1).match(/policy|assert|stack|src\//i), 'no internals leak');
  // object USE through the spine: proximity enforced by the object engine
  spine.act(store, w.session_id, { verb:'WALK', target:'spot_telescope' });
  const r2 = spine.act(store, w.session_id, { verb:'USE', target:'obj_square_telescope', object_verb:'LOOK' });
  assert.equal(r2.refused ?? false, false);
  // far-away refusal is gentle
  spine.act(store, w.session_id, { verb:'WALK', target:'spot_captain' });
  const r3 = spine.act(store, w.session_id, { verb:'USE', target:'obj_square_fountain', object_verb:'TOUCH' });
  assert.equal(r3.reason_code, 'TOO_FAR_AWAY');
  assert.match(r3.child_line, /closer/);
  store.close();
});

test('INSPECT is free everywhere: every registered object in the current zone is inspectable, changes nothing, pays nothing', () => {
  const store = new Store(new MemoryDriver());
  const w = enter(store);
  const before = JSON.stringify([store.state.objects, store.state.progress]);
  const squareObjects = Object.values(OBJECTS).filter(o=>o.zone_id==='zon_captain_square');
  assert.ok(squareObjects.length >= 2); // telescope + fountain
  for (const o of squareObjects){
    const r = spine.act(store, w.session_id, { verb:'INSPECT', target:o.object_id });
    assert.equal(r.ok, true, o.object_id);
    assert.ok(r.description.length > 10);
  }
  // cross-zone inspect refused (no wallhack peeking), state untouched throughout
  assert.equal(spine.act(store, w.session_id, { verb:'INSPECT', target:'obj_cafe_drum' }).reason_code, 'OBJECT_NOT_IN_THIS_ZONE');
  assert.equal(JSON.stringify([store.state.objects, store.state.progress]), before);
  store.close();
});

test('expression: enum-only (no text smuggling), pose transitions, transient death with the session — through restart', () => {
  const dir = fs.mkdtempSync('/tmp/ll-expr-');
  let store = new Store(new FsDriver(dir));
  const w = enter(store);
  // emotes work and record canonically
  assert.equal(spine.act(store, w.session_id, { verb:'EMOTE', emote:'WAVE' }).emote, 'WAVE');
  assert.equal(expression.state(store, w.session_id).last_emote, 'WAVE');
  // arbitrary text cannot ride the emote channel
  for (const evil of ['CALL ME AT 555-0100', '<script>x</script>', 'MEET_ME_AT_SCHOOL', '']) {
    assert.equal(spine.act(store, w.session_id, { verb:'EMOTE', emote:evil }).reason_code, 'UNKNOWN_EMOTE');
  }
  // sit/stand with idempotence
  assert.equal(spine.act(store, w.session_id, { verb:'SIT' }).pose, 'SITTING');
  assert.equal(spine.act(store, w.session_id, { verb:'SIT' }).already, true);
  assert.equal(spine.act(store, w.session_id, { verb:'STAND' }).pose, 'STANDING');
  // dead session: expression refused AND transient record cleared by the reducer
  spine.act(store, w.session_id, { verb:'SIT' });
  session.parentTerminate(store, w.par, w.session_id);
  assert.equal(spine.act(store, w.session_id, { verb:'EMOTE', emote:'WAVE' }).reason_code, 'SESSION_NOT_ACTIVE');
  assert.equal(store.state.expressions[w.session_id], undefined, 'expression died with the session');
  // and stays dead through a full log replay
  store.close();
  store = new Store(new FsDriver(dir));
  assert.equal(store.state.expressions[w.session_id], undefined, 'replay does not resurrect expression');
  store.close();
});
