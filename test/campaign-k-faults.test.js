// CAMPAIGN K — FAULT INJECTION AT THE WRITE BOUNDARY.
// What survives when a write fails? Every other campaign assumed writes work.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { Store } = require('../src/core/store');
const { MemoryDriver } = require('../src/core/driver-memory');
const identity = require('../src/core/identity');
const parent = require('../src/core/parentAuthority');

class FailingDriver extends MemoryDriver {
  constructor(failAt){ super(); this.n = 0; this.failAt = failAt; }
  append(line){ if (++this.n === this.failAt) throw new Error('DISK_FULL'); return super.append(line); }
}
function replay(lines){
  const r = new Store(new MemoryDriver());
  for (const l of lines) r._apply(JSON.parse(l), false);
  return r;
}
function build(store){
  const par = parent.createParent(store);
  const kid = identity.createChildSubject(store, { displayName:'Nova', age:9 });
  parent.linkParent(store, par, kid.subject_id);
  return { par, kid };
}

test('A FAILED WRITE STOPS THE ACTION — it does not continue regardless', () => {
  for (let failAt = 1; failAt <= 4; failAt++){
    const d = new FailingDriver(failAt);
    const s = new Store(d);
    let threw = null;
    try { build(s); } catch(e){ threw = e.message; }
    assert.equal(threw, 'DISK_FULL', 'failure at append #'+failAt+' was swallowed');
    assert.equal(d.lines.length, failAt - 1, 'writes after the failure kept going');
  }
});

test('THE IN-MEMORY WORLD IS LEFT COHERENT, not half-formed', () => {
  // Even though the write failed, nothing in memory may be internally broken:
  // no player without its subject, no link to a subject that does not exist.
  for (let failAt = 1; failAt <= 5; failAt++){
    const s = new Store(new FailingDriver(failAt));
    try { build(s); } catch(e){}
    for (const [pid, p] of Object.entries(s.state.players ?? {}))
      assert.ok(s.state.subjects[p.subject_id], 'player '+pid+' has no subject (failAt '+failAt+')');
    for (const [sid] of Object.entries(s.state.links ?? {}))
      assert.ok(s.state.subjects[sid], 'a link points at a subject that does not exist (failAt '+failAt+')');
  }
});

test('FINDING 21 — memory ends AHEAD of the log, recorded not repaired', () => {
  // See docs/FINDING-21-WRITE-FAILURE-DIVERGENCE.md. The reducer runs before the
  // append, so a failed write is applied in memory and absent from the log.
  const d = new FailingDriver(3);
  const s = new Store(d);
  try { build(s); } catch(e){}
  const fromLog = replay(d.lines);
  const memPlayers = Object.keys(s.state.players ?? {}).length;
  const logPlayers = Object.keys(fromLog.state.players ?? {}).length;
  assert.equal(memPlayers, 1, 'memory applied the event');
  assert.equal(logPlayers, 0, 'the log never received it');
  assert.notEqual(memPlayers, logPlayers,
    'KNOWN FINDING 21: if this now matches, the write ordering has changed — ' +
    'update the finding doc and this test deliberately.');
});

test('WITHOUT A FAULT, THE LOG REPRODUCES MEMORY EXACTLY', () => {
  // The invariant the whole design rests on, and the control that proves the
  // test above is measuring a FAULT rather than a permanent disagreement.
  const d = new MemoryDriver();
  const s = new Store(d);
  const { kid } = build(s);
  parent.setPolicy(s, Object.keys(s.state.links).length ? s.state.links[kid.subject_id].parent_id : null,
    kid.subject_id, { communication:'EMOTES_ONLY' });
  const fromLog = replay(d.lines);
  assert.deepEqual(Object.keys(fromLog.state.subjects).sort(), Object.keys(s.state.subjects).sort());
  assert.deepEqual(Object.keys(fromLog.state.players).sort(), Object.keys(s.state.players).sort());
  assert.equal(fromLog.state.links[kid.subject_id].policy.communication, 'EMOTES_ONLY');
  assert.equal(JSON.stringify(fromLog.state.links), JSON.stringify(s.state.links),
    'a clean run must replay to exactly the same world');
});

test('AN UNKNOWN EVENT TYPE IS REFUSED RATHER THAN QUIETLY IGNORED', () => {
  const s = new Store(new MemoryDriver());
  assert.throws(() => s.emit('NOT_A_REAL_EVENT', 'x', 'y', {}), /UNKNOWN_EVENT_TYPE/);
  // and a corrupt log line is refused on replay, not skipped
  assert.throws(() => replay(['{"type":"NOT_A_REAL_EVENT","subject":"x","actor":"y","payload":{}}']),
    /UNKNOWN_EVENT_TYPE/);
});
