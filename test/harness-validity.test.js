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
