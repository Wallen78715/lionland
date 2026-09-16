// REPORTING MAKES NO FALSE PROMISES.
//
// When a child asks for help, the most dangerous thing a product can do is
// comfort them with something untrue: that a human has seen it, that a parent
// was told, that someone is on their way. This engine already refuses to, and
// nothing guarded that.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');

function child(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square');
  return c;
}

test('THE REPORT IS RECORDED AS UNREVIEWED, BECAUSE IT IS', () => {
  const c = child();
  const r = c.L.moderation.fileReport(c.app.store, c.app.session_id, c.app.player_id,
    { category:'CHILD_HELP_REQUEST' });
  assert.ok(r.report_id, 'no report was filed');
  const filed = Object.values(c.app.store.state.reports || {})
    .find(x => x.report_id === r.report_id) || {};
  assert.equal(filed.human_review, 'NOT_YET_OCCURRED', 'the report claims human review');
  assert.equal(filed.classification, 'UNCLASSIFIED', 'the report claims a classification');
  assert.equal(filed.action, 'QUEUED_FOR_REVIEW', 'the report claims an action was taken');
  assert.equal(filed.detection, 'CHILD_REPORT', 'the report misattributes who raised it');
});

test('THE CHILD IS TOLD THE TRUTH AND NOTHING MORE', () => {
  const c = child();
  const r = c.L.moderation.fileReport(c.app.store, c.app.session_id, c.app.player_id,
    { category:'CHILD_HELP_REQUEST' });
  const msg = r.child_message;
  assert.match(msg, /saved/i, 'the child is not told it was saved');
  assert.match(msg, /looked at/i, 'the child is not told it will be looked at');
  // and NONE of these, which would all be untrue at the moment of filing
  for (const lie of [
    /police/i, /your (mum|mom|dad|parent)/i, /a grown-?up has been (told|notified)/i,
    /someone is on the way/i, /has been reviewed/i, /we have (seen|read) it/i,
    /reported to/i, /blocked (them )?for you/i, /will be punished/i, /action has been taken/i
  ]) assert.ok(!lie.test(msg), 'the report message makes a false promise: '+lie);
});

test('THE HELP BUTTON SAYS THE SAME TRUE THING', () => {
  const c = child();
  const n = c.toasts.length;
  c.ui.paw();
  const said = c.toasts.slice(n).join(' | ');
  assert.match(said, /report is saved/i, 'the paw button does not confirm the report');
  for (const lie of [/police/i, /has been reviewed/i, /someone is on the way/i,
                     /we have (seen|read) it/i, /action has been taken/i])
    assert.ok(!lie.test(said), 'the help button makes a false promise: '+lie);
});

test('NO PROMISE OF HUMAN REVIEW EXISTS ANYWHERE A CHILD CAN READ', () => {
  const code = fs.readFileSync('dist/first-playable-app.js','utf8')
    .replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n');
  for (const lie of [/a human will/i, /we will contact/i, /reported to the authorities/i,
                     /your parents have been/i, /has been escalated/i])
    assert.ok(!lie.test(code), 'the client promises something that has not happened: '+lie);
});

test('AN APPEAL IS OFFERED AS LATER, NOT AS AVAILABLE NOW', () => {
  // Claiming an appeal exists today would be as false as claiming review did.
  const c = child();
  const r = c.L.moderation.fileReport(c.app.store, c.app.session_id, c.app.player_id,
    { category:'CHILD_HELP_REQUEST' });
  const filed = Object.values(c.app.store.state.reports || {})
    .find(x => x.report_id === r.report_id) || {};
  assert.equal(filed.appeal, 'AVAILABLE_LATER', 'the appeal status changed');
  assert.equal(filed.policy, 'PENDING', 'a policy decision is claimed');
});

test('REPORTING SURVIVES A HOSTILE CHILD AND A DEAD SESSION', () => {
  const c = child();
  // junk category is builder-supplied, never child-typed, but must not break
  for (const junk of ['', null, undefined, '<script>', 'A'.repeat(500)]){
    const r = c.L.moderation.fileReport(c.app.store, c.app.session_id, c.app.player_id, { category: junk });
    assert.ok(r.report_id, 'a report was lost for category '+String(junk).slice(0,20));
    assert.match(r.child_message, /saved/i, 'a child got no confirmation');
  }
  // an ended session cannot file — and says so as an error, not a false comfort
  c.ui.endSession();
  assert.throws(() => c.L.moderation.fileReport(c.app.store, c.app.session_id, c.app.player_id,
    { category:'CHILD_HELP_REQUEST' }), /SESSION_NOT_ACTIVE/);
});
