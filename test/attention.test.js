// LL-X LAB-002 §6 — attention models characters, never the child.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const at = require('../xlab/attention');

const BELL = { event_id:'evt_bell', source_zone:'zon_adventure_harbor', reach:'LOUD', about:['harbour','vessels'] };
const SONG = { event_id:'evt_song', source_zone:'zon_captain_square', reach:'NORMAL', about:['music'] };
const SEEDS = { event_id:'evt_seeds', source_zone:'zon_captain_square', reach:'LOUD', about:['growing'] };

test('ATTENTION MODELS CHARACTERS: no child signal exists anywhere in the module', () => {
  const code = fs.readFileSync('xlab/attention.js','utf8')
    .replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n')
    .replace(/\w+\s*:\s*null/g,'ABSENT');
  for (const rx of [/engagement/i, /boredom/i, /retention/i, /session/i, /player_id/, /excitement/i, /predict/i])
    assert.ok(!rx.test(code), 'must not contain '+rx);
  const r = at.attend([BELL], { who:'npc_keeper', phase:'EVENING' });
  assert.equal(r.modelled, 'CHARACTER');
  for (const k of ['modelled_child','engagement','boredom','retention']) assert.equal(r[k], null);
});

test('YOU CANNOT ATTEND TO WHAT YOU COULD NOT PERCEIVE', () => {
  // the gardener is in the garden at midday: neither event reaches her
  const g = at.attend([BELL, SONG], { who:'npc_gardener', phase:'DAY' });
  assert.deepEqual(g.notices, []);
  assert.deepEqual(g.perceivable, []);
  assert.deepEqual(g.could_not_perceive.sort(), ['evt_bell','evt_song']);
  // the keeper is at the harbour: the bell reaches him, the song does not
  const k = at.attend([BELL, SONG], { who:'npc_keeper', phase:'EVENING' });
  assert.deepEqual(k.perceivable, ['evt_bell']);
  assert.deepEqual(k.could_not_perceive, ['evt_song']);
  assert.deepEqual(k.notices, ['evt_bell'], 'and he cares about the harbour');
});

test('PERCEIVING IS NOT NOTICING: relevance is against DECLARED concerns', () => {
  // the baker in the square perceives the song but does not care about music
  const b = at.attend([SONG], { who:'npc_baker', phase:'EVENING' });
  assert.ok(b.perceivable.includes('evt_song'), 'she can hear it');
  assert.deepEqual(b.notices, [], 'and it is none of her business');
  assert.equal(at.relevance('npc_baker', SONG), 0);
  // the busker in the square does care about music
  assert.ok(at.relevance('npc_busker', SONG) > 0);
  // and concerns are authored, not learned: every character declares them
  for (const [who, cares] of Object.entries(at.CONCERNS)){
    assert.ok(Array.isArray(cares) && cares.length >= 2, who+' declares what it cares about');
  }
});

test('BOUNDED CAPACITY: forced to choose, a character notices one and NAMES what it ignored', () => {
  // TWO events the gardener genuinely perceives AND cares about, so a choice is
  // forced. Without competition, "selects correctly" and "returns whatever came
  // first" are indistinguishable.
  const A = { event_id:'evt_a_growing', source_zone:'zon_lion_cafe', reach:'LOUD', about:['growing'] };
  const B = { event_id:'evt_b_weather', source_zone:'zon_lion_cafe', reach:'LOUD', about:['weather'] };
  const forced = at.attend([A, B], { who:'npc_gardener', activity:'IDLE', phase:'NIGHT' });
  assert.equal(forced.perceivable.length, 2, 'she can perceive both');
  assert.ok(at.relevance('npc_gardener', A) > 0 && at.relevance('npc_gardener', B) > 0, 'and cares about both');
  assert.equal(at.CAPACITY, 1, 'attention that notices everything is not attention');
  assert.equal(forced.notices.length, 1, 'so exactly one is noticed');
  // the loser is NAMED as ignored, not silently dropped
  assert.equal(forced.ignored.length, 1, 'the other must be reported as ignored');
  assert.deepEqual([...forced.notices, ...forced.ignored].sort(), ['evt_a_growing','evt_b_weather']);
  // and the choice is order-independent, which only means something under competition
  const fwd = at.attend([A, B], { who:'npc_gardener', activity:'IDLE', phase:'NIGHT' });
  const rev = at.attend([B, A], { who:'npc_gardener', activity:'IDLE', phase:'NIGHT' });
  assert.deepEqual(fwd.notices, rev.notices, 'event order must not change what is noticed');
  assert.deepEqual(fwd.ignored, rev.ignored, 'nor what is ignored');
});

test('ACTIVITY RESISTS DISTRACTION, and a committed character is not yanked away', () => {
  const idle = at.attend([BELL], { who:'npc_keeper', activity:'IDLE', phase:'EVENING' });
  const committed = at.attend([BELL], { who:'npc_keeper', activity:'COMMITTED', phase:'EVENING' });
  assert.ok(idle.notices.length >= committed.notices.length,
    'a character deep in something notices no more than an idle one');
  assert.deepEqual(Object.keys(at.ACTIVITY_WEIGHT).sort(), ['COMMITTED','ENGAGED','IDLE','ROUTINE']);
  // an unknown character perceives nothing rather than everything
  const nobody = at.attend([BELL], { who:'npc_nobody', phase:'EVENING' });
  assert.equal(nobody.where, null);
  assert.deepEqual(nobody.notices, []);
});
