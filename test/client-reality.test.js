// CLIENT REALITY-001 — the safety surface a CHILD can reach, and the honest
// truth about what the shipped client persists.
//
// A SAFETY CONTROL THAT CANNOT BE REACHED THROUGH THE SHIPPED EXPERIENCE IS NOT
// AN EFFECTIVE SAFETY CONTROL.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadClient } = require('./helpers/client-harness.js');

function childInWorld(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  return c;
}

test('A CHILD CAN ASK FOR HELP, FROM A BUTTON, AND BE ANSWERED IN WORDS THEY UNDERSTAND', () => {
  const c = childInWorld();
  assert.equal(typeof c.ui.openHelp, 'function');
  c.ui.openHelp();
  assert.ok(Array.isArray(c.app.helpPanel) && c.app.helpPanel.length >= 4, 'the help topics reached the screen');
  for (const t of c.app.helpPanel){
    assert.ok(t.title && t.body, 'every topic speaks');
    assert.ok(!/[A-Z_]{6,}/.test(t.title), 'and never in enum shouting: '+t.title);
  }
  // the four topics a child might actually need
  const ids = c.app.helpPanel.map(t=>t.topic_id);
  for (const id of ['hlp_block','hlp_report','hlp_stuck','hlp_quiet']) assert.ok(ids.includes(id), id+' must be offered');
  // opening one says something kind and actionable
  c.ui.helpTopic('hlp_block');
  const said = c.toasts[c.toasts.length-1];
  assert.match(said, /block any lion/i);
  assert.match(said, /not be told/i, 'and reassures them about what happens next');
  // an unknown topic is refused gently rather than crashing
  c.ui.helpTopic('hlp_invented');
  assert.match(c.toasts[c.toasts.length-1], /not here/i);
});

test('A CHILD CAN REPORT SOMETHING, AND IS THANKED RATHER THAN INTERROGATED', () => {
  const c = childInWorld();
  assert.equal(typeof c.ui.reportSomething, 'function');
  const before = (c.app.store.state.safetyReports && Object.keys(c.app.store.state.safetyReports).length) || 0;
  c.ui.reportSomething('SOMETHING_ELSE');
  const said = c.toasts[c.toasts.length-1];
  assert.match(said, /thank you/i, 'the first words are thanks');
  assert.ok(!/why|explain|prove|are you sure/i.test(said), 'a child is never interrogated: '+said);
  assert.match(said, /grown-up/i, 'and is pointed at a trusted adult');
  // it reached canonical state, not just the screen
  const after = Object.keys(c.app.store.state.safetyReports || {}).length;
  assert.ok(after > before, 'the report is durable, not a toast: '+before+' -> '+after);
  // and the child can see that they told us
  c.ui.myReports();
  assert.match(c.toasts[c.toasts.length-1], /told us about 1 thing/i);
  // every declared category is acceptable from the client
  const safety = require('../src/core/safety');
  for (const cat of safety.REPORT_CATEGORIES){
    c.ui.reportSomething(cat);
    assert.match(c.toasts[c.toasts.length-1], /thank you/i, cat+' must be reportable');
  }
});

test('A CHILD CAN ASK WHY SOMETHING IS NOT ALLOWED, AND IS TOLD WHAT THEY CAN DO INSTEAD', () => {
  const c = childInWorld();
  assert.equal(typeof c.ui.whyCantI, 'function');
  c.ui.whyCantI('send_a_message');
  const said = c.toasts[c.toasts.length-1];
  assert.ok(said.length > 10, 'something was actually said: '+said);
  assert.ok(!/^[A-Z_]+$/.test(said), 'never a raw code');
  // SILENCE IS NOT SAFETY: even an unmapped question gets an answer
  c.ui.whyCantI('__something_nobody_anticipated__');
  const fallback = c.toasts[c.toasts.length-1];
  assert.ok(fallback.length > 10, 'an unanticipated question is still answered: '+fallback);
});

test('THE PERSISTENCE TRUTH IS STATED HONESTLY, AND RELOAD RESTORES NO AUTHORITY', () => {
  // The shipped client is declared a LOCAL DEMO RUNTIME on a MemoryDriver. It
  // persists nothing. That is a product truth, not a defect — but it must be
  // stated, and the save engine's existence must not imply otherwise.
  const app = fs.readFileSync(path.join(__dirname,'..','dist','first-playable-app.js'),'utf8');
  const bundle = fs.readFileSync(path.join(__dirname,'..','dist','lionland-engine.js'),'utf8');
  assert.match(bundle, /LOCAL DEMO RUNTIME/, 'the runtime declares what it is');
  assert.ok(!/localStorage|sessionStorage|indexedDB/i.test(app), 'the client stores nothing in the browser');
  assert.match(bundle, /FS driver unavailable in demo runtime/, 'and the durable driver is explicitly refused');
  // therefore a reload is a fresh world: nothing is carried, and in particular
  // no live session, presence or travel can be resurrected
  const a = childInWorld();
  a.ui.goZone('zon_captain_square');
  const sid = a.app.session_id;
  assert.equal(a.app.store.state.sessions[sid].state, 'ACTIVE');
  const b = loadClient();   // a fresh runtime, exactly as a reload would be
  assert.equal(Object.keys(b.app.store.state.sessions).length, 0, 'no session survives a reload');
  assert.equal(Object.keys(b.app.store.state.players || {}).length, 0, 'and no player does either');
  assert.notEqual(b.app.parent_id, a.app.parent_id, 'even the guardian is new');
});
