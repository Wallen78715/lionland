// WAVE 5 — THE HISTORY HALL: every claim carries its provenance.
//
// A children's history room is the easiest place in a product to quietly assert
// fiction as fact. This hall already refuses to: every claim is labelled
// HISTORICAL_FACT, HISTORICAL_INTERPRETATION, FICTIONAL_RECONSTRUCTION,
// LION_LAND_STORY or UNKNOWN, the whole room is marked
// BUILDER_WRITTEN_NOT_PEER_REVIEWED, and unsourced eras stay empty rather than
// being filled in. This battery keeps all of that true.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');
const history = require('../src/core/history');

function childInTheHall(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_history_hall');
  return c;
}

test('EVERY CLAIM CARRIES A PROVENANCE, AND ONLY A DECLARED ONE', () => {
  const claims = history.claims();
  assert.ok(claims.length >= 5, 'the hall makes claims: '+claims.length);
  for (const c of claims){
    assert.ok(c.provenance, 'an unlabelled claim: '+JSON.stringify(c).slice(0,80));
    assert.ok(history.PROVENANCE.includes(c.provenance),
      'an undeclared provenance class: '+c.provenance);
    assert.ok(c.claim && c.claim.length > 10, 'an empty claim');
  }
  // fact and reconstruction must BOTH be present — a hall of only "facts" would
  // be lying about how history works
  const kinds = new Set(claims.map(c => c.provenance));
  assert.ok(kinds.has('HISTORICAL_FACT'), 'nothing is labelled fact');
  assert.ok(kinds.size >= 2, 'every claim carries the same label: '+[...kinds]);
});

test('THE HALL SAYS WHO WROTE IT', () => {
  assert.equal(history.SOURCE_NOTE, 'BUILDER_WRITTEN_NOT_PEER_REVIEWED',
    'the hall stopped admitting who wrote it');
});

test('UNSOURCED ERAS STAY EMPTY RATHER THAN BEING INVENTED', () => {
  const slots = history.eraSlots();
  assert.ok(slots.length >= 3);
  for (const s of slots){
    if (s.status !== 'AWAITING_SOURCED_HISTORY') continue;
    assert.deepEqual(s.claims, [], s.era_id+' has claims without sourced history');
    assert.ok(/^\(/.test(s.name), s.era_id+' was given a real name without source: '+s.name);
  }
});

test('HISTORY CANNOT BE REWRITTEN', () => {
  assert.equal(typeof history.assertTimelineCannotRewrite, 'function',
    'the guard against rewriting history is gone');
  const src = require('node:fs').readFileSync('src/core/history.js','utf8');
  assert.match(src, /assertTimelineCannotRewrite/, 'the guard is not referenced');
});

test('A CHILD LEARNS BY HANDLING, NOT BY BEING TOLD', () => {
  const c = childInTheHall();
  const room = history.ROOMS.rm_oven;
  assert.match(room.captain, /noticed something than remembered something/i,
    'the hall stopped preferring noticing to remembering');
  c.ui.walk(room.spot);
  // reflecting before noticing is refused GENTLY and costs nothing
  const early = history.reflect(c.app.store, c.app.session_id, 'und_bread');
  assert.equal(early.understood, false);
  assert.equal(early.penalty, null, 'reflecting too early carried a penalty');
  assert.equal(early.wrong, null, 'reflecting too early was marked wrong');
  assert.ok(early.still_to_notice >= 1, 'the child is not told what remains');
  // handle the objects, and understanding follows
  for (const id of Object.keys(room.handleables)){
    const h = history.handle(c.app.store, c.app.session_id, id);
    assert.ok(h.says && h.says.length > 15, id+' said nothing');
    assert.ok(history.PROVENANCE.includes(h.provenance), id+' made an unlabelled claim');
    assert.equal(h.certain, h.provenance === 'HISTORICAL_FACT',
      id+' misreports certainty');
  }
  const got = history.reflect(c.app.store, c.app.session_id, 'und_bread');
  assert.equal(got.understood, true, 'handling everything did not lead to understanding');
  assert.match(got.line, /your whole day was built around/i);
});

test('THE HALL SAYS PLAINLY WHEN NOBODY KNOWS', () => {
  // The best thing in this room: uncertainty is spoken aloud rather than smoothed
  // over. A children's history product that never says "nobody knows" is lying.
  const src = require('node:fs').readFileSync('src/core/history.js','utf8');
  assert.match(src, /Nobody knows\. I am not going to pretend otherwise/,
    'the hall stopped admitting when nobody knows');
  assert.match(src, /People who study this disagree, and that is allowed/,
    'the hall stopped allowing disagreement');
  // and certainty is derived, never asserted by hand
  const c = childInTheHall();
  c.ui.walk(history.ROOMS.rm_oven.spot);
  for (const id of Object.keys(history.ROOMS.rm_oven.handleables)){
    const h = history.handle(c.app.store, c.app.session_id, id);
    assert.equal(h.certain, h.provenance === 'HISTORICAL_FACT',
      id+' claims a certainty its provenance does not support');
  }
});

test('A CHILD IS SHOWN THE PROVENANCE MIX, NOT JUST TOLD FACTS', () => {
  // "What is known, and how" counts the hall's own claims by kind and shows a
  // CHILD the breakdown. Teaching that knowledge comes in kinds is the point of
  // the room, and it had a button no test ever pressed.
  const c = childInTheHall();
  c.ui.walk('spot_evidence_table');
  c.ui.hhClaims();
  const shown = c.toasts[c.toasts.length-1] || '';
  assert.match(shown, /historical fact/i, 'fact is not counted for the child');
  assert.match(shown, /reconstruction/i, 'reconstruction is not owned up to');
  assert.match(shown, /interpretation/i, 'interpretation is not owned up to');
  // the counts must match the engine's actual claims, not a hand-written summary
  const claims = history.claims();
  const facts = claims.filter(x => x.provenance === 'HISTORICAL_FACT').length;
  assert.ok(new RegExp(facts + '\\s+historical fact').test(shown),
    'the count shown to a child does not match the hall: expected '+facts);
});

test('THE HALL NEVER SCORES A CHILD', () => {
  const c = childInTheHall();
  const room = history.ROOMS.rm_oven;
  c.ui.walk(room.spot);
  const r = history.reflect(c.app.store, c.app.session_id, 'und_bread');
  for (const k of ['score','stars','rating','rank','attempts'])
    assert.ok(r[k] === undefined || r[k] === null, 'the hall returns '+k);
});
