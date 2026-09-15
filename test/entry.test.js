// LL-F-002B — GOLDEN ENTRY JOURNEY + identity/authority/persistence proofs.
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
const wardrobe = require('../src/core/wardrobe');
const mission = require('../src/core/mission');
const { checkLionName } = require('../src/core/naming');

test('§6 naming policy: governed names, calm refusals, no identity leakage', () => {
  assert.equal(checkLionName('Nora the Brave').ok, true);
  assert.equal(checkLionName('X').reason, 'TOO_SHORT');
  assert.equal(checkLionName('nora@home.se').reason, 'CHARSET');
  assert.equal(checkLionName('Nora StupidPants').reason, 'POLICY');
  assert.equal(checkLionName('Elm Street Nora').reason, 'IDENTITY_LEAK');
  assert.ok(checkLionName('Ren\u00e9-L\u00e9o').ok, 'unicode letters welcome');
});

test('GOLDEN ENTRY JOURNEY: family → select child → create lion → persist → enter → gate → Captain → Square', () => {
  const dir = fs.mkdtempSync('/tmp/ll-entry-');
  let store = new Store(new FsDriver(dir));
  // authorized family with two synthetic children
  const par = parentA.createParent(store);
  const a = identity.createChildSubject(store, { displayName:'Nova', age:8 });
  const b = identity.createChildSubject(store, { displayName:'Miro', age:6 });
  parentA.linkParent(store, par, a.subject_id);
  parentA.linkParent(store, par, b.subject_id);
  assert.equal(entry.familyProfiles(store, par).length, 2);

  // profile selection is not authorization: an unlinked parent is refused
  const stranger = parentA.createParent(store);
  assert.throws(() => entry.enterLionLand(store, stranger, a.subject_id), /NOT_AUTHORIZED_FOR_PROFILE/);

  // no avatar yet → no world entry (§10)
  assert.throws(() => entry.enterLionLand(store, par, a.subject_id), /NO_AVATAR_YET/);

  // create + customize lion (authorized), duplicate save does not duplicate
  avatar.saveAvatarAuthorized(store, a.subject_id, a.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, 'SE');
  avatar.saveAvatarAuthorized(store, a.subject_id, a.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, 'SE');
  assert.equal(Object.keys(store.state.avatars).length, 1);

  // §12: one child cannot alter another child's avatar
  assert.throws(() => avatar.saveAvatarAuthorized(store, b.subject_id, a.player_id, { fur:'night' }, null), /UNAUTHORIZED_AVATAR_EDIT/);
  assert.throws(() => wardrobe.equip(store, b.subject_id, a.player_id, 'out_artist'), /UNAUTHORIZED_AVATAR_EDIT/);

  // enter Lion Land: authority chain creates the governed session
  const e = entry.enterLionLand(store, par, a.subject_id);
  assert.equal(e.arrival.kind, 'FIRST_VISIT');
  // the SAME lion created at entry is the identity walking through Lion Gate (§14)
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  move.walkTo(store, e.session_id, 'spot_gate');
  interact(store, e.session_id, 'obj_gate_doors', 'OPEN');
  world.enterZone(store, e.session_id, 'zon_captain_square');
  assert.equal(store.state.sessions[e.session_id].player_id, a.player_id);
  assert.equal(store.state.avatars[a.player_id].look.fur, 'copper');

  // continue into the existing golden journey far enough to earn the badge
  world.enterZone(store, e.session_id, 'zon_math_mountain');
  move.walkTo(store, e.session_id, 'spot_bridge');
  interact(store, e.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });

  // §13: possession ≠ authorization — earned scarf equips, concept parka refuses
  assert.equal(wardrobe.equip(store, a.subject_id, a.player_id, 'acc_scarf_of_stars').equipped, 'acc_scarf_of_stars');
  assert.throws(() => wardrobe.equip(store, a.subject_id, a.player_id, 'out_polar_parka'), /EQUIP_REFUSED:NOT_AVAILABLE/);
  // Miro has no badge → scarf refused for Miro
  avatar.saveAvatarAuthorized(store, b.subject_id, b.player_id, { fur:'sand', mane:'classic', outfit:'explorer', accessory:'none', expression:'happy' }, null);
  assert.throws(() => wardrobe.equip(store, b.subject_id, b.player_id, 'acc_scarf_of_stars'), /EQUIP_REFUSED:NOT_UNLOCKED/);

  // §12 persistence: restart corrupts nothing — avatar, equip, identity, session separation survive
  session.parentTerminate(store, par, e.session_id);
  store.close();
  store = new Store(new FsDriver(dir));
  assert.equal(store.state.avatars[a.player_id].look.fur, 'copper');
  assert.equal(store.state.avatars[a.player_id].equipped.accessory, 'acc_scarf_of_stars');
  assert.equal(store.state.avatars[b.player_id].look.fur, 'sand');
  // returning summary shows appropriate info only
  const sum = entry.returningSummary(store, a.subject_id);
  assert.equal(sum.missions_completed, 1);
  assert.ok(sum.badges.includes('first_explorer'));
  assert.ok(!('streak' in sum) && !('missed' in sum), 'no FOMO mechanics');
  const again = entry.enterLionLand(store, par, a.subject_id);
  assert.equal(again.arrival.kind, 'RETURNING');
  store.close();
});
