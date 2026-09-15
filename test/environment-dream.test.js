// LL-X LAB-003 §19/§20/§21 — environmental causality and the dreaming foundation.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const env = require('../xlab/environment');
const dream = require('../xlab/dreaming');
const propagation = require('../xlab/propagation');
const { Store } = require('../src/core/store');
const { MemoryDriver } = require('../src/core/driver-memory');

test('ENVIRONMENT MAY CHANGE POSSIBILITY, NEVER AUTHORITY', () => {
  for (const forbidden of env.MAY_NEVER_AFFECT)
    assert.throws(() => env.assertInScope({ affects:forbidden }), /ENVIRONMENT_CANNOT_CHANGE_AUTHORITY/, forbidden);
  for (const allowed of env.MAY_AFFECT) assert.ok(env.assertInScope({ affects:allowed }));
  // anything undeclared is out of scope rather than quietly permitted
  assert.throws(() => env.assertInScope({ affects:'story_ending' }), /OUT_OF_SCOPE/);
  // and no sensor of any kind is involved
  const code = fs.readFileSync('xlab/environment.js','utf8')
    .replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n');
  for (const rx of [/geolocation/i, /navigator/, /sensor/i, /microphone/i, /device/i])
    assert.ok(!rx.test(code), 'no real sensors: '+rx);
});

test('THE COUNTERFACTUAL: the same bell, the same hour, different weather — and only reach changes', () => {
  // identical everything except the condition, so timing cannot be the explanation
  const clear = env.adjustReach('LOUD','CLEAR');
  const fog   = env.adjustReach('LOUD','FOG');
  const still = env.adjustReach('NORMAL','STILL');
  assert.equal(clear.changed, false, 'clear weather is the baseline');
  assert.equal(fog.reach, 'NORMAL', 'fog muffles it');
  assert.equal(fog.affected, 'acoustic_reach');
  assert.equal(still.reach, 'LOUD', 'a still night carries it further');
  // and a LOUD bell in fog reaches fewer places than in clear air — the whole point
  const zone = 'zon_captain_square', source = 'zon_adventure_harbor';
  assert.equal(propagation.canHear(zone, source, clear.reach), true, 'the square hears it on a clear night');
  assert.equal(propagation.canHear(zone, source, fog.reach), false, 'and does not, in fog');
  // an unknown condition changes nothing rather than guessing
  assert.equal(env.adjustReach('LOUD','APOCALYPSE').changed, false);
  assert.equal(env.adjustReach('LOUD','APOCALYPSE').reason, 'UNKNOWN_CONDITION');
});

test('WEATHER MAKES THINGS HARDER, NEVER SHUT', () => {
  const exposed = { id:'route_north_reef', exposed:true, slippery:false };
  const fogged = env.advise(exposed, 'FOG');
  assert.equal(fogged.advisable, false, 'a poor idea in fog');
  assert.equal(fogged.available, true, 'but still open');
  assert.equal(fogged.closed_by_weather, false);
  assert.match(fogged.note, /Still open, still yours to choose/);
  // in clear air it is simply a good idea
  assert.equal(env.advise(exposed, 'CLEAR').advisable, true);
  // and no condition can ever close it
  for (const c of env.CONDITIONS) assert.equal(env.advise(exposed, c).available, true, c+' must not close a route');
});

test('WORLD DREAMING: bounded, authorized, canonical of nothing, and discardable', () => {
  const d = dream.dream({ phase:'NIGHT', ticks:4 });
  assert.equal(d.canonical, false);
  assert.equal(d.written, false);
  assert.equal(d.discardable, true);
  for (const k of ['grants','capability_changes','guardian_changes','about_child','engagement','absence_read'])
    assert.equal(d[k], null, k+' must be absent from a dream');
  // bounded: asking for a hundred ticks yields at most the declared maximum
  assert.equal(dream.dream({ phase:'NIGHT', ticks:100 }).ticks, dream.MAX_WINDOW_TICKS);
  assert.equal(dream.dream({ phase:'NIGHT', ticks:-5 }).ticks, 0);
  // only pre-authorized inhabitants participate — no Captain, no canon figure, no child
  for (const p of d.proposals.filter(p=>p.between))
    for (const who of p.between) assert.ok(dream.AUTHORIZED_ACTORS.includes(who), who+' is not authorized to dream');
  assert.ok(!dream.AUTHORIZED_ACTORS.includes('chr_captain'));
  // NOTHING_JUSTIFIED_TO_HAPPEN is a real and honest result
  const quiet = dream.dream({ phase:'DAY', ticks:3 });
  assert.ok(quiet.proposals.every(p => p.kind === 'NOTHING_JUSTIFIED_TO_HAPPEN'),
    'at midday nobody who knows each other is together, and the dream says so');
  assert.ok(dream.PROPOSAL_KINDS.includes('NOTHING_JUSTIFIED_TO_HAPPEN'));
  // applying a dream is refused BY DESIGN: the foundation stops here
  assert.throws(() => dream.apply(), /NOT_IMPLEMENTED_BY_DESIGN/);
  // and dreaming leaves any authoritative world byte-identical
  const store = new Store(new MemoryDriver());
  const before = JSON.stringify(store.state);
  for (let i=0;i<20;i++) dream.dream({ phase:'NIGHT', ticks:8 });
  assert.equal(JSON.stringify(store.state), before, 'if the dream never ran, the world is the same');
  store.close();
});

test('§21 TWO WINDOWS from identical baselines: differences are attributable, independent life survives', () => {
  // identical except the hour, which is a legitimate world cause
  const night = dream.dream({ phase:'NIGHT', ticks:4 });
  const evening = dream.dream({ phase:'EVENING', ticks:4 });
  const cmp = dream.compareWindows(night, evening);
  assert.ok(cmp.differing_count > 0, 'a different hour produces different world life');
  // the same window twice is identical: dreaming is deterministic, not random
  const again = dream.dream({ phase:'NIGHT', ticks:4 });
  assert.equal(dream.compareWindows(night, again).differing_count, 0);
  // an identical-baseline pair preserves shared activity rather than replacing everything
  const shortNight = dream.dream({ phase:'NIGHT', ticks:2 });
  const cmp2 = dream.compareWindows(night, shortNight);
  assert.ok(cmp2.shared_count > 0, 'independent activity must not disappear');
  assert.equal(cmp2.independent_activity_preserved, true);
  // elapsed absence is never read as anything
  assert.equal(night.absence_read, null);
  const code = fs.readFileSync('xlab/dreaming.js','utf8')
    .replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n')
    .replace(/\w+\s*:\s*null/g,'ABSENT');
  for (const rx of [/last_seen/i, /absence/i, /idle_time/i, /return_rate/i, /Date\.now/])
    assert.ok(!rx.test(code), 'the clock belongs to world simulation, not profiling: '+rx);
});
