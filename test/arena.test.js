// F-012 — THE MOVEMENT ARENA. The safety frame matters more than the mechanic:
// the lion moves, never the child, and nothing about a child's body exists.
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
const arena = require('../src/core/arena');
const DAY = { now: 500000 };

const EXPECTED_MOVES = ['HOP','SPIN','STRETCH','POUNCE','SWAY','BIG_FINISH'];
const EXPECTED_ROUTINES = ['rtn_morning_stretch','rtn_lion_shuffle','rtn_big_finish'];

function child(store, par, name='Nova', age=8){
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'athlete', accessory:'none', expression:'happy' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  world.enterZone(store, e.session_id, 'zon_movement_arena');
  return { ...c, ...e };
}
function onFloor(store, w){ move.walkTo(store, w.session_id, 'spot_arena_floor'); }

test('populations: moves and routines match independent lists', () => {
  assert.deepEqual([...arena.MOVES].sort(), [...EXPECTED_MOVES].sort());
  assert.deepEqual(Object.keys(arena.ROUTINES).sort(), [...EXPECTED_ROUTINES].sort());
  for (const m of EXPECTED_MOVES) assert.ok(arena.MOVE_WORDS[m], m+' has words, so nothing depends on seeing or hearing');
});

test('THE BINDING SAFETY FRAME: nothing about a child is measured, timed, scored or compared', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = child(store, par);
  onFloor(store, w);
  // Scan CODE, not commentary: the safety comment legitimately names the things
  // it forbids, and flagging a prohibition as a violation is the same mistake as
  // reading "not certified" as a certification claim.
  const raw = fs.readFileSync('src/core/arena.js','utf8');
  const code = raw.replace(/\/\*[\s\S]*?\*\//g,' ').split('\n')
    .map(l => l.replace(/\/\/.*$/,'')).join('\n');
  for (const forbidden of [/Date\.now\(/, /setTimeout/, /performance\./, /calorie/i, /\bbmi\b/i,
                           /weight/i, /heart/i, /\bsteps\b/i, /camera/i, /sensor/i, /accelerometer/i]){
    assert.ok(!forbidden.test(code), 'arena engine code must not contain '+forbidden);
  }
  // and the prohibition really is written down where a future builder will see it
  assert.match(raw, /the lion moves, never the child/i);
  const started = arena.start(store, w.session_id, 'rtn_lion_shuffle');
  assert.match(started.note, /Nothing here is timed/);
  const moves = arena.state(store, w.session_id).moves;
  let last;
  for (const m of moves) last = arena.perform(store, w.session_id, m);
  assert.equal(last.routine_complete, true);
  // the completion carries explicit nulls where a fitness app would put numbers
  assert.equal(last.measured, null);
  assert.equal(last.score, null);
  assert.equal(last.time, null);
  assert.match(last.note, /did not time you, count anything, or compare you/);
  // and the canonical record holds no measurement of any kind
  const rec = arena.state(store, w.session_id);
  assert.deepEqual(Object.keys(rec).sort(), ['done','moves','routine_id','step']);
  assert.ok(!JSON.stringify(store.state).match(/calorie|bmi|heart_rate|duration_ms/i));
  // one badge ever, zero stars: moving together is not a currency
  assert.equal(store.state.progress[w.player_id].stars, 0);
  assert.ok(store.state.progress[w.player_id].badges.includes('moved_together'));
  store.close();
});

test('ACCESSIBILITY IS THE DESIGN: turn-based, untimed, unlimited retries, and stopping is praised', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = child(store, par);
  onFloor(store, w);
  arena.start(store, w.session_id, 'rtn_morning_stretch');
  const moves = arena.state(store, w.session_id).moves;
  // a wrong move is never a failure — Captain asks again, warmly, as often as needed
  const wrong = arena.MOVES.find(m=>m !== moves[0]);
  for (let i=0;i<25;i++){
    const r = arena.perform(store, w.session_id, wrong);
    assert.equal(r.matched, false);
    assert.equal(r.penalty, null);
    assert.equal(r.step, 0, 'a wrong move never costs progress');
    assert.match(r.captain, /Try/);
    assert.ok(r.expected_word.length > 0, 'and it re-tells you what to do, in words');
  }
  // progress happens only on a match, at whatever pace
  assert.equal(arena.perform(store, w.session_id, moves[0]).step, 1);
  // stopping mid-routine costs nothing and is explicitly praised
  const s = arena.stop(store, w.session_id);
  assert.equal(s.stopped, true);
  assert.match(s.captain, /Stopping when you want to is part of it/);
  assert.equal(store.state.progress[w.player_id]?.stars ?? 0, 0);
  assert.equal((store.state.progress[w.player_id]?.badges ?? []).includes('moved_together'), false);
  // and it can simply be started again
  assert.ok(arena.start(store, w.session_id, 'rtn_morning_stretch').routine);
  store.close();
});

test('AGE ADAPTS LENGTH ONLY — never speed, never precision', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const small = child(store, par, 'Tuk', 5);
  const big = child(store, par, 'Zara', 11);
  const a = arena.offer(store, small.session_id).find(r=>r.routine_id==='rtn_lion_shuffle');
  const b = arena.offer(store, big.session_id).find(r=>r.routine_id==='rtn_lion_shuffle');
  assert.ok(b.length >= a.length, 'older children get a longer routine, not a faster one');
  // every routine, at every band, is made only of known moves and has no timing field
  for (const r of Object.values(arena.ROUTINES))
    for (const [band, moves] of Object.entries(r.bands)){
      assert.ok(moves.length >= 1, r.routine_id+'/'+band);
      for (const m of moves) assert.ok(arena.MOVES.includes(m));
      assert.ok(!('seconds' in r) && !('tempo' in r) && !('bpm' in r), 'no tempo anywhere');
    }
  store.close();
});

test('ARENA AUTHORITY: floor proximity, wrong zone, dead session, parent PLAY OFF, sibling isolation, restart', () => {
  const dir = fs.mkdtempSync('/tmp/ll-arena-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const a = child(store, par, 'Nova', 9);
  const b = child(store, par, 'Miro', 6);
  // you must actually be on the floor
  assert.throws(() => arena.start(store, a.session_id, 'rtn_big_finish'), /TOO_FAR_AWAY/);
  world.enterZone(store, a.session_id, 'zon_captain_square', DAY);
  assert.throws(() => arena.start(store, a.session_id, 'rtn_big_finish'), /WRONG_ZONE_FOR_ARENA/);
  world.enterZone(store, a.session_id, 'zon_movement_arena');
  onFloor(store, a);
  assert.throws(() => arena.start(store, a.session_id, 'rtn_nonsense'), /UNKNOWN_ROUTINE/);
  arena.start(store, a.session_id, 'rtn_big_finish');
  assert.throws(() => arena.start(store, a.session_id, 'rtn_lion_shuffle'), /ROUTINE_ALREADY_RUNNING/);
  assert.throws(() => arena.perform(store, a.session_id, 'BACKFLIP'), /UNKNOWN_MOVE/);
  // a sibling has their own arena and cannot touch this routine
  onFloor(store, b);
  assert.equal(arena.state(store, b.session_id), null);
  assert.throws(() => arena.perform(store, b.session_id, 'HOP'), /NO_ROUTINE_RUNNING/);
  // parent PLAY OFF bites mid-routine
  parentA.setPolicy(store, par, a.subject_id, { play:false });
  assert.throws(() => arena.perform(store, a.session_id, 'BIG_FINISH'), /PLAY_NOT_PERMITTED/);
  parentA.setPolicy(store, par, a.subject_id, { play:true });
  // free play in the arena pays nothing
  const before = JSON.stringify(store.state.progress ?? {});
  assert.match(interact(store, a.session_id, 'obj_arena_drum', 'BEAT').world_response.line, /BOOM/);
  move.walkTo(store, a.session_id, 'spot_arena_rings');
  assert.match(interact(store, a.session_id, 'obj_arena_rings', 'SWING').world_response.line, /swinging/);
  assert.equal(JSON.stringify(store.state.progress ?? {}), before, 'drums and rings are their own reward');
  // dead session performs nothing; the half-finished routine simply waits, durable
  const mid = arena.state(store, a.session_id);
  session.parentTerminate(store, par, a.session_id);
  assert.throws(() => arena.perform(store, a.session_id, 'SWAY'), /SESSION_NOT_ACTIVE/);
  store.close(); store = new Store(new FsDriver(dir));
  assert.deepEqual(store.state.arena[`${a.player_id}:arena`], mid, 'the routine waited exactly where it was left');
  assert.equal(store.state.arena[`${b.player_id}:arena`], undefined, "and the sibling's arena is still their own");
  store.close();
});
