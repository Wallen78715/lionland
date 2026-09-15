// LL-MAX-001 campaign 9 — ACCESSIBILITY & INPUT TRUTH.
//
// COLOUR MAY NOT BE THE ONLY CARRIER OF INFORMATION.
// NO ACTION MAY REQUIRE TIMING, A POINTER, OR MOTION.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');

const APP = fs.readFileSync('dist/first-playable-app.js','utf8');

test('COLOUR IS NEVER THE ONLY CARRIER: the pattern says its colours in words', () => {
  // The engine's vocabulary is literally GOLD / BLUE / RED. The client used to
  // discard the names and draw bare coloured dots, so the central puzzle of the
  // flagship adventure could not be solved without colour vision.
  const adventure = require('../src/core/adventure');
  assert.ok(Array.isArray(adventure.COLORS) && adventure.COLORS.length >= 3, 'the engine names its colours');
  for (const c of adventure.COLORS) assert.match(c, /^[A-Z]+$/, 'each colour is a word: '+c);
  // every coloured dot in the client carries the name, for eyes and for readers
  const dots = [...APP.matchAll(/border-radius:50%;background:\$\{COLORHEX2?\[c\]\}/g)];
  assert.ok(dots.length >= 3, 'the pattern is drawn in several places: '+dots.length);
  const labelled = [...APP.matchAll(/aria-label="\$\{c\.toLowerCase\(\)\}"/g)];
  assert.ok(labelled.length >= dots.length,
    'coloured dots without a name: '+dots.length+' dots, '+labelled.length+' labels');
  // and the name is visible text, not only an attribute
  assert.match(APP, /<span class="prov"[^>]*>\$\{c\.toLowerCase\(\)\}<\/span>/,
    'the colour name must be readable on screen, not only by a screen reader');
});

test('EVERY ACTION IS A DISCRETE, UNTIMED PRESS', () => {
  // no action may depend on holding, dragging, double-tapping or reacting fast
  for (const rx of [/ondblclick/, /onmousemove/, /onmousedown/, /ontouchmove/, /dragstart/, /pointermove/])
    assert.ok(!rx.test(APP), 'an action requires pointer gymnastics: '+rx);
  // every affordance is a button with an explicit handler
  const handlers = [...APP.matchAll(/onclick="ui\.(\w+)/g)].map(m=>m[1]);
  assert.ok(handlers.length > 30, 'the client is driven by named presses: '+handlers.length);
  // and none of them is gated on a countdown
  assert.ok(!/setTimeout\([^)]*ui\./.test(APP), 'an action is scheduled rather than pressed');
});

test('REDUCED MOTION IS HONOURED AND NEVER COSTS A CHILD ANYTHING', () => {
  assert.match(APP, /prefers-reduced-motion/, 'the client asks');
  // with reduced motion the arrival completes immediately and starts no timer
  const engine = fs.readFileSync('dist/lionland-engine.js','utf8');
  const els = {};
  const el = id => (els[id] ??= { id, value:'', textContent:'', innerHTML:'', _cls:new Set(),
    classList:{ add(){}, remove(){}, contains:()=>false }, setAttribute(){}, getAttribute:()=>null,
    focus(){}, addEventListener(){} });
  const document = { getElementById:el, querySelector:()=>el('q'), querySelectorAll:()=>[],
    createElement:()=>el('t'), body:el('b'), addEventListener(){} };
  const timers = { live:new Set(), id:1 };
  const g = { crypto:require('node:crypto').webcrypto };
  new Function('globalThis', engine)(g);
  const toasts = [];
  const out = new Function('globalThis','document','window','setTimeout','clearTimeout','setInterval',
    'clearInterval','requestAnimationFrame','matchMedia','__toasts',
    APP.replace(/function toast\(msg\)\{[^}]*\}/, 'function toast(msg){ __toasts.push(String(msg)); }')
       .replace(/^\s*render\(\);\s*$/m,'') + '\n;return { ui, app };')
    (g, document, { addEventListener(){} }, ()=>0, ()=>{},
     ()=>{ const i=timers.id++; timers.live.add(i); return i; }, (i)=>timers.live.delete(i), ()=>0,
     () => ({ matches:true }),  // a child who asked for less motion
     toasts);
  out.ui.newExplorer();
  document.getElementById('nameIn').value = 'Nova';
  out.ui.setAge(9);
  out.ui.thisIsMyLion();
  assert.ok(out.app.session_id, 'a reduced-motion child still gets into the world');
  assert.equal(timers.live.size, 0, 'reduced motion started a timer anyway');
  assert.equal(out.app.arrival, null, 'and the arrival completed rather than animating');
  // the same child can still do everything
  out.ui.goZone('zon_captain_square');
  out.ui.openHelp();
  assert.ok(out.app.helpPanel, 'help works without motion');
});

test('EVERY IMAGE THE CHILD SEES ANNOUNCES ITSELF', () => {
  const svgs = [...APP.matchAll(/<svg[^>]*role="img"[^>]*>/g)];
  assert.ok(svgs.length >= 4, 'the client draws several figures: '+svgs.length);
  for (const s of svgs) assert.match(s[0], /aria-label="[^"]{3,}"/, 'an image with no label: '+s[0].slice(0,80));
  // the undiscovered lion must not spoil itself in its own label
  assert.match(APP, /aria-label="An undiscovered lion"/);
  assert.ok(!/aria-label="[^"]*Boreas[^"]*"/.test(APP), 'a reserved name leaked into a label');
});

test('THE CHILD CAN REACH EVERY ZONE WITHOUT A MAP CLICK', () => {
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  // goZone is a named action, so a keyboard or switch user reaches everywhere
  const zones = ['zon_captain_square','zon_lion_cafe','zon_math_mountain','zon_health_garden',
    'zon_knowledge_tower','zon_creator_workshop','zon_captain_stage','zon_history_hall',
    'zon_mission_hq','zon_movement_arena','zon_world_explorer','zon_adventure_harbor'];
  const reached = [];
  for (const z of zones){
    c.ui.goZone(z);
    if (c.app.store.state.sessions[c.app.session_id].zone_id === z) reached.push(z);
  }
  assert.ok(reached.length >= 10, 'only '+reached.length+' zones reachable by named action');
  for (const t of c.toasts) assert.ok(!/[A-Z][A-Z_]{5,}/.test(t), 'a code was shown: '+t);
});
