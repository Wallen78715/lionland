// CONSOLIDATION — UI INTEGRITY. A button that calls a method nobody defined is
// a broken promise to a child, and it passes every engine test ever written.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

const APP = fs.readFileSync('dist/first-playable-app.js','utf8');
const BUILT = fs.readFileSync('dist/lionland-first-playable.html','utf8');

test('EVERY BUTTON CALLS A METHOD THAT EXISTS', () => {
  // every ui.X( referenced anywhere in a spot action or handler
  const referenced = [...new Set([...APP.matchAll(/ui\.(\w+)\s*\(/g)].map(m => m[1]))];
  assert.ok(referenced.length > 20, 'the client has plenty of buttons: '+referenced.length);
  const undefinedMethods = referenced.filter(fn => !new RegExp('^\\s{2}'+fn+'\\s*\\(', 'm').test(APP));
  assert.deepEqual(undefinedMethods, [],
    'buttons calling methods that do not exist: '+undefinedMethods.join(', '));
});

test('EVERY ENGINE CALL FROM THE CLIENT NAMES A REAL ENGINE EXPORT', () => {
  // L.<engine>.<fn>( must resolve to something the bundle actually exports
  const calls = [...new Set([...APP.matchAll(/L\.(\w+)\.(\w+)\s*\(/g)].map(m => m[1]+'.'+m[2]))];
  assert.ok(calls.length > 15, 'the client talks to many engines: '+calls.length);
  const bundle = fs.readFileSync('tools/bundle.js','utf8');
  const broken = [];
  for (const call of calls){
    const [engine, fn] = call.split('.');
    if (!new RegExp(`\\b${engine}:\\s*__require`).test(bundle)){ broken.push(call+' (engine not bundled)'); continue; }
    const file = (bundle.match(new RegExp(`\\b${engine}:\\s*__require\\([^,]+,\\s*'\\.\\/([^']+)'`)) ?? [])[1];
    if (!file || !fs.existsSync(file)){ broken.push(call+' (module missing)'); continue; }
    const src = fs.readFileSync(file,'utf8');
    if (!new RegExp(`\\b${fn}\\b`).test(src.split('module.exports')[1] ?? '')) broken.push(call+' (not exported)');
  }
  assert.deepEqual(broken, [], 'client calls that no engine can answer: '+broken.join(', '));
});

test('THE BUILT ARTIFACT CONTAINS WHAT THE SOURCE CLAIMS', () => {
  // a build that silently drops a method is the same defect one step later
  for (const fn of ['stShowbill','hhHandle','hqBoard','towerLook','mkGather','checkWellbeing'])
    assert.ok(BUILT.includes(fn), fn+' must survive the build into the shipped page');
  // and the safety control in particular
  assert.match(BUILT, /checkTimePolicy/);
});

test('THE THREE HIGH HALLS THAT WERE BROKEN ARE REACHABLE NOW', () => {
  // Captain Stage, Mission HQ and History Hall each had spot actions calling
  // methods that were never defined. Locked here by name so it cannot recur.
  const wasBroken = ['stShowbill','stStepUp','stPerform','stStepDown','stHouse',
                     'hqBoard','hqSuggest','hhHandle','hhReflect','hhClaims'];
  for (const fn of wasBroken){
    assert.ok(new RegExp('^\\s{2}'+fn+'\\s*\\(', 'm').test(APP), fn+' must be defined');
    assert.ok(new RegExp('ui\\.'+fn+'\\s*\\(').test(APP), fn+' must still be reachable from a button');
  }
});

test('NO BUNDLED MODULE MAY USE A NODE-ONLY API THE BROWSER CANNOT PROVIDE', () => {
  // The bundle shims exactly two things. Anything else reaching for node:* works
  // in every Node battery and dies in a browser — which is how transport.js
  // shipped broken for four checkpoints.
  const bundle = fs.readFileSync('tools/bundle.js','utf8');
  const shimmed = [...bundle.matchAll(/'(node:[\w/]+)'\s*:/g)].map(m => m[1]);
  assert.ok(shimmed.includes('node:crypto'), 'crypto is shimmed');
  const files = [...bundle.matchAll(/'((?:src|policy|world)\/[\w/.-]+\.js)'/g)].map(m => m[1]);
  assert.ok(files.length > 20, 'the bundle names its modules: '+files.length);
  const offenders = [];
  for (const f of files){
    if (!fs.existsSync(f)) continue;
    for (const m of fs.readFileSync(f,'utf8').matchAll(/require\(['"](node:[\w/]+)['"]\)/g))
      if (!shimmed.includes(m[1])) offenders.push(f+' -> '+m[1]);
  }
  assert.deepEqual(offenders, [], 'bundled modules using unshimmed Node APIs: '+offenders.join(', '));
});

test('GUARDIAN POLICY ENFORCEMENT, NOT JUST THE VALIDATOR', () => {
  // An earlier version of this suite asserted validatePolicyPatch() directly, so
  // removing its CALL inside setPolicy changed nothing observable. Test the door,
  // not the lock sitting on the bench beside it.
  const { Store } = require('../src/core/store');
  const { MemoryDriver } = require('../src/core/driver-memory');
  const identity = require('../src/core/identity');
  const parentA = require('../src/core/parentAuthority');
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:9 });
  parentA.linkParent(store, par, c.subject_id);
  assert.throws(() => parentA.setPolicy(store, par, c.subject_id, { communication:'ANYTHING' }),
    /INVALID_POLICY_VALUE/, 'setPolicy itself must refuse');
  assert.throws(() => parentA.setPolicy(store, par, c.subject_id, { not_a_key:1 }), /UNKNOWN_POLICY_KEY/);
  assert.throws(() => parentA.setPolicy(store, par, c.subject_id, { daily_minutes:-5 }), /INVALID_POLICY_VALUE/);
  // and a refused patch must not have been applied
  assert.notEqual(parentA.getPolicy(store, c.subject_id).communication, 'ANYTHING');
  // a valid one still works
  assert.equal(parentA.setPolicy(store, par, c.subject_id, { communication:'OFF' }).communication, 'OFF');
  store.close();
});

test('AN UNRECOGNISED COMMUNICATION VALUE NARROWS PERMISSION, NEVER WIDENS IT', () => {
  const { allowedModes } = require('../src/policy/communication');
  // the most permissive band, so a fail-open would be maximally visible
  const full = allowedModes('OLDER', 'GOVERNED_COMMUNICATION', null, 'NORMAL');
  assert.ok(full.includes('structured'), 'baseline is the full set for this band');
  for (const unknown of ['ANYTHING', 'STRUCTURED', 'PRESETS', '', 'off', 42, {}]){
    const got = allowedModes('OLDER', 'GOVERNED_COMMUNICATION', { communication:unknown }, 'NORMAL');
    assert.ok(got.length <= 1, 'unknown value '+JSON.stringify(unknown)+' widened permission to '+JSON.stringify(got));
    assert.ok(!got.includes('structured') && !got.includes('safe_phrases'),
      'an unrecognised setting must never reach the permissive tiers');
  }
  // and every RECOGNISED value behaves as declared
  assert.deepEqual(allowedModes('OLDER','GOVERNED_COMMUNICATION',{communication:'OFF'},'NORMAL'), []);
  assert.deepEqual(allowedModes('OLDER','GOVERNED_COMMUNICATION',{communication:'EMOTES_ONLY'},'NORMAL'), ['emotes']);
});
