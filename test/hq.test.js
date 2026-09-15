// F-018 — MISSION HQ. The whole test is whether HQ owns any truth. It must not.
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
const move = require('../src/core/movement');
const { interact } = require('../src/core/interact');
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const mission = require('../src/core/mission');
const discovery = require('../src/core/discovery');
const garden = require('../src/core/garden');
const hq = require('../src/core/hq');
const DAY = { now: 500000 };

const EXPECTED_STRANDS = ['ADVENTURE','EXPEDITION','DISCOVERY','LEARNING','MAKING','PERFORMANCE',
                          'INVESTIGATION','GROWING','MOVEMENT','STORY','WORLD_EVENT'];

function officer(store, par, name='Nova', age=9){
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  return { ...c, ...e };
}

test('populations: strands match the independent list and every board entry names the engine that owns it', () => {
  assert.deepEqual([...hq.STRANDS].sort(), [...EXPECTED_STRANDS].sort());
  assert.ok(hq.BOARD.length >= 10, 'the board covers the kingdom, not one room');
  for (const m of hq.BOARD){
    assert.ok(hq.STRANDS.includes(m.strand), m.id+' has a known strand');
    assert.ok(typeof m.resolve === 'function', m.id+' resolves live');
    assert.ok(m.owner && m.owner.length > 2, m.id+' names its owning engine');
  }
  // every strand the registry declares is actually used by something
  const used = new Set(hq.BOARD.map(m=>m.strand));
  for (const s of EXPECTED_STRANDS) assert.ok(used.has(s), 'strand '+s+' is not just a label');
});

test('THE BINDING LAW: HQ owns no truth — no store, no cache, no grants, and it changes only when an ENGINE changes', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = officer(store, par);
  // the architecture itself: there is no hq store to go stale
  assert.equal('hq' in store.state, false, 'HQ has no store of its own');
  const src = fs.readFileSync('src/core/hq.js','utf8');
  assert.ok(!/store\.emit\(/.test(src), 'HQ writes no events at all');
  assert.ok(!/PROGRESS_GRANTED/.test(src), 'HQ grants nothing');
  // reading the board changes nothing anywhere
  const before = JSON.stringify(store.state);
  hq.board(store, w.session_id); hq.byStrand(store, w.session_id); hq.suggest(store, w.session_id);
  assert.equal(JSON.stringify(store.state), before, 'reading the board is read-only');
  for (const m of hq.board(store, w.session_id)){
    assert.equal(m.view_class, 'DERIVED_VIEW');
    assert.equal(m.cached, false);
    assert.equal(m.granted_here, null);
  }
  // now change the WORLD through its real engine and watch HQ follow
  const find = () => hq.board(store, w.session_id).find(m=>m.id==='msn_lions').status;
  assert.equal(find(), 'AVAILABLE');
  world.enterZone(store, w.session_id, 'zon_math_mountain');
  move.walkTo(store, w.session_id, 'spot_bridge');
  interact(store, w.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  move.walkTo(store, w.session_id, 'spot_summit');
  discovery.attempt(store, w.session_id, 'disc_lumen', 8);
  assert.equal(find(), 'STARTED', 'HQ followed the collection engine without being told');
  // and HQ can prove its own consistency against the engines
  const v = hq.verifyAgainstEngines(store, w.session_id);
  assert.equal(v.consistent, true);
  assert.equal(v.stores_own_state, false);
  store.close();
});

test('AN ENGINE THAT WILL NOT ANSWER IS UNKNOWN, never assumed done', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = officer(store, par);
  const target = hq.BOARD.find(m=>m.id==='msn_tower');
  const saved = target.resolve;
  target.resolve = () => { throw new Error('engine unavailable'); };
  try {
    const line = hq.board(store, w.session_id).find(m=>m.id==='msn_tower');
    assert.equal(line.status, 'UNKNOWN', 'doubt withholds here too');
    assert.notEqual(line.status, 'COMPLETED');
  } finally { target.resolve = saved; }
  // the trilogy is honestly reported as awaiting its source, not as available
  assert.equal(hq.board(store, w.session_id).find(m=>m.id==='msn_trilogy').status, 'AWAITING_FOUNDER_SOURCE');
  store.close();
});

test('CAPTAIN SUGGESTS, HE DOES NOT ASSIGN: no deadlines, no streaks, nothing required', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = officer(store, par);
  const s = hq.suggest(store, w.session_id);
  assert.equal(s.required, false);
  assert.equal(s.deadline, null);
  assert.equal(s.streak, null);
  assert.match(s.captain, /Or ignore me entirely/);
  // the board is never a queue to clear: nothing is ordered, nothing expires
  const board = hq.board(store, w.session_id);
  for (const m of board){ assert.ok(!('due' in m) && !('expires' in m) && !('priority' in m)); }
  store.close();
});

test('HQ IS PER CHILD: one sibling\u2019s board never shows another\u2019s progress', () => {
  const dir = fs.mkdtempSync('/tmp/ll-hq-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const a = officer(store, par, 'Nova', 9);
  const b = officer(store, par, 'Miro', 6);
  // A grows something real
  world.enterZone(store, a.session_id, 'zon_health_garden');
  move.walkTo(store, a.session_id, 'spot_plots');
  garden.plant(store, a.session_id, 'plot_1', 'seed_sunfruit');
  const aGarden = () => hq.board(store, a.session_id).find(m=>m.id==='msn_garden').status;
  const bGarden = () => hq.board(store, b.session_id).find(m=>m.id==='msn_garden').status;
  assert.equal(aGarden(), 'STARTED');
  assert.equal(bGarden(), 'AVAILABLE', "a sibling's board shows a sibling's world");
  // and a dead session has no board at all
  session.parentTerminate(store, par, a.session_id);
  assert.throws(() => hq.board(store, a.session_id), /SESSION_NOT_ACTIVE/);
  // HQ still holds nothing after a restart, because it never held anything
  store.close(); store = new Store(new FsDriver(dir));
  assert.equal('hq' in store.state, false);
  store.close();
});
