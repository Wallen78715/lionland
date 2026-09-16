// LL-SUPERBUILD §014 — GOVERNED LOCAL RELATIONSHIPS.
// A child cannot befriend anyone without a grown-up. A child CAN block without
// asking anyone. Local and synthetic throughout: no networking, none implied.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');

function childInCafe(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_lion_cafe');
  return c;
}
const last = c => c.toasts[c.toasts.length-1] || '';

test('EVERYONE HERE IS NAMED A PRETEND FRIEND', () => {
  const c = childInCafe();
  c.ui.friendsHere();
  assert.match(last(c), /pretend friend/i, 'synthetic companions must be labelled');
  for (const g of c.L.cafe.SYNTHETIC_GUESTS)
    assert.ok(last(c).includes(g.displayName), g.displayName+' is missing');
});

test('A CHILD CANNOT APPROVE THEIR OWN FRIEND — a grown-up must', () => {
  const c = childInCafe();
  c.ui.askToBeFriends('ply_synth_saga');
  assert.match(last(c), /grown-up needs to say yes/i);
  assert.equal(c.L.social.relationship(c.app.store, c.app.player_id, 'ply_synth_saga'), 'REQUEST_PENDING');
  // the engine refuses the child as approver
  assert.throws(() => c.L.social.approveFriend(c.app.store, c.app.subject_id, c.app.player_id, 'ply_synth_saga'),
    /UNAUTHORIZED/, 'a child approved their own friendship');
  // the guardian can
  c.ui.approveFriendAsGrownUp('ply_synth_saga');
  assert.match(last(c), /grown-up said yes/i);
  assert.equal(c.L.social.relationship(c.app.store, c.app.player_id, 'ply_synth_saga'), 'APPROVED');
});

test('A CHILD MAY BLOCK ALONE, WITHOUT A REASON, AND NOBODY IS TOLD', () => {
  const c = childInCafe();
  c.ui.askToBeFriends('ply_synth_saga');
  c.ui.approveFriendAsGrownUp('ply_synth_saga');
  c.ui.blockFriend('ply_synth_saga');
  assert.match(last(c), /blocked/i);
  assert.match(last(c), /do not have to say why/i, 'a child must not be asked to justify a block');
  assert.match(last(c), /not told/i, 'the child must be reassured the other is not informed');
  assert.equal(c.L.social.relationship(c.app.store, c.app.player_id, 'ply_synth_saga'), 'BLOCKED');
});

test('A BLOCK OUTRANKS EVERYTHING AND CANNOT BE UNDONE BY ASKING AGAIN', () => {
  const c = childInCafe();
  c.ui.blockFriend('ply_synth_saga');
  c.ui.askToBeFriends('ply_synth_saga');
  assert.match(last(c), /cannot ask again/i);
  assert.equal(c.L.social.relationship(c.app.store, c.app.player_id, 'ply_synth_saga'), 'BLOCKED');
  assert.throws(() => c.L.social.requestFriend(c.app.store, 'ply_synth_saga', c.app.player_id), /BLOCKED/);
});

test('NO NETWORKING IS IMPLIED, AND NO CONTACT DETAILS EXIST', () => {
  const app = fs.readFileSync('dist/first-playable-app.js','utf8')
    .replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n');
  const seg = app.slice(app.indexOf('  friendsHere(){'), app.indexOf('  makeStart(){'));
  for (const rx of [/online/i, /internet/i, /real friend/i, /add contact/i, /email/i, /phone/i])
    assert.ok(!rx.test(seg), 'the social path implies something untrue: '+rx);
  assert.ok(!/<input|prompt\(/i.test(seg), 'a free-text social path exists');
  // every participant offered is synthetic
  const c = childInCafe();
  for (const g of c.L.cafe.SYNTHETIC_GUESTS) assert.equal(g.synthetic, true);
});

test('ISOLATION — a sibling inherits no relationships', () => {
  const c = childInCafe();
  c.ui.askToBeFriends('ply_synth_saga');
  c.ui.approveFriendAsGrownUp('ply_synth_saga');
  const nova = c.app.player_id;
  assert.equal(c.L.social.relationship(c.app.store, nova, 'ply_synth_saga'), 'APPROVED');
  c.ui.switchExplorer();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Miro';
  c.ui.setAge(6); c.ui.thisIsMyLion(); c.ui.skipArrival();
  assert.equal(c.L.social.relationship(c.app.store, c.app.player_id, 'ply_synth_saga'), 'NONE',
    'a sibling inherited a friendship');
});

test('NEGATIVE CONTROL: the detector observes approval being bypassed', () => {
  const c = childInCafe();
  c.ui.askToBeFriends('ply_synth_saga');
  const real = c.L.social.approveFriend;
  try {
    c.L.social.approveFriend = () => { throw new Error('UNAUTHORIZED'); };
    c.ui.approveFriendAsGrownUp('ply_synth_saga');
    assert.match(last(c), /Only a grown-up/i, 'a refused approval did not surface');
    assert.equal(c.L.social.relationship(c.app.store, c.app.player_id, 'ply_synth_saga'), 'REQUEST_PENDING');
  } finally { c.L.social.approveFriend = real; }
  c.ui.approveFriendAsGrownUp('ply_synth_saga');
  assert.equal(c.L.social.relationship(c.app.store, c.app.player_id, 'ply_synth_saga'), 'APPROVED');
});
