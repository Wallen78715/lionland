// LL-X LAB-001 / xp_society. The world was already busy before the child arrived.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const society = require('../xlab/society');
const registry = require('../xlab/registry');
const { NPCS } = require('../src/core/npcs');
const worldtime = require('../src/core/worldtime');
const T = { MORNING:100000, DAY:500000, EVENING:950000, NIGHT:1300000 };

test('xp_animation is HELD for an honest reason, not quietly skipped', () => {
  const card = registry.card('xp_animation');
  assert.equal(card.state, 'HELD');
  assert.match(card.hold_reason, /DEMO WITHOUT A DISTINGUISHING TEST/);
  assert.match(card.differentiator, /UNMEASURABLE IN THIS BUILD/);
  assert.ok(card.non_claims.includes('nothing was built'));
  assert.deepEqual(card.mutation_targets, [], 'nothing was built, so nothing is claimed to be attacked');
});

test('THE SOCIETY IS DERIVED FROM HOURS THAT ALREADY EXISTED — and contains no child data at all', () => {
  assert.equal(registry.complete('xp_society').complete, true);
  // STATIC PROOF: no child concept can reach this module
  const raw = fs.readFileSync('xlab/society.js','utf8');
  const code = raw.replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n')
    .replace(/\w+\s*:\s*(null|false|'NONE')/g,'ABSENT');
  for (const rx of [/session_id/, /player_id/, /subject_id/, /store/, /progress/, /assertPlayable/])
    assert.ok(!rx.test(code), 'no child or session concept may reach the society: '+rx);
  const m = society.map();
  assert.equal(m.child_data, 'NONE');
  assert.equal(m.stored, false);
  assert.equal(m.derived, true);
  // every meeting time is derived from the residents' real routines
  for (const meeting of m.meetings)
    for (const phase of meeting.meets_at)
      assert.equal(society.whereAt(meeting.between[0], phase), society.whereAt(meeting.between[1], phase));
});

test('THE COUNTERFACTUAL: the same pair, two different hours — together yields a scene, apart yields nothing', () => {
  // Fennel and Mo share the square in the EVENING and nowhere else
  const pair = ['npc_baker','npc_lamplighter'];
  const together = society.scenes(T.EVENING).find(s => s.between.includes(pair[0]) && s.between.includes(pair[1]));
  assert.ok(together, 'their hours coincide in the evening');
  assert.equal(together.zone, 'zon_captain_square');
  assert.match(together.scene, /heel of bread/);
  // the same pair, the same authored affinity, a different hour: nothing
  for (const phase of ['MORNING','DAY','NIGHT']){
    const t = T[phase];
    if (society.whereAt(pair[0], phase) === society.whereAt(pair[1], phase)) continue;
    const apart = society.scenes(t).find(s => s.between.includes(pair[0]) && s.between.includes(pair[1]));
    assert.equal(apart, undefined, 'apart at '+phase+' means no scene, however fond they are');
  }
  // co-presence is doing the work: the affinity exists at every hour, the scene does not
  assert.ok(society.affinityFor(pair[0], pair[1]), 'the relationship is authored and constant');
});

test('NEGATIVE CONTROL: an authored relationship whose hours never coincide produces nothing, at any hour, ever', () => {
  const m = society.map();
  const never = m.meetings.filter(x => x.never_meets);
  assert.ok(never.length >= 1, 'some friendships simply never get the chance');
  for (const pair of never.map(x=>x.between)){
    for (const phase of society.PHASES){
      const found = society.scenes(T[phase]).find(s => s.between.includes(pair[0]) && s.between.includes(pair[1]));
      assert.equal(found, undefined, pair.join('+')+' must never produce a scene at '+phase);
    }
    assert.ok(society.affinityFor(pair[0], pair[1]), 'even though the affinity is authored');
  }
  // and two residents who ARE together with nothing authored between them also produce nothing
  const ids = Object.keys(NPCS);
  for (const phase of society.PHASES){
    const scenes = society.scenes(T[phase]);
    for (const s of scenes) assert.ok(society.affinityFor(s.between[0], s.between[1]), 'no scene without an authored relationship');
  }
});

test('THE CHILD IS AN AUDIENCE, NEVER THE CAUSE', () => {
  const t0 = Date.now();
  const seen = society.witnessable('zon_captain_square', T.EVENING);
  const ms = Date.now() - t0;
  assert.ok(seen.length >= 1, 'something is happening in the square this evening');
  for (const s of seen){
    assert.equal(s.involves_child, false);
    assert.equal(s.about_child, null);
    assert.equal(s.caused_by_child, false);
    assert.equal(s.you_caused_this, false);
    assert.match(s.note, /happening anyway/);
  }
  // standing somewhere nothing is happening yields nothing rather than a filler scene
  assert.deepEqual(society.witnessable('zon_math_mountain', T.EVENING), []);
  assert.deepEqual(society.witnessable('zon_isle_whispers', T.NIGHT), []);
  assert.ok(ms < 10, 'within the card budget: '+ms+'ms');
  // and every scene names a real place both residents are genuinely in
  for (const phase of society.PHASES)
    for (const s of society.scenes(T[phase])){
      assert.equal(society.whereAt(s.between[0], s.phase), s.zone);
      assert.equal(society.whereAt(s.between[1], s.phase), s.zone);
      assert.equal(s.phase, worldtime.phase(T[phase]));
    }
});
