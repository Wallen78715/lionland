// LL-X LAB-003 §13/§16/§17 — BOUNDED WORLD SCHEDULER, DETERMINISTIC REPLAY,
// COUNTERFACTUAL BRANCHING.
//
// The clock is a TICK COUNT, not a wall clock. The record is an ORDERED LIST OF
// WORLD INPUTS, not a trace of anybody's behaviour: every input describes
// something that happened in the world, and a child appears nowhere in it.
//
// DETERMINISTIC REPLAY: the same ordered inputs must produce a byte-identical
// world, every time, with no dependence on clock, hash or iteration luck.
// RESTART MUST NOT REWRITE HISTORY.
'use strict';
const crypto = require('node:crypto');
const propagation = require('./propagation');
const history = require('./history');
const arbiter = require('./arbiter');

const INPUT_KINDS = ['AUDIBLE_EVENT','TELLING','CLAIM','INTERRUPT','WORLD_CHANGE'];
const MAX_TICKS = 256; // bounded: a scheduler that can run forever is not bounded

function newWorld(){
  return { tick:0, hist:history.newHistory(), arena:arbiter.newArena(),
    facts:{}, applied:[], refused:[] };
}
// One input, applied deterministically. Every branch is total: an input that
// cannot apply is REFUSED with a reason, never silently skipped.
function step(world, input){
  if (world.tick >= MAX_TICKS) return { applied:false, reason:'TICK_LIMIT' };
  if (!INPUT_KINDS.includes(input.kind)) return { applied:false, reason:'UNKNOWN_INPUT_KIND' };
  world.tick++;
  const at = world.tick;
  switch (input.kind){
    case 'AUDIBLE_EVENT': {
      const heard = propagation.perceive(propagation.ring(input.event));
      for (const o of heard.observations)
        history.record(world.hist, { who:o.who, fact:input.event.fact, via:'WITNESSED', source:input.event.event_id });
      world.applied.push({ at, kind:input.kind, id:input.event.event_id, heard_by:heard.heard_by });
      return { applied:true, at, heard_by:heard.heard_by };
    }
    case 'TELLING': {
      const known = world.hist.entries.some(e => e.who === input.from && e.fact === input.fact);
      if (!known){ world.refused.push({ at, kind:input.kind, reason:'TELLER_DOES_NOT_KNOW_IT' });
        return { applied:false, at, reason:'TELLER_DOES_NOT_KNOW_IT' }; }
      history.record(world.hist, { who:input.to, fact:input.fact, via:'TOLD_BY', from:input.from, source:input.source ?? 'telling' });
      world.applied.push({ at, kind:input.kind, from:input.from, to:input.to, fact:input.fact });
      return { applied:true, at };
    }
    case 'CLAIM': {
      const r = arbiter.resolve(world.arena, input.intents);
      world.applied.push({ at, kind:input.kind, granted:r.granted?.who ?? null,
        refused:(r.refused ?? []).map(x=>x.who) });
      return { applied:true, at, granted:r.granted?.who ?? null };
    }
    case 'INTERRUPT': {
      const r = arbiter.interrupt(world.arena, { who:input.who, resource:input.resource, reason:input.reason });
      world.applied.push({ at, kind:input.kind, who:input.who, state:r.state });
      return { applied:r.state === 'INTERRUPTED', at, state:r.state };
    }
    case 'WORLD_CHANGE': {
      world.facts[input.fact] = input.value;
      world.applied.push({ at, kind:input.kind, fact:input.fact, value:input.value });
      return { applied:true, at };
    }
  }
}
function run(inputs){
  const world = newWorld();
  for (const i of inputs) step(world, i);
  return world;
}
// A digest over everything that is supposed to be deterministic. If two runs of
// the same inputs differ here, the world is not deterministic and says so.
function digest(world){
  const canonical = JSON.stringify({ tick:world.tick, applied:world.applied, refused:world.refused,
    facts:world.facts, entries:world.hist.entries, held:world.arena.held, log:world.arena.log });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}
// §16 — replay N times and prove the digests agree.
function replay(inputs, times = 3){
  const digests = []; for (let i=0;i<times;i++) digests.push(digest(run(inputs)));
  return { deterministic: new Set(digests).size === 1, digests, runs:times };
}
// §17 — fork the SAME input list with one input removed. Only what depended on
// it should differ; everything else must be identical.
function branchWithout(inputs, index){
  const full = run(inputs);
  const pruned = inputs.filter((_, i) => i !== index);
  const without = run(pruned);
  const removed = inputs[index];
  const factOf = i => i.kind === 'AUDIBLE_EVENT' ? i.event.fact : i.fact ?? null;
  const touchedFact = factOf(removed);
  const unrelated = f => f !== touchedFact;
  const fullOther = full.hist.entries.filter(e => unrelated(e.fact)).map(e => [e.who, e.fact, e.via, e.from]);
  const withoutOther = without.hist.entries.filter(e => unrelated(e.fact)).map(e => [e.who, e.fact, e.via, e.from]);
  return { removed:{ index, kind:removed.kind, fact:touchedFact },
    dependents_lost: full.hist.entries.filter(e=>e.fact===touchedFact).length
                   - without.hist.entries.filter(e=>e.fact===touchedFact).length,
    unrelated_preserved: JSON.stringify(fullOther) === JSON.stringify(withoutOther),
    full_digest:digest(full), without_digest:digest(without) };
}
// The record, for inspection: world inputs only, no child anywhere.
function record(world){
  return { ticks:world.tick, applied:world.applied, refused:world.refused,
    about:'WORLD_INPUTS', child_behaviour_trace:null, who_played:null, how_long:null,
    note:'An ordered list of things that happened in the world. Nobody is recorded here.' };
}
module.exports = { INPUT_KINDS, MAX_TICKS, newWorld, step, run, digest, replay, branchWithout, record };
