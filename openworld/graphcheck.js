// OMEGA §236 — WORLD GRAPH REGRESSION LAW, made mechanical.
// Two real bugs in this programme's history motivate every check below:
//   1. a duplicate `spot_gate:` key in one object literal, where JavaScript's
//      last-key-wins silently discarded the edges just added;
//   2. an "edit" to a zone that had no graph entry at all, which silently
//      no-opped and left a zone with no adjacency.
// Neither threw. Both passed tests. So the law is: these must be DETECTABLE.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const SRC = path.join(__dirname, '..', 'src', 'core', 'movement.js');

// --- 1. duplicate keys, found in SOURCE (the runtime object cannot show them) ---
function duplicateKeys(source = fs.readFileSync(SRC,'utf8')){
  const found = [];
  // walk each top-level registry block and collect key occurrences per block
  for (const blockName of ['SPOTS','SPOT_GRAPH']){
    const start = source.indexOf(`const ${blockName} = {`);
    if (start === -1){ found.push({ block:blockName, key:'(missing block)', count:0 }); continue; }
    let depth = 0, i = source.indexOf('{', start), end = i;
    for (; i < source.length; i++){
      if (source[i] === '{') depth++;
      else if (source[i] === '}'){ depth--; if (depth === 0){ end = i; break; } }
    }
    const block = source.slice(start, end + 1);
    // count zone-level keys and, inside each zone, spot-level keys
    const zoneKeys = [...block.matchAll(/^\s{2}(\w+):/gm)].map(m=>m[1]);
    tally(zoneKeys).forEach(([k,n]) => { if (n > 1) found.push({ block:blockName, scope:'zone', key:k, count:n }); });
    for (const zone of new Set(zoneKeys)){
      const zStart = block.indexOf(`  ${zone}: {`);
      if (zStart === -1) continue;
      let d = 0, j = block.indexOf('{', zStart), zEnd = j;
      for (; j < block.length; j++){
        if (block[j] === '{') d++;
        else if (block[j] === '}'){ d--; if (d === 0){ zEnd = j; break; } }
      }
      const inner = block.slice(zStart, zEnd + 1);
      const spotKeys = [...inner.matchAll(/(\w+):\s*\[/g)].map(m=>m[1]);
      tally(spotKeys).forEach(([k,n]) => { if (n > 1) found.push({ block:blockName, scope:'spot', zone, key:k, count:n }); });
    }
  }
  return found;
}
function tally(arr){ const m = new Map(); for (const a of arr) m.set(a, (m.get(a) ?? 0) + 1); return [...m]; }

// --- 2. a zone with spots but no graph is a zone nobody can route through ---
function zonesWithoutGraph(){
  const { SPOTS, SPOT_GRAPH } = require('../src/core/movement');
  return Object.keys(SPOTS).filter(z => (SPOTS[z] ?? []).length > 1 && !SPOT_GRAPH[z]);
}
// --- 3. orphan spots and ghost edges (declared vs routable must agree) ---
function graphConsistency(){
  const { SPOTS, SPOT_GRAPH } = require('../src/core/movement');
  const orphan_spots = [], ghost_edges = [], one_way = [];
  for (const [zone, graph] of Object.entries(SPOT_GRAPH)){
    const declared = new Set(SPOTS[zone] ?? []);
    for (const [from, tos] of Object.entries(graph)){
      if (!declared.has(from)) ghost_edges.push({ zone, from, reason:'source spot not declared in SPOTS' });
      for (const to of tos){
        if (!declared.has(to)) ghost_edges.push({ zone, from, to, reason:'target spot not declared in SPOTS' });
        else if (!(graph[to] ?? []).includes(from)) one_way.push({ zone, from, to });
      }
    }
    for (const s of declared) if (!graph[s]) orphan_spots.push({ zone, spot:s });
  }
  return { orphan_spots, ghost_edges, one_way };
}
// --- 4. every canonical zone placed exactly once in the atlas ---
function placementCheck(){
  const atlas = require('./atlas');
  const counts = new Map();
  for (const r of Object.values(atlas.REGIONS))
    for (const d of Object.values(r.districts))
      for (const z of d.zones) counts.set(z, (counts.get(z) ?? 0) + 1);
  const canon = JSON.parse(fs.readFileSync(path.join(__dirname,'..','world','world-graph.json'),'utf8')).zones.map(z=>z.zone_id);
  return { multi_placed:[...counts].filter(([,n])=>n>1).map(([z,n])=>({ zone:z, placements:n })),
           unplaced: canon.filter(z=>!counts.has(z)),
           phantom: [...counts.keys()].filter(z=>!canon.includes(z)) };
}
// --- 5. an enrichment that targets a zone absent from the graph must FAIL LOUDLY ---
function assertZoneInGraph(zone_id){
  const { SPOT_GRAPH } = require('../src/core/movement');
  if (!SPOT_GRAPH[zone_id])
    throw new Error(`ZONE_ABSENT_FROM_GRAPH: ${zone_id} has no adjacency; adding edges here would silently no-op`);
  return true;
}
// --- 6. presentation cross-check: a spot the engine knows must be drawable,
// and a spot the UI draws must exist in the engine. Drift either way is a bug:
// an undrawn spot is unreachable by a child; a drawn ghost is a dead click.
function presentationCrossCheck(){
  const appPath = path.join(__dirname,'..','dist','first-playable-app.js');
  if (!fs.existsSync(appPath)) return { checked:false, reason:'app not built' };
  const app = fs.readFileSync(appPath,'utf8');
  const start = app.indexOf('const SPOTXY = {');
  if (start === -1) return { checked:false, reason:'no SPOTXY block' };
  let depth = 0, i = app.indexOf('{', start), end = i;
  for (; i < app.length; i++){ if (app[i]==='{') depth++; else if (app[i]==='}'){ depth--; if (!depth){ end=i; break; } } }
  const block = app.slice(start, end+1);
  const { SPOTS } = require('../src/core/movement');
  const undrawn = [], ghosts = [];
  for (const [zone, spots] of Object.entries(SPOTS)){
    const zStart = block.indexOf(`${zone}:`);
    if (zStart === -1){ undrawn.push({ zone, spot:'(whole zone)' }); continue; }
    const zLine = block.slice(zStart, block.indexOf('}', zStart) + 1);
    for (const s of spots) if (!zLine.includes(s)) undrawn.push({ zone, spot:s });
    for (const m of zLine.matchAll(/(spot_\w+):/g)) if (!spots.includes(m[1])) ghosts.push({ zone, spot:m[1] });
  }
  return { checked:true, undrawn, ghosts };
}
function report(){
  const dup = duplicateKeys(), noGraph = zonesWithoutGraph(), cons = graphConsistency(), place = placementCheck();
  const pres = presentationCrossCheck();
  const clean = dup.length === 0 && noGraph.length === 0 && cons.orphan_spots.length === 0 &&
                cons.ghost_edges.length === 0 && place.multi_placed.length === 0 &&
                place.unplaced.length === 0 && place.phantom.length === 0;
  const presClean = !pres.checked || (pres.undrawn.length === 0 && pres.ghosts.length === 0);
  return { clean: clean && presClean, duplicate_keys:dup, zones_without_graph:noGraph, ...cons,
    placement:place, presentation:pres };
}
module.exports = { duplicateKeys, zonesWithoutGraph, graphConsistency, placementCheck, presentationCrossCheck, assertZoneInGraph, report };
