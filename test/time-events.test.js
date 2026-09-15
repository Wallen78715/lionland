// §040/§041/§042 time policy · §039 events — with injected clocks, no wall-clock trust.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const { MemoryDriver } = require('../src/core/driver-memory');
const identity = require('../src/core/identity');
const parent = require('../src/core/parentAuthority');
const session = require('../src/core/session');
const world = require('../src/core/worldgraph');
const wellbeing = require('../src/core/wellbeing');
const events = require('../src/core/events');

function rig(startMs){
  let now = startMs;
  const clock = () => now;
  const store = new Store(new MemoryDriver(), clock);
  const par = parent.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Timo', age:9 });
  parent.linkParent(store, par, c.subject_id);
  return { store, par, ...c, setNow: v => { now = v; }, clock };
}
// DST boundary anchor (§040): Europe/Stockholm spring-forward 2026-03-29 01:00Z.
const DST = Date.UTC(2026,2,29,0,30,0);

test('§042 time limit ends session across a DST boundary; enforcement is engine-side', () => {
  const r = rig(DST);
  const ses = session.startSession(r.store, r.subject_id, r.player_id);
  world.enterZone(r.store, ses, 'zon_lion_gate');
  r.setNow(DST + 56*60000); // 56 min — warn window (limit 60)
  assert.equal(wellbeing.checkTimePolicy(r.store, ses).action, 'BREAK_SOON');
  r.setNow(DST + 61*60000); // wall clock in Stockholm jumped an hour; ms math does not care
  const v = wellbeing.checkTimePolicy(r.store, ses);
  assert.equal(v.action, 'ENDED_BY_TIME_POLICY');
  assert.match(v.child_message, /rest/i); // calm transition, not punishment
  assert.throws(() => world.enterZone(r.store, ses, 'zon_captain_square'), /SESSION_NOT_ACTIVE/);
  r.store.close();
});

test('§042 parent-tightened limit applies; loosened limit is negative control (§068)', () => {
  const r = rig(1_000_000);
  parent.setPolicy(r.store, r.par, r.subject_id, { daily_minutes: 10 });
  const ses = session.startSession(r.store, r.subject_id, r.player_id);
  r.setNow(1_000_000 + 11*60000);
  assert.equal(wellbeing.checkTimePolicy(r.store, ses).action, 'ENDED_BY_TIME_POLICY');
  // negative control: generous limit → same elapsed time does NOT end
  const r2 = rig(1_000_000);
  parent.setPolicy(r2.store, r2.par, r2.subject_id, { daily_minutes: 120 });
  const ses2 = session.startSession(r2.store, r2.subject_id, r2.player_id);
  r2.setNow(1_000_000 + 11*60000);
  assert.equal(wellbeing.checkTimePolicy(r2.store, ses2).action, 'NONE');
  r.store.close(); r2.store.close();
});

test('§040 stale session expires on observation; EXPIRED is terminal', () => {
  const r = rig(0);
  const ses = session.startSession(r.store, r.subject_id, r.player_id);
  r.setNow(7*3600*1000);
  assert.equal(wellbeing.expireIfStale(r.store, ses), 'EXPIRED');
  assert.throws(() => session.transition(r.store, ses, 'ACTIVE', 'system'), /ILLEGAL_TRANSITION/);
  r.store.close();
});

test('§039 scheduled ≠ started ≠ completed; attendance only while live', () => {
  events._resetForTest();
  const r = rig(0);
  const ses = session.startSession(r.store, r.subject_id, r.player_id);
  const ev = events.scheduleEvent(r.store, { title:'Captain Story Hour', zone_id:'zon_captain_stage', kind:'educational_show', starts_at:1000, ends_at:5000 });
  assert.equal(ev.state, 'SCHEDULED');
  assert.throws(() => events.attend(r.store, ses, ev.event_id), /EVENT_NOT_STARTED/);
  assert.throws(() => events.transitionEvent(ev.event_id, 'STARTED', 500), /CANNOT_START_BEFORE_SCHEDULE/);
  events.transitionEvent(ev.event_id, 'STARTED', 1500);
  assert.equal(events.attend(r.store, ses, ev.event_id).attending, true);
  events.attend(r.store, ses, ev.event_id); // §057 no duplicate attendance
  assert.equal(events.getEvent(ev.event_id).attendees.length, 1);
  events.transitionEvent(ev.event_id, 'COMPLETED');
  assert.throws(() => events.transitionEvent(ev.event_id, 'STARTED'), /ILLEGAL_EVENT_TRANSITION/);
  r.store.close();
});

test('§054 contention: rapid conflicting transitions cannot double-apply', () => {
  const r = rig(0);
  const ses = session.startSession(r.store, r.subject_id, r.player_id);
  session.parentTerminate(r.store, r.par, ses);
  assert.throws(() => session.parentTerminate(r.store, r.par, ses), /ILLEGAL_TRANSITION/);
  const st = r.store.state.sessions[ses].state;
  assert.equal(st, 'ENDED');
  r.store.close();
});
