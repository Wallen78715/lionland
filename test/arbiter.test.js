// LL-X LAB-003 — contention, arbitration, interruption, cycles.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const a = require('../xlab/arbiter');

test('populations and the declared rule: arbitration is written down, not improvised', () => {
  assert.deepEqual([...a.STATES].sort(), ['CLAIMED','COMPLETED','INTENDED','INTERRUPTED','REFUSED']);
  assert.ok(a.RULE.includes('kind precedence'), 'the rule must be stated: '+a.RULE);
  assert.ok(a.RULE.includes('lexicographic'), 'including the tiebreak');
  assert.deepEqual(a.KIND_PRECEDENCE[0], 'SAFETY', 'safety outranks everything');
  // no hash, no clock, no random anywhere in the decision
  const code = fs.readFileSync('xlab/arbiter.js','utf8')
    .replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n');
  for (const rx of [/Math\.random/, /Date\.now/, /createHash/, /timestamp/i])
    assert.ok(!rx.test(code), 'arbitration must not depend on '+rx);
  assert.throws(() => a.intend(a.newArena(), { who:'x', resource:'res_imaginary', kind:'AMBIENT' }), /UNKNOWN_RESOURCE/);
  assert.throws(() => a.intend(a.newArena(), { who:'x', resource:'res_berth', kind:'BECAUSE_I_SAID' }), /UNKNOWN_KIND/);
});

test('AN INTENTION DOES NOT RESERVE A RESOURCE', () => {
  const arena = a.newArena();
  const wanted = a.intend(arena, { who:'npc_keeper', resource:'res_berth', kind:'CHARACTER_ROUTINE' });
  assert.equal(wanted.state, 'INTENDED');
  assert.equal(wanted.reserved, false);
  assert.equal(wanted.holds_resource, false);
  assert.match(wanted.note, /someone else may still take this/);
  // the arena is genuinely untouched: intending a hundred times holds nothing
  for (let i=0;i<100;i++) a.intend(arena, { who:'npc_keeper', resource:'res_berth', kind:'CHARACTER_ROUTINE' });
  assert.deepEqual(arena.held, {});
  assert.deepEqual(arena.log, []);
  // somebody else can still take it out from under the intention
  const other = a.intend(arena, { who:'child_nova', resource:'res_berth', kind:'CHILD_ACTION' });
  assert.equal(a.claim(arena, other).holds_resource, true);
  assert.equal(a.claim(arena, wanted).state, 'REFUSED', 'wanting it first earned nothing');
  assert.equal(a.claim(arena, wanted).reason, 'ALREADY_HELD');
});

test('ARBITRATION IS ORDER-INDEPENDENT: the same claims decide the same way however they arrive', () => {
  const mk = () => [
    { state:'INTENDED', who:'npc_keeper', resource:'res_berth', kind:'CHARACTER_ROUTINE' },
    { state:'INTENDED', who:'child_nova', resource:'res_berth', kind:'CHILD_ACTION' },
    { state:'INTENDED', who:'npc_busker', resource:'res_berth', kind:'AMBIENT' }
  ];
  // every permutation of arrival order must produce the identical winner
  const perms = [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
  const winners = perms.map(p => a.resolve(a.newArena(), p.map(i => mk()[i])).granted.who);
  assert.equal(new Set(winners).size, 1, 'insertion order changed the outcome: '+winners.join(','));
  assert.equal(winners[0], 'child_nova', 'and kind precedence decided it');
  // a genuine tie falls to the DECLARED tiebreak, identically every time
  const tie = () => [
    { state:'INTENDED', who:'npc_zara', resource:'res_workbench', kind:'CHARACTER_ROUTINE' },
    { state:'INTENDED', who:'npc_alma', resource:'res_workbench', kind:'CHARACTER_ROUTINE' }
  ];
  const t1 = a.arbitrate(tie()), t2 = a.arbitrate(tie().reverse());
  assert.equal(t1.winner.who, t2.winner.who);
  assert.equal(t1.decided_by, 'TIEBREAK_ID');
  assert.equal(t1.winner.who, 'npc_alma', 'the declared lexicographic tiebreak, not luck');
  assert.equal(t1.order_dependent, false);
  // and safety outranks a child action when both are legitimate
  const safety = a.arbitrate([
    { who:'system', resource:'res_berth', kind:'SAFETY' },
    { who:'child_nova', resource:'res_berth', kind:'CHILD_ACTION' }]);
  assert.equal(safety.winner.kind, 'SAFETY');
  assert.equal(safety.decided_by, 'KIND_PRECEDENCE');
});

test('LOSING ARBITRATION IS A REFUSAL, NOT A SURPRISE QUEUE', () => {
  const arena = a.newArena();
  const r = a.resolve(arena, [
    { state:'INTENDED', who:'npc_keeper', resource:'res_berth', kind:'CHARACTER_ROUTINE' },
    { state:'INTENDED', who:'child_nova', resource:'res_berth', kind:'CHILD_ACTION' }]);
  assert.equal(r.granted.who, 'child_nova');
  assert.equal(r.granted.holds_resource, true);
  assert.equal(r.refused.length, 1);
  assert.equal(r.refused[0].state, 'REFUSED');
  assert.equal(r.refused[0].reason, 'LOST_ARBITRATION');
  assert.equal(r.refused[0].holds_resource, false);
  // exactly one holder, always
  assert.equal(Object.keys(arena.held).length, 1);
  assert.equal(arena.held.res_berth.who, 'child_nova');
});

test('INTERRUPTION MUST NOT BECOME COMPLETION', () => {
  const arena = a.newArena();
  a.claim(arena, a.intend(arena, { who:'child_nova', resource:'res_berth', kind:'CHILD_ACTION' }));
  const stopped = a.interrupt(arena, { who:'child_nova', resource:'res_berth', reason:'PARENT_ENDED_SESSION' });
  assert.equal(stopped.state, 'INTERRUPTED');
  assert.equal(stopped.completed, false);
  assert.equal(stopped.consequence, null);
  assert.equal(stopped.partial_credit, null, 'half a journey earns no half a badge');
  assert.match(stopped.note, /Stopped is stopped/);
  // the resource is released, so the world is not deadlocked by an interruption
  assert.deepEqual(arena.held, {});
  // and the log records INTERRUPTED, never COMPLETED
  assert.ok(arena.log.some(l=>l.event === 'INTERRUPTED'));
  assert.ok(!arena.log.some(l=>l.event === 'COMPLETED'));
  // you cannot interrupt or complete what you do not hold
  assert.equal(a.interrupt(arena, { who:'npc_keeper', resource:'res_berth' }).reason, 'NOT_HELD_BY_YOU');
  assert.equal(a.complete(arena, { who:'npc_keeper', resource:'res_berth' }).reason, 'NOT_HELD_BY_YOU');
  // a real completion is a different event entirely
  a.claim(arena, a.intend(arena, { who:'child_nova', resource:'res_berth', kind:'CHILD_ACTION' }));
  const done = a.complete(arena, { who:'child_nova', resource:'res_berth' });
  assert.equal(done.state, 'COMPLETED');
  assert.equal(done.completed, true);
});

test('A CAUSAL CYCLE MUST NOT BECOME AN INFINITE LOOP', () => {
  // a straightforward chain resolves
  const ok = a.resolveChain({ a:'b', b:'c' }, 'a');
  assert.equal(ok.resolved, true);
  assert.deepEqual(ok.chain, ['a','b','c']);
  // a cycle is DETECTED rather than run forever
  const cycle = a.resolveChain({ a:'b', b:'c', c:'a' }, 'a');
  assert.equal(cycle.resolved, false);
  assert.equal(cycle.reason, 'CYCLE_DETECTED');
  assert.equal(cycle.looped_forever, false);
  // a self-reference is the smallest cycle
  assert.equal(a.resolveChain({ a:'a' }, 'a').reason, 'CYCLE_DETECTED');
  // and an unbounded-but-acyclic chain still stops at the declared limit
  const longChain = {}; for (let i=0;i<50;i++) longChain['n'+i] = 'n'+(i+1);
  const deep = a.resolveChain(longChain, 'n0', 8);
  assert.equal(deep.resolved, false);
  assert.equal(deep.reason, 'DEPTH_LIMIT');
  assert.ok(deep.steps <= 9);
});
