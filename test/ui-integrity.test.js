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
