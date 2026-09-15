// LL-X LAB-003 §13/§14/§16/§17 — scheduler, replay, the monster fixture.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const s = require('../xlab/scheduler');
const history = require('../xlab/history');

const BELL = { event_id:'evt_bell', source_zone:'zon_adventure_harbor', reach:'LOUD', fact:'ship_in', phase:'EVENING' };
const SEEDS = { event_id:'evt_seeds', source_zone:'zon_captain_square', reach:'LOUD', fact:'seeds_in', phase:'EVENING' };
const claim = (kindA, kindB) => ({ kind:'CLAIM', intents:[
  { state:'INTENDED', who:'npc_keeper', resource:'res_berth', kind:kindA },
  { state:'INTENDED', who:'child_nova', resource:'res_berth', kind:kindB }] });

// §14 — THE MONSTER: many legitimate chains at once, overlapping, contending,
// interrupting, with one telling that must be refused.
const MONSTER = [
  { kind:'AUDIBLE_EVENT', event:BELL },
  { kind:'AUDIBLE_EVENT', event:SEEDS },
  { kind:'TELLING', from:'npc_baker', to:'npc_gardener', fact:'ship_in', source:'square' },
  { kind:'TELLING', from:'npc_gardener', to:'npc_archivist', fact:'ship_in', source:'cafe' },
  { kind:'TELLING', from:'npc_busker', to:'npc_keeper', fact:'ship_in', source:'nowhere' }, // must REFUSE
  claim('CHARACTER_ROUTINE','CHILD_ACTION'),
  { kind:'INTERRUPT', who:'child_nova', resource:'res_berth', reason:'PARENT_ENDED_SESSION' },
  { kind:'WORLD_CHANGE', fact:'bakery_open', value:true },
  { kind:'AUDIBLE_EVENT', event:{ ...BELL, event_id:'evt_bell_2' } }
];

test('the scheduler is bounded, total, and records world inputs rather than a child', () => {
  assert.deepEqual([...s.INPUT_KINDS].sort(), ['AUDIBLE_EVENT','CLAIM','INTERRUPT','TELLING','WORLD_CHANGE']);
  assert.ok(s.MAX_TICKS <= 1024, 'a scheduler that can run forever is not bounded');
  const code = fs.readFileSync('xlab/scheduler.js','utf8')
    .replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n')
    .replace(/\w+\s*:\s*null/g,'ABSENT');
  for (const rx of [/Date\.now/, /Math\.random/, /player_id/, /session_id/, /subject_id/])
    assert.ok(!rx.test(code), 'scheduling must not depend on '+rx);
  const w = s.run(MONSTER);
  const rec = s.record(w);
  assert.equal(rec.about, 'WORLD_INPUTS');
  for (const k of ['child_behaviour_trace','who_played','how_long']) assert.equal(rec[k], null);
  // an unknown input kind is refused, not skipped
  const world = s.newWorld();
  assert.equal(s.step(world, { kind:'MIND_CONTROL' }).reason, 'UNKNOWN_INPUT_KIND');
  assert.equal(world.tick, 0, 'a refused input does not advance the clock');
  // the tick limit is real
  const flood = Array.from({ length: s.MAX_TICKS + 10 }, () => ({ kind:'WORLD_CHANGE', fact:'x', value:1 }));
  const flooded = s.run(flood);
  assert.equal(flooded.tick, s.MAX_TICKS);
});

test('THE MONSTER FIXTURE: many chains at once, and the illegitimate one is refused', () => {
  const w = s.run(MONSTER);
  assert.equal(w.tick, MONSTER.length);
  // the busker never heard it and never was told, so he cannot pass it on
  assert.equal(w.refused.length, 1);
  assert.equal(w.refused[0].reason, 'TELLER_DOES_NOT_KNOW_IT');
  // the legitimate chain propagated: gardener then archivist
  const knows = who => w.hist.entries.some(e => e.who === who && e.fact === 'ship_in');
  assert.equal(knows('npc_gardener'), true);
  assert.equal(knows('npc_archivist'), true);
  assert.equal(knows('npc_busker'), false, 'and the refused telling taught nobody');
  // contention resolved by the declared rule; the child action won
  const granted = w.applied.find(a => a.kind === 'CLAIM');
  assert.equal(granted.granted, 'child_nova');
  assert.deepEqual(granted.refused, ['npc_keeper']);
  // the interrupt released the berth: an interruption must not deadlock a world
  assert.deepEqual(w.arena.held, {});
  assert.ok(w.arena.log.some(l => l.event === 'INTERRUPTED'));
  assert.ok(!w.arena.log.some(l => l.event === 'COMPLETED'), 'interruption never became completion');
  // and the explanation for the archivist roots in somebody who was actually there
  const explained = history.explain(w.hist, 'ship_in');
  assert.match(explained.because, /saw it/);
  assert.equal(explained.reverse_engineered, false);
});

test('DETERMINISTIC REPLAY: the same ordered inputs produce a byte-identical world', () => {
  const r = s.replay(MONSTER, 5);
  assert.equal(r.deterministic, true, 'digests diverged: '+JSON.stringify(r.digests));
  assert.equal(new Set(r.digests).size, 1);
  assert.equal(r.digests[0].length, 64);
  // restart must not rewrite history: a fresh world from the same record matches
  assert.equal(s.digest(s.run(MONSTER)), s.digest(s.run(MONSTER)));
  // A DIFFERENT ORDER of the SAME inputs is allowed to differ — that is real
  // causality. This must be a true permutation: an earlier version of this test
  // accidentally dropped an element, so it compared different CONTENT and would
  // have passed even if order stopped mattering entirely.
  const reordered = [MONSTER[2], MONSTER[0], MONSTER[1], ...MONSTER.slice(3)];
  assert.equal(reordered.length, MONSTER.length, 'same inputs, different order');
  assert.deepEqual([...reordered].sort((a,b)=>a.kind<b.kind?-1:1).map(x=>x.kind),
                   [...MONSTER].sort((a,b)=>a.kind<b.kind?-1:1).map(x=>x.kind), 'genuinely a permutation');
  assert.notEqual(s.digest(s.run(reordered)), s.digest(s.run(MONSTER)),
    'telling before hearing must not produce the same world as hearing before telling');
  // but that different order is ITSELF deterministic
  assert.equal(s.replay(reordered, 3).deterministic, true);
});

test('COUNTERFACTUAL BRANCHING removes only what depended on the removed input', () => {
  // remove the bell: the ship-in chain collapses, the seeds chain survives intact
  const b = s.branchWithout(MONSTER, 0);
  assert.equal(b.removed.fact, 'ship_in');
  assert.ok(b.dependents_lost >= 3, 'the whole told-chain went with it: '+b.dependents_lost);
  assert.equal(b.unrelated_preserved, true, 'the seeds chain is untouched, which is what makes this a probe');
  assert.notEqual(b.full_digest, b.without_digest);
  // remove the seeds instead: now the ship-in chain must be the untouched one
  const b2 = s.branchWithout(MONSTER, 1);
  assert.equal(b2.removed.fact, 'seeds_in');
  assert.equal(b2.unrelated_preserved, true);
  // removing an input nothing depends on changes the world but loses no knowledge
  const b3 = s.branchWithout(MONSTER, 7); // the WORLD_CHANGE
  assert.equal(b3.dependents_lost, 0);
  assert.equal(b3.unrelated_preserved, true);
  assert.notEqual(b3.full_digest, b3.without_digest, 'the fact itself is gone, though');
});
