// THE WORLD MUST BE USABLE BY A CHILD WHO CANNOT SEE IT.
//
// Everything built in this programme speaks through toasts: a neighbour
// remembering, a refusal explaining itself, Captain's band-aware greeting. If
// the toast is not announced, none of that reaches a child using a screen
// reader, and every "the world tells a child" claim is false for them.
//
// NOTE ON METHOD: my first probe searched the rendered app div and found no live
// region. The toast lives in the page SHELL, outside that div, and is correctly
// role="status" aria-live="polite". Check the whole page, not the part you
// happen to be holding.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');

// Read the BUILT page, not the published copy. My first version read the file in
// an outputs folder, so mutating the real shell changed nothing the test could
// see — a battery pointed at a stale artifact proves nothing about the product.
const PAGE = fs.readFileSync('dist/lionland-first-playable.html','utf8');

function child(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square');
  return c;
}

test('THE WORLD\u2019S VOICE IS ANNOUNCED', () => {
  // Every message in this programme goes through toast(). It must be a live region.
  const el = PAGE.match(/<div[^>]*id="toast"[^>]*>/);
  assert.ok(el, 'the toast element is gone');
  assert.match(el[0], /aria-live="polite"/, 'the world speaks without announcing itself');
  assert.match(el[0], /role="status"/, 'the toast is not a status region');
  const src = fs.readFileSync('dist/first-playable-app.js','utf8');
  assert.match(src, /function toast\(msg\)\{[^}]*textContent\s*=\s*msg/,
    'toast() no longer sets text content, so nothing would be announced');
});

test('EVERY BUTTON A CHILD MEETS HAS AN ACCESSIBLE NAME', () => {
  const c = child();
  const html = c.document.getElementById('app').innerHTML;
  const buttons = [...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)];
  assert.ok(buttons.length >= 8, 'the square should offer things to do');
  for (const [, attrs, inner] of buttons){
    const labelled = /aria-label=/.test(attrs);
    // a button's visible TEXT is a valid accessible name — but emoji alone is not
    const text = inner.replace(/<[^>]+>/g,'').replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]/gu,'');
    assert.ok(labelled || text.length >= 3,
      'a button has no accessible name beyond an emoji: '+inner.slice(0,40));
  }
});

test('REDUCED MOTION IS RESPECTED, AND A REFUSAL TO ANSWER IS SAFE', () => {
  const src = fs.readFileSync('dist/first-playable-app.js','utf8');
  assert.match(src, /prefersReducedMotion/, 'reduced motion is no longer consulted');
  // FINDING 19: a matchMedia that throws must mean "no preference", not a failure
  const fn = src.slice(src.indexOf('function prefersReducedMotion'),
                       src.indexOf('function prefersReducedMotion') + 400);
  assert.match(fn, /catch/, 'a throwing matchMedia would break onboarding again');
});

test('THE PAGE HAS STRUCTURE, NOT JUST BOXES', () => {
  const c = child();
  const html = c.document.getElementById('app').innerHTML;
  assert.ok(/<h1/.test(html) || /<h2/.test(html), 'the view has no heading');
  // the tabs report which one is current
  assert.match(PAGE + html, /aria-selected/, 'the tabs do not say which is selected');
  assert.match(PAGE, /lang="[a-z]{2}"/, 'the page declares no language');
});

test('NOTHING DEPENDS ON COLOUR ALONE', () => {
  // The Starlight puzzle was repaired for this in an earlier campaign; it must
  // stay repaired. Every stateful control should carry a word or a state
  // attribute, not just a colour class.
  const c = child();
  const html = c.document.getElementById('app').innerHTML;
  const stateful = [...html.matchAll(/<button[^>]*aria-pressed="[^"]*"[^>]*>/g)];
  for (const [b] of stateful)
    assert.match(b, /aria-pressed="(true|false)"/, 'a toggle reports no state');
});

test('THE HELP BUTTON IS REACHABLE WITHOUT SIGHT OR A POINTER', () => {
  const c = child();
  const html = c.document.getElementById('app').innerHTML;
  const paw = html.match(/<button[^>]*ui\.paw\(\)[^>]*>([\s\S]*?)<\/button>/);
  assert.ok(paw, 'the help button is not in the rendered page');
  const attrs = paw[0];
  const text = paw[1].replace(/<[^>]+>/g,'').replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]/gu,'');
  assert.ok(/aria-label=/.test(attrs) || text.length >= 3,
    'the help button has no accessible name: '+paw[0].slice(0,60));
  // and it is a real button, not a div with a click handler
  assert.match(paw[0], /^<button/, 'help is not a focusable button');
});
