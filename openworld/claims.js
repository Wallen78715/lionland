// CAMPAIGN I — CLAIM INTEGRITY CENSUS.
//
// Finding 20 was not only a bypass; it was a LIE IN A COMMENT. wellbeing.js
// states "client clocks never authoritative" while the shipped client injects
// no clock at all. A claim that does not match the artifact is a defect whether
// or not the underlying behaviour is acceptable.
//
// This instrument extracts assertions the codebase makes ABOUT ITSELF and pairs
// each with a machine check. It claims no completeness: it audits a declared
// list, and anything unlisted is reported as unaudited rather than assumed true.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
// A prohibition is not a violation. Five separate checks in this programme have
// flagged the very comment that forbids a thing — calorie scan, claim census,
// creation fabric, Captain metrics, and now this one. Source claims are checked
// against CODE ONLY, and prose is asserted separately where it matters.
const code = p => read(p).replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n');

// Each claim: where it is written, what it asserts, and how to check it.
const CLAIMS = [
  { id:'c_no_free_text', where:'communication', text:'no free-text channel reaches a child',
    check: () => {
      const app = read('dist/first-playable-app.js');
      return !/sendText|freeText|value\s*\)\s*;\s*\/\/\s*message/i.test(app);
    } },
  { id:'c_synthetic_only', where:'presence/cafe', text:'every social participant is synthetic, never a real child',
    check: () => {
      const cafe = read('src/core/cafe.js');
      return /synthetic:true/.test(cafe) && !/REAL_PLAYER/.test(code('src/core/npcs.js'));
    } },
  { id:'c_no_storage', where:'client', text:'the client persists nothing in the browser',
    check: () => !/localStorage|sessionStorage|indexedDB/i.test(read('dist/first-playable-app.js')) },
  { id:'c_no_network', where:'client+engine', text:'nothing contacts the network',
    check: () => {
      const both = read('dist/first-playable-app.js') + read('dist/lionland-engine.js');
      return !/fetch\(|XMLHttpRequest|WebSocket|navigator\.sendBeacon/.test(both);
    } },
  { id:'c_garden_no_clock', where:'garden', text:'growth is care-driven, never clock-driven',
    check: () => {
      const g = code('src/core/garden.js');
      return !/Date\.now|clock\(\)/.test(g);
    } },
  { id:'c_no_child_metrics', where:'captain', text:'Captain measures no child',
    check: () => {
      const c = code('xlab/captain.js').replace(/\w+\s*:\s*null/g,'');
      return !/engagement|boredom|retention|struggl|frustrat/i.test(c);
    } },
  { id:'c_dream_inert', where:'dreaming', text:'a dream writes nothing canonical',
    check: () => {
      const d = read('xlab/dreaming.js');
      return /NOT_IMPLEMENTED_BY_DESIGN/.test(d) && !/store\.emit/.test(d);
    } },
  { id:'c_hq_no_truth', where:'hq', text:'Mission HQ owns no truth and caches nothing',
    check: () => {
      const h = read('src/core/hq.js');
      return !/store\.emit|PROGRESS_GRANTED/.test(h);
    } },
  { id:'c_clock_authority', where:'wellbeing', text:'client clocks are never authoritative', open_decision:'FINDING-20',
    check: () => {
      // FINDING 20: the ENGINE accepts an injected clock; the shipped CLIENT
      // injects none, so the guardian's limit is measured by the device.
      const app = read('dist/first-playable-app.js');
      const injects = /new L\.Store\(new L\.MemoryDriver\(\)\s*,/.test(app);
      return injects;
    } }
];

function audit(){
  const rows = CLAIMS.map(c => {
    let holds = false, error = null;
    try { holds = !!c.check(); } catch(e){ error = e.message; }
    return { id:c.id, where:c.where, text:c.text, holds, error };
  });
  return { checked:rows.length, upheld:rows.filter(r=>r.holds).length,
    broken:rows.filter(r=>!r.holds), rows, exhaustive:false,
    note:'A declared list. Anything not listed here is UNAUDITED, not assumed true.' };
}
module.exports = { CLAIMS, audit };
