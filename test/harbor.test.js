// Adventure Harbor + Coral (mechanics PROPOSED) — the discovery engine must
// generalize: second opportunity, different gate, different challenge kind.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const { FsDriver } = require('../src/core/driver-fs');
const identity = require('../src/core/identity');
const parentA = require('../src/core/parentAuthority');
const session = require('../src/core/session');
const world = require('../src/core/worldgraph');
const move = require('../src/core/movement');
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const mission = require('../src/core/mission');
const discovery = require('../src/core/discovery');
const collection = require('../src/core/collection');

test('CORAL AT THE HARBOR: geography-gated clue → pier encounter → wrong answer safe → discovery → Liondex → restart persists', () => {
  const dir = fs.mkdtempSync('/tmp/ll-harbor-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square');

  // harbor is genuinely OPEN now — the world admits explorers
  world.enterZone(store, e.session_id, 'zon_adventure_harbor');
  move.walkTo(store, e.session_id, 'spot_pier');
  // but Coral surfaces only for true explorers: no geography, no clue, no encounter
  assert.throws(() => discovery.attempt(store, e.session_id, 'disc_coral', 'Africa'), /NOT_ELIGIBLE_YET/);
  const dexBefore = collection.liondex(store, e.player_id).find(l=>l.lion_id==='col_coral');
  assert.equal(dexBefore.state, 'UNDISCOVERED');
  assert.ok(!JSON.stringify(dexBefore).includes('Coral'), 'silhouette leaks no name');

  // earn one country in World Explorer → eligibility flips
  world.enterZone(store, e.session_id, 'zon_world_explorer');
  mission.startMission(store, e.session_id, 'msn_explorer_KE');
  mission.answer(store, e.session_id, 'msn_explorer_KE', 'Africa');
  world.enterZone(store, e.session_id, 'zon_adventure_harbor');
  const clue = discovery.activeClue(store, e.session_id);
  assert.equal(clue.opportunity_id, 'disc_coral');
  move.walkTo(store, e.session_id, 'spot_pier');
  const enc = discovery.encounter(store, e.session_id, 'disc_coral');
  assert.ok(!('answer' in enc.challenge));
  const miss = discovery.attempt(store, e.session_id, 'disc_coral', 'Europe');
  assert.equal(miss.correct, false);
  assert.equal(collection.discovered(store, e.player_id, 'col_coral'), false);
  const hit = discovery.attempt(store, e.session_id, 'disc_coral', 'Africa');
  assert.equal(hit.correct, true);
  assert.match(hit.captain_reaction, /harbor lion/);
  const dex = collection.liondex(store, e.player_id).find(l=>l.lion_id==='col_coral');
  assert.equal(dex.state, 'DISCOVERED');
  assert.equal(dex.name, 'Coral');
  // duplicate idempotent; restart persists
  assert.equal(discovery.attempt(store, e.session_id, 'disc_coral', 'Africa').grant.already, true);
  session.parentTerminate(store, par, e.session_id);
  store.close();
  store = new Store(new FsDriver(dir));
  assert.equal(collection.discovered(store, e.player_id, 'col_coral'), true);
  store.close();
});
