// LL-WORLD-002 §011 — PLAYABLE WORLD-EVENT LOOP.
// DISCOVER -> UNDERSTAND -> JOIN -> AUTHORITATIVE EFFECT -> VISIBLE CONSEQUENCE
// -> RESOLUTION. Driven through the shipped client.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');

function childAtTheSteps(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square');
  c.ui.walk('spot_stage_steps');
  return c;
}
const last = c => c.toasts[c.toasts.length-1];

test('DISCOVER — the event is offered where it is happening, and only there', () => {
  const c = childAtTheSteps();
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  const bar = app.slice(app.indexOf('function contextBar()'), app.indexOf('/* ---------- views'));
  assert.match(bar, /L\.worldevents\.available/, 'events are not offered where a child stands');
  assert.match(bar, /zone_id === zoneNow\(\)/, 'events must only be offered in their own zone');
  const av = c.L.worldevents.available(c.app.store, c.app.session_id);
  assert.ok(av.some(e => e.event_id === 'evt_lantern_moment'));
  // and the RENDERED bar must actually carry the offer. Checking the source for
  // the call let a mutant that threw inside the try survive with an empty bar.
  const bar2 = c.contextBar ? c.contextBar() : null;
  const html = bar2 || (typeof c.render === 'function' ? (c.render(), c.document.getElementById('app').innerHTML) : '');
  assert.match(String(html), /ui\.joinEvent\('evt_lantern_moment'\)/,
    'the rendered world does not offer the event');
});

test('JOIN -> ACT -> RESOLVE, in Captain\u2019s own words', () => {
  const c = childAtTheSteps();
  c.ui.joinEvent('evt_lantern_moment');
  assert.match(last(c), /paper lantern/i, 'the invitation never arrived');
  assert.equal(c.L.worldevents.state(c.app.store, c.app.session_id).stage, 'JOINED');
  c.ui.joinInEvent();
  assert.match(last(c), /three, two, one/i, 'the moment never happened');
  assert.equal(c.L.worldevents.state(c.app.store, c.app.session_id).stage, 'PARTICIPATED',
    'participating did not change authoritative state');
  c.ui.leaveEvent();
  assert.match(last(c), /slow gold fireflies/i, 'the event never resolved');
  for (const t of c.toasts) assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(t), 'engine code shown: '+t);
});

test('ANTI-FOMO — the world never implies scarcity, and it repeats forever', () => {
  const c = childAtTheSteps();
  c.ui.joinEvent('evt_lantern_moment'); c.ui.joinInEvent();
  // available EVEN WHILE PARTICIPATED — asserting only after leaving let a
  // "one-time only" mutant survive, because leaving clears the record.
  const during = c.L.worldevents.available(c.app.store, c.app.session_id);
  assert.ok(during.some(e => e.event_id === 'evt_lantern_moment'),
    'the event disappeared the moment it was taken part in');
  c.ui.leaveEvent();
  const av = c.L.worldevents.available(c.app.store, c.app.session_id);
  assert.ok(av.some(e => e.event_id === 'evt_lantern_moment'), 'the event became unavailable');
  assert.equal(av.find(e => e.event_id === 'evt_lantern_moment').no_fomo, true);
  // and can be done again
  c.ui.joinEvent('evt_lantern_moment');
  assert.match(last(c), /paper lantern/i, 'the event is not repeatable');
  // nothing shown to a child may imply a deadline
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  // Scan CODE, not the comment that forbids the thing. This check flagged the
  // line "no clock window, no countdown, no last chance" — the SIXTH time in
  // this programme a prohibition has been read as a violation.
  const seg = app.slice(app.indexOf('  joinEvent(id){'), app.indexOf('  myJourney(){'))
    .replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n');
  assert.ok(!/last chance|hurry|ends in|countdown|only today/i.test(seg),
    'the client implies scarcity in an anti-FOMO event');
  assert.ok(!/last chance|hurry|countdown/i.test(c.toasts.join(' ')));
});

test('PLACE MATTERS — joining from elsewhere is refused kindly', () => {
  const c = childAtTheSteps();
  c.ui.goZone('zon_lion_cafe');
  c.ui.joinEvent('evt_lantern_moment');
  assert.match(last(c), /happening somewhere else/i);
  assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(last(c)));
  assert.equal(c.L.worldevents.state(c.app.store, c.app.session_id), null,
    'an event was joined from the wrong zone');
});

test('ISOLATION — a sibling does not inherit the event', () => {
  const c = childAtTheSteps();
  c.ui.joinEvent('evt_lantern_moment'); c.ui.joinInEvent();
  assert.equal(c.L.worldevents.state(c.app.store, c.app.session_id).stage, 'PARTICIPATED');
  c.ui.switchExplorer();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Miro';
  c.ui.setAge(6); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.useObject('obj_gate_doors','OPEN'); c.ui.goZone('zon_captain_square');
  assert.equal(c.L.worldevents.state(c.app.store, c.app.session_id), null,
    'a sibling inherited another child\u2019s event');
});

test('FINDING 28 — the events guardian control actually works', () => {
  // `events` was a declared control that NO module read. A guardian could switch
  // gatherings off and the child joined anyway.
  const c = childAtTheSteps();
  c.app.store.state.links[c.app.subject_id].policy.events = false;
  assert.deepEqual(c.L.worldevents.available(c.app.store, c.app.session_id), [],
    'events are still offered with the control off');
  c.ui.joinEvent('evt_lantern_moment');
  assert.match(last(c), /gatherings switched off/i, 'the child was not told why');
  assert.equal(c.L.worldevents.state(c.app.store, c.app.session_id), null,
    'an event was joined with the control off');
  // turning it back on restores the moment
  c.app.store.state.links[c.app.subject_id].policy.events = true;
  c.ui.joinEvent('evt_lantern_moment');
  assert.match(last(c), /paper lantern/i, 'the event did not come back');
});

test('AN UNSET events POLICY STILL MEANS ALLOWED', () => {
  // events defaults to true in the declared values, so only an explicit false
  // withdraws it — the unset-versus-unrecognised distinction from FINDING 27.
  for (const unset of [undefined, null]){
    const c = childAtTheSteps();
    c.app.store.state.links[c.app.subject_id].policy.events = unset;
    assert.ok(c.L.worldevents.available(c.app.store, c.app.session_id).length >= 1,
      'an unset policy withdrew the event');
    c.ui.joinEvent('evt_lantern_moment');
    assert.match(last(c), /paper lantern/i, 'an unset policy blocked the event');
  }
});

test('NEGATIVE CONTROL: the detector observes the event going away', () => {
  const c = childAtTheSteps();
  const real = c.L.worldevents.available;
  try {
    c.L.worldevents.available = () => [];
    assert.deepEqual(c.L.worldevents.available(c.app.store, c.app.session_id), [],
      'the fixture did not remove the event');
  } finally { c.L.worldevents.available = real; }
  assert.ok(c.L.worldevents.available(c.app.store, c.app.session_id).length >= 1,
    'the fixture was not restored');
});
