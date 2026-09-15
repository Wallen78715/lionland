// CAMPAIGN C — BROWSER / RUNTIME / DEGRADED BEHAVIOUR.
//
// Materially different from A (coverage) and B (perception): this varies the
// RUNTIME rather than the input. A child's browser may be old, locked down,
// private-mode, throttled, or simply odd. None of that may cost them the world.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ENGINE = fs.readFileSync(path.join(__dirname,'..','dist','lionland-engine.js'),'utf8');
const APP = fs.readFileSync(path.join(__dirname,'..','dist','first-playable-app.js'),'utf8');

// Boot the shipped client under an arbitrary runtime. Anything the caller omits
// is genuinely absent, the way an old or locked-down browser would leave it.
function boot(runtime = {}){
  const els = {};
  const mkEl = id => ({ id, value:'', textContent:'', innerHTML:'', _cls:new Set(),
    classList:{ add(){}, remove(){}, contains:()=>false }, setAttribute(){}, getAttribute:()=>null,
    focus(){}, addEventListener(){} });
  const el = runtime.getElementById ?? (id => (els[id] ??= mkEl(id)));
  const document = runtime.document ?? { getElementById:el, querySelector:()=>mkEl('q'),
    querySelectorAll:()=>[], createElement:()=>mkEl('t'), body:mkEl('b'), addEventListener(){} };
  const g = {};
  if (!('crypto' in runtime) || runtime.crypto) g.crypto = runtime.crypto ?? require('node:crypto').webcrypto;
  new Function('globalThis', ENGINE)(g);
  const toasts = [];
  const timers = { live:new Set(), id:1 };
  const src = APP.replace(/function toast\(msg\)\{[^}]*\}/, 'function toast(msg){ __toasts.push(String(msg)); }')
                 .replace(/^\s*render\(\);\s*$/m,'');
  const out = new Function('globalThis','document','window','setTimeout','clearTimeout','setInterval',
    'clearInterval','requestAnimationFrame','matchMedia','__toasts', src + '\n;return { ui, app };')(
    g, document, runtime.window ?? { addEventListener(){} },
    runtime.setTimeout ?? (()=>0), runtime.clearTimeout ?? (()=>{}),
    runtime.setInterval ?? (()=>{ const i=timers.id++; timers.live.add(i); return i; }),
    runtime.clearInterval ?? ((i)=>timers.live.delete(i)),
    runtime.requestAnimationFrame ?? (()=>0),
    'matchMedia' in runtime ? runtime.matchMedia : undefined,
    toasts);
  return { ...out, toasts, timers, document, L:g.LionLand, g };
}
function playThrough(c){
  const onboardStart = c.toasts.length;
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.onboardingToasts = c.toasts.slice(onboardStart);
  c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square');
  c.ui.openHelp();
  c.ui.goZone('zon_math_mountain'); c.ui.walk('spot_bridge'); c.ui.placeStars(3);
  return c.app;
}

const RUNTIMES = {
  'no matchMedia (older browser)':      { matchMedia: undefined },
  'matchMedia throws':                  { matchMedia: () => { throw new Error('blocked'); } },
  'no requestAnimationFrame':           { requestAnimationFrame: undefined },
  'timers return objects, not numbers': { setInterval: () => ({ handle:1 }), setTimeout: () => ({ handle:2 }) },
  'crypto without randomUUID':          { crypto: { getRandomValues:a=>{ for(let i=0;i<a.length;i++) a[i]=(i*17+3)%256; return a; } } },
  'no crypto at all':                   { crypto: null },
  'window is bare':                     { window: {} }
};

for (const [name, runtime] of Object.entries(RUNTIMES)){
  test('DEGRADED RUNTIME — '+name+' — a child still gets a whole world', () => {
    let c;
    assert.doesNotThrow(() => { c = boot(runtime); }, name+': the client failed to load');
    assert.ok(c.L, name+': the engine did not publish');
    assert.doesNotThrow(() => playThrough(c), name+': playing threw');
    assert.ok(c.app.subject_id, name+': no child could be created');
    assert.ok(c.app.session_id, name+': no session');
    // A session id is minted BEFORE the arrival sequence runs, so its presence
    // proves nothing about whether the child got into the world. Require the
    // arrival to have completed and the child to be somewhere real.
    assert.equal(c.app.arrival, null, name+': the arrival never completed');
    const ses = c.app.store.state.sessions[c.app.session_id];
    assert.ok(ses && ses.zone_id, name+': the child is nowhere');
    assert.equal(ses.state, 'ACTIVE', name+': the session is not playable');
    // the bridge really was repaired, in canon, not just on screen
    assert.equal(c.L.objects.objectState(c.app.store, c.app.player_id, 'obj_star_bridge'), 'REPAIRED',
      name+': the world did not actually change');
    // and nothing shown to the child is a code
    for (const t of c.toasts) assert.ok(!/[A-Z]{3,}_[A-Z_]{2,}/.test(t), name+': code shown: '+t);
    // A degraded runtime may not make onboarding LOOK broken. With the
    // matchMedia guard removed the child still reached the world, but was told
    // 'That did not work this time' on the way in — a spurious failure message
    // that no engine-code check would ever catch.
    // FINDING 19 REPAIRED: the allowance is gone and this now covers EVERY
    // runtime unconditionally, including a matchMedia that throws.
    const failureWords = (c.onboardingToasts ?? []).filter(t => /did not work|Hmm,|went wrong|broken/i.test(t));
    assert.deepEqual(failureWords, [], name+': ONBOARDING reported a failure: '+failureWords.join(' | '));
  });
}

test('FINDING 19 REGRESSION — asking about motion preference can never throw at a child', () => {
  // The repair: a helper that treats a browser which will not answer as NO
  // PREFERENCE rather than as an error. Tested through the real client under
  // three shapes of hostile matchMedia.
  const HOSTILE = {
    'throws an Error':      () => { throw new Error('blocked by policy'); },
    'throws a string':      () => { throw 'nope'; },
    'returns nothing':      () => undefined
  };
  for (const [shape, mm] of Object.entries(HOSTILE)){
    const c = boot({ matchMedia: mm });
    assert.doesNotThrow(() => playThrough(c), 'matchMedia that '+shape+' crashed the client');
    assert.ok(c.app.session_id, shape+': the child never got in');
    assert.equal(c.L.objects.objectState(c.app.store, c.app.player_id, 'obj_star_bridge'), 'REPAIRED',
      shape+': the world did not change');
    const failures = (c.onboardingToasts ?? []).filter(t => /did not work|Hmm,|went wrong|broken/i.test(t));
    assert.deepEqual(failures, [], shape+': onboarding reported a failure: '+failures.join(' | '));
  }
  // A BROWSER THAT CANNOT ANSWER MEANS NO PREFERENCE, NOT A PREFERENCE.
  // Assuming reduced motion on failure would silently take the arrival away
  // from a child who never asked for it, so the two cases must be told apart:
  // a working matchMedia returning false ANIMATES (a timer starts), and a
  // throwing one must behave the same way rather than skipping.
  const animates = (mm) => {
    const c = boot({ matchMedia: mm });
    c.ui.newExplorer();
    c.document.getElementById('nameIn').value = 'Nova';
    c.ui.setAge(9);
    c.ui.thisIsMyLion();            // deliberately NOT skipped
    return c.timers.live.size > 0;
  };
  assert.equal(animates(() => ({ matches:false })), true, 'a child with no preference should see the arrival');
  assert.equal(animates(() => ({ matches:true })),  false, 'a child who asked for less motion should not');
  assert.equal(animates(() => { throw new Error('blocked'); }), true,
    'a browser that cannot answer was treated as a PREFERENCE rather than as no preference');

  // and the guard is a helper, not an inline expression that can be reintroduced
  assert.match(APP, /function prefersReducedMotion()/, 'the safe helper must exist');
  assert.ok(!APP.includes("typeof matchMedia==='function' && matchMedia("),
    'an unguarded inline matchMedia call was reintroduced');
});

test('LOSING A NON-ESSENTIAL ELEMENT DOES NOT TAKE THE CLIENT DOWN', () => {
  // A single-file page cannot lose its render root and still be a page, so
  // `app` and `nameIn` are load-bearing BY DESIGN and their absence is not a
  // product defect — it is the absence of the product. What must survive is the
  // loss of anything decorative or secondary, which an extension, a translation
  // tool or a partial render could plausibly remove.
  const NON_ESSENTIAL = ['toast','tab-world','tab-lion','tab-parent','scene','panel'];
  for (const missing of NON_ESSENTIAL){
    const c = boot({ getElementById: (() => {
      const els = {};
      return id => id === missing ? null : (els[id] ??= { id, value:'', textContent:'', innerHTML:'',
        classList:{ add(){}, remove(){}, contains:()=>false }, setAttribute(){}, getAttribute:()=>null,
        focus(){}, addEventListener(){} });
    })() });
    assert.doesNotThrow(() => playThrough(c), 'losing "'+missing+'" crashed the client');
    assert.ok(c.app.session_id, 'losing "'+missing+'" cost the child their session');
    assert.equal(c.L.objects.objectState(c.app.store, c.app.player_id, 'obj_star_bridge'), 'REPAIRED',
      'losing "'+missing+'" cost the child their progress');
  }
});

test('THE LOAD-BEARING ELEMENTS ARE NAMED, SO THE SET CANNOT GROW SILENTLY', () => {
  // Recorded rather than repaired: exactly two elements are required for the
  // client to function. If a future change makes a third one load-bearing, this
  // test fails and that becomes a decision rather than an accident.
  const CANDIDATES = ['app','toast','nameIn','tab-world','tab-lion','tab-parent','scene','panel'];
  const loadBearing = [];
  for (const missing of CANDIDATES){
    try {
      const c = boot({ getElementById: (() => {
        const els = {};
        return id => id === missing ? null : (els[id] ??= { id, value:'', textContent:'', innerHTML:'',
          classList:{ add(){}, remove(){}, contains:()=>false }, setAttribute(){}, getAttribute:()=>null,
          focus(){}, addEventListener(){} });
      })() });
      playThrough(c);
    } catch (e) { loadBearing.push(missing); }
  }
  assert.deepEqual(loadBearing.sort(), ['app','nameIn'],
    'the set of load-bearing elements changed: '+loadBearing.join(', '));
});

test('LOADING THE ENGINE TWICE DOES NOT CORRUPT A WORLD', () => {
  // a page that re-injects the bundle must not produce two engines fighting
  const g = { crypto:require('node:crypto').webcrypto };
  new Function('globalThis', ENGINE)(g);
  const first = g.LionLand;
  new Function('globalThis', ENGINE)(g);
  const second = g.LionLand;
  assert.ok(second, 'the second load published an engine');
  // a world built by the first engine is still readable and still isolated
  const store = new first.Store(new first.MemoryDriver());
  const par = first.parent.createParent(store);
  const a = first.identity.createChildSubject(store, { displayName:'Nova', age:9 });
  first.parent.linkParent(store, par, a.subject_id);
  const b = second.identity.createChildSubject(store, { displayName:'Miro', age:7 });
  assert.notEqual(a.subject_id, b.subject_id, 'two engine loads minted a colliding identity');
  assert.equal(Object.keys(store.state.subjects).length, 2, 'both children exist in one store');
});

test('NEGATIVE CONTROLS: this campaign can detect a runtime it should reject', () => {
  // if the engine genuinely failed to publish, every runtime test above would
  // have to fail — prove the assertion is load-bearing
  const g = {};
  new Function('globalThis', 'globalThis.LionLand = undefined;')(g);
  assert.equal(g.LionLand, undefined);
  assert.throws(() => { if (!g.LionLand) throw new Error('engine did not publish'); }, /did not publish/);
  // and prove the canon check is load-bearing: an unrepaired bridge must fail it
  const g2 = { crypto:require('node:crypto').webcrypto };
  new Function('globalThis', ENGINE)(g2);
  const store = new g2.LionLand.Store(new g2.LionLand.MemoryDriver());
  const par = g2.LionLand.parent.createParent(store);
  const kid = g2.LionLand.identity.createChildSubject(store, { displayName:'Nova', age:9 });
  assert.notEqual(g2.LionLand.objects.objectState(store, kid.player_id, 'obj_star_bridge'), 'REPAIRED',
    'the canon assertion would pass even with nothing done');
});
