#!/usr/bin/env node
// FLAKE HUNTER — the observed 363/1 run was lost because nothing captured it.
// This runs the suite repeatedly, records EVERY failing test by name with its
// full diagnostic, and reports per-test stability. It cannot make a flake happen;
// it guarantees the next one is evidence rather than a memory.
//
// Usage: node tools/flakehunt.js [runs] [outfile]
'use strict';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const RUNS = Number(process.argv[2] || 5);
const OUT = process.argv[3] || '/tmp/flakehunt.json';
const BATTERIES = fs.readdirSync('test').filter(f => f.endsWith('.test.js')).map(f => 'test/'+f).sort();

// Parse TAP: every "not ok N - name" with the YAML block that follows it.
function parse(output){
  const lines = output.split('\n');
  const failures = [];
  for (let i = 0; i < lines.length; i++){
    const m = lines[i].match(/^\s*not ok \d+ - (.+)$/);
    if (!m) continue;
    const diag = [];
    for (let j = i+1; j < lines.length && j < i+25; j++){
      if (/^\s*(not )?ok \d+ /.test(lines[j])) break;
      diag.push(lines[j]);
    }
    failures.push({ test:m[1].trim(), diagnostic:diag.join('\n').slice(0, 1200) });
  }
  const pass = Number((output.match(/^# pass (\d+)/m) || [])[1] ?? -1);
  const fail = Number((output.match(/^# fail (\d+)/m) || [])[1] ?? -1);
  return { pass, fail, failures };
}

// Node's own test runner sets NODE_TEST_CONTEXT in child processes, which
// switches the child's reporter and left this parser seeing nothing at all — the
// hunter reported a CLEAN window while a planted failure sat inside it. An
// instrument that goes quiet when nested is worse than no instrument.
function childEnv(){
  const e = { ...process.env };
  delete e.NODE_TEST_CONTEXT;
  delete e.NODE_OPTIONS;
  return e;
}
function run(){
  try {
    const out = execFileSync(process.execPath, ['--test', ...BATTERIES],
      { encoding:'utf8', timeout: 280000, stdio:['ignore','pipe','pipe'], env: childEnv() });
    return parse(out);
  } catch (e) {
    // a non-zero exit still carries the TAP we need
    return parse((e.stdout || '') + (e.stderr || ''));
  }
}

const started = new Date().toISOString();
const results = [];
for (let i = 1; i <= RUNS; i++){
  const r = run();
  results.push({ run:i, pass:r.pass, fail:r.fail, failures:r.failures });
  if (r.fail > 0){
    console.log(`RUN ${i}: ${r.fail} FAILURE(S) CAPTURED`);
    for (const f of r.failures) console.log('  - ' + f.test);
  } else {
    console.log(`run ${i}: ${r.pass} pass, 0 fail`);
  }
}
const flaky = {};
for (const r of results) for (const f of r.failures) flaky[f.test] = (flaky[f.test] || 0) + 1;
const report = { started, finished:new Date().toISOString(), runs:RUNS,
  batteries:BATTERIES.length,
  clean_runs: results.filter(r => r.fail === 0).length,
  failing_runs: results.filter(r => r.fail > 0).length,
  flaky_tests: Object.entries(flaky).map(([test,count]) => ({ test, count, of:RUNS })),
  results,
  note:'A clean report means no flake was OBSERVED in this window. It is not a proof of determinism.' };
fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
console.log(`\nclean ${report.clean_runs}/${RUNS} · flaky tests observed: ${report.flaky_tests.length} · report: ${OUT}`);
process.exit(report.failing_runs > 0 ? 1 : 0);
