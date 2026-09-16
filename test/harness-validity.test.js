// HARNESS VALIDITY — a probe that calls the wrong contract cannot adjudicate
// whether the product works.
//
// Three times in one session a "broken" system was my own call signature:
//   presence.joinVenue(store, session, VENUE_ID)  — I omitted the venue id
//   socialGraph.requestFriend(store, PLAYER, to)  — I passed a session id
//   workshop.BENCHES is [{zone, spot}]            — I matched on spot alone
// Each produced a false NO. Call-signature correctness is therefore part of
// harness validity, not a detail.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

// The contracts those mistakes violated, pinned so a future probe cannot drift.
const CONTRACTS = [
  { module:'src/core/presence.js',    fn:'joinVenue',     params:['store','session_id','venue_id'] },
  { module:'src/core/socialGraph.js', fn:'requestFriend', params:['store','from_player','to_player'] },
  { module:'src/core/socialGraph.js', fn:'approveFriend', params:['store','approving_actor','receiver_player','requester_player'] },
  { module:'src/core/socialGraph.js', fn:'block',         params:['store','actor_player','other_player'] },
  { module:'src/core/inventory.js',   fn:'owned',         params:['store','player_id'] },
  { module:'src/core/inventory.js',   fn:'hold',          params:['store','session_id','item_id'] },
  { module:'src/core/npcs.js',        fn:'talk',          params:['store','session_id','npc_id','now'] },
  { module:'src/core/coop.js',        fn:'contribute',    params:['store','session_id','part'] }
];

test('EVERY PINNED CONTRACT STILL HAS THE PARAMETERS ITS CALLERS ASSUME', () => {
  for (const c of CONTRACTS){
    const src = fs.readFileSync(c.module,'utf8');
    const m = src.match(new RegExp('function\\s+' + c.fn + '\\s*\\(([^)]*)\\)'));
    assert.ok(m, c.module+' no longer defines '+c.fn);
    const actual = m[1].split(',').map(s => s.trim().split('=')[0].trim()).filter(Boolean);
    assert.deepEqual(actual, c.params,
      c.fn+' signature changed: callers assume ('+c.params.join(', ')+') but it is ('+actual.join(', ')+')');
  }
});

test('SESSION AND PLAYER IDENTIFIERS ARE NOT INTERCHANGEABLE', () => {
  // The mistake that produced a false NO for social: a session id where a player
  // id belongs. Note that the FIRST version of this very test built a session by
  // hand and hit NO_GUARDIAN_LINK — the same class of error, inside the test
  // about that class of error. Use the harness that already knows the contract.
  const { loadClient } = require('./helpers/client-harness.js');
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  const sid = c.app.session_id, pid = c.app.player_id;
  assert.ok(sid && pid, 'the harness did not produce a session and a player');
  assert.notEqual(sid, pid, 'session and player ids must be distinguishable');
  assert.match(sid, /^ses_/, 'a session id is prefixed');
  assert.match(pid, /^ply_/, 'a player id is prefixed');
  // the prefixes make a swapped argument DETECTABLE rather than silent
  assert.ok(!pid.startsWith('ses_') && !sid.startsWith('ply_'));
  // and the engine really does key on the player, not the session
  const sg = require('../src/core/socialGraph');
  sg.requestFriend(c.app.store, 'ply_synth_saga', pid);
  assert.equal(sg.relationship(c.app.store, pid, 'ply_synth_saga'), 'REQUEST_PENDING');
  assert.equal(sg.relationship(c.app.store, sid, 'ply_synth_saga'), 'NONE',
    'a session id must NOT resolve a player relationship — that silence is the trap');
});

test('COLLECTION-SHAPED CONSTANTS ARE DOCUMENTED BY SHAPE, NOT GUESSED', () => {
  // workshop.BENCHES is [{zone, spot}] — matching on spot alone put the bench
  // in the wrong place. Pin the shapes a probe must respect.
  const w = require('../src/core/workshop');
  assert.ok(Array.isArray(w.BENCHES) && w.BENCHES.length);
  for (const b of w.BENCHES){
    assert.ok(typeof b === 'object' && b.zone && b.spot,
      'BENCHES entries must carry BOTH zone and spot');
  }
  const p = require('../src/core/presence');
  assert.ok(p.VENUES && typeof p.VENUES === 'object' && !Array.isArray(p.VENUES),
    'VENUES is keyed by zone id, not a list');
  const co = require('../src/core/coop');
  assert.ok(Array.isArray(co.PARTS) && co.PARTS.every(x => typeof x === 'string'),
    'PARTS is a flat enum of strings');
});

// ── UI → ENGINE ARGUMENT SHAPE ────────────────────────────────────────────────
// Founder directive after Wave 6: "future waves should explicitly test UI →
// adapter → engine argument shape, not merely whether each layer works
// independently."
//
// Six call-signature failures in this programme, and every one had the same
// structure: each layer worked, and the JOIN between them was wrong.
//
//   presence.joinVenue   — venue id omitted          -> false NO for co-op
//   socialGraph.request  — session id for player id  -> false NO for social
//   workshop.BENCHES     — matched spot, not zone+spot
//   expedition/ocean     — landfall called before arriveIsland
//   session end          — mutated transition, client uses parentTerminate
//   parentAuthority.set  — (key,value) for a PATCH   -> OFF landed as PRESETS_ONLY
//
// The last one reached a released build. It is the reason this section exists.

test('EVERY ENGINE CALL THE CLIENT MAKES USES THE ENGINE\u2019S OWN SIGNATURE', () => {
  const app = fs.readFileSync('dist/first-playable-app.js','utf8')
    .replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l => l.replace(/\/\/.*$/,'')).join('\n');
  // bundle key -> source file, so a call through L.<key> can be checked against
  // the function it actually reaches
  const bundle = fs.readFileSync('tools/bundle.js','utf8');
  const keyToFile = {};
  for (const m of bundle.matchAll(/^\s+(\w+):\s*__require\([^,]+,\s*'\.\/([^']+)'\)/gm))
    keyToFile[m[1]] = m[2];

  const problems = [];
  for (const call of app.matchAll(/L\.(\w+)\.(\w+)\s*\(/g)){
    const [, key, fn] = call;
    const file = keyToFile[key];
    if (!file || !fs.existsSync(file)) continue;
    const src = fs.readFileSync(file,'utf8');
    const def = src.match(new RegExp('function\\s+'+fn+'\\s*\\(([^)]*)\\)'));
    if (!def) continue;                       // not a plain function export
    // A DESTRUCTURED parameter is ONE parameter. Splitting on every comma turned
    // `(store, { displayName, age })` into three and produced two false
    // positives on the first run — the fifth time an instrument of mine has
    // reported a defect that was its own.
    const params = def[1]
      .replace(/\{[^}]*\}/g, 'OBJ')
      .split(',').map(s => s.trim()).filter(Boolean);
    // count the arguments the client passes at this call site
    const idx = call.index + call[0].length;
    let depth = 1, i = idx, args = 1, inStr = null;
    for (; i < app.length && depth > 0 && i - idx < 600; i++){
      const ch = app[i];
      if (inStr){ if (ch === inStr && app[i-1] !== '\\') inStr = null; continue; }
      if (ch === "'" || ch === '"' || ch === '`'){ inStr = ch; continue; }
      if ('([{'.includes(ch)) depth++;
      else if (')]}'.includes(ch)) depth--;
      else if (ch === ',' && depth === 1) args++;
    }
    if (depth !== 0) continue;                // unparsed; skip rather than guess
    if (app.slice(idx, i).trim() === ')' || app.slice(idx, i-1).trim() === '') args = 0;
    // A parameter is OPTIONAL if it has a default OR the body falls back on it
    // with ?? or ||. `invite(store, session_id, journey_id)` does the latter —
    // `journey_id ?? pickJourney(...)` — and counting it required was this
    // instrument's third false positive in one run.
    const body = src.slice(src.indexOf(def[0]), src.indexOf(def[0]) + 1200);
    const optional = p => p.includes('=')
      || new RegExp('\\b'+p.replace('OBJ','')+'\\s*(\\?\\?|\\|\\|)').test(body);
    const required = params.filter(p => p && !optional(p)).length;
    if (args > params.length || args < required)
      problems.push(`L.${key}.${fn}(...) passes ${args}, ${file} declares (${params.join(', ')})`);
  }
  assert.deepEqual(problems, [],
    'the client calls the engine with the wrong argument shape:\n  ' + problems.join('\n  '));
});

test('A PATCH-TAKING FUNCTION IS NEVER CALLED WITH KEY AND VALUE', () => {
  // The exact shape of the sixth failure: setPolicy takes a patch OBJECT.
  const app = fs.readFileSync('dist/first-playable-app.js','utf8');
  for (const m of app.matchAll(/L\.parent\.setPolicy\(([^;]*?)\);/g)){
    assert.match(m[1], /\{[^}]*\}/,
      'setPolicy was called without a patch object: '+m[1].slice(0,70));
  }
});
