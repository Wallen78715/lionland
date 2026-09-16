// CAMPAIGN N — OPERABILITY WITHOUT A POINTER.
//
// Campaign B proved colour is never the only channel. It never proved the
// interface can be OPERATED by a child using a keyboard or a switch device.
// A world that can be seen but not reached is no better than one that cannot be
// seen at all.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

const APP = fs.readFileSync('dist/first-playable-app.js','utf8');
const HTML = fs.readFileSync('dist/lionland-first-playable.html','utf8');

test('EVERY INTERACTIVE THING IS EITHER A BUTTON OR EXPLICITLY MADE ONE', () => {
  const clickables = [...APP.matchAll(/<(\w+)([^>]*?)onclick=/g)];
  assert.ok(clickables.length > 50, 'the client is driven by many controls: '+clickables.length);
  const nonButton = clickables.filter(m => m[1] !== 'button');
  for (const m of nonButton){
    const attrs = m[2];
    assert.match(attrs, /role="button"/, '<'+m[1]+'> carries onclick without role=button');
    assert.match(attrs, /tabindex="0"/, '<'+m[1]+'> is not reachable by keyboard');
    assert.match(attrs, /aria-label=/, '<'+m[1]+'> announces nothing');
  }
});

test('ANYTHING FOCUSABLE BUT NOT A BUTTON CAN BE ACTIVATED BY KEY', () => {
  // tabindex makes a thing REACHABLE; it does not make it OPERABLE. An SVG group
  // with role=button and no key handler is a control a keyboard user can land on
  // and never press.
  const nonButton = [...APP.matchAll(/<(\w+)([^>]*?)onclick=/g)].filter(m => m[1] !== 'button');
  const keyHandlers = [...APP.matchAll(/onkeydown="([^"]+)"/g)].map(m => m[1]);
  assert.ok(keyHandlers.length >= nonButton.length,
    nonButton.length+' non-button controls but only '+keyHandlers.length+' key handlers');
  for (const h of keyHandlers)
    assert.match(h, /event\.key==='Enter'/, 'a key handler that ignores Enter: '+h.slice(0,60));
  // at least one must also accept Space, which is what a switch device sends
  assert.ok(keyHandlers.some(h => /event\.key===' '/.test(h)),
    'no control accepts Space');
});

test('WHAT THE WORLD SAYS IS ANNOUNCED, NOT ONLY DISPLAYED', () => {
  // The toast is how the world speaks to a child. Without a live region a
  // screen-reader user is played a silent film.
  assert.match(HTML, /id="toast"[^>]*role="status"/, 'the toast is not a status region');
  assert.match(HTML, /id="toast"[^>]*aria-live="polite"/, 'the toast is not announced');
  assert.ok((HTML.match(/aria-live=|role="(status|alert)"/g) || []).length >= 3,
    'too few announced regions for a world that talks this much');
});

test('EVERY FIGURE AND CONTROL CARRIES A NAME', () => {
  for (const m of APP.matchAll(/<svg[^>]*role="img"[^>]*>/g))
    assert.match(m[0], /aria-label="[^"]{3,}"/, 'an image with no name: '+m[0].slice(0,70));
  // tab controls must expose their selected state, not just look selected
  assert.match(APP, /aria-selected/, 'tabs do not expose selection state');
});

test('NEGATIVE CONTROL: these checks detect what they forbid', () => {
  const clickable = /<(\w+)([^>]*?)onclick=/;
  const bad = '<g class="spot" onclick="ui.walk()">';
  const m = bad.match(clickable);
  assert.equal(m[1], 'g');
  assert.ok(!/role="button"/.test(m[2]), 'the control fixture is genuinely unlabelled');
  assert.ok(!/tabindex="0"/.test(m[2]), 'and genuinely unreachable');
  // and a key handler that only accepts Enter must be distinguishable from one
  // that also accepts Space
  assert.ok(!/event\.key===' '/.test("if(event.key==='Enter'){go()}"));
  assert.ok(/event\.key===' '/.test("if(event.key==='Enter'||event.key===' '){go()}"));
});
