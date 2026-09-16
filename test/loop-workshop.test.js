// LL-SUPERBUILD §012 — PLAYABLE CREATION LOOP.
// A CHILD-CREATED OBJECT MAY CREATE PLAY. IT MAY NOT CREATE AUTHORITY.
// Closed vocabularies are a SAFETY PROPERTY: no free text, no PII.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');

function childAtBench(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_creator_workshop'); c.ui.walk('spot_workbench');
  return c;
}
const last = c => c.toasts[c.toasts.length-1] || '';

test('DISCOVER — the workbench is offered only where a bench actually is', () => {
  const c = childAtBench();
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  const bar = app.slice(app.indexOf('function contextBar()'), app.indexOf('/* ---------- views'));
  assert.match(bar, /b\.zone === zoneNow\(\) && b\.spot === here/,
    'the bench must be matched by zone AND spot');
  assert.ok(c.L.workshop.BENCHES.some(b => b.zone === 'zon_creator_workshop' && b.spot === 'spot_workbench'));
  c.ui.myMakes();
  assert.match(last(c), /not made anything yet/i);
});

test('CREATE — shapes and a name, both from closed sets', () => {
  const c = childAtBench();
  c.ui.makeStart();
  assert.match(last(c), /clean workbench/i);
  c.ui.addPiece('cmp_lantern'); c.ui.addPiece('cmp_star');
  assert.match(last(c), /2 pieces so far/i);
  c.ui.addWord('Golden'); c.ui.addWord('Lantern');
  assert.match(last(c), /Golden Lantern/);
  c.ui.saveMake();
  assert.match(last(c), /You made/i);
  const mine = c.L.workshop.mine(c.app.store, c.app.player_id);
  assert.equal(mine.length, 1, 'the creation was not saved authoritatively');
  assert.match(mine[0].title, /Golden Lantern/);
});

test('NO FREE TEXT, NO PII — both vocabularies are closed', () => {
  const c = childAtBench();
  const src = fs.readFileSync('src/core/workshop.js','utf8');
  assert.match(src, /closed vocabulary: no free text, no PII/i);
  assert.equal(c.L.workshop.TITLE_WORDS.length, 16);
  assert.equal(Object.keys(c.L.workshop.COMPONENTS).length, 6);
  // the engine refuses anything outside them
  assert.throws(() => c.L.workshop.validate([{component_id:'cmp_hack',x:0,y:0}], ['Sunny']), /UNKNOWN_COMPONENT/);
  assert.throws(() => c.L.workshop.validate([{component_id:'cmp_star',x:0,y:0}], ['Nova Smith']), /UNKNOWN_TITLE_WORD/);
  assert.throws(() => c.L.workshop.validate([{component_id:'cmp_star',x:0,y:0}], ['<script>']), /UNKNOWN_TITLE_WORD/);
  assert.throws(() => c.L.workshop.validate([{component_id:'cmp_star',x:0,y:0}], []), /BAD_TITLE_LENGTH/);
  // and the client offers only those words
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  assert.match(app, /L\.workshop\.TITLE_WORDS\.slice/, 'the client must offer only engine words');
  // Scope to the CREATION handlers. A whole-file scan matched the lion-name
  // input, which is a legitimate and unrelated field — an over-broad scan is
  // how a prohibition gets mistaken for a violation.
  const seg = app.slice(app.indexOf('  makeStart(){'), app.indexOf('  joinBand(){'));
  assert.ok(!/<input|prompt\(|contenteditable/i.test(seg),
    'free-text entry exists in the creation path');
  assert.match(seg, /L\.workshop\.save\(/, 'creation must go through the engine');
});

test('A CREATION MAY NOT CREATE AUTHORITY', () => {
  const c = childAtBench();
  c.ui.makeStart(); c.ui.addPiece('cmp_star'); c.ui.addWord('Brave'); c.ui.saveMake();
  const made = c.L.workshop.mine(c.app.store, c.app.player_id)[0];
  for (const k of ['grants','capability','permission','policy','authority','zone_id'])
    assert.equal(made[k], undefined, 'a creation carries '+k);
  // it cannot become an owned inventory item by existing
  assert.equal(c.L.inventory.owned(c.app.store, c.app.player_id).length, 0,
    'a creation minted an inventory item');
});

test('KIND REFUSALS — a child is never shown a code', () => {
  const c = childAtBench();
  c.ui.saveMake();                     assert.match(last(c), /workbench first/i);
  c.ui.makeStart(); c.ui.saveMake();   assert.match(last(c), /Add a shape/i);
  c.ui.addPiece('cmp_star'); c.ui.saveMake(); assert.match(last(c), /one to three words/i);
  for (const t of c.toasts) assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(t), 'code shown: '+t);
});

test('ISOLATION — a sibling sees none of it', () => {
  const c = childAtBench();
  c.ui.makeStart(); c.ui.addPiece('cmp_shell'); c.ui.addWord('Quiet'); c.ui.saveMake();
  const nova = c.app.player_id;
  assert.equal(c.L.workshop.mine(c.app.store, nova).length, 1);
  c.ui.switchExplorer();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Miro';
  c.ui.setAge(6); c.ui.thisIsMyLion(); c.ui.skipArrival();
  assert.deepEqual(c.L.workshop.mine(c.app.store, c.app.player_id), [],
    'a sibling saw another child\u2019s creations');
});

test('NEGATIVE CONTROL: the detector observes creation failing', () => {
  const c = childAtBench();
  const real = c.L.workshop.save;
  try {
    c.L.workshop.save = () => { throw new Error('EMPTY_CREATION'); };
    c.ui.makeStart(); c.ui.addPiece('cmp_star'); c.ui.addWord('Sunny'); c.ui.saveMake();
    assert.match(last(c), /Add a shape/i, 'a failed save did not surface');
    assert.equal(c.L.workshop.mine(c.app.store, c.app.player_id).length, 0);
  } finally { c.L.workshop.save = real; }
  c.ui.saveMake();
  assert.match(last(c), /You made/i, 'the fixture was not restored');
});
