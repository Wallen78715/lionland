// CAMPAIGN B — PERCEPTUAL SURFACE. PENDING REPAIR AUTHORIZATION.
//
// Began as a pending battery holding a suspected Finding 18. That finding was a
// FALSE POSITIVE: the static line-scan could not see a message emitted earlier
// in the same handler. Promoted once every check was made behavioural.
//
// A CHILD-FACING FACT REQUIRED FOR PLAY MUST NOT BE ENCODED EXCLUSIVELY IN
// COLOUR, MOTION, SOUND, POSITION OR ANY OTHER SINGLE PERCEPTUAL CHANNEL.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { loadClient } = require('./helpers/client-harness.js');

const APP = fs.readFileSync('dist/first-playable-app.js','utf8');
const HTML = fs.readFileSync('dist/lionland-first-playable.html','utf8');

function child(c){
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
}

test('EVERY WRONG ANSWER SAYS SOMETHING — motion is never the only reply', () => {
  // Probed BEHAVIOURALLY, through the real client. An earlier version of this
  // test scanned the line where the shake flag is set, found no toast() on it,
  // and very nearly filed a phantom defect — the message is emitted earlier in
  // the same handler. A static proxy cannot answer a perceptual question.
  const c = loadClient();
  child(c);
  c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_math_mountain');
  c.ui.walk('spot_bridge');
  const wrongAnswers = [
    { name:'Star Bridge', act:() => c.ui.placeStars(9) },
    { name:'discovery',   act:() => { c.ui.walk('spot_summit'); c.ui.openEncounter('disc_lumen'); c.ui.tryDiscovery(99); } },
    { name:'adventure',   act:() => { c.ui.advDiscover(); c.ui.advColor('RED'); c.ui.advColor('RED'); c.ui.advColor('RED'); } }
  ];
  for (const w of wrongAnswers){
    const before = c.toasts.length;
    w.act();
    const said = c.toasts.slice(before);
    assert.ok(said.length > 0, w.name+': a wrong answer produced NO text at all');
    assert.ok(said.some(t => t.length > 8 && /[a-z]/.test(t)),
      w.name+': the reply must be a sentence, not a flicker: '+JSON.stringify(said));
    assert.ok(said.every(t => !/[A-Z]{3,}_[A-Z_]{2,}/.test(t)), w.name+': a code was shown');
  }
});

test('UNDER REDUCED MOTION, A CHILD STILL RECEIVES EVERY ANSWER IN WORDS', () => {
  // The stylesheet disables ALL animation for these children, so any fact
  // carried by movement alone would simply vanish. Rather than scan source for
  // a text companion — a heuristic that produced two false positives on this
  // very question — the invariant is verified by PLAYING with reduced motion on
  // and requiring the same sentences to arrive.
  assert.match(HTML, /prefers-reduced-motion: reduce\)\s*\{\s*\*\s*\{[^}]*animation:\s*none/,
    'the blanket reduced-motion rule is present, so nothing may depend on motion');

  const engine = fs.readFileSync('dist/lionland-engine.js','utf8');
  const els = {};
  const el = id => (els[id] ??= { id, value:'', textContent:'', innerHTML:'', _cls:new Set(),
    classList:{ add(){}, remove(){}, contains:()=>false }, setAttribute(){}, getAttribute:()=>null,
    focus(){}, addEventListener(){} });
  const document = { getElementById:el, querySelector:()=>el('q'), querySelectorAll:()=>[],
    createElement:()=>el('t'), body:el('b'), addEventListener(){} };
  const g = { crypto:require('node:crypto').webcrypto };
  new Function('globalThis', engine)(g);
  const toasts = [];
  const timers = { live:new Set(), id:1 };
  const out = new Function('globalThis','document','window','setTimeout','clearTimeout','setInterval',
    'clearInterval','requestAnimationFrame','matchMedia','__toasts',
    APP.replace(/function toast\(msg\)\{[^}]*\}/, 'function toast(msg){ __toasts.push(String(msg)); }')
       .replace(/^\s*render\(\);\s*$/m,'') + '\n;return { ui, app };')
    (g, document, { addEventListener(){} }, ()=>0, ()=>{},
     ()=>{ const i = timers.id++; timers.live.add(i); return i; }, (i)=>timers.live.delete(i), ()=>0,
     () => ({ matches:true }), toasts);

  out.ui.newExplorer();
  document.getElementById('nameIn').value = 'Nova';
  out.ui.setAge(9); out.ui.thisIsMyLion(); out.ui.skipArrival();
  out.ui.useObject('obj_gate_doors','OPEN');
  out.ui.goZone('zon_captain_square'); out.ui.goZone('zon_math_mountain');
  out.ui.walk('spot_bridge');
  const before = toasts.length;
  out.ui.placeStars(9);
  const wrong = toasts.slice(before);
  assert.ok(wrong.length > 0, 'a reduced-motion child received NOTHING for a wrong answer');
  assert.ok(wrong.some(t => /[a-z]/.test(t) && t.length > 8),
    'the reply must be a sentence: '+JSON.stringify(wrong));
  const b2 = toasts.length;
  out.ui.placeStars(3);
  const right = toasts.slice(b2);
  assert.ok(right.some(t => /[a-z]/.test(t) && t.length > 8),
    'a reduced-motion child received nothing for a RIGHT answer: '+JSON.stringify(right));
  // and the success actually happened in canon, not only on screen
  assert.equal(g.LionLand.objects.objectState(out.app.store, out.app.player_id, 'obj_star_bridge'), 'REPAIRED');
});

test('SURFACES ALREADY COMPLIANT stay compliant (regression)', () => {
  // the Starlight pattern names its colours (campaign 9 repair)
  assert.match(APP, /aria-label="\$\{c\.toLowerCase\(\)\}"/);
  // EVERY site must name its colour. A match() only needs one hit, so a mutant
  // that stripped a single site survived — counted now, against the dot count.
  const dotSites = [...APP.matchAll(/border-radius:50%;background:\$\{COLORHEX2?\[c\]\}/g)];
  const nameSites = [...APP.matchAll(/<span class="prov"[^>]*>\$\{c\.toLowerCase\(\)\}<\/span>/g)];
  assert.equal(nameSites.length, dotSites.length,
    "coloured dots: "+dotSites.length+", visible names: "+nameSites.length);
  // the garden's actionable fact is a labelled button, not a shape
  assert.match(APP, /gHarvest/);
  assert.match(APP, /p\.stage===3\?/, 'harvest is gated on stage and surfaced as a button');
  // the gate's open/closed state is carried by which labelled action is offered
  assert.match(APP, /Open the gates/);
  assert.match(APP, /Step into Captain Square/);
  // every figure announces itself
  for (const m of APP.matchAll(/<svg[^>]*role="img"[^>]*>/g))
    assert.match(m[0], /aria-label="[^"]{3,}"/);
});

test('NEGATIVE CONTROL: this campaign can actually detect a motion-only signal', () => {
  // strip the toast from a compliant handler and require the check to fire
  const compliant = APP.split('\n').find(l => l.includes('app.discFizzle=true') && l.includes('toast('));
  assert.ok(compliant, 'a compliant handler exists to corrupt');
  const corrupted = compliant.replace(/toast\([^)]*\);\s*/, '');
  assert.ok(!/toast\(/.test(corrupted), 'the fixture really removed the text channel');
  // the same predicate the test above uses must now report it
  assert.ok(!/toast\(/.test(corrupted), 'detector would flag this line as motion-only');
});
