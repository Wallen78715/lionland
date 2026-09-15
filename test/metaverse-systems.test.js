// WAVES 5/14/15 batteries — inventory, world events (anti-FOMO), workshop.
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
const inventory = require('../src/core/inventory');
const workshop = require('../src/core/workshop');
const worldevents = require('../src/core/worldevents');
const presence = require('../src/core/presence');
const DAY = { now: 500000 };

// WAVE 30 independent populations
const EXPECTED_COMPONENTS = ['cmp_star','cmp_leaf','cmp_shell','cmp_lantern','cmp_flower','cmp_pawprint'];
const EXPECTED_ITEMS = ['itm_shell_of_one_note','itm_garden_basket','itm_band_ribbon'];

function child(store, name='Nova', age=8){
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  return { par, ...c, ...e };
}

test('WAVE 30: inventory + workshop populations match independent expectations', () => {
  assert.deepEqual(Object.keys(inventory.ITEMS).sort(), [...EXPECTED_ITEMS].sort());
  assert.deepEqual(Object.keys(workshop.COMPONENTS).sort(), [...EXPECTED_COMPONENTS].sort());
  assert.equal(inventory.COMMERCE.status, 'OFF');
});

test('inventory: ownership derives from canonical badges — unowned items cannot be held, held state is transient', () => {
  const store = new Store(new MemoryDriver());
  const w = child(store);
  assert.deepEqual(inventory.owned(store, w.player_id), []);
  assert.throws(() => inventory.hold(store, w.session_id, 'itm_garden_basket'), /ITEM_NOT_OWNED/);
  assert.throws(() => inventory.hold(store, w.session_id, 'itm_forged'), /UNKNOWN_ITEM/);
  // earn the badge canonically → the item appears; no mint API exists
  store.emit('PROGRESS_GRANTED', w.player_id, 'system', { player_id:w.player_id, grant_id:'g1', stars:0, badge:'garden_grower' });
  assert.equal(inventory.ownsItem(store, w.player_id, 'itm_garden_basket'), true);
  assert.match(inventory.hold(store, w.session_id, 'itm_garden_basket').line, /sunfruit/);
  assert.equal(inventory.held(store, w.session_id), 'itm_garden_basket');
  // non-holdable refuses; second child sees none of it
  store.emit('PROGRESS_GRANTED', w.player_id, 'system', { player_id:w.player_id, grant_id:'g2', stars:0, badge:'made_music_together' });
  assert.throws(() => inventory.hold(store, w.session_id, 'itm_band_ribbon'), /ITEM_NOT_HOLDABLE/);
  const b = child(store, 'Miro', 6);
  assert.deepEqual(inventory.owned(store, b.player_id), [], 'sibling owns nothing despite Nova having earned two items');
  assert.equal(inventory.ownsItem(store, b.player_id, 'itm_garden_basket'), false);
  assert.equal(inventory.ownsItem(store, b.player_id, 'itm_band_ribbon'), false);
  assert.throws(() => inventory.hold(store, b.session_id, 'itm_garden_basket'), /ITEM_NOT_OWNED/);
  // held dies with the session
  session.parentTerminate(store, w.par, w.session_id);
  assert.equal(store.state.held[w.session_id], undefined);
  store.close();
});

test('THE LION LANTERN MOMENT: always available (no FOMO), repeatable, grants a memory not a prize, participation is transient', () => {
  const dir = fs.mkdtempSync('/tmp/ll-event-');
  let store = new Store(new FsDriver(dir));
  const w = child(store);
  const avail = worldevents.available(store, w.session_id);
  assert.equal(avail[0].event_id, 'evt_lantern_moment');
  assert.equal(avail[0].no_fomo, true);
  assert.equal(worldevents.EVENTS.evt_lantern_moment.availability, 'ALWAYS_AVAILABLE_NO_FOMO');
  assert.throws(() => worldevents.join(store, w.session_id, 'evt_lantern_moment'), /TOO_FAR_AWAY/);
  move.walkTo(store, w.session_id, 'spot_stage_steps');
  worldevents.join(store, w.session_id, 'evt_lantern_moment');
  assert.throws(() => worldevents.join(store, w.session_id, 'evt_lantern_moment'), /ALREADY_IN_EVENT/);
  // leaving WITHOUT participating grants nothing and punishes nothing
  const bail = worldevents.leave(store, w.session_id);
  assert.equal(bail.participated, false);
  assert.equal((store.state.progress[w.player_id]?.badges ?? []).includes('lantern_memory'), false);
  // do it again — it is always there
  worldevents.join(store, w.session_id, 'evt_lantern_moment');
  worldevents.participate(store, w.session_id);
  const done = worldevents.leave(store, w.session_id);
  assert.equal(done.participated, true);
  assert.match(done.close, /whenever you like/);
  assert.ok(store.state.progress[w.player_id].badges.includes('lantern_memory'));
  assert.equal(store.state.progress[w.player_id].stars, 0, 'a memory, not a prize');
  // repeat: idempotent grant, no farming
  worldevents.join(store, w.session_id, 'evt_lantern_moment');
  worldevents.participate(store, w.session_id);
  worldevents.leave(store, w.session_id);
  assert.equal(store.state.progress[w.player_id].badges.filter(b=>b==='lantern_memory').length, 1);
  assert.ok(store.state.progress[w.player_id].grants[`grant_${w.player_id}_lantern_memory`], 'deterministic canonical grant key (not farmable)');
  assert.equal(Object.keys(store.state.progress[w.player_id].grants).filter(k=>k.includes('lantern')).length, 1);
  // transient participation never survives restart
  move.walkTo(store, w.session_id, 'spot_stage_steps');
  worldevents.join(store, w.session_id, 'evt_lantern_moment');
  session.parentTerminate(store, w.par, w.session_id);
  store.close(); store = new Store(new FsDriver(dir));
  assert.deepEqual(store.state.events2, {});
  assert.ok(store.state.progress[w.player_id].badges.includes('lantern_memory')); // durable memory stays
  store.close();
});

test('CREATOR WORKSHOP: closed components, closed title vocabulary, owner isolation, persistence, never canon', () => {
  const dir = fs.mkdtempSync('/tmp/ll-workshop-');
  let store = new Store(new FsDriver(dir));
  const w = child(store);
  world.enterZone(store, w.session_id, 'zon_lion_cafe');
  assert.throws(() => workshop.save(store, w.session_id, { pieces:[{component_id:'cmp_star',x:0,y:0}], title_words:['Sunny'] }), /TOO_FAR_AWAY/);
  move.walkTo(store, w.session_id, 'spot_table');
  // injection surfaces are closed: unknown component, off-grid, free-text title all refuse
  assert.throws(() => workshop.save(store, w.session_id, { pieces:[{component_id:'<script>',x:0,y:0}], title_words:['Sunny'] }), /UNKNOWN_COMPONENT/);
  assert.throws(() => workshop.save(store, w.session_id, { pieces:[{component_id:'cmp_star',x:99,y:0}], title_words:['Sunny'] }), /OFF_GRID/);
  assert.throws(() => workshop.save(store, w.session_id, { pieces:[{component_id:'cmp_star',x:0,y:0}], title_words:['my phone is 5550100'] }), /UNKNOWN_TITLE_WORD/);
  assert.throws(() => workshop.save(store, w.session_id, { pieces:[], title_words:['Sunny'] }), /EMPTY_CREATION/);
  const many = Array.from({length:13},()=>({component_id:'cmp_leaf',x:0,y:0}));
  assert.throws(() => workshop.save(store, w.session_id, { pieces:many, title_words:['Sunny'] }), /TOO_MANY_PIECES/);
  // a real creation
  const r = workshop.save(store, w.session_id, { pieces:[{component_id:'cmp_star',x:1,y:1},{component_id:'cmp_lantern',x:2,y:2}], title_words:['Starry','Harbor'] });
  assert.equal(r.title, 'Starry Harbor');
  assert.equal(r.canon, false);
  assert.equal(workshop.mine(store, w.player_id).length, 1);
  // sibling isolation: another child sees nothing and cannot delete it
  const b = child(store, 'Miro', 6);
  world.enterZone(store, b.session_id, 'zon_lion_cafe');
  move.walkTo(store, b.session_id, 'spot_table');
  assert.deepEqual(workshop.mine(store, b.player_id), []);
  assert.throws(() => workshop.remove(store, b.session_id, r.saved), /UNKNOWN_CREATION/);
  // durable across restart; owner can delete
  session.parentTerminate(store, w.par, w.session_id);
  store.close(); store = new Store(new FsDriver(dir));
  assert.equal(workshop.mine(store, w.player_id)[0].title, 'Starry Harbor');
  assert.equal(workshop.mine(store, w.player_id)[0].canon, false, 'child creation is never Lion Land canon');
  store.close();
});
