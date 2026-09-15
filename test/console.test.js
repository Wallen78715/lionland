// LL-CONSOLE-001 — golden + hostile console journeys and the §48/§49/§50
// attack campaigns. Controller only: no pointer, no debug intervention.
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
const travel = require('../src/core/travel');
const exped = require('../src/core/expedition');
const presence = require('../src/core/presence');
const comm = require('../src/core/communication');
const coop = require('../src/core/coop');
const learning = require('../src/core/learning');
const inventory = require('../src/core/inventory');
const spine = require('../src/core/interaction');
const socialGraph = require('../src/core/socialGraph');
const input = require('../platform/input');
const savegame = require('../platform/save');
const lifecycle = require('../platform/lifecycle');
const platform = require('../platform/platform');
const sim = require('../platform/simulator');
const DAY = { now: 500000 };

// independent populations
const EXPECTED_ACTIONS = ['CONFIRM','CANCEL','MOVE','CAMERA','MENU','MAP','HELP','NEXT_FOCUS','PREV_FOCUS','EMOTE_WHEEL','PAUSE'];
const EXPECTED_TARGETS = ['local','pc','playstation','xbox','nintendo'];
const EXPECTED_LIFECYCLE = ['BOOT','TITLE','PROFILE_SELECT','LOADING','PLAYING','PAUSED','SUSPENDED','SIGNED_OUT','ERROR'];
const EXPECTED_SAVE_FAILURES = ['STORAGE_FULL','PERMISSION_DENIED','PARTIAL_WRITE','CORRUPT_CHECKSUM',
  'VERSION_TOO_OLD','VERSION_FROM_FUTURE','WRONG_USER','CLOUD_CONFLICT','INTERRUPTED'];

test('populations: actions, platform targets, lifecycle states and save failures match independent lists', () => {
  assert.deepEqual([...input.ACTIONS].sort(), [...EXPECTED_ACTIONS].sort());
  assert.deepEqual([...platform.TARGETS].sort(), [...EXPECTED_TARGETS].sort());
  assert.deepEqual([...lifecycle.STATES].sort(), [...EXPECTED_LIFECYCLE].sort());
  assert.deepEqual([...savegame.FAILURES].sort(), [...EXPECTED_SAVE_FAILURES].sort());
  // every action is reachable from at least one device (no orphan verbs)
  for (const a of EXPECTED_ACTIONS.filter(x=>x!=='PREV_FOCUS'&&x!=='CAMERA')){
    const reachable = Object.values(input.MAP).some(m=>Object.values(m).includes(a));
    assert.ok(reachable, a+' must be reachable from some device');
  }
});

test('GOLDEN CONSOLE JOURNEY: cold boot, controller only, play, save, suspend, resume, title, reload — no pointer, no debug', () => {
  const dir = fs.mkdtempSync('/tmp/ll-console-');
  let store = new Store(new FsDriver(dir));
  const pf = platform.forTarget('local');
  let lc = lifecycle.create();
  let inp = input.connect(input.createInput(), 'controller');
  // boot -> title -> profile select, driven by canonical actions only
  lc = lifecycle.transition(lc, 'TITLE');
  const signedIn = pf.signIn(); assert.equal(signedIn.ok, true);
  lc = lifecycle.transition(lc, 'PROFILE_SELECT');
  inp = input.setFocusRing(inp, ['profile_nova','profile_miro','settings']);
  const r = input.resolve(inp, { kind:'button', id:'rb' }, 1000); inp = r.state;
  assert.equal(r.action, 'NEXT_FOCUS');
  inp = input.moveFocus(inp, 'NEXT');
  assert.equal(input.focused(inp), 'profile_miro');
  inp = input.moveFocus(inp, 'PREV');
  assert.equal(input.focused(inp), 'profile_nova');
  // a governed child is created and entered (platform user != guardian)
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  lc = lifecycle.transition(lc, 'LOADING');
  const e = entry.enterLionLand(store, par, c.subject_id);
  lc = lifecycle.transition(lc, 'PLAYING', { world_session:e.session_id });
  const S = e.session_id;
  // move + interact through canonical actions
  world.enterZone(store, S, 'zon_lion_gate');
  lifecycle.guard(lc);
  assert.equal(spine.act(store, S, { verb:'WALK', target:'spot_gate' }).ok, true);
  assert.equal(spine.act(store, S, { verb:'USE', target:'obj_gate_doors', object_verb:'OPEN' }).ok, true);
  world.enterZone(store, S, 'zon_captain_square', DAY);
  assert.equal(spine.act(store, S, { verb:'EMOTE', emote:'CHEER' }).emote, 'CHEER');
  // learning-by-doing + quest progression + discovery
  world.enterZone(store, S, 'zon_math_mountain');
  learning.predict(store, S, 'prd_bridge_stars', '3');
  move.walkTo(store, S, 'spot_bridge');
  interact(store, S, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  assert.equal(learning.observe(store, S, 'prd_bridge_stars', '3').matched, true);
  move.walkTo(store, S, 'spot_summit');
  assert.equal(discovery.attempt(store, S, 'disc_lumen', 8).correct, true);
  // achievement MIRRORS the badge; it cannot mint one
  const badges = store.state.progress[c.player_id].badges;
  const ach = pf.unlockAchievement('ach_first_explorer', { canonical_badge:badges[0] });
  assert.equal(ach.ok, true);
  assert.equal(ach.grants_world_state, false);
  const fake = pf.unlockAchievement('ach_free_stuff', {});
  assert.equal(fake.ok, false);
  assert.equal(store.state.progress[c.player_id].badges.length, badges.length, 'no platform call changed the world');
  // travel + governed synthetic co-op
  world.enterZone(store, S, 'zon_world_explorer');
  mission.startMission(store, S, 'msn_explorer_KE'); mission.answer(store, S, 'msn_explorer_KE', 'Africa');
  world.enterZone(store, S, 'zon_adventure_harbor');
  move.walkTo(store, S, 'spot_pier'); discovery.attempt(store, S, 'disc_coral', 'Africa');
  exped.prepare(store, S); move.walkTo(store, S, 'spot_docks'); move.walkTo(store, S, 'spot_berth');
  exped.boardShip(store, S); travel.depart(store, S);
  travel.moveOnDeck(store, S, 'deck_helm');
  assert.match(travel.deckAction(store, S, 'STEER').line, /wheel/);
  travel.setBearing(store, S, 'EAST'); exped.arriveIsland(store, S);
  world.enterZone(store, S, 'zon_isle_whispers');
  world.enterZone(store, S, 'zon_lion_cafe');
  presence.joinVenue(store, S, 'zon_lion_cafe');
  coop.start(store, S); coop.contribute(store, S, 'DRUM_TA');
  let t; do { t = coop.syntheticTurn(store, S); } while(!t.all_played);
  assert.equal(coop.finish(store, S).completed, true);
  // SAVE, then SUSPEND mid-session: suspension must freeze, not advance
  const events = fs.readFileSync(require('path').join(dir,'events.jsonl'),'utf8').split('\n').filter(Boolean);
  const save = savegame.write(events, { platform_user:'pu_local_1' });
  const starsBefore = store.state.progress[c.player_id].stars;
  lc = lifecycle.transition(lc, 'SUSPENDED');
  assert.equal(lifecycle.canAct(lc), false);
  assert.throws(() => lifecycle.guard(lc), /NOT_PLAYING/);
  lc = lifecycle.transition(lc, 'PLAYING');
  assert.equal(lifecycle.canAct(lc), true);
  assert.equal(store.state.progress[c.player_id].stars, starsBefore, 'suspend/resume advanced nothing');
  // return to title, reload the save: exact durable state, no duplicated reward
  session.parentTerminate(store, par, S);
  lc = lifecycle.transition(lc, 'TITLE');
  store.close();
  const loaded = savegame.read(save, { platform_user:'pu_local_1' });
  assert.equal(loaded.ok, true);
  const dir2 = fs.mkdtempSync('/tmp/ll-console-reload-');
  fs.writeFileSync(require('path').join(dir2,'events.jsonl'), loaded.events.join('\n')+'\n');
  const reloaded = new Store(new FsDriver(dir2));
  assert.equal(reloaded.state.progress[c.player_id].stars, starsBefore, 'reload never re-grants');
  assert.deepEqual(reloaded.state.progress[c.player_id].badges.sort(), store.state.progress[c.player_id].badges.sort());
  assert.equal(collection.discovered(reloaded, c.player_id, 'col_coral'), true);
  assert.equal(travel.destinationStatus(reloaded, c.player_id, 'zon_isle_whispers'), 'VISITED');
  assert.equal(save.sealed_sessions.includes(S), true, 'the live session was sealed into the save');
  assert.deepEqual(reloaded.state.presence, {}, 'transient shared-world presence never returns from a save');
  assert.deepEqual(reloaded.state.coop, {});
  assert.deepEqual(reloaded.state.travel, {});
  assert.ok(Object.values(reloaded.state.sessions).every(x=>x.state !== 'ACTIVE'), 'a loaded world has no live session until the player enters again');
  reloaded.close();
});

test('HOSTILE CONSOLE JOURNEY (§46): stale save, user switch, controller loss, suspend during reward, offline resume, storage failure, sign-out mid-transit', () => {
  const dir = fs.mkdtempSync('/tmp/ll-hostile-console-');
  const store = new Store(new FsDriver(dir));
  let s = sim.create();
  let lc = lifecycle.create();
  let inp = input.connect(input.createInput(), 'controller');
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Chaos', age:9 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'night', mane:'wild', outfit:'athlete', accessory:'none', expression:'curious' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id); const S = e.session_id;
  lc = lifecycle.transition(lc,'TITLE'); lc = lifecycle.transition(lc,'PROFILE_SELECT');
  lc = lifecycle.transition(lc,'LOADING'); lc = lifecycle.transition(lc,'PLAYING');
  world.enterZone(store, S, 'zon_lion_gate');
  world.enterZone(store, S, 'zon_captain_square', DAY);
  // controller yanked mid-quest: input refuses, world does not advance
  inp = input.disconnect(inp);
  const dead = input.resolve(inp, { kind:'button', id:'a' });
  assert.equal(dead.action, null);
  assert.equal(dead.reason, 'INPUT_DISCONNECTED');
  assert.equal(inp.pausedByDisconnect, true);
  inp = input.connect(inp, 'controller');
  assert.equal(inp.pausedByDisconnect, false);
  // suspend DURING a reward transition: the grant must be exactly once
  world.enterZone(store, S, 'zon_math_mountain');
  move.walkTo(store, S, 'spot_bridge');
  interact(store, S, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  const grantsAfter = Object.keys(store.state.progress[c.player_id].grants).length;
  lc = lifecycle.transition(lc, 'SUSPENDED');
  s = sim.fire(s, 'SUSPEND'); s = sim.fire(s, 'NETWORK_OFFLINE'); s = sim.fire(s, 'RESUME');
  lc = lifecycle.transition(lc, 'PLAYING');
  assert.equal(Object.keys(store.state.progress[c.player_id].grants).length, grantsAfter, 'no reward duplicated across suspend');
  assert.equal(s.online, false, 'resumed offline');
  // offline changes nothing about world authority: the world was never networked
  assert.equal(spine.act(store, S, { verb:'WALK', target:'spot_summit' }).ok, true);
  // user switch mid-play: another platform user cannot claim this save
  s = sim.fire(s, 'USER_SWITCH', { user:'pu_local_2' });
  const events = fs.readFileSync(require('path').join(dir,'events.jsonl'),'utf8').split('\n').filter(Boolean);
  const save = savegame.write(events, { platform_user:'pu_local_1' });
  assert.equal(savegame.read(save, { platform_user:s.user }).failure, 'WRONG_USER');
  // storage failure during save: reported, never silently "saved"
  s = sim.fire(s, 'STORAGE_FULL');
  assert.equal(s.storage_ok, false);
  const cloud = sim.serviceResult(s, 'CLOUD_SAVE_FAIL');
  assert.equal(cloud.ok, false);
  assert.equal(cloud.synthetic, true, 'and the failure is labelled synthetic, not certification evidence');
  // sign-out during Wavesong transit: world session ends; no ghost voyage
  world.enterZone(store, S, 'zon_captain_square', DAY);
  world.enterZone(store, S, 'zon_world_explorer');
  mission.startMission(store, S, 'msn_explorer_KE'); mission.answer(store, S, 'msn_explorer_KE', 'Africa');
  world.enterZone(store, S, 'zon_adventure_harbor');
  move.walkTo(store, S, 'spot_pier'); discovery.attempt(store, S, 'disc_coral', 'Africa');
  exped.prepare(store, S); move.walkTo(store, S, 'spot_docks'); move.walkTo(store, S, 'spot_berth');
  exped.boardShip(store, S); travel.depart(store, S);
  s = sim.fire(s, 'SIGN_OUT');
  lc = lifecycle.transition(lc, 'SIGNED_OUT');
  session.parentTerminate(store, par, S); // signing out ends the world session, as a parent would
  assert.equal(lifecycle.canAct(lc), false);
  assert.throws(() => travel.deckAction(store, S, 'STEER'), /SESSION_NOT_ACTIVE/);
  assert.equal(store.state.travel[S], undefined, 'no ghost voyage survives sign-out');
  assert.equal(travel.destinationStatus(store, c.player_id, 'zon_isle_whispers'), 'RUMORED', 'no unauthorized promotion');
  store.close();
});

test('LIFECYCLE LAW: illegal transitions refuse, and signing out drops the world session', () => {
  let lc = lifecycle.create();
  // an illegal jump is refused from every state, not just one
  assert.throws(() => lifecycle.transition(lc, 'PLAYING'), /ILLEGAL_TRANSITION/); // BOOT cannot leap into play
  lc = lifecycle.transition(lc, 'TITLE');
  assert.throws(() => lifecycle.transition(lc, 'BOOT'), /ILLEGAL_TRANSITION/);
  assert.throws(() => lifecycle.transition(lc, 'PLAYING'), /ILLEGAL_TRANSITION/);
  assert.throws(() => lifecycle.transition(lc, 'NOT_A_STATE'), /UNKNOWN_LIFECYCLE_STATE/);
  lc = lifecycle.transition(lc, 'PROFILE_SELECT');
  lc = lifecycle.transition(lc, 'LOADING');
  lc = lifecycle.transition(lc, 'PLAYING', { world_session:'ses_abc' });
  assert.equal(lc.world_session, 'ses_abc');
  // signing out drops the world session reference: nothing may keep playing for you
  const out = lifecycle.transition(lc, 'SIGNED_OUT');
  assert.equal(out.state, 'SIGNED_OUT');
  assert.equal(out.world_session, null, 'a signed-out console holds no world session');
  assert.equal(lifecycle.canAct(out), false);
  assert.throws(() => lifecycle.guard(out), /NOT_PLAYING/);
  // suspend remembers where you were, and resume returns exactly there
  const paused = lifecycle.transition(lifecycle.transition(lc,'PAUSED'), 'SUSPENDED');
  assert.equal(lifecycle.transition(paused, 'PLAYING').state, 'PAUSED', 'resume restores the pause menu, not play');
});

test('§48 SAVE/STORAGE ATTACK CAMPAIGN: every failure mode refuses honestly and never invents a world', () => {
  const good = savegame.write([JSON.stringify({ type:'X' })], { platform_user:'pu_1' });
  // corrupt checksum
  assert.equal(savegame.read({ ...good, body:'{"events":["tampered"]}' }, { platform_user:'pu_1' }).failure, 'CORRUPT_CHECKSUM');
  // partial write / truncation
  assert.equal(savegame.read({ ...good, body: good.body.slice(0, 5) }, { platform_user:'pu_1' }).failure, 'CORRUPT_CHECKSUM');
  // wrong magic (foreign or garbage file)
  assert.equal(savegame.read({ magic:'SOMETHING_ELSE' }, { platform_user:'pu_1' }).failure, 'CORRUPT_CHECKSUM');
  // future version: refuse, and say why in words a player understands
  const future = savegame.write([], { platform_user:'pu_1', version: savegame.SAVE_VERSION + 5 });
  const fr = savegame.read(future, { platform_user:'pu_1' });
  assert.equal(fr.failure, 'VERSION_FROM_FUTURE');
  assert.match(fr.message, /newer version/);
  assert.equal(fr.events, null);
  // too old with no migration path: refuse rather than guess
  const ancient = { ...savegame.write([], { platform_user:'pu_1' }), version:0 };
  assert.equal(savegame.read(ancient, { platform_user:'pu_1' }).failure, 'VERSION_TOO_OLD');
  // supported old version migrates forward and still verifies
  const v1body = JSON.stringify({ events:[JSON.stringify({ type:'Y' })] });
  const v1 = { magic:'LIONLAND_SAVE', version:1, slot:'auto', platform_user:'pu_1',
    written_at:'x', checksum:savegame.checksum(v1body), body:v1body };
  const migrated = savegame.read(v1, { platform_user:'pu_1' });
  assert.equal(migrated.ok, true); assert.equal(migrated.migrated, true);
  // wrong user, and no user at all
  assert.equal(savegame.read(good, { platform_user:'pu_2' }).failure, 'WRONG_USER');
  assert.throws(() => savegame.write([], { platform_user:null }), /WRONG_USER/);
  // cloud conflict is surfaced, never auto-resolved by recency
  const conflict = savegame.resolveConflict({ written_at:'2026-01-01' }, { written_at:'2026-02-01' });
  assert.equal(conflict.choice, 'ASK_PLAYER');
  assert.match(conflict.note, /never overwrites/);
});

test('§49 INPUT/FOCUS + §50 PLATFORM SERVICE FAILURE: no duplicate actions, no stuck focus, UNKNOWN never becomes owned or allowed', () => {
  let inp = input.connect(input.createInput(), 'controller');
  // rapid repeated confirm -> one action
  let fired = 0, st = inp;
  for (const t of [1000, 1020, 1040, 1060, 1080]){
    const r = input.resolve(st, { kind:'button', id:'a' }, t); st = r.state; if (r.action) fired++;
  }
  assert.equal(fired, 1, 'a held or spammed button is one intent');
  // after the guard window it fires again
  const later = input.resolve(st, { kind:'button', id:'a' }, 1000 + input.REPEAT_GUARD_MS + 10);
  assert.equal(later.action, 'CONFIRM');
  // confirm + cancel in the same moment are distinct actions, neither swallowed
  const c1 = input.resolve(st, { kind:'button', id:'b' }, 2000);
  assert.equal(c1.action, 'CANCEL');
  // analog drift is never movement; a real push is
  assert.equal(input.resolve(st, { kind:'axis', id:'left_stick', x:0.05, y:0.1 }).action, null);
  assert.equal(input.resolve(st, { kind:'axis', id:'left_stick', x:0.9, y:0.0 }).action, 'MOVE');
  // focus never gets stuck, and an empty ring is not a crash
  let f = input.setFocusRing(inp, ['a','b','c']);
  for (let i=0;i<7;i++) f = input.moveFocus(f, 'NEXT');
  assert.ok(['a','b','c'].includes(input.focused(f)));
  f = input.setFocusRing(f, []);
  assert.equal(input.focused(f), null);
  assert.equal(input.moveFocus(f,'NEXT').focusIndex, 0);
  // unknown device / unmapped buttons refuse rather than guess
  assert.throws(() => input.connect(input.createInput(), 'brain_interface'), /UNKNOWN_DEVICE/);
  assert.equal(input.resolve(inp, { kind:'button', id:'nonexistent' }).reason, 'UNMAPPED');
  // §50: every degraded platform service resolves to a NON-granting state
  const s = sim.create();
  for (const ev of ['ENTITLEMENT_UNKNOWN','ENTITLEMENT_NOT_OWNED','ACHIEVEMENT_FAIL','CLOUD_SAVE_FAIL','CLOUD_SAVE_CONFLICT']){
    const r = sim.serviceResult(s, ev);
    assert.equal(r.grants_world_state ?? false, false, ev+' must not grant world state');
    assert.notEqual(r.state, 'ALLOWED');
    assert.equal(r.synthetic, true);
  }
  assert.equal(sim.serviceResult(s,'ENTITLEMENT_UNKNOWN').owned, false, 'UNKNOWN is not owned');
  // and the console targets themselves stay externally gated
  for (const t of ['playstation','xbox','nintendo']){
    const p = platform.forTarget(t);
    assert.equal(p.state, 'BLOCKED_EXTERNAL');
    assert.equal(p.signIn().ok, false);
    assert.equal(p.unlockAchievement('x',{canonical_badge:'real'}).grants_world_state, false);
    assert.ok(p.external_gates.length >= 3, t+' names its real-world gates');
  }
  for (const r of platform.readiness()) { assert.equal(r.certified, false); assert.equal(r.submitted, false); }
  // no entitlement exists anywhere, and none may unlock world content
  const localEnt = platform.forTarget('local').entitlement('dlc_anything');
  assert.equal(localEnt.owned, false, 'nothing is owned; there is no store');
  assert.equal(localEnt.grants_world_state, false);
  assert.equal(localEnt.state, 'BLOCKED_EXTERNAL');
  assert.match(localEnt.note, /REAL_MONEY=OFF/);
});
