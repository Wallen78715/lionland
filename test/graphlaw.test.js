// OMEGA §236 — WORLD GRAPH REGRESSION LAW. Every check here exists because a
// real bug in this programme slipped past every other battery.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const gc = require('../openworld/graphcheck');
const { SPOTS, SPOT_GRAPH } = require('../src/core/movement');

test('THE WORLD GRAPH IS CLEAN: no duplicate keys, no zone without a graph, no orphan spot, no ghost edge, one placement each', () => {
  const r = gc.report();
  assert.deepEqual(r.duplicate_keys, [], 'a duplicate key silently erases the edges written before it');
  assert.deepEqual(r.zones_without_graph, [], 'a zone with spots but no graph cannot be routed through');
  assert.deepEqual(r.orphan_spots, [], 'a declared spot with no edges is unreachable');
  assert.deepEqual(r.ghost_edges, [], 'an edge to an undeclared spot is a route to nowhere');
  assert.deepEqual(r.placement.multi_placed, []);
  assert.deepEqual(r.placement.unplaced, []);
  assert.deepEqual(r.placement.phantom, []);
  assert.equal(r.clean, true);
});

test('PRESENTATION CROSS-CHECK: every engine spot is drawable and every drawn spot exists', () => {
  const p = gc.presentationCrossCheck();
  if (!p.checked) return; // unbuilt app: the build-freshness battery covers that
  assert.deepEqual(p.undrawn, [], 'a spot the child cannot see is content they cannot reach');
  assert.deepEqual(p.ghosts, [], 'a spot the UI draws but the engine lacks is a dead click');
});

test('REGRESSION GUARD — the duplicate-key detector actually detects (counterfactual fixture)', () => {
  // The real bug: two `spot_gate:` keys in one literal, last-key-wins, edges lost.
  // With a clean graph, "detect duplicates" and "return nothing" look identical,
  // so the detector is fed a source that genuinely contains the defect.
  const good = fs.readFileSync(require.resolve('../src/core/movement'),'utf8');
  assert.deepEqual(gc.duplicateKeys(good), []);
  const poisoned = good.replace(
    "zon_lion_gate: { spot_lantern:['spot_gate','spot_ledger'],",
    "zon_lion_gate: { spot_gate:['spot_arrival'], spot_lantern:['spot_gate','spot_ledger'],");
  assert.notEqual(poisoned, good, 'fixture applied');
  const found = gc.duplicateKeys(poisoned);
  assert.ok(found.some(f=>f.key === 'spot_gate' && f.count === 2), 'the exact historical defect is caught: '+JSON.stringify(found));
});

test('REGRESSION GUARD — enriching a zone absent from the graph fails loudly instead of no-opping', () => {
  // The other real bug: an edit "adding" edges to a zone that had no graph entry
  // silently did nothing. Now it must throw.
  assert.throws(() => gc.assertZoneInGraph('zon_a_zone_that_does_not_exist'), /ZONE_ABSENT_FROM_GRAPH/);
  for (const zone of Object.keys(SPOT_GRAPH)) assert.ok(gc.assertZoneInGraph(zone));
  // and every multi-spot zone really does have one
  for (const [zone, spots] of Object.entries(SPOTS))
    if (spots.length > 1) assert.ok(SPOT_GRAPH[zone], zone+' needs adjacency');
});

test('LIVE BUG FIXED: the arrival spot the shipped UI walks to is declared and routable', () => {
  // F-011 replaced the gate spot list wholesale and dropped spot_arrival, so the
  // UI's own walk-in threw UNKNOWN_SPOT_IN_ZONE. No battery noticed; the graph
  // law did. Regression locked here.
  assert.ok(SPOTS.zon_lion_gate.includes('spot_arrival'), 'the place a child arrives must be a declared place');
  const move = require('../src/core/movement');
  assert.ok(move.route('zon_lion_gate','spot_arrival','spot_ledger'), 'and it must connect to the rest of the gate');
});
