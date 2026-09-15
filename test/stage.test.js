// F-016 — THE CAPTAIN STAGE. Performing must never become being marked.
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
const stage = require('../src/core/stage');
const DAY = { now: 500000 };

const EXPECTED_PARTS = ['HOLD_THE_LIGHT','SOUND_THE_CUE','JOIN_THE_CHORUS','WORK_THE_CURTAIN','TAKE_A_BOW'];
const EXPECTED_SHOWS = ['shw_shadow_tale','shw_lantern_song','shw_sound_guess'];

function goer(store, par, name='Nova', age=9){
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'happy' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  world.enterZone(store, e.session_id, 'zon_captain_stage');
  return { ...c, ...e };
}

test('populations: parts and shows match independent lists; every show is always available and repeatable', () => {
  assert.deepEqual([...stage.PARTS].sort(), [...EXPECTED_PARTS].sort());
  assert.deepEqual(Object.keys(stage.SHOWS).sort(), [...EXPECTED_SHOWS].sort());
  for (const s of Object.values(stage.SHOWS)){
    assert.equal(s.always_available, true, s.show_id+' must never be missable');
    assert.equal(s.repeatable, true);
    for (const p of s.parts) assert.ok(stage.PARTS.includes(p), 'closed part enum: '+p);
    assert.ok(s.parts.includes('TAKE_A_BOW'), 'every show ends with a bow anyone can take');
  }
  for (const line of stage.AUDIENCE) assert.ok(!/\d/.test(line), 'the audience never speaks in numbers: '+line);
});

test('THE BINDING LAW: performing carries no score, rating, rank, count or best — the audience answers with a feeling', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = goer(store, par);
  move.walkTo(store, w.session_id, 'spot_seats');
  const watching = stage.watch(store, w.session_id, 'shw_shadow_tale');
  assert.equal(watching.missable, false);
  assert.equal(watching.starts_in, null);
  assert.equal(watching.ends_in, null);
  assert.match(watching.audience, /pretend friends/);
  assert.match(watching.note, /never miss it/);
  move.walkTo(store, w.session_id, 'spot_stage');
  const up = stage.stepUp(store, w.session_id, 'shw_shadow_tale', 'HOLD_THE_LIGHT');
  assert.equal(up.score, null); assert.equal(up.rating, null); assert.equal(up.rank, null);
  assert.match(up.note, /Nobody is marking this/);
  const done = stage.perform(store, w.session_id);
  assert.equal(done.applause_count, null);
  assert.equal(done.score, null);
  assert.equal(done.rating, null);
  assert.equal(done.rank, null);
  assert.equal(done.best, null);
  assert.ok(stage.AUDIENCE.includes(done.audience), 'the audience gives a feeling, not a figure');
  assert.match(done.note, /nobody counted anything/);
  // the world records no measurement of the performance either
  assert.ok(!JSON.stringify(store.state.stage).match(/score|rating|rank|applause|best|count/i));
  assert.equal(store.state.progress[w.player_id].stars, 0, 'joining in is not a currency');
  assert.ok(store.state.progress[w.player_id].badges.includes('joined_the_show'));
  store.close();
});

test('STEPPING DOWN IS PRAISED, and the same show can be done again and again', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = goer(store, par);
  move.walkTo(store, w.session_id, 'spot_seats');
  move.walkTo(store, w.session_id, 'spot_stage');
  stage.stepUp(store, w.session_id, 'shw_lantern_song', 'JOIN_THE_CHORUS');
  const down = stage.stepDown(store, w.session_id);
  assert.equal(down.penalty, null);
  assert.match(down.captain, /Watching is a proper job too/);
  assert.equal(stage.stepDown(store, w.session_id).already, true);
  // and straight back up, as many times as they like, with any part in the show
  for (const part of stage.SHOWS.shw_lantern_song.parts){
    stage.stepUp(store, w.session_id, 'shw_lantern_song', part);
    stage.perform(store, w.session_id);
    stage.stepDown(store, w.session_id);
  }
  assert.equal(store.state.progress[w.player_id].stars, 0, 'repeating pays nothing, because it costs nothing');
  assert.equal(Object.keys(store.state.progress[w.player_id].grants).length, 1, 'one grant, however many bows');
  store.close();
});

test('WATCHING vs JOINING IN: an audience seat needs only play; taking part respects the guardian social setting', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = goer(store, par);
  parentA.setPolicy(store, par, w.subject_id, { social:false });
  // nobody is shut out of an audience
  move.walkTo(store, w.session_id, 'spot_seats');
  assert.equal(stage.watch(store, w.session_id, 'shw_sound_guess').missable, false);
  // but joining in alongside others is joining in
  move.walkTo(store, w.session_id, 'spot_stage');
  assert.throws(() => stage.stepUp(store, w.session_id, 'shw_sound_guess', 'SOUND_THE_CUE'), /SOCIAL_OFF/);
  parentA.setPolicy(store, par, w.subject_id, { social:true });
  assert.ok(stage.stepUp(store, w.session_id, 'shw_sound_guess', 'SOUND_THE_CUE').onstage);
  // play off stops everything, including watching
  parentA.setPolicy(store, par, w.subject_id, { play:false });
  assert.throws(() => stage.perform(store, w.session_id), /PLAY_NOT_PERMITTED/);
  assert.throws(() => stage.watch(store, w.session_id, 'shw_sound_guess'), /PLAY_NOT_PERMITTED/);
  store.close();
});

test('STAGE AUTHORITY: the right place, the right part, one child at a time, and no free text on a stage', () => {
  const dir = fs.mkdtempSync('/tmp/ll-stage-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const a = goer(store, par, 'Nova', 9);
  const b = goer(store, par, 'Miro', 6);
  // you must be in the seats to watch and on the stage to perform
  move.walkTo(store, a.session_id, 'spot_stage');
  assert.throws(() => stage.watch(store, a.session_id, 'shw_shadow_tale'), /TOO_FAR_AWAY/);
  move.walkTo(store, a.session_id, 'spot_seats');
  assert.throws(() => stage.stepUp(store, a.session_id, 'shw_shadow_tale', 'HOLD_THE_LIGHT'), /TOO_FAR_AWAY/);
  move.walkTo(store, a.session_id, 'spot_stage');
  // a part must exist, and must belong to the show being performed
  assert.throws(() => stage.stepUp(store, a.session_id, 'shw_shadow_tale', 'SING OPERA ABOUT MY ADDRESS'), /UNKNOWN_PART/);
  assert.throws(() => stage.stepUp(store, a.session_id, 'shw_shadow_tale', 'JOIN_THE_CHORUS'), /PART_NOT_IN_THIS_SHOW/);
  assert.throws(() => stage.stepUp(store, a.session_id, 'shw_nonsense', 'TAKE_A_BOW'), /UNKNOWN_SHOW/);
  stage.stepUp(store, a.session_id, 'shw_shadow_tale', 'HOLD_THE_LIGHT');
  assert.throws(() => stage.stepUp(store, a.session_id, 'shw_shadow_tale', 'TAKE_A_BOW'), /ALREADY_ONSTAGE/);
  // a sibling is on their own stage entirely
  move.walkTo(store, b.session_id, 'spot_seats');
  move.walkTo(store, b.session_id, 'spot_stage');
  assert.equal(stage.state(store, b.session_id).onstage, null);
  assert.throws(() => stage.perform(store, b.session_id), /NOT_ONSTAGE/);
  // the house is free play and pays nothing
  move.walkTo(store, a.session_id, 'spot_wings');
  const before = JSON.stringify(store.state.progress[a.player_id] ?? {});
  assert.match(stage.houseAction(store, a.session_id, 'PULL_THE_ROPE').line, /curtain sweeps open/);
  assert.equal(stage.houseAction(store, a.session_id, 'PULL_THE_ROPE').reward, null);
  move.walkTo(store, a.session_id, 'spot_lightbox');
  assert.match(stage.houseAction(store, a.session_id, 'CHANGE_THE_GEL').line, /turns sunset/);
  assert.throws(() => stage.houseAction(store, a.session_id, 'PULL_THE_ROPE'), /NOT_HERE/);
  assert.equal(JSON.stringify(store.state.progress[a.player_id] ?? {}), before);
  // dead session leaves no one on stage
  session.parentTerminate(store, par, a.session_id);
  assert.throws(() => stage.perform(store, a.session_id), /SESSION_NOT_ACTIVE/);
  store.close(); store = new Store(new FsDriver(dir));
  assert.equal(store.state.stage[`${a.player_id}:stage`].onstage.show_id, 'shw_shadow_tale',
    'the part they were holding is remembered, but nothing is running');
  store.close();
});
