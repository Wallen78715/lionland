// LL-WORLD-002 §003 — CLIENT REACHABILITY CENSUS.
//
// This instrument has been wrong three times. Each defect is now a named case
// the self-test exercises, because a measurement tool must demonstrate that it
// measures the property it claims:
//   1. DUPLICATE BASENAMES — four filenames exist in two areas (captain,
//      communication, history, safety). Matching by basename mapped L.safety to
//      the wrong file and reported the child safety engine unreachable.
//   2. CONSTRUCTOR EXPORTS — `new L.Store(...)` never matches `L.Store.`.
//   3. NESTED BUNDLE KEYS — the bundle has a `policy: { … }` block; a flat regex
//      let policy.safety overwrite safety.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const AREAS = ['src/core','src/policy','xlab','creation','openworld','platform','story','world'];

// DEFECT 3: nested-aware. Tracks indentation so a nested block cannot overwrite.
function bundleMap(bundleSrc){
  const out = []; let nest = null;
  for (const line of bundleSrc.split('\n')){
    const open = line.match(/^\s{2}(\w+):\s*\{\s*$/);
    if (open){ nest = open[1]; continue; }
    if (/^\s{2}\},?\s*$/.test(line)){ nest = null; continue; }
    const m = line.match(/^(\s+)(\w+):\s*__require\([^,]+,\s*'\.\/([^']+)'\)/);
    if (m) out.push({ key:m[2], dotted:(m[1].length > 2 && nest) ? `${nest}.${m[2]}` : m[2], file:m[3] });
  }
  return out;
}
// DEFECT 2: constructor-style usage counts as usage.
function clientUsage(appSrc){
  const flat = new Set(), dotted = new Set();
  for (const m of appSrc.matchAll(/L\.(\w+)\s*[.(]/g)) flat.add(m[1]);
  for (const m of appSrc.matchAll(/new\s+L\.(\w+)\s*\(/g)) flat.add(m[1]);
  for (const m of appSrc.matchAll(/L\.(\w+)\.(\w+)\s*[.(]/g)) dotted.add(m[1]+'.'+m[2]);
  return { flat, dotted };
}
function audit(){
  const src = {};
  for (const a of AREAS){
    const dir = path.join(ROOT, a);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.js')))
      src[a+'/'+f] = fs.readFileSync(path.join(dir,f),'utf8');
  }
  const bundle = fs.readFileSync(path.join(ROOT,'tools/bundle.js'),'utf8');
  const app = fs.readFileSync(path.join(ROOT,'dist/first-playable-app.js'),'utf8');
  const tests = fs.readdirSync(path.join(ROOT,'test')).filter(f=>f.endsWith('.test.js'))
    .map(f=>fs.readFileSync(path.join(ROOT,'test',f),'utf8')).join('\n');

  const map = bundleMap(bundle);
  const bundled = new Set(map.map(m => m.file));       // DEFECT 1: exact paths only
  const used = clientUsage(app);
  const entry = new Set();
  for (const m of map){
    if (!src[m.file]) continue;
    if (m.dotted.includes('.')){ if (used.dotted.has(m.dotted)) entry.add(m.file); }
    else if (used.flat.has(m.key)) entry.add(m.file);
  }
  const deps = rel => {
    const dir = path.dirname(rel), out = [];
    for (const m of src[rel].matchAll(/require\(['"](\.[^'"]+)['"]\)/g)){
      let p = path.normalize(path.join(dir, m[1]));
      if (!p.endsWith('.js')) p += '.js';
      if (src[p]) out.push(p);
    }
    return out;
  };
  const reach = new Set(entry), stack = [...entry];
  while (stack.length){ const c = stack.pop(); for (const d of deps(c)) if (!reach.has(d)){ reach.add(d); stack.push(d); } }

  const rows = Object.keys(src).sort().map(r => ({
    file:r, id:path.basename(r,'.js'), area:path.dirname(r),
    bundled:bundled.has(r), client_entry:entry.has(r), client_reachable:reach.has(r),
    reach: entry.has(r) ? 'DIRECT' : reach.has(r) ? 'TRANSITIVE'
         : bundled.has(r) ? 'BUNDLED_UNREACHABLE' : 'NOT_BUNDLED',
    tested: new RegExp(`${path.basename(r,'.js')}(\\.js)?['"\`]`).test(tests)
  }));
  const n = k => rows.filter(r => r.reach === k).length;
  return { total:rows.length, direct:n('DIRECT'), transitive:n('TRANSITIVE'),
    client_reachable:n('DIRECT')+n('TRANSITIVE'), bundled_unreachable:n('BUNDLED_UNREACHABLE'),
    not_bundled:n('NOT_BUNDLED'), tested:rows.filter(r=>r.tested).length, rows,
    duplicate_basenames: Object.entries(rows.reduce((a,r)=>((a[r.id]=(a[r.id]||0)+1),a),{}))
      .filter(([,c])=>c>1).map(([id])=>id) };
}
module.exports = { AREAS, bundleMap, clientUsage, audit };
