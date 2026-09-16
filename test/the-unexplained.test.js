// WAVE 6 — THE ONE THING THAT COMPOSES ACROSS THE WHOLE WORLD IS A MYSTERY,
// AND IT COMPOSES BY STAYING UNRESOLVED.
//
// Five engines carry the northern mist and the Starlight Door. None explains
// them. The Knowledge Tower — the place a child goes for answers — refuses in
// as many words: "Nothing here explains the Starlight Door or the northern mist.
// Those are still theirs to keep."
//
// This is Founder creative territory. The product's job is to hold the thread
// and NOT resolve it. A later wave filling the gap in would be a canon change
// made by accident.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

const CARRIERS = ['src/core/expedition.js','src/core/tower.js','src/core/collection.js',
                  'src/core/worldspace.js','src/core/interact.js'];
const read = f => fs.readFileSync(f,'utf8');

test('THE THREAD RUNS THROUGH THE WORLD, NOT ONE MODULE', () => {
  // EVERY carrier, not a threshold. A >= 4 of 5 test let a mutant cut the thread
  // from one module and survive — the thread is either whole or it is not.
  const missing = CARRIERS.filter(f => !/northern mist|Starlight Door|col_boreas/i.test(read(f)));
  assert.deepEqual(missing, [],
    'the mystery has been cut out of: '+missing.join(', '));
});

test('THE PLACE OF ANSWERS REFUSES TO ANSWER IT', () => {
  assert.match(read('src/core/tower.js'),
    /Nothing here explains the Starlight Door or the northern mist\. Those are still theirs to keep\./,
    'the Knowledge Tower now explains the mystery, or stopped refusing to');
});

test('THE STONES HINT AND FALL SILENT — THEY DO NOT REVEAL', () => {
  const src = read('src/core/expedition.js');
  assert.match(src, /the starlight sleeps beyond the northern mist/i, 'the whisper is gone');
  assert.match(src, /and fall silent/i, 'the stones no longer stop at the hint');
  // the whisper must remain a hint: no explanation follows it in the same breath
  const line = (src.match(/whisper:'[^']+'/) || [''])[0];
  for (const rx of [/because/i, /which means/i, /it is actually/i, /the truth is/i])
    assert.ok(!rx.test(line), 'the stones now explain the mystery: '+line.slice(0,80));
});

test('CAPTAIN LEAVES IT OPEN, AND SAYS SO', () => {
  assert.match(read('src/core/expedition.js'), /one day, little lion\. One day\./i,
    'Captain no longer leaves the mystery for another day');
});

test('THE LION BEYOND THE MIST IS A HORIZON, NOT A COLLECTIBLE', () => {
  const lions = require('../src/core/collection').LIONS;
  assert.equal(lions.col_boreas.discovery_class, 'HORIZON',
    'Boreas has been turned into something findable');
  assert.equal(lions.col_boreas.provenance, 'FOUNDER_APPROVED_CONCEPT',
    'Boreas lost its Founder marker');
  assert.match(lions.col_boreas.origin, /past the northern mist/i,
    'Boreas no longer comes from beyond the mist');
  // and nothing anywhere makes it reachable
  const engines = fs.readdirSync('src/core').map(f => read('src/core/'+f)).join('\n');
  assert.ok(!/grantDiscovery\([^)]*col_boreas/.test(engines),
    'something now grants Boreas — the horizon has been closed');
});

test('NOTHING ANYWHERE RESOLVES IT', () => {
  const everything = fs.readdirSync('src/core').map(f => read('src/core/'+f)).join('\n')
    + fs.readFileSync('dist/first-playable-app.js','utf8');
  // an explanation would read like one of these
  for (const rx of [/the northern mist is (a|the)/i, /the Starlight Door (is|leads|opens) (a|the|to)/i,
                    /beyond the mist (lies|is) [a-z]/i])
    assert.ok(!rx.test(everything),
      'something now explains what was left unexplained: '+rx);
});
