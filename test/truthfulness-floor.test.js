// CROSS-CUTTING FLOOR — LION LAND DOES NOT TELL A CHILD ANYTHING UNTRUE.
//
// Six separate batteries now protect pieces of this: report honesty, Captain's
// memory, Captain's scripted contract, history provenance, the language bridge,
// and the time-limit messages. Each could be eroded alone without any single one
// noticing. This asserts the PROPERTY, across every engine and the shipped client.
//
// Its sibling is test/no-coercion-floor.test.js: that one says the world never
// PRESSURES a child; this one says it never LIES to one.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

function code(file){
  return fs.readFileSync(file,'utf8')
    .replace(/\/\*[\s\S]*?\*\//g,' ')
    .split('\n').map(l => l.replace(/\/\/.*$/,'')).join('\n');
}
const ENGINES = fs.readdirSync('src/core').filter(f=>f.endsWith('.js')).map(f=>'src/core/'+f);
const CLIENT = 'dist/first-playable-app.js';
const EVERYTHING = ENGINES.map(code).join('\n') + '\n' + code(CLIENT);

test('NOTHING CLAIMS A HUMAN HAS ACTED WHEN NONE HAS', () => {
  for (const rx of [/has been reviewed/i, /a human (has|will)/i, /we have (seen|read)/i,
                    /reported to the authorities/i, /your parents have been (told|notified)/i,
                    /someone is on the way/i, /action has been taken/i, /has been escalated/i])
    assert.ok(!rx.test(EVERYTHING), 'something claims a human acted: '+rx);
});

test('NOTHING CLAIMS DURABILITY THE PRODUCT DOES NOT HAVE', () => {
  // Client persistence is not implemented. A reload is a fresh world.
  for (const rx of [/everything is saved/i, /your progress is safe/i,
                    /pick up where you left off/i, /saved forever/i,
                    /we('| wi)ll remember (you|everything)/i])
    assert.ok(!rx.test(EVERYTHING), 'something promises durability: '+rx);
  // and the client still runs on the in-memory driver with no browser storage
  const app = code(CLIENT);
  assert.match(app, /MemoryDriver/, 'the client no longer runs on the in-memory driver');
  assert.ok(!/localStorage|sessionStorage|indexedDB/i.test(app),
    'the client reached for browser storage — that is a persistence claim');
});

test('NOTHING CLAIMS A SENSE OR A BOND THE PRODUCT CANNOT HAVE', () => {
  for (const rx of [/I can see you/i, /I can hear you/i, /I am listening/i,
                    /I know what you are thinking/i, /I will always be here/i,
                    /I am your best friend/i, /\bI love you\b/i, /I missed you/i])
    assert.ok(!rx.test(EVERYTHING), 'something manufactures intimacy: '+rx);
});

test('NO LIVE AI IS CLAIMED, AND NOTHING REACHES OUTSIDE', () => {
  assert.match(fs.readFileSync('src/core/captain.js','utf8'), /BLOCKED_EXTERNAL/,
    'the live-AI block is gone');
  for (const rx of [/fetch\s*\(/, /XMLHttpRequest/, /https?:\/\/[a-z]/i, /openai|anthropic|gpt-/i])
    assert.ok(!rx.test(EVERYTHING), 'something reaches outside the product: '+rx);
});

test('EVERY PROVENANCE LABEL THAT EXISTS IS STILL DECLARED', () => {
  const history = require('../src/core/history');
  assert.equal(history.SOURCE_NOTE, 'BUILDER_WRITTEN_NOT_PEER_REVIEWED');
  for (const c of history.claims())
    assert.ok(history.PROVENANCE.includes(c.provenance), 'an unlabelled historical claim');
  // canon lions keep their Founder markers
  const lions = require('../src/core/collection').LIONS;
  assert.equal(lions.col_lumen.provenance, 'FOUNDER_APPROVED_CANON');
  assert.equal(lions.col_coral.provenance, 'FOUNDER_APPROVED_CANON');
  // every inhabitant declares where it came from
  const npcs = require('../src/core/npcs');
  for (const [id,v] of Object.entries(npcs.NPCS))
    assert.ok(v.provenance, id+' has no provenance');
  // and the art still says what it is
  assert.ok((fs.readFileSync(CLIENT,'utf8').match(/development art/gi)||[]).length >= 2,
    'the development-art label has been thinned');
});

test('EVERY SYNTHETIC PARTICIPANT IS LABELLED AS ONE', () => {
  const cafe = require('../src/core/cafe');
  for (const g of cafe.SYNTHETIC_GUESTS)
    assert.equal(g.synthetic, true, g.displayName+' is no longer labelled synthetic');
  assert.match(fs.readFileSync('src/core/cafe.js','utf8'), /not real children/i,
    'the cafe no longer says its guests are not real children');
  assert.match(fs.readFileSync('src/core/presence.js','utf8'), /pretend friends/i,
    'the venue no longer calls its companions pretend friends');
});

test('THE TWO FLOORS ARE SIBLINGS AND BOTH ARE WIRED', () => {
  // no-coercion says the world never pressures; truthfulness says it never lies.
  const gate = fs.readFileSync('tools/gate.js','utf8');
  assert.match(gate, /no-coercion-floor/, 'the no-coercion floor is not in the gate');
  assert.match(gate, /truthfulness-floor/, 'this floor is not in the gate');
});
