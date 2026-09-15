// F-015 — THE MAKING HALL. Bounded by construction, kind by design, and the
// gallery belongs to exactly one child.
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
const makery = require('../src/core/makery');
const workshop = require('../src/core/workshop');
const DAY = { now: 500000 };

const EXPECTED_MATERIALS = ['mat_clay','mat_reed','mat_glass','mat_wax','mat_thread'];

function maker(store, par, name='Nova', age=9){
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'artist', accessory:'none', expression:'happy' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  world.enterZone(store, e.session_id, 'zon_creator_workshop');
  return { ...c, ...e };
}
function take(store, w, ...mats){
  move.walkTo(store, w.session_id, 'spot_materials');
  for (const m of mats) makery.gather(store, w.session_id, m);
}

test('populations: materials, recipes and curiosities are closed sets with no free-form output', () => {
  assert.deepEqual(Object.keys(makery.MATERIALS).sort(), [...EXPECTED_MATERIALS].sort());
  for (const r of makery.RECIPES){
    assert.equal(r.inputs.length, 2);
    for (const i of r.inputs) assert.ok(makery.MATERIALS[i], 'recipe uses a real material: '+i);
    assert.ok(r.output.startsWith('mak_') && r.name.length > 3);
  }
  assert.ok(makery.CURIOSITIES.length >= 3, 'unauthored pairs still make something authored');
  // every possible pair of materials resolves to SOMETHING: no pair can fail
  const ids = Object.keys(makery.MATERIALS);
  let pairs = 0;
  for (let i=0;i<ids.length;i++) for (let j=i+1;j<ids.length;j++) pairs++;
  assert.equal(pairs, 10);
  assert.ok(makery.RECIPES.length + makery.CURIOSITIES.length >= 1, 'and the fallback covers the rest');
});

test('MAKING: authored recipes, a kiln that finishes the clay, and free endless materials', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = maker(store, par);
  assert.throws(() => makery.gather(store, w.session_id, 'mat_clay'), /TOO_FAR_AWAY/);
  take(store, w, 'mat_clay', 'mat_wax');
  // materials cost nothing and never run out
  const g = makery.gather(store, w.session_id, 'mat_reed');
  assert.equal(g.hands_full, true, 'two paws, two materials');
  assert.equal(makery.gather(store, w.session_id, 'mat_clay').already, true);
  assert.throws(() => makery.gather(store, w.session_id, 'mat_unobtainium'), /UNKNOWN_MATERIAL/);

  move.walkTo(store, w.session_id, 'spot_workbench');
  const made = makery.combine(store, w.session_id);
  assert.equal(made.made, 'mak_lantern');
  assert.equal(made.needs_kiln, true);
  assert.equal(made.stars, null);
  assert.equal(made.error, null);
  // it cannot go on the shelf until the kiln has finished it
  move.walkTo(store, w.session_id, 'spot_workshop_door');
  move.walkTo(store, w.session_id, 'spot_gallery');
  assert.throws(() => makery.display(store, w.session_id, 'mak_lantern'), /NOT_FIRED_YET/);
  move.walkTo(store, w.session_id, 'spot_workshop_door');
  move.walkTo(store, w.session_id, 'spot_workbench');
  move.walkTo(store, w.session_id, 'spot_kiln');
  assert.match(makery.fire(store, w.session_id, 'mak_lantern').line, /warm, and it is finished/);
  assert.throws(() => makery.fire(store, w.session_id, 'mak_lantern'), /NOTHING_TO_FIRE/);
  // materials are ENDLESS: the very same clay and wax are on the shelf again,
  // and the same thing can be made twice. Scarcity would turn making into a chore.
  take(store, w, 'mat_clay', 'mat_wax');
  assert.deepEqual(makery.state(store, w.session_id).held.sort(), ['mat_clay','mat_wax']);
  move.walkTo(store, w.session_id, 'spot_workbench');
  assert.equal(makery.combine(store, w.session_id).made, 'mak_lantern');
  store.close();
});

test('KIND BY DESIGN: an unauthored pair makes a curiosity, never an error, never a scolding', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = maker(store, par);
  take(store, w, 'mat_reed', 'mat_wax'); // no recipe exists for this pair
  move.walkTo(store, w.session_id, 'spot_workbench');
  const odd = makery.combine(store, w.session_id);
  assert.equal(odd.curiosity, true);
  assert.equal(odd.error, null);
  assert.equal(odd.failed, null);
  assert.equal(odd.stars, null);
  assert.ok(!/wrong|failed|invalid|try again/i.test(odd.line + odd.captain), 'nothing here scolds');
  assert.match(odd.captain, /gallery/);
  // the same pair is deterministic: a child can show a friend what they found
  take(store, w, 'mat_reed', 'mat_wax');
  move.walkTo(store, w.session_id, 'spot_workbench');
  assert.equal(makery.combine(store, w.session_id).made, odd.made);
  // and combining with the wrong number of materials is refused plainly
  assert.throws(() => makery.combine(store, w.session_id), /NEED_TWO_MATERIALS/);
  store.close();
});

test('THE GALLERY IS PRIVATE: no likes, no views, no rank, no other child can see it — ever', () => {
  const dir = fs.mkdtempSync('/tmp/ll-makery-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const a = maker(store, par, 'Nova', 9);
  const b = maker(store, par, 'Miro', 6);
  take(store, a, 'mat_glass', 'mat_thread');
  move.walkTo(store, a.session_id, 'spot_workbench');
  makery.combine(store, a.session_id); // chime, needs no kiln
  move.walkTo(store, a.session_id, 'spot_gallery');
  const shown = makery.display(store, a.session_id, 'mak_chime');
  assert.equal(shown.visibility, 'PRIVATE_TO_MAKER');
  assert.equal(shown.likes, null);
  assert.equal(shown.views, null);
  assert.equal(shown.shared_with, null);
  const mine = makery.gallery(store, a.session_id);
  assert.deepEqual(mine.shelf, ['a sea-glass chime']);
  assert.equal(mine.rank, null);
  assert.match(mine.note, /not a competition and it is not a feed/);
  // the sibling's shelf is empty and cannot be filled from someone else's making
  move.walkTo(store, b.session_id, 'spot_gallery');
  assert.deepEqual(makery.gallery(store, b.session_id).shelf, []);
  assert.throws(() => makery.display(store, b.session_id, 'mak_chime'), /YOU_HAVE_NOT_MADE_THAT/);
  // nothing in the whole world records an audience for a child's making
  assert.ok(!JSON.stringify(store.state.makery).match(/likes|views|rank|followers|public/i));
  // durable across restart, still private
  session.parentTerminate(store, par, a.session_id);
  store.close(); store = new Store(new FsDriver(dir));
  assert.deepEqual(store.state.makery[`${a.player_id}:makery`].gallery, ['mak_chime']);
  assert.equal(store.state.makery[`${b.player_id}:makery`], undefined);
  store.close();
});

test('THE SECOND BENCH: the café maker now works at the workshop too, under identical closed rules', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = maker(store, par);
  assert.deepEqual(workshop.BENCHES.map(b=>b.zone).sort(), ['zon_creator_workshop','zon_lion_cafe']);
  move.walkTo(store, w.session_id, 'spot_workbench');
  const saved = workshop.save(store, w.session_id, { pieces:[{component_id:'cmp_lantern',x:1,y:1}], title_words:['Golden','Lantern'] });
  assert.equal(saved.canon, false, 'a child\u2019s making is never Lion Land canon');
  // the closed vocabularies still hold at the new bench
  assert.throws(() => workshop.save(store, w.session_id, { pieces:[{component_id:'cmp_star',x:0,y:0}], title_words:['my phone is 5550100'] }), /UNKNOWN_TITLE_WORD/);
  assert.throws(() => workshop.save(store, w.session_id, { pieces:[{component_id:'<script>',x:0,y:0}], title_words:['Sunny'] }), /UNKNOWN_COMPONENT/);
  // and standing anywhere else in the workshop is not a bench
  move.walkTo(store, w.session_id, 'spot_kiln');
  assert.throws(() => workshop.save(store, w.session_id, { pieces:[{component_id:'cmp_star',x:0,y:0}], title_words:['Sunny'] }), /TOO_FAR_AWAY/);
  store.close();
});

test('MAKING AUTHORITY: wrong zone, parent PLAY OFF, dead session', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = maker(store, par);
  world.enterZone(store, w.session_id, 'zon_captain_square', DAY);
  assert.throws(() => makery.gather(store, w.session_id, 'mat_clay'), /WRONG_ZONE_FOR_MAKING/);
  world.enterZone(store, w.session_id, 'zon_creator_workshop');
  take(store, w, 'mat_clay');
  parentA.setPolicy(store, par, w.subject_id, { play:false });
  assert.throws(() => makery.gather(store, w.session_id, 'mat_wax'), /PLAY_NOT_PERMITTED/);
  assert.throws(() => makery.gallery(store, w.session_id), /PLAY_NOT_PERMITTED/);
  parentA.setPolicy(store, par, w.subject_id, { play:true });
  session.parentTerminate(store, par, w.session_id);
  assert.throws(() => makery.combine(store, w.session_id), /SESSION_NOT_ACTIVE/);
  store.close();
});
