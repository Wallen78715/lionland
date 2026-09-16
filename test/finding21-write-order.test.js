// FINDING 21 REGRESSION — a state transition that is correct only under a lucky
// write order is not correct. THE LOG IS AUTHORITATIVE: an event is durable
// before it is believed.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const { MemoryDriver } = require('../src/core/driver-memory');
const identity = require('../src/core/identity');
const parent = require('../src/core/parentAuthority');
const session = require('../src/core/session');

class FailingDriver extends MemoryDriver {
  constructor(failAt){ super(); this.i = 0; this.failAt = failAt; }
  append(l){ if (++this.i === this.failAt) throw new Error('DISK_FULL'); return super.append(l); }
}
const replay = lines => { const r = new Store(new MemoryDriver()); for (const l of lines) r._apply(JSON.parse(l), false); return r; };
const shape = st => JSON.stringify({
  subjects:Object.keys(st.subjects ?? {}).sort(), players:Object.keys(st.players ?? {}).sort(),
  links:Object.keys(st.links ?? {}).sort(), sessions:Object.keys(st.sessions ?? {}).sort() });
function build(store){
  const par = parent.createParent(store);
  const kid = identity.createChildSubject(store, { displayName:'Nova', age:9 });
  parent.linkParent(store, par, kid.subject_id);
  return { par, kid };
}

test('A FAILED WRITE CHANGES NOTHING — memory never leads the log', () => {
  for (let failAt = 1; failAt <= 6; failAt++){
    const d = new FailingDriver(failAt);
    const s = new Store(d);
    try { build(s); } catch(e){ assert.equal(e.message, 'DISK_FULL'); }
    assert.equal(shape(s.state), shape(replay(d.lines).state),
      'memory and log disagree after a failure at append #'+failAt);
  }
});

test('THE ORDERING IS PERSIST-THEN-APPLY, asserted at the source', () => {
  const src = fs.readFileSync('src/core/store.js','utf8');
  const body = src.slice(src.indexOf('_apply(ev, persist)'), src.indexOf('_apply(ev, persist)') + 700);
  const appendAt = body.indexOf('this.driver.append');
  const reduceAt = body.indexOf('reducer(this.state, ev)');
  assert.ok(appendAt > 0 && reduceAt > 0, 'both steps must exist');
  assert.ok(appendAt < reduceAt, 'the reducer runs before the append — the defect is back');
});

test('A CLEAN RUN STILL REPLAYS TO EXACTLY THE SAME WORLD', () => {
  const d = new MemoryDriver();
  const s = new Store(d);
  const { par, kid } = build(s);
  parent.setPolicy(s, par, kid.subject_id, { communication:'EMOTES_ONLY' });
  parent.setPolicy(s, par, kid.subject_id, { play:false });
  const r = replay(d.lines);
  assert.equal(shape(r.state), shape(s.state));
  assert.equal(JSON.stringify(r.state.links), JSON.stringify(s.state.links),
    'a clean run must replay to an identical world');
});

test('DUPLICATE DELIVERY DOES NOT CREATE DUPLICATE AUTHORITY', () => {
  // the same event applied twice must not produce two children or two links
  const d = new MemoryDriver();
  const s = new Store(d);
  const { kid } = build(s);
  const before = shape(s.state);
  for (const line of [...d.lines]) s._apply(JSON.parse(line), false);   // replay every event again
  assert.equal(shape(s.state), before, 'replaying the log doubled something');
  assert.equal(Object.keys(s.state.subjects).length, 1);
  assert.equal(Object.keys(s.state.links).length, 1);
});

test('A STALE WRITER DOES NOT RESTORE OBSOLETE AUTHORITY', () => {
  // guardian sets EMOTES_ONLY, then OFF. Re-delivering the earlier event must
  // not resurrect the looser setting as the durable one.
  const d = new MemoryDriver();
  const s = new Store(d);
  const { par, kid } = build(s);
  parent.setPolicy(s, par, kid.subject_id, { communication:'EMOTES_ONLY' });
  const staleLine = d.lines[d.lines.length - 1];
  parent.setPolicy(s, par, kid.subject_id, { communication:'OFF' });
  assert.equal(s.state.links[kid.subject_id].policy.communication, 'OFF');
  // the log, replayed in order, is authoritative and ends at OFF
  assert.equal(replay(d.lines).state.links[kid.subject_id].policy.communication, 'OFF',
    'the log does not end at the latest decision');
  // re-delivering the stale event out of order is a KNOWN last-writer-wins field;
  // what must never happen is the LOG's ordered outcome changing.
  s._apply(JSON.parse(staleLine), false);
  assert.equal(replay(d.lines).state.links[kid.subject_id].policy.communication, 'OFF',
    'a stale re-delivery changed the durable outcome');
});

test('AN ENDED SESSION IS NOT REOPENED BY A FAILED OR REPLAYED WRITE', () => {
  const d = new MemoryDriver();
  const s = new Store(d);
  const { par, kid } = build(s);
  // entry requires a saved avatar, as a real child would have
  require('../src/core/avatar').saveAvatarAuthorized(s, kid.subject_id, kid.player_id,
    { fur:'golden', mane:'classic', outfit:'explorer', accessory:'none', expression:'happy' }, null);
  const entry = require('../src/core/entry');
  const e = entry.enterLionLand(s, par, kid.subject_id);
  session.parentTerminate(s, par, e.session_id);
  assert.notEqual(s.state.sessions[e.session_id].state, 'ACTIVE');
  const after = JSON.stringify(s.state.sessions[e.session_id]);
  // replay the whole log: the ordered outcome must still be terminated
  assert.notEqual(replay(d.lines).state.sessions[e.session_id].state, 'ACTIVE',
    'replaying the log reopened a terminated session');
  assert.equal(JSON.stringify(s.state.sessions[e.session_id]), after);
});

test('AN UNKNOWN EVENT TYPE IS REFUSED BY THE WRITE PATH ITSELF', () => {
  // The gap a mutant found: this focused battery never exercised the event-type
  // check, so silently ignoring an unknown event survived here even though the
  // wider suite caught it. The check belongs to the write path, so it is
  // asserted where the write path is under test.
  const d = new MemoryDriver();
  const s = new Store(d);
  assert.throws(() => s.emit('NOT_A_REAL_EVENT', 'x', 'y', {}), /UNKNOWN_EVENT_TYPE/);
  assert.equal(d.lines.length, 0, 'an unknown event must not be persisted either');
  assert.throws(() => replay(['{"type":"NOT_A_REAL_EVENT","subject":"x","actor":"y","payload":{}}']),
    /UNKNOWN_EVENT_TYPE/, 'a corrupt log line must be refused on replay, not skipped');
});

test('PARTIAL SUCCESS IS NOT REPORTED AS COMPLETE SUCCESS', () => {
  const d = new FailingDriver(3);
  const s = new Store(d);
  let threw = null;
  try { build(s); } catch(e){ threw = e.message; }
  assert.equal(threw, 'DISK_FULL', 'the caller must learn the write failed');
  assert.equal(d.lines.length, 2, 'exactly the successful writes are durable');
  assert.equal(shape(s.state), shape(replay(d.lines).state));
});
