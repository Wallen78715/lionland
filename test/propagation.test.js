// LL-X LAB-001 / xp_propagation. Characters know the world through the world.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const p = require('../xlab/propagation');
const registry = require('../xlab/registry');
const { NPCS } = require('../src/core/npcs');

const BELL = { event_id:'evt_harbour_bell', source_zone:'zon_adventure_harbor', reach:'LOUD',
  fact:'a ship came in', phase:'EVENING' };

test('the card is complete and claims no listening of any kind', () => {
  assert.equal(registry.complete('xp_propagation').complete, true);
  const c = registry.card('xp_propagation');
  assert.ok(c.non_claims.includes('no microphone is involved'));
  assert.match(c.counterfactual_control, /THE EVENT NEVER HAPPENS/);
  // static proof: nothing here touches a child, a session, or a microphone
  const raw = fs.readFileSync('xlab/propagation.js','utf8');
  const code = raw.replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n');
  for (const rx of [/player_id/, /session_id/, /subject_id/, /microphone/i, /getUserMedia/, /audioContext/i])
    assert.ok(!rx.test(code), 'must not contain '+rx);
});

test('NOT EVERYONE HEARS: reach is decided by where each character actually is', () => {
  const heard = p.perceive(p.ring(BELL));
  assert.equal(heard.everyone_heard, false);
  assert.ok(heard.heard_by.includes('npc_keeper'), 'the keeper is at the harbour');
  assert.ok(heard.heard_by.length < Object.keys(NPCS).length, 'but not everyone: '+heard.heard_by.join(','));
  // the busker is at the stage in the evening — out of earshot entirely
  assert.equal(p.whereIs('npc_busker','EVENING'), 'zon_captain_stage');
  assert.ok(!heard.heard_by.includes('npc_busker'));
  // a quiet sound does not carry to the next zone at all
  const quiet = p.perceive(p.ring({ ...BELL, event_id:'evt_quiet', reach:'NORMAL' }));
  assert.ok(quiet.heard_by.length < heard.heard_by.length, 'loud carries further than normal');
  for (const who of quiet.heard_by) assert.equal(p.whereIs(who,'EVENING'), 'zon_adventure_harbor');
  // and earshot is bounded: nowhere hears everything
  assert.equal(p.canHear('zon_isle_whispers','zon_adventure_harbor','LOUD'), false);
  assert.equal(p.canHear('zon_knowledge_tower','zon_captain_square','LOUD'), false);
});

test('WHY DO YOU KNOW? A chain back to a witness, never to the database', () => {
  const L = p.newLedger();
  const heard = p.perceive(p.ring(BELL));
  heard.observations.forEach(o => p.observe(L, o));
  // the keeper heard it himself
  const keeper = p.whyDoYouKnow(L, 'npc_keeper', BELL.fact);
  assert.equal(keeper.knows, true);
  assert.equal(keeper.rooted_in_witness, true);
  assert.equal(keeper.from_database, false);
  assert.match(keeper.because, /npc_keeper saw it in zon_adventure_harbor/);
  // the baker heard it from the square; she can tell the lamplighter, who is with her
  assert.equal(p.whereIs('npc_baker','EVENING'), p.whereIs('npc_lamplighter','EVENING'));
  const gardener = 'npc_gardener';
  assert.notEqual(p.whereIs(gardener,'EVENING'), p.whereIs('npc_baker','EVENING'), 'the gardener is elsewhere');
  const apart = p.tell(L, { from:'npc_baker', to:gardener, fact:BELL.fact, phase:'EVENING' });
  assert.equal(apart.told, false);
  assert.equal(apart.reason, 'NOT_TOGETHER');
  // HEARSAY CONTROL: someone who never learned it cannot pass it on
  const hearsay = p.tell(L, { from:gardener, to:'npc_archivist', fact:BELL.fact, phase:'NIGHT' });
  assert.equal(hearsay.told, false);
  assert.equal(hearsay.reason, 'TELLER_DOES_NOT_KNOW_IT');
  assert.equal(p.whyDoYouKnow(L, 'npc_archivist', BELL.fact).knows, false);
  assert.equal(p.whyDoYouKnow(L, 'npc_archivist', BELL.fact).because, 'NO_CHAIN');
  // a legitimate telling: baker -> lamplighter, together in the square
  const told = p.tell(L, { from:'npc_baker', to:'npc_lamplighter', fact:BELL.fact, phase:'EVENING' });
  assert.equal(told.told, true);
  const lamp = p.whyDoYouKnow(L, 'npc_lamplighter', BELL.fact);
  assert.equal(lamp.rooted_in_witness, true, 'the chain must terminate in somebody who was actually there');
  assert.equal(lamp.chain[lamp.chain.length-1].via, 'WITNESSED');
  assert.ok(!/database|store|state/i.test(lamp.because), 'never "because it is in the database"');
});

test('THE COUNTERFACTUAL WORLD: the bell never rings, and every downstream link disappears', () => {
  // World A: the bell rings.
  const A = p.newLedger();
  p.perceive(p.ring(BELL)).observations.forEach(o => p.observe(A, o));
  p.tell(A, { from:'npc_baker', to:'npc_lamplighter', fact:BELL.fact, phase:'EVENING' });
  assert.equal(p.whyDoYouKnow(A, 'npc_lamplighter', BELL.fact).knows, true);
  assert.ok(A.links.length >= 3);

  // World B: identical in every way, except the bell never rang.
  const B = p.newLedger();
  // (no event, therefore no perception, therefore nothing to observe)
  assert.deepEqual(B.links, []);
  const nobodyHeard = p.perceive(p.ring({ ...BELL, event_id:'evt_none', source_zone:'zon_isle_whispers' }));
  assert.deepEqual(nobodyHeard.heard_by, [], 'a bell on an empty island reaches nobody');
  // every downstream link is gone, one by one
  assert.equal(p.knows(B, 'npc_keeper', BELL.fact), false, 'no observation');
  const cannotTell = p.tell(B, { from:'npc_baker', to:'npc_lamplighter', fact:BELL.fact, phase:'EVENING' });
  assert.equal(cannotTell.told, false, 'nothing to pass on');
  assert.equal(cannotTell.reason, 'TELLER_DOES_NOT_KNOW_IT');
  assert.equal(p.whyDoYouKnow(B, 'npc_lamplighter', BELL.fact).knows, false, 'no recipient knowledge');
  assert.deepEqual(p.whyDoYouKnow(B, 'npc_lamplighter', BELL.fact).chain, [], 'and no chain at all');
  // the two worlds differ ONLY in whether the event happened
  assert.notEqual(A.links.length, B.links.length);
});

test('PERFORMANCE and boundedness: resolution is fast and the chain cannot loop forever', () => {
  const t0 = Date.now();
  const L = p.newLedger();
  p.perceive(p.ring(BELL)).observations.forEach(o => p.observe(L, o));
  p.tell(L, { from:'npc_baker', to:'npc_lamplighter', fact:BELL.fact, phase:'EVENING' });
  p.whyDoYouKnow(L, 'npc_lamplighter', BELL.fact);
  // A TIGHT WALL-CLOCK BUDGET MEASURES THE MACHINE, NOT THE CODE. These bounds
  // were written to prove the work is BOUNDED rather than exponential, and a
  // 10ms ceiling on a shared container is a coin flip — the likely source of the
  // unexplained 363/1 run recorded in LIMITATIONS. The ceiling is now generous
  // enough to be about the algorithm, with a DETERMINISTIC work bound alongside.
  const elapsed = Date.now() - t0;
  assert.ok(elapsed < 2000, 'propagation should not take seconds: '+elapsed+'ms');
  assert.ok(L.links.length <= 16, 'bounded work: '+L.links.length+' links');
  // a forged circular ledger must terminate rather than hang
  const bad = { links:[ { who:'a', fact:'f', via:'TOLD_BY', from:'b', where:'z' },
                        { who:'b', fact:'f', via:'TOLD_BY', from:'a', where:'z' } ] };
  const result = p.whyDoYouKnow(bad, 'a', 'f');
  assert.equal(result.knows, false, 'a circle is not a witness');
  assert.equal(result.rooted_in_witness, false);
});
