// F-010 / LL-COUCH-001 — two children, one screen, one controller each.
// Sharing a television must not share authority.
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
const collection = require('../src/core/collection');
const inventory = require('../src/core/inventory');
const spine = require('../src/core/interaction');
const couchlib = require('../platform/couch');
const input = require('../platform/input');
const DAY = { now: 500000 };

const EXPECTED_ROLES = ['PLAYER','SPECTATOR','EMPTY'];

function child(store, par, name, age){
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  return { ...c, ...e };
}
function seatedCouch(store, par, a, b){
  let couch = couchlib.createCouch();
  couch = couchlib.claimSeat(couch, { device_id:'pad_a' }).couch;
  couch = couchlib.claimSeat(couch, { device_id:'pad_b' }).couch;
  couch = couchlib.seatChild(couch, store, { seat_index:0, actor_parent_id:par, subject_id:a.subject_id, session_id:a.session_id, player_id:a.player_id });
  couch = couchlib.seatChild(couch, store, { seat_index:1, actor_parent_id:par, subject_id:b.subject_id, session_id:b.session_id, player_id:b.player_id });
  return couch;
}

test('populations: seat roles match the independent list, and a couch is a sofa not a server', () => {
  assert.deepEqual([...couchlib.SEAT_ROLES].sort(), [...EXPECTED_ROLES].sort());
  assert.equal(couchlib.MAX_SEATS, 2);
  assert.equal(couchlib.createCouch().seats.length, 2);
});

test('SEAT CAPACITY: one device holds one seat, and a sofa holds two', () => {
  let couch = couchlib.createCouch();
  couch = couchlib.claimSeat(couch, { device_id:'pad_a' }).couch;
  // the same controller cannot occupy two chairs — otherwise "whose input is this?" has two answers
  assert.throws(() => couchlib.claimSeat(couch, { device_id:'pad_a' }), /DEVICE_ALREADY_SEATED/);
  couch = couchlib.claimSeat(couch, { device_id:'pad_b' }).couch;
  assert.equal(couch.seats.filter(s=>s.device_id).length, 2);
  // a third controller is refused: this is local family play, not a lobby
  assert.throws(() => couchlib.claimSeat(couch, { device_id:'pad_c' }), /COUCH_FULL/);
  assert.throws(() => couchlib.claimSeat(couch, {}), /UNKNOWN_DEVICE_ID/);
  // freeing a chair lets the next sibling sit down
  couch = couchlib.leaveSeat(couch, 1);
  couch = couchlib.claimSeat(couch, { device_id:'pad_c' }).couch;
  assert.equal(couchlib.seatOfDevice(couch, 'pad_c').index, 1);
  assert.equal(couchlib.seatOfDevice(couch, 'pad_b'), null, 'the old pad no longer holds a seat');
});

test('SEATING AUTHORITY: only the linked guardian seats a child; a controller alone seats nobody', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const other = parentA.createParent(store);
  const a = child(store, par, 'Nova', 9);
  let couch = couchlib.createCouch();
  // a seat with no controller cannot hold a child
  assert.throws(() => couchlib.seatChild(couch, store, { seat_index:0, actor_parent_id:par, subject_id:a.subject_id, session_id:a.session_id, player_id:a.player_id }), /NO_CONTROLLER_IN_SEAT/);
  couch = couchlib.claimSeat(couch, { device_id:'pad_a' }).couch;
  // a DIFFERENT family's guardian cannot seat this child
  assert.throws(() => couchlib.seatChild(couch, store, { seat_index:0, actor_parent_id:other, subject_id:a.subject_id, session_id:a.session_id, player_id:a.player_id }), /UNAUTHORIZED/);
  couch = couchlib.seatChild(couch, store, { seat_index:0, actor_parent_id:par, subject_id:a.subject_id, session_id:a.session_id, player_id:a.player_id });
  assert.equal(couchlib.view(couch)[0].playing, true);
  // one lion cannot be driven from two chairs at once
  couch = couchlib.claimSeat(couch, { device_id:'pad_b' }).couch;
  assert.throws(() => couchlib.seatChild(couch, store, { seat_index:1, actor_parent_id:par, subject_id:a.subject_id, session_id:a.session_id, player_id:a.player_id }), /CHILD_ALREADY_SEATED/);
  store.close();
});

test('THE LAW OF THE COUCH: seat 2 can never act for seat 1, and a spectator cannot act at all', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const a = child(store, par, 'Nova', 9);
  const b = child(store, par, 'Miro', 6);
  let couch = seatedCouch(store, par, a, b);
  // every routed input carries exactly one child's identity
  const r1 = couchlib.routeInput(couch, { device_id:'pad_a', signal:{ kind:'button', id:'a' } }, 1000);
  couch = r1.couch;
  assert.equal(r1.accepted, true);
  assert.equal(r1.session_id, a.session_id);
  assert.notEqual(r1.session_id, b.session_id);
  const r2 = couchlib.routeInput(couch, { device_id:'pad_b', signal:{ kind:'button', id:'a' } }, 1000);
  couch = r2.couch;
  assert.equal(r2.session_id, b.session_id);
  // the routed seat must own the session it claims — a mistyped id from the other chair is refused
  assert.ok(couchlib.assertSeatOwns(couch, 0, a.session_id));
  assert.throws(() => couchlib.assertSeatOwns(couch, 0, b.session_id), /WRONG_SEAT_FOR_SESSION/);
  assert.throws(() => couchlib.assertSeatOwns(couch, 1, a.session_id), /WRONG_SEAT_FOR_SESSION/);
  // a seat that loses its child becomes a spectator and stops acting immediately
  couch = couchlib.leaveSeat(couch, 1);
  couch = couchlib.claimSeat(couch, { device_id:'pad_b2' }).couch;
  const spec = couchlib.routeInput(couch, { device_id:'pad_b2', signal:{ kind:'button', id:'a' } }, 2000);
  assert.equal(spec.accepted, false);
  assert.equal(spec.reason, 'SPECTATOR_CANNOT_ACT');
  assert.match(spec.child_line, /watching/);
  store.close();
});

test('SHARED SCREEN, SEPARATE WORLDS: siblings on one console leak nothing to each other', () => {
  const dir = fs.mkdtempSync('/tmp/ll-couch-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const a = child(store, par, 'Nova', 9);
  const b = child(store, par, 'Miro', 6);
  const couch = seatedCouch(store, par, a, b);
  // seat 1 plays and earns; seat 2 sits in the square
  const rA = couchlib.routeInput(couch, { device_id:'pad_a', signal:{ kind:'button', id:'a' } }, 1000);
  couchlib.assertSeatOwns(couch, rA.seat_index, rA.session_id);
  world.enterZone(store, rA.session_id, 'zon_math_mountain');
  move.walkTo(store, rA.session_id, 'spot_bridge');
  interact(store, rA.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  move.walkTo(store, rA.session_id, 'spot_summit');
  discovery.attempt(store, rA.session_id, 'disc_lumen', 8);
  world.enterZone(store, rA.session_id, 'zon_world_explorer');
  mission.startMission(store, rA.session_id, 'msn_explorer_KE');
  mission.answer(store, rA.session_id, 'msn_explorer_KE', 'Africa');
  // seat 2 has none of it, on the same device, in the same store
  assert.equal(collection.discovered(store, b.player_id, 'col_lumen'), false);
  assert.equal((store.state.progress[b.player_id]?.badges ?? []).length, 0);
  assert.deepEqual(inventory.owned(store, b.player_id), []);
  assert.equal(store.state.objects[`${b.player_id}:obj_star_bridge`]?.state ?? 'BROKEN', 'BROKEN');
  // and seat 2 still cannot reach seat 1's world by walking its own session there
  assert.throws(() => world.enterZone(store, b.session_id, 'zon_isle_whispers'), /arrive by ship/);
  // a parent restricting ONE child on the sofa does not stop the other
  parentA.setPolicy(store, par, b.subject_id, { play:false });
  const bRefused = spine.act(store, b.session_id, { verb:'WALK', target:'spot_fountain' });
  assert.equal(bRefused.refused, true);
  assert.equal(bRefused.reason_code, 'PLAY_NOT_PERMITTED');
  world.enterZone(store, rA.session_id, 'zon_captain_square', DAY);
  assert.equal(spine.act(store, rA.session_id, { verb:'WALK', target:'spot_fountain' }).ok, true, "one child's quiet time is not the other's");
  // ending one seat's session leaves the other playing
  session.parentTerminate(store, par, b.session_id);
  assert.equal(spine.act(store, b.session_id, { verb:'WALK', target:'spot_captain' }).reason_code, 'SESSION_NOT_ACTIVE');
  assert.equal(spine.act(store, rA.session_id, { verb:'WALK', target:'spot_captain' }).ok, true);
  // restart: both children's durable truth survives, neither inherits the other's
  store.close(); store = new Store(new FsDriver(dir));
  assert.equal(collection.discovered(store, a.player_id, 'col_lumen'), true);
  assert.equal(collection.discovered(store, b.player_id, 'col_lumen'), false);
  store.close();
});

test('COUCH + CONTROLLER REALITY: disconnects, drift and spam are per-seat, never shared', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const a = child(store, par, 'Nova', 9);
  const b = child(store, par, 'Miro', 6);
  let couch = seatedCouch(store, par, a, b);
  // spam on pad A is suppressed for A only; B's first press still lands
  let fired = 0;
  for (const t of [1000,1020,1040]){ const r = couchlib.routeInput(couch, { device_id:'pad_a', signal:{ kind:'button', id:'a' } }, t); couch = r.couch; if (r.accepted) fired++; }
  assert.equal(fired, 1, "one child's spam is one intent");
  const rb = couchlib.routeInput(couch, { device_id:'pad_b', signal:{ kind:'button', id:'a' } }, 1020);
  couch = rb.couch;
  assert.equal(rb.accepted, true, "and it never suppresses the other child's press");
  // drift on one pad is not movement for anyone
  const drift = couchlib.routeInput(couch, { device_id:'pad_b', signal:{ kind:'axis', id:'left_stick', x:0.05, y:0.05 } }, 1500);
  assert.equal(drift.accepted, false);
  assert.equal(drift.reason, 'DEADZONE');
  // pad A unplugged: A stops, B carries on
  const seats = couch.seats.map(s=>s.index===0 ? { ...s, input: input.disconnect(s.input) } : s);
  couch = { ...couch, seats };
  const deadA = couchlib.routeInput(couch, { device_id:'pad_a', signal:{ kind:'button', id:'a' } }, 3000);
  assert.equal(deadA.accepted, false);
  assert.equal(deadA.reason, 'INPUT_DISCONNECTED');
  const liveB = couchlib.routeInput(couch, { device_id:'pad_b', signal:{ kind:'button', id:'b' } }, 3000);
  assert.equal(liveB.accepted, true);
  assert.equal(liveB.session_id, b.session_id);
  assert.equal(couchlib.view(couch)[0].can_act, false);
  assert.equal(couchlib.view(couch)[1].can_act, true);
  store.close();
});
