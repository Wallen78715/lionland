// F-017 — THE HISTORY HALL. The epistemic boundary is the engineering.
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
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const history = require('../src/core/history');
const DAY = { now: 500000 };

const EXPECTED_PROVENANCE = ['HISTORICAL_FACT','HISTORICAL_INTERPRETATION','FICTIONAL_RECONSTRUCTION','LION_LAND_STORY','UNKNOWN'];

function visitor(store, par, name='Nova', age=9){
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'curious' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  world.enterZone(store, e.session_id, 'zon_history_hall');
  return { ...c, ...e };
}

test('EVERY CLAIM IS LABELLED: no unlabelled assertion exists anywhere in the hall', () => {
  assert.deepEqual([...history.PROVENANCE].sort(), [...EXPECTED_PROVENANCE].sort());
  const claims = history.claims();
  assert.ok(claims.length >= 8);
  for (const c of claims){
    assert.ok(history.PROVENANCE.includes(c.provenance), c.thing+' carries a known class');
    assert.ok(c.claim && c.claim.length > 15, c.thing+' says what it is claiming');
    // a claim of FACT must also say where it came from, and admit what it is not
    if (c.provenance === 'HISTORICAL_FACT') assert.equal(c.source, history.SOURCE_NOTE, c.thing+' names its source note');
  }
  // all four kinds are genuinely present, so the distinction is exercised
  const kinds = new Set(claims.map(c=>c.provenance));
  for (const k of ['HISTORICAL_FACT','HISTORICAL_INTERPRETATION','FICTIONAL_RECONSTRUCTION','LION_LAND_STORY','UNKNOWN'])
    assert.ok(kinds.has(k), 'the hall contains at least one '+k);
});

test('NO FABRICATED HISTORY: era slots are empty and say so; the Lion Land invention is labelled as ours', () => {
  for (const era of history.eraSlots()){
    assert.equal(era.status, 'AWAITING_SOURCED_HISTORY');
    assert.deepEqual(era.claims, [], 'an empty slot is honest; a filled one would be invented');
    assert.equal(era.playable, false);
  }
  const ours = history.claims().filter(c=>c.provenance === 'LION_LAND_STORY');
  assert.ok(ours.length >= 1);
  assert.match(ours[0].claim, /ours, not history/i, 'our own invention says plainly that it is ours');
});

test('WALK THROUGH IT, DO NOT BE TESTED: handling gives observations, understanding opens the next door, and not-yet is never wrong', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = visitor(store, par);
  move.walkTo(store, w.session_id, 'spot_oven_room');
  // reflecting before noticing anything is met with patience, not a mark
  const early = history.reflect(store, w.session_id);
  assert.equal(early.understood, false);
  assert.equal(early.penalty, null);
  assert.equal(early.wrong, null);
  assert.match(early.captain, /no hurry and no wrong answer/);
  // handling always returns the claim WITH its label, never one without the other
  const quern = history.handle(store, w.session_id, 'h_quern');
  assert.equal(quern.provenance, 'HISTORICAL_FACT');
  assert.equal(quern.certain, true);
  assert.ok(quern.source);
  const mark = history.handle(store, w.session_id, 'h_mark');
  assert.equal(mark.provenance, 'HISTORICAL_INTERPRETATION');
  assert.equal(mark.certain, false);
  assert.match(mark.captain, /disagree, and that is allowed/);
  const loaf = history.handle(store, w.session_id, 'h_loaf');
  assert.equal(loaf.provenance, 'FICTIONAL_RECONSTRUCTION');
  assert.match(loaf.claim, /our guess/);
  // understanding comes from what was noticed, and opens the next room
  history.handle(store, w.session_id, 'h_oven');
  const got = history.reflect(store, w.session_id);
  assert.equal(got.understood, true);
  assert.equal(got.score, null);
  assert.equal(got.marks, null);
  assert.equal(got.opened_room, 'rm_rigging');
  assert.match(got.line, /your whole day was built around/);
  // a room that has not been opened cannot be investigated yet
  move.walkTo(store, w.session_id, 'spot_waterclock_room');
  assert.throws(() => history.handle(store, w.session_id, 'h_bowl'), /ROOM_NOT_OPEN_YET/);
  store.close();
});

test('CAPTAIN SAYS WHEN NOBODY KNOWS, and a player timeline can never rewrite a fact', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = visitor(store, par);
  // open the rigging room properly, then meet the unknown knot
  move.walkTo(store, w.session_id, 'spot_oven_room');
  history.handle(store, w.session_id, 'h_quern');
  history.handle(store, w.session_id, 'h_oven');
  history.reflect(store, w.session_id);
  move.walkTo(store, w.session_id, 'spot_rigging_room');
  const knot = history.handle(store, w.session_id, 'h_knot');
  assert.equal(knot.provenance, 'UNKNOWN');
  assert.equal(knot.certain, false);
  assert.match(knot.captain, /Nobody knows. I am not going to pretend otherwise/);
  // the hard boundary: a player's own telling cannot touch a claim of fact
  assert.throws(() => history.assertTimelineCannotRewrite(
    { canon_class:'PLAYER_TIMELINE', targets_provenance:'HISTORICAL_FACT' }),
    /PLAYER_TIMELINE_CANNOT_REWRITE_HISTORICAL_FACT/);
  // but a timeline may of course change the child's own adventure
  assert.ok(history.assertTimelineCannotRewrite({ canon_class:'PLAYER_TIMELINE', targets_provenance:'LION_LAND_STORY' }));
  store.close();
});

test('HISTORY AUTHORITY: wrong zone, unknown things, sibling isolation, PLAY OFF, restart', () => {
  const dir = fs.mkdtempSync('/tmp/ll-history-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const a = visitor(store, par, 'Nova', 9);
  const b = visitor(store, par, 'Miro', 6);
  world.enterZone(store, a.session_id, 'zon_captain_square', DAY);
  assert.throws(() => history.handle(store, a.session_id, 'h_quern'), /WRONG_ZONE_FOR_HISTORY/);
  world.enterZone(store, a.session_id, 'zon_history_hall');
  move.walkTo(store, a.session_id, 'spot_oven_room');
  assert.throws(() => history.handle(store, a.session_id, 'h_time_machine'), /NOTHING_LIKE_THAT_HERE/);
  history.handle(store, a.session_id, 'h_quern');
  history.handle(store, a.session_id, 'h_oven');
  history.reflect(store, a.session_id);
  // the sibling has noticed nothing and opened nothing
  move.walkTo(store, b.session_id, 'spot_oven_room');
  assert.deepEqual(history.state(store, b.session_id).observations, []);
  assert.deepEqual(history.state(store, b.session_id).understandings, []);
  move.walkTo(store, b.session_id, 'spot_hall_doors');
  move.walkTo(store, b.session_id, 'spot_rigging_room');
  assert.throws(() => history.handle(store, b.session_id, 'h_rope'), /ROOM_NOT_OPEN_YET/);
  parentA.setPolicy(store, par, a.subject_id, { play:false });
  assert.throws(() => history.handle(store, a.session_id, 'h_loaf'), /PLAY_NOT_PERMITTED/);
  parentA.setPolicy(store, par, a.subject_id, { play:true });
  session.parentTerminate(store, par, a.session_id);
  assert.throws(() => history.reflect(store, a.session_id), /SESSION_NOT_ACTIVE/);
  store.close(); store = new Store(new FsDriver(dir));
  assert.ok(store.state.history[`${a.player_id}:history`].understandings.includes('und_bread'), 'what you worked out stays worked out');
  assert.equal(store.state.history[`${b.player_id}:history`], undefined);
  store.close();
});
