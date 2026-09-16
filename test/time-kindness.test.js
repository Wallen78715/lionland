// ENDING A CHILD'S SESSION IS A SENSITIVE MOMENT.
//
// A time limit is the one place a children's product is guaranteed to
// disappoint. It must be calm, must not shame, must not create urgency, must
// let the child finish what they are doing — and must not promise anything the
// product cannot keep.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');
const wellbeing = require('../src/core/wellbeing');

const MESSAGES = (() => {
  const src = fs.readFileSync('src/core/wellbeing.js','utf8');
  return [...src.matchAll(/child_message:\s*'([^']+)'/g)].map(m => m[1]);
})();

test('THE WARNING AND THE ENDING ARE BOTH KIND', () => {
  assert.ok(MESSAGES.length >= 2, 'there should be a warning and an ending');
  for (const m of MESSAGES){
    assert.ok(m.length > 20, 'a curt message: '+m);
    // never shaming, never urgent, never a judgement of the child
    for (const rx of [/too long/i, /too much/i, /you should/i, /stop now/i,
                      /hurry/i, /last chance/i, /you have used/i, /wasted/i,
                      /addicted/i, /unhealthy/i])
      assert.ok(!rx.test(m), 'the time message shames or rushes a child: '+m);
  }
});

test('THE CHILD IS INVITED TO FINISH, NOT CUT OFF', () => {
  const warning = MESSAGES.find(m => /almost/i.test(m));
  assert.ok(warning, 'there is no gentle warning before the end');
  assert.match(warning, /finish this adventure/i,
    'the warning no longer lets the child finish what they are doing');
});

test('NOTHING IS PROMISED THAT THE PRODUCT CANNOT KEEP', () => {
  // "Lion Land will be here tomorrow" is true — the WORLD persists as a product.
  // "Your garden will be waiting" would not be: client persistence is not
  // implemented, and a reload is a fresh world.
  for (const m of MESSAGES){
    for (const rx of [/your (garden|lion|things|friends) will be (here|waiting|saved)/i,
                      /we('| wi)ll remember/i, /everything is saved/i,
                      /pick up where you left off/i, /your progress is safe/i])
      assert.ok(!rx.test(m), 'the time message promises durability that does not exist: '+m);
  }
  const ending = MESSAGES.find(m => /tomorrow/i.test(m));
  assert.ok(ending, 'the ending should point at a next time');
  assert.match(ending, /Lion Land will be here/i,
    'the ending promises something other than the world existing');
});

test('THE TIME POLICY HAS AN INJECTABLE CLOCK, AND SAYS WHY THAT MATTERS', () => {
  const src = fs.readFileSync('src/core/wellbeing.js','utf8');
  assert.match(src, /INJECTABLE/i, 'the clock is no longer described as injectable');
  // FINDING 20's correction is recorded in the source and must stay there
  assert.match(src, /TRUTH CORRECTION \(Finding 20\)/,
    'the Finding 20 truth correction has been deleted from the header');
  assert.match(src, /is NOT what the shipped client does/i,
    'the header no longer distinguishes what the engine allows from what the client does');
});

test('A SANE MAXIMUM EXISTS AND IS NOT A TARGET', () => {
  assert.ok(Number.isFinite(wellbeing.SANE_MAX_MINUTES), 'there is no sane maximum');
  assert.ok(wellbeing.SANE_MAX_MINUTES > 0 && wellbeing.SANE_MAX_MINUTES <= 24*60,
    'the sane maximum is not sane: '+wellbeing.SANE_MAX_MINUTES);
  // nothing anywhere encourages reaching it
  const app = fs.readFileSync('dist/first-playable-app.js','utf8')
    .replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n');
  for (const rx of [/minutes left/i, /time remaining/i, /keep playing/i, /come back soon/i,
                    /don't stop/i, /one more/i])
    assert.ok(!rx.test(app), 'the client pushes a child to keep playing: '+rx);
});

test('THE LIMIT IS THE GUARDIAN\u2019S, AND THE CHILD IS NEVER BLAMED FOR IT', () => {
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  // where the client explains a limit, it attributes it to the grown-up
  const mentions = [...app.matchAll(/toast\('([^']*grown-?up[^']*)'\)/gi)].map(m => m[1]);
  assert.ok(mentions.length >= 1, 'no limit is ever attributed to a grown-up');
  for (const m of mentions)
    for (const rx of [/you (broke|failed|cannot be trusted)/i, /because you/i])
      assert.ok(!rx.test(m), 'a limit is blamed on the child: '+m);
});
