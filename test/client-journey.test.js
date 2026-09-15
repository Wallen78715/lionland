// CONSOLIDATION — THE GOLDEN CLIENT JOURNEY.
//
// Every other battery in this programme calls engines. This one presses the
// buttons. It loads the SHIPPED client, stubs only the browser, and drives a
// child's journey through ui.* — because eleven dead buttons passed 280 engine
// tests, and nothing but this would have caught them.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

// --- the smallest browser that lets the real client run -------------------
function loadClient(){
  const els = {};
  const el = id => (els[id] ??= { id, value:'', textContent:'', innerHTML:'',
    _cls:new Set(), classList:{ add(c){ els[id]._cls.add(c); }, remove(c){ els[id]._cls.delete(c); },
      contains:c=>els[id]._cls.has(c) },
    setAttribute(){}, getAttribute(){ return null; }, focus(){}, addEventListener(){} });
  const document = { getElementById:el, querySelector:()=>el('q'), querySelectorAll:()=>[],
    createElement:()=>el('tmp'), body:el('body'), addEventListener(){} };
  const sandbox = { document, window:{ addEventListener(){}, matchMedia:()=>({ matches:false }) },
    setTimeout:(f)=>0, clearTimeout:()=>{}, requestAnimationFrame:(f)=>0, console };
  // the engine bundle, loaded exactly as the page loads it
  const engineSrc = fs.readFileSync(path.join(__dirname,'..','dist','lionland-engine.js'),'utf8');
  const g = { crypto:require('node:crypto').webcrypto ?? require('node:crypto') };
  new Function('globalThis', engineSrc)(g);
  assert.ok(g.LionLand, 'the engine bundle must publish LionLand');
  const appSrc = fs.readFileSync(path.join(__dirname,'..','dist','first-playable-app.js'),'utf8');
  const toasts = [];
  const runner = new Function('globalThis','document','window','setTimeout','clearTimeout',
    'requestAnimationFrame','__toasts',
    appSrc.replace(/function toast\(msg\)\{[^}]*\}/, 'function toast(msg){ __toasts.push(String(msg)); }')
      .replace(/^\s*render\(\);\s*$/m, '')
    + '\n;return { ui, app, L, render };');
  const out = runner(g, document, sandbox.window, sandbox.setTimeout, sandbox.clearTimeout,
    sandbox.requestAnimationFrame, toasts);
  return { ...out, toasts, els, document };
}

test('THE CLIENT LOADS AND EXPOSES ITS BUTTONS', () => {
  const c = loadClient();
  assert.ok(c.ui && typeof c.ui === 'object');
  assert.ok(c.app.store, 'the client built a real store');
  assert.ok(c.app.parent_id, 'and a real guardian');
  const methods = Object.keys(c.ui).filter(k => typeof c.ui[k] === 'function');
  assert.ok(methods.length > 30, 'the client exposes its whole surface: '+methods.length);
});

test('A CHILD CAN ACTUALLY GET INTO THE WORLD BY PRESSING BUTTONS', () => {
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9);
  c.ui.pick('fur','copper');
  c.ui.pickFlag('KE');
  c.ui.thisIsMyLion();
  assert.ok(c.app.subject_id, 'a child exists');
  assert.ok(c.app.session_id, 'and is in a session, purely from button presses');
  c.ui.skipArrival();
  assert.equal(c.app.store.state.sessions[c.app.session_id].state, 'ACTIVE');
});

test('THE GOLDEN CLIENT JOURNEY: every previously-dead button, pressed for real', () => {
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  const before = c.toasts.length;
  // into the world and through the gate
  c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square');
  assert.equal(c.app.store.state.sessions[c.app.session_id].zone_id, 'zon_captain_square');
  // the four halls whose buttons were dead, pressed in order
  const press = (zone, fns) => {
    c.ui.goZone(zone);
    for (const [fn, ...args] of fns){
      assert.equal(typeof c.ui[fn], 'function', fn+' must exist');
      c.ui[fn](...args);   // must not throw
    }
  };
  press('zon_captain_stage', [['stShowbill'],['stStepUp'],['stPerform'],['stStepDown'],['stHouse','PULL_THE_ROPE']]);
  press('zon_history_hall', [['hhClaims'],['hhHandle','h_quern'],['hhReflect']]);
  press('zon_mission_hq', [['hqBoard'],['hqSuggest']]);
  press('zon_movement_arena', [['arenaOffer']]);
  press('zon_knowledge_tower', [['towerLook']]);
  press('zon_creator_workshop', [['mkGather','mat_clay'],['mkPutDown'],['mkGallery']]);
  // the client spoke to the child throughout, and never with a raw error
  assert.ok(c.toasts.length > before, 'the world answered: '+(c.toasts.length-before)+' messages');
  for (const t of c.toasts){
    assert.ok(!/undefined|\[object Object\]|NaN/.test(t), 'no broken message reached a child: '+t);
    assert.ok(!/^[A-Z_]+$/.test(t), 'no raw error code reached a child: '+t);
  }
});

test('THE ENGINE RUNS WITHOUT A SECURE CONTEXT: an offline page still works', () => {
  // crypto.randomUUID exists only in a secure context. On file:// or plain http
  // it is undefined, and the page would have died before a child typed a name.
  const fs2 = require('node:fs');
  const g = { crypto:{ getRandomValues:(a)=>{ for (let i=0;i<a.length;i++) a[i]=(i*37+11)%256; return a; } } };
  assert.equal(typeof g.crypto.randomUUID, 'undefined', 'the fixture really lacks it');
  new Function('globalThis', fs2.readFileSync(path.join(__dirname,'..','dist','lionland-engine.js'),'utf8'))(g);
  const store = new g.LionLand.Store(new g.LionLand.MemoryDriver());
  g.LionLand.parent.createParent(store);
  const c = g.LionLand.identity.createChildSubject(store, { displayName:'Nova', age:9 });
  assert.ok(c.subject_id, 'a child can still be created');
  const a = g.LionLand.identity.createChildSubject(store, { displayName:'Miro', age:7 });
  assert.notEqual(c.subject_id, a.subject_id, 'and identifiers are still distinct');
});

test('THE GUARDIAN CONTROLS WORK FROM THE SCREEN, AND THE ENGINE ENFORCES THEM', () => {
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  const sid = c.app.session_id;
  // PLAY OFF, pressed as a grown-up would press it
  assert.equal(typeof c.ui.togglePlay, 'function');
  c.ui.togglePlay();
  assert.equal(c.app.store.state.links[c.app.subject_id].policy.play, false, 'the engine holds the setting');
  // and the child is genuinely stopped, not merely told they are
  const beforeZone = c.app.store.state.sessions[sid].zone_id;
  c.ui.goZone('zon_lion_cafe');
  assert.equal(c.app.store.state.sessions[sid].zone_id, beforeZone, 'play off means the world does not move');
  assert.match(c.toasts[c.toasts.length-1], /switched off|paused/i);
  c.ui.togglePlay();
  assert.equal(c.app.store.state.links[c.app.subject_id].policy.play, true);
  // COMMUNICATION MODE, set from the screen
  assert.equal(typeof c.ui.setComm, 'function');
  c.ui.setComm('EMOTES_ONLY');
  assert.equal(c.app.store.state.links[c.app.subject_id].policy.communication, 'EMOTES_ONLY');
  // ENDING THE SESSION is enforced by the engine, not the screen
  assert.equal(typeof c.ui.endSession, 'function');
  c.ui.endSession();
  assert.notEqual(c.app.store.state.sessions[sid].state, 'ACTIVE');
  assert.match(c.toasts[c.toasts.length-1], /Enforced by the engine, not the screen/);
  // and afterwards the child truly cannot act, however many buttons are pressed
  const frozen = JSON.stringify(c.app.store.state.sessions[sid]);
  c.ui.goZone('zon_captain_square'); c.ui.useObject('obj_gate_doors','OPEN'); c.ui.walk('spot_gate');
  assert.equal(JSON.stringify(c.app.store.state.sessions[sid]), frozen, 'an ended session stays ended');
});

test('THE GUARDIAN TIME POLICY IS REACHABLE FROM THE CLIENT, AND ENDS PLAY CALMLY', () => {
  const c = loadClient();
  c.ui.newExplorer(); c.document.getElementById('nameIn').value = 'Nova'; c.ui.setAge(9);
  c.ui.thisIsMyLion(); c.ui.skipArrival();
  assert.equal(typeof c.ui.checkWellbeing, 'function');
  assert.equal(c.ui.checkWellbeing(), true, 'a fresh session may play');
  // wind the session back past the guardian's daily allowance
  const ses = c.app.store.state.sessions[c.app.session_id];
  ses.started_at = ses.started_at - (61 * 60000);
  assert.equal(c.ui.checkWellbeing(), false, 'and the client honours the limit');
  const last = c.toasts[c.toasts.length-1];
  assert.match(last, /today/i);
  assert.ok(!/ENDED|POLICY|ERROR/.test(last), 'the ending is calm, not a code: '+last);
  assert.equal(c.app.store.state.sessions[c.app.session_id].state, 'ENDED');
});
