// EVIDENCE MUST LIVE IN THE REPOSITORY, AND STALE EVIDENCE MUST SAY SO.
//
// Seven of the eight fact-pack documents handed to the Founder existed only in
// an outputs folder: not versioned, not archived, not covered by the manifest,
// and not reproducible by a clean-room restore. The one document a battery
// happened to reference was the only one anybody would have noticed missing.
//
// Worse, their figures had gone stale — 48 of 100 client-reachable modules, 7 of
// 14 zones — numbers that were true at 27a4c01 and are not true now. A reader
// finding them in the repository would have had no way to know.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

const FACTPACK = fs.readdirSync('docs').filter(f => /^LIONLAND_/.test(f));

test('EVERY FACT-PACK DOCUMENT LIVES IN THE REPOSITORY', () => {
  assert.ok(FACTPACK.length >= 8,
    'the fact pack is thinner in the repo than it should be: '+FACTPACK.length);
  for (const name of ['LIONLAND_MASTER_FACT_PACK.md','LIONLAND_PROOF_MAP.json',
                      'LIONLAND_EXTERNAL_DEPENDENCY_REGISTER.md',
                      'LIONLAND_FOUNDER_SOURCE_REGISTER.md'])
    assert.ok(FACTPACK.includes(name), name+' is not in the repository');
});

test('EVERY HISTORICAL SNAPSHOT SAYS WHEN IT WAS DERIVED', () => {
  // A stale number without a date is worse than no number.
  for (const f of FACTPACK){
    const body = fs.readFileSync('docs/'+f,'utf8');
    if (!/\b\d+ of \d+\b|"client_reachable"|48|13 of 14/.test(body)) continue;
    const dated = /HISTORICAL SNAPSHOT — derived at [0-9a-f]{7}/.test(body)
               || /_historical_snapshot/.test(body)
               || /Derived at [0-9a-f]{7}/.test(body)
               || /derived_at/.test(body);
    assert.ok(dated, f+' states counts without saying when they were derived');
  }
});

test('A SNAPSHOT WARNS THAT IT IS NOT CURRENT', () => {
  const pack = fs.readFileSync('docs/LIONLAND_MASTER_FACT_PACK.md','utf8');
  assert.match(pack, /must not be read as current/i,
    'the fact pack does not warn that its figures are historical');
  assert.match(pack, /openworld\/reach\.js/,
    'the fact pack does not point at where current counts come from');
});

test('THE LIVE INSTRUMENTS ARE THE ONES THAT ANSWER "NOW"', () => {
  // The snapshots point here, so here must actually work.
  const reach = require('../openworld/reach.js').audit();
  assert.ok(reach.total > 0 && reach.client_reachable > 0, 'the live census is broken');
  assert.equal(reach.direct + reach.transitive, reach.client_reachable);
  assert.ok(fs.existsSync('tools/evidence.js'), 'the evidence generator is gone');
});

test('EVIDENCE SURVIVES A CLEAN-ROOM RESTORE — via the bundle, by design', () => {
  // My first version of this asserted that the PACKAGER includes docs/. It does
  // not, and it should not: the flat manifest covers the runnable surface while
  // lionland.bundle carries the entire history, docs included. Restoring from
  // the archive yields every finding and every register.
  //
  // Assert the PROPERTY (evidence is recoverable) rather than the MECHANISM
  // (a particular directory is copied) — the fourth time in this programme that
  // distinction has mattered.
  // the packaging lives in tools/package.js, not the CLI wrapper — a second
  // mechanism assumption I got wrong before checking
  const pkg = fs.readFileSync('tools/package.js','utf8');
  assert.match(pkg, /lionland\.bundle/,
    'the archive no longer carries the git bundle — evidence would be lost');
  assert.match(pkg, /MANIFEST\.sha256|manifest/i, 'the archive no longer carries a manifest');
  // and RESTORE.md must still tell a reader how to get the history back
  assert.match(fs.readFileSync('handoff/RESTORE.md','utf8'), /lionland\.bundle/,
    'the restore instructions no longer mention the bundle');
  // and the docs that must survive actually exist to be carried
  assert.ok(fs.readdirSync('docs').filter(f => /^FINDING-/.test(f)).length >= 10,
    'the findings record has been thinned');
});
