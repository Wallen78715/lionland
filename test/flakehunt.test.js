// FLAKE HUNTER — the instrument that makes the NEXT flake evidence rather than
// a memory. A hunter that cannot catch a failure is decoration, so the negative
// control below plants one and requires it to be captured by name.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');

test('THE HUNTER CAPTURES A PLANTED FAILURE BY NAME, WITH ITS DIAGNOSTIC', () => {
  // a throwaway battery in a scratch directory, so nothing in test/ is touched
  const dir = '/tmp/flakehunt-control';
  fs.rmSync(dir, { recursive:true, force:true });
  fs.mkdirSync(dir + '/test', { recursive:true });
  fs.writeFileSync(dir + '/test/planted.test.js', `
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
test('a test that passes', () => { assert.equal(1, 1); });
test('THE PLANTED FAILURE', () => { assert.equal('observed', 'expected', 'planted diagnostic'); });
`);
  fs.copyFileSync('tools/flakehunt.js', dir + '/flakehunt.js');
  let out = '', code = 0;
  try {
    out = execFileSync(process.execPath, ['flakehunt.js', '1', '/tmp/fh-control.json'],
      { cwd:dir, encoding:'utf8', timeout:60000 });
  } catch (e) { out = (e.stdout||'') + (e.stderr||''); code = e.status; }
  assert.notEqual(code, 0, 'the hunter must exit non-zero when a run fails');
  assert.match(out, /THE PLANTED FAILURE/, 'the failing test was not named in the output');
  const report = JSON.parse(fs.readFileSync('/tmp/fh-control.json','utf8'));
  assert.equal(report.failing_runs, 1);
  assert.equal(report.clean_runs, 0);
  assert.equal(report.flaky_tests.length, 1);
  assert.equal(report.flaky_tests[0].test, 'THE PLANTED FAILURE');
  assert.equal(report.flaky_tests[0].count, 1);
  // the diagnostic must be captured, not merely the name — that is the whole
  // point: the 363/1 run was lost because nothing kept the detail.
  const captured = report.results[0].failures[0].diagnostic;
  assert.ok(captured.length > 20, 'no diagnostic was captured');
  assert.match(captured, /planted diagnostic|expected|observed/,
    'the captured diagnostic does not contain the failure detail: '+captured.slice(0,200));
  fs.rmSync(dir, { recursive:true, force:true });
});

test('A CLEAN WINDOW IS REPORTED AS AN OBSERVATION, NEVER AS A PROOF', () => {
  const src = fs.readFileSync('tools/flakehunt.js','utf8');
  assert.match(src, /not a proof of determinism/i,
    'the hunter must refuse to present a clean window as determinism');
  // and it must record how large the window was, so "clean" is quantified
  assert.match(src, /clean_runs/);
  assert.match(src, /runs:RUNS/);
});
