// §050/§068 — forbidden-state invariants and NEGATIVE CONTROLS.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const identity = require('../src/core/identity');
const parent = require('../src/core/parentAuthority');
const session = require('../src/core/session');
const world = require('../src/core/worldgraph');
const social = require('../src/core/socialGraph');
const cafe = require('../src/core/cafe');
const avatar = require('../src/core/avatar');

const tmp = () => fs.mkdtempSync('/tmp/ll-');
function child(store, age, name='Kid'){ const p=parent.createParent(store); const c=identity.createChildSubject(store,{displayName:name,age}); parent.linkParent(store,p,c.subject_id); return { par:p, ...c }; }

test('MUST NOT: play without linked guardian', () => {
  const store = new Store(tmp());
  const { subject_id, player_id } = identity.createChildSubject(store, { displayName:'NoGuard', age:8 });
  assert.throws(() => session.startSession(store, subject_id, player_id), /NO_GUARDIAN_LINK/);
  store.close();
});

test('MUST NOT: COMING_SOON zone enterable (LOCKED means locked)', () => {
  const store = new Store(tmp());
  const c = child(store, 8);
  const ses = session.startSession(store, c.subject_id, c.player_id);
  world.enterZone(store, ses, 'zon_lion_gate');
  assert.throws(() => world.enterZone(store, ses, 'zon_science_lab'), /ZONE_NOT_OPEN/);
  store.close();
});

test('MUST NOT: skip Lion Gate access requirement', () => {
  const store = new Store(tmp());
  const c = child(store, 8);
  const ses = session.startSession(store, c.subject_id, c.player_id);
  assert.throws(() => world.enterZone(store, ses, 'zon_lion_cafe'), /ACCESS_REQUIREMENT_NOT_MET/);
  store.close();
});

test('§041 parent termination has ACTUAL effect (and only the linked parent)', () => {
  const store = new Store(tmp());
  const c = child(store, 8);
  const stranger = parent.createParent(store);
  const ses = session.startSession(store, c.subject_id, c.player_id);
  world.enterZone(store, ses, 'zon_lion_gate');
  assert.throws(() => session.parentTerminate(store, stranger, ses), /UNAUTHORIZED/); // §051
  session.parentTerminate(store, c.par, ses);
  assert.throws(() => world.enterZone(store, ses, 'zon_captain_square'), /SESSION_NOT_ACTIVE/);
  store.close();
});

test('§020 friend approval requires the RECEIVING child\'s parent', () => {
  const store = new Store(tmp());
  const a = child(store, 8, 'Ava'); const b = child(store, 9, 'Ben');
  social.requestFriend(store, a.player_id, b.player_id);
  assert.throws(() => social.approveFriend(store, a.par, b.player_id, a.player_id), /UNAUTHORIZED/);
  assert.throws(() => social.approveFriend(store, b.player_id, b.player_id, a.player_id), /UNAUTHORIZED/);
  assert.equal(social.approveFriend(store, b.par, b.player_id, a.player_id), 'APPROVED');
  store.close();
});

test('§012 parent EMOTES_ONLY policy blocks café presets (and negative control)', () => {
  const store = new Store(tmp());
  const c = child(store, 10);
  parent.setPolicy(store, c.par, c.subject_id, { communication:'EMOTES_ONLY' });
  const ses = session.startSession(store, c.subject_id, c.player_id);
  world.enterZone(store, ses, 'zon_lion_gate');
  world.enterZone(store, ses, 'zon_lion_cafe');
  cafe.enterCafe(store, ses);
  assert.throws(() => cafe.sendPreset(store, ses, 'p_hello', 'ply_synth_leo'), /COMMUNICATION_MODE_NOT_ALLOWED/);
  // NEGATIVE CONTROL (§068): with permissive policy the same call succeeds —
  // proving the block above came from the policy, not from broken plumbing.
  parent.setPolicy(store, c.par, c.subject_id, { communication:'STRUCTURED_MESSAGES' });
  const ok = cafe.sendPreset(store, ses, 'p_hello', 'ply_synth_leo');
  assert.equal(ok.delivered_to, 'Leo');
  store.close();
});

test('§006 public profile never leaks subject identity or band', () => {
  const store = new Store(tmp());
  const c = child(store, 8, 'Mini');
  avatar.saveAvatar(store, c.player_id, { fur:'snow', mane:'star', outfit:'artist', accessory:'none', expression:'happy' });
  const pub = identity.publicProfile(store, c.player_id);
  const s = JSON.stringify(pub);
  assert.ok(!s.includes('sub_'), 'subject_id must not leak');
  assert.ok(!s.includes('band'), 'age band must not leak');
  assert.ok(!s.includes(c.par), 'parent must not leak');
  store.close();
});

test('§051 authorization: only linked parent can set policy', () => {
  const store = new Store(tmp());
  const c = child(store, 8);
  const stranger = parent.createParent(store);
  assert.throws(() => parent.setPolicy(store, stranger, c.subject_id, { play:false }), /UNAUTHORIZED/);
  store.close();
});

test('§082 single-writer: second writer on same store is refused', () => {
  const dir = tmp();
  const a = new Store(dir);
  assert.throws(() => new Store(dir), /OWNERSHIP_CONFLICT/);
  a.close();
  const store2 = new Store(dir); store2.close(); // clean handover after close
});

test('§072 hostile avatar content is rejected as data, never becomes state', () => {
  const store = new Store(tmp());
  const c = child(store, 8);
  assert.throws(() => avatar.saveAvatar(store, c.player_id, { fur:'<script>alert(1)</script>', mane:'wild', outfit:'explorer', accessory:'none', expression:'happy' }), /INVALID_AVATAR_ITEM/);
  assert.equal(store.state.avatars[c.player_id], undefined);
  store.close();
});
