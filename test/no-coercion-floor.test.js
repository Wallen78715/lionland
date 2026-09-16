// CROSS-CUTTING FLOOR — LION LAND DOES NOT COERCE CHILDREN.
//
// This spine already runs through the world in scattered places:
//   the garden      "No withering, no guilt: an unwatered plant just waits."
//   the arena       "Stopping when you want to is part of it."
//   the stage       "Nobody is marking this. Do it however you like."
//                   "Watching is a proper job too."
//   world events    ALWAYS_AVAILABLE_NO_FOMO
//   inventory       REAL_MONEY=OFF
//   NPC memory      "no number here and there never will be"
//
// Each was protected by its own battery. A future wave could erode it one
// system at a time without any single battery noticing. This asserts the SPINE.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

// Scan CODE, never comments — a prohibition is not a violation, and this
// programme has read one as the other seven times.
function code(file){
  return fs.readFileSync(file,'utf8')
    .replace(/\/\*[\s\S]*?\*\//g,' ')
    .split('\n').map(l => l.replace(/\/\/.*$/,'')).join('\n');
}
const ENGINES = fs.readdirSync('src/core').filter(f=>f.endsWith('.js')).map(f=>'src/core/'+f);
const CLIENT = 'dist/first-playable-app.js';

test('NOTHING A CHILD DOES IS SCORED, RATED OR RANKED', () => {
  // Engines may return these keys, but only as null — the world says "there is
  // no number here" rather than pretending the concept does not exist.
  const stage = require('../src/core/stage');
  const npcs  = require('../src/core/npcs');
  // THE DISTINCTION THAT MATTERS: score, rating, rank, level, standing and
  // popularity JUDGE THE CHILD. Stars and badges RECORD WHAT THEY DID —
  // completing the Starlight adventure grants two stars, and that is a memory of
  // a deed, not a verdict on a person. Banning both would have been lazy, and
  // would have failed against a legitimate grant.
  const banned = ['score','rating','rank','level','standing','popularity'];
  const shown = code(CLIENT);
  // A real value means a NON-ZERO, NON-NULL one. "stars:0" is a layout constant
  // and "penalty:null" IS the promise — reading either as a violation would be
  // the prohibition-as-violation error this programme has made seven times.
  for (const k of banned)
    assert.ok(!new RegExp('\\b'+k+'\\s*:\\s*([\'"][^\'"]|[1-9])').test(shown),
      'the client assigns a real value to '+k);
  assert.ok(Array.isArray(stage.PARTS) && stage.PARTS.length,
    'the stage should still offer parts');
  // stars exist as GRANTS and must never become a ranking: nothing may compare
  // one child's stars to another's.
  const allSrc = ENGINES.map(code).join('\n') + code(CLIENT);
  for (const rx of [/leaderboard/i, /\brank(ing|ed)\b/i, /top\s+players?/i, /compare.*stars/i])
    assert.ok(!rx.test(allSrc), 'children are compared to each other: '+rx);
  // AND THE ENGINES THEMSELVES. Scanning only the client let a mutant that made
  // the stage return score:7, rating:'B', rank:3 survive — the client would have
  // shown whatever the engine handed it.
  // `level` is excluded from the ENGINE scan: the Knowledge Tower's floors are
  // level 0, 1 and 2 — physical storeys, not a child's level. That is the third
  // false positive this word list has produced, and the reason the check names
  // what it means rather than matching a word.
  const engineBanned = banned.filter(k => k !== 'level');
  for (const f of ENGINES){
    const src = code(f);
    for (const k of engineBanned)
      assert.ok(!new RegExp('\\b'+k+'\\s*:\\s*([\'"][^\'"]|[1-9])').test(src),
        f+' returns a real '+k+' for a child');
  }
  // and no level is ever attached to a player or child
  for (const f of ENGINES)
    assert.ok(!/(player|child|subject)\w*\.level|level\s*:\s*.*player/i.test(code(f)),
      f+' attaches a level to a child');
});

test('ABSENCE IS NEVER PUNISHED', () => {
  for (const f of ENGINES){
    const src = code(f);
    // penalty:null and similar are the PROMISE, not the punishment. Only a real
    // value counts as coercion.
    for (const rx of [/\bstreak\s*[:=]\s*[^n]/i, /\bpenalt\w*\s*[:=]\s*(?!null)[^,;}\s]/i,
                      /\bwither\w*\s*\(/i, /\bdecay\s*\(/i])
      if (rx.test(src))
        assert.fail(f+' punishes absence: '+rx+' — if this is legitimate, name it here');
  }
});

test('NO SCARCITY PRESSURE ANYWHERE A CHILD CAN SEE', () => {
  const shown = code(CLIENT);
  for (const rx of [/last chance/i, /hurry/i, /ends in/i, /countdown/i, /only today/i,
                    /limited time/i, /don't miss/i, /running out/i])
    assert.ok(!rx.test(shown), 'the client pressures a child: '+rx);
  // and the one world event declares its stance in canon
  const we = require('../src/core/worldevents');
  for (const e of Object.values(we.EVENTS))
    assert.match(e.availability, /NO_FOMO/, e.event_id+' lost its anti-FOMO declaration');
});

test('NO COMMERCE REACHES A CHILD', () => {
  const inv = require('../src/core/inventory');
  assert.equal(inv.COMMERCE.status, 'OFF');
  assert.match(inv.COMMERCE.note, /REAL_MONEY=OFF/);
  const shown = code(CLIENT);
  for (const rx of [/\bbuy\b/i, /\bshop\b/i, /\bcoins?\b/i, /\bgems?\b/i, /\bpurchase\b/i, /\bunlock for\b/i])
    assert.ok(!rx.test(shown), 'commerce language reaches a child: '+rx);
});

test('LEAVING IS ALWAYS AS WELCOME AS JOINING', () => {
  // Three systems say this in their own words. If any stops, the spine is gone.
  assert.match(fs.readFileSync('src/core/arena.js','utf8'),
    /Stopping when you want to is part of it/i, 'the arena stopped welcoming stopping');
  assert.match(fs.readFileSync('src/core/stage.js','utf8'),
    /Watching is a proper job too/i, 'the stage stopped welcoming watching');
  assert.match(fs.readFileSync('src/core/garden.js','utf8'),
    /No withering, no guilt/i, 'the garden stopped waiting patiently');
  // and none of them attaches a cost to leaving
  // the stage must keep saying penalty:null rather than assigning one
  assert.match(code('src/core/stage.js'), /penalty\s*:\s*null/,
    'the stage no longer promises there is no penalty');
  assert.ok(!/penalty\s*:\s*(?!null)[^,;}\s]/.test(code('src/core/stage.js')),
    'leaving the stage now costs something');
});

test('A CHILD IS NEVER TOLD THEY FELL SHORT', () => {
  const shown = code(CLIENT);
  for (const rx of [/try harder/i, /you failed/i, /wrong!/i, /not good enough/i,
                    /you lost/i, /better luck/i])
    assert.ok(!rx.test(shown), 'the client tells a child they fell short: '+rx);
});

test('MEMORY OF A CHILD IS A WORLD FACT, NEVER A JUDGEMENT', () => {
  const npcs = require('../src/core/npcs');
  const src = fs.readFileSync('src/core/npcs.js','utf8');
  // Assert the CALL, not the name. A mutant removed the invocation and left the
  // function defined, and a name-only check happily passed.
  assert.match(code('src/core/npcs.js'), /assertNotADossier\s*\(\s*\w+\s*\)\s*;/,
    'the dossier guard is defined but no longer CALLED');
  assert.ok(typeof npcs.assertNotADossier === 'function', 'the dossier guard is gone');
  assert.match(src, /no number here and there never will be/i,
    'the promise that memory carries no number is gone');
  // every noticeable fact is a DEED, not a trait
  for (const k of Object.keys(npcs.NOTICEABLE))
    assert.ok(!/good|bad|smart|kind|clever|nice|best/i.test(k),
      'a world fact judges the child: '+k);
});
