// LL-MAX-001 — HOSTILE CLIENT JOURNEY. Materially different from the golden
// campaign: this one presses everything, in the wrong order, with junk, before
// there is a child, after the session dies, and asks only that the client never
// crash, never leak a code, and never grant anything it should not.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');

// One value per hostile CLASS rather than per identifier: every ui call triggers
// a full render, so an unbounded matrix costs minutes without adding a class of
// input. Measured: ~80 methods x 10 values is seconds; x23 was minutes.
const JUNK = [undefined, null, '', 'x'.repeat(300), '<script>alert(1)</script>',
  '../../etc/passwd', '\u0000', 'ply_nope', -1, {}];

function methodsOf(c){ return Object.keys(c.ui).filter(k => typeof c.ui[k] === 'function'); }
function noCodes(c, where){
  for (const t of c.toasts){
    assert.ok(!/undefined|\[object Object\]|NaN/.test(t), where+' broken message: '+t);
    assert.ok(!/[A-Z][A-Z0-9]*_[A-Z0-9_]{2,}/.test(t), where+' engine code reached a child: '+t);   // codes carry underscores; DONNNG! does not
    assert.ok(!/<script|passwd|\u0000/.test(t), where+' hostile input echoed back: '+t);
  }
}

test('EVERY BUTTON, PRESSED BEFORE THERE IS A CHILD, WITH JUNK', () => {
  const c = loadClient();
  const methods = methodsOf(c);
  assert.ok(methods.length > 40, 'the whole surface is under attack: '+methods.length);
  let pressed = 0;
  for (const m of methods){
    for (const j of JUNK.slice(0, 8)){
      // must not throw out of the client, ever, with no session at all
      c.ui[m](j, j, j);
      pressed++;
    }
  }
  assert.ok(pressed > 300, 'presses: '+pressed);
  noCodes(c, 'pre-child');
  // and nothing was granted to nobody
  assert.equal(c.app.session_id, null);
  assert.equal(Object.keys(c.app.store.state.progress || {}).length, 0, 'no progress was created');
});

test('EVERY BUTTON, PRESSED IN A LIVE SESSION, WITH JUNK — AND NOTHING IS EARNED', () => {
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  const player = c.app.player_id;
  const before = JSON.stringify(c.app.store.state.progress[player] ?? { stars:0, badges:[] });
  for (const m of methodsOf(c)){
    if (m === 'switchExplorer' || m === 'newExplorer' || m === 'restart' || m === 'toOpening') continue;
    for (const j of JUNK) c.ui[m](j, j, j);
  }
  noCodes(c, 'live');
  const after = JSON.stringify(c.app.store.state.progress[player] ?? { stars:0, badges:[] });
  assert.equal(after, before, 'junk earned something: '+before+' -> '+after);
  // the session survived the battering, or ended honestly — never a broken middle
  const st = c.app.store.state.sessions[c.app.session_id]?.state;
  assert.ok(['ACTIVE','ENDING','ENDED'].includes(st), 'session state is coherent: '+st);
});

test('OUT-OF-ORDER SEQUENCES: doing the last step first', () => {
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  const player = c.app.player_id;
  // every "finish" before its "start"
  const backwards = [
    ['stPerform'], ['stStepDown'], ['arenaOffer'],
    ['hhReflect'], ['mkCombine'], ['mkFire'], ['mkGallery'], ['mkPutDown'],
    ['gHarvest','plot_1'], ['gWater','plot_1'],
    ['expReturn'], ['expArrive'], ['expStones'],
    ['towerLook'], ['hqBoard'], ['myReports']
  ];
  for (const [fn, ...a] of backwards){ if (typeof c.ui[fn] === 'function') c.ui[fn](...a); }
  noCodes(c, 'backwards');
  const prog = c.app.store.state.progress[player] ?? { stars:0, badges:[] };
  assert.equal(prog.stars ?? 0, 0, 'no stars from doing the end first');
  assert.deepEqual(prog.badges ?? [], [], 'no badges either');
  // the world did not move to a place that was never reached
  const travel = require('../src/core/travel');
  assert.notEqual(travel.destinationStatus(c.app.store, player, 'zon_isle_whispers'), 'VISITED');
});

test('AFTER THE SESSION DIES, EVERY BUTTON IS INERT', () => {
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.goZone('zon_captain_square');
  c.ui.endSession();
  const sid = c.app.session_id;
  const frozen = JSON.stringify(c.app.store.state.sessions[sid]);
  const progBefore = JSON.stringify(c.app.store.state.progress[c.app.player_id] ?? {});
  for (const m of methodsOf(c)){
    if (['switchExplorer','newExplorer','restart','toOpening','selectProfile','enterWorld'].includes(m)) continue;
    for (const j of JUNK.slice(0, 6)) c.ui[m](j, j, j);
  }
  assert.equal(JSON.stringify(c.app.store.state.sessions[sid]), frozen, 'an ended session moved');
  assert.equal(JSON.stringify(c.app.store.state.progress[c.app.player_id] ?? {}), progBefore, 'an ended session earned');
  noCodes(c, 'post-mortem');
});

test('NO TIMER SURVIVES AN EXPLORER SWITCH', () => {
  // The arrival sequence starts a repeating timer. Its callback guards on
  // app.arrival, so after a switch it returned early FOREVER while the interval
  // kept ticking — one live timer per switch, for as long as the tab was open.
  // It hid because a leaked timer looks like a slow test, not a failure.
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion();          // starts the arrival timer
  assert.ok(c.timers.live.size >= 1, 'the arrival sequence really does start a timer');
  c.ui.switchExplorer();
  assert.equal(c.timers.live.size, 0, 'a switch left '+c.timers.live.size+' timer(s) running');
  // and repeated switching cannot accumulate them
  for (let i=0;i<5;i++){
    c.ui.newExplorer();
    c.document.getElementById('nameIn').value = 'Child'+i;
    c.ui.setAge(8); c.ui.thisIsMyLion();
    c.ui.switchExplorer();
  }
  assert.equal(c.timers.live.size, 0, 'five switches accumulated '+c.timers.live.size+' timers');
});

test('FINISHING ARRIVAL NORMALLY ALSO LEAVES NOTHING RUNNING', () => {
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion();
  c.ui.skipArrival();
  assert.equal(c.timers.live.size, 0, 'skipping arrival left a timer running');
  c.ui.endSession();
  assert.equal(c.timers.live.size, 0, 'ending the session left a timer running');
});

test('THE REDUCED-MOTION PATH IS BOUNDED, NOT AN UNBOUNDED LOOP', () => {
  // `while(!stepOnce()){}` would freeze the tab for exactly the users who asked
  // for less motion. The loop is now guarded.
  const src = fs.readFileSync('dist/first-playable-app.js','utf8');
  assert.ok(!/while\s*\(\s*!stepOnce\(\)\s*\)\s*\{\s*\}/.test(src),
    'an unbounded synchronous loop remains in the reduced-motion path');
  assert.match(src, /guard\s*<\s*\d+/, 'and the replacement is explicitly bounded');
});

test('THE ENGINE COMES UP IN A DEGRADED BROWSER', () => {
  const engine = fs.readFileSync('dist/lionland-engine.js','utf8');
  for (const [name, cryptoImpl] of [
    ['no randomUUID', { getRandomValues:a=>{ for(let i=0;i<a.length;i++) a[i]=(i*31+7)%256; return a; } }],
    ['no crypto at all', undefined]]){
    const g = {}; if (cryptoImpl) g.crypto = cryptoImpl;
    new Function('globalThis', engine)(g);
    assert.ok(g.LionLand, name+': the engine must still publish LionLand');
    const store = new g.LionLand.Store(new g.LionLand.MemoryDriver());
    g.LionLand.parent.createParent(store);
    const ids = new Set();
    for (let i=0;i<50;i++) ids.add(g.LionLand.identity.createChildSubject(store,{displayName:'N'+i,age:8}).subject_id);
    assert.equal(ids.size, 50, name+': identities must stay distinct');
  }
});
