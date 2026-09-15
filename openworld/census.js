// CONSOLIDATION — THE SYSTEMIC CENSUS.
//
// CREATED != PLAYABLE. This walks every module on disk and asks uncomfortable
// questions: is it reachable by a child, is it referenced by anything, does a
// battery exercise it, and are its exports ever actually called?
//
// It is deliberately built to produce BAD NEWS. A census that always reports
// health is decoration. Findings are reported, never tuned away.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const AREAS = ['src/core','xlab','creation','openworld','platform','story'];
const CLASSES = ['REACHABLE_BY_CHILD','ARCHITECTURE_ONLY','EXPERIMENT','TOOLING','UNCLASSIFIED'];
// Declared intent per area. A module in an area is that class unless the UI or
// the engine bundle reaches it, in which case the child can actually get to it.
const AREA_CLASS = { 'src/core':'REACHABLE_BY_CHILD', xlab:'EXPERIMENT',
  creation:'ARCHITECTURE_ONLY', openworld:'ARCHITECTURE_ONLY',
  platform:'ARCHITECTURE_ONLY', story:'ARCHITECTURE_ONLY' };

function modules(){
  const out = [];
  for (const area of AREAS){
    const dir = path.join(ROOT, area);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter(x=>x.endsWith('.js')))
      out.push({ area, file:f, id:f.replace(/\.js$/,''), rel:`${area}/${f}` });
  }
  return out;
}
function corpus(){
  const files = [];
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes:true })){
    if (e.name === 'node_modules' || e.name === '.git' || e.name.startsWith('.')) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else if (e.name.endsWith('.js') || e.name.endsWith('.sh')) files.push(p);
  } };
  walk(ROOT);
  return files.map(f => ({ path:f.replace(ROOT+'/',''), text:fs.readFileSync(f,'utf8') }));
}
function exportsOf(text){
  const m = text.match(/module\.exports\s*=\s*\{([\s\S]*?)\};/);
  if (!m) return [];
  return [...m[1].matchAll(/(\w+)\s*(?:,|:|\})/g)].map(x=>x[1])
    .filter(n => !['module','exports'].includes(n));
}
function audit(){
  const mods = modules();
  const all = corpus();
  const tests = all.filter(f => f.path.startsWith('test/'));
  const ui = all.filter(f => f.path.startsWith('dist/'));
  const bundle = all.find(f => f.path === 'tools/bundle.js');
  const rows = mods.map(m => {
    const others = all.filter(f => !f.path.endsWith(m.rel));
    const referenced = others.some(f => new RegExp(`['"\`][./\\w-]*${m.id}(\\.js)?['"\`]`).test(f.text));
    const tested = tests.some(f => new RegExp(`${m.id}(\\.js)?['"\`]`).test(f.text));
    const inBundle = !!bundle && new RegExp(`${m.id}\\.js`).test(bundle.text);
    const inUI = ui.some(f => new RegExp(`\\b${m.id}\\b`).test(f.text));
    const src = fs.readFileSync(path.join(ROOT, m.rel),'utf8');
    const exported = exportsOf(src);
    // A constant is USED when it is read; a function is USED when it is CALLED.
    // The first version of this detector looked for a call on everything, so
    // every exported data table (COUNTRIES, MOVES, ROUTINES) read as dead code.
    // That was noise from the instrument, not a finding about the world.
    const isFn = fn => new RegExp(`function\\s+${fn}\\s*\\(|const\\s+${fn}\\s*=\\s*(\\(|function|async)`).test(src);
    const usedSomewhere = (fn, callOnly) => {
      const rx = callOnly ? new RegExp(`\\.${fn}\\s*\\(`) : new RegExp(`\\.${fn}\\b`);
      return tests.some(f => rx.test(f.text)) ||
             others.some(f => !f.path.startsWith('test/') && rx.test(f.text));
    };
    const unexercised = exported.filter(fn => !usedSomewhere(fn, isFn(fn)));
    const dead_functions = exported.filter(fn => isFn(fn) && !usedSomewhere(fn, true));
    return { ...m, declared_class:AREA_CLASS[m.area] ?? 'UNCLASSIFIED',
      referenced, tested, in_bundle:inBundle, in_ui:inUI,
      child_reachable: inBundle && inUI,
      exports:exported.length, unexercised, dead_functions };
  });
  return { modules:rows.length,
    untested: rows.filter(r=>!r.tested).map(r=>r.rel),
    unreferenced: rows.filter(r=>!r.referenced).map(r=>r.rel),
    child_reachable: rows.filter(r=>r.child_reachable).length,
    architecture_only: rows.filter(r=>!r.child_reachable && r.declared_class !== 'REACHABLE_BY_CHILD').length,
    declared_reachable_but_not: rows.filter(r => r.declared_class === 'REACHABLE_BY_CHILD' && !r.child_reachable).map(r=>r.rel),
    unexercised_exports: rows.filter(r=>r.unexercised.length)
      .map(r=>({ module:r.rel, fns:r.unexercised })),
    dead_functions: rows.filter(r=>r.dead_functions.length)
      .map(r=>({ module:r.rel, fns:r.dead_functions })),
    rows };
}
module.exports = { AREAS, CLASSES, AREA_CLASS, modules, audit };
