// A FACT TAUGHT TO A CHILD MUST SAY WHERE IT CAME FROM.
//
// Six of the seven activities teach factual claims — a country's continent, its
// common greeting, a notable animal. Every one carries a provenance recording
// who wrote it and that it is NOT_EXTERNALLY_VALIDATED, and the engine REFUSES
// to register a factual activity without one.
//
// The Star Bridge carries none, and should not: a story problem about stars on a
// bridge asserts nothing about the world. My first probe demanded provenance on
// all seven and called the absence a defect — the seventh time an instrument of
// mine was wrong about the product rather than the other way round.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
require('../src/core/activities-catalog');
const education = require('../src/core/education');

const ACTIVITIES = education.listActivities();

test('EVERY FACTUAL ACTIVITY CARRIES ITS PROVENANCE', () => {
  const factual = ACTIVITIES.filter(a => a.factual);
  assert.ok(factual.length >= 6, 'the factual activities have thinned: '+factual.length);
  for (const a of factual){
    assert.ok(a.provenance, a.activity_id+' teaches facts with no provenance');
    assert.ok(a.provenance.author, a.activity_id+' does not say who wrote it');
    assert.equal(a.provenance.reviewed, 'NOT_EXTERNALLY_VALIDATED',
      a.activity_id+' claims a review that has not happened');
    assert.ok(Array.isArray(a.provenance.claims) && a.provenance.claims.length,
      a.activity_id+' does not say WHICH claims it is making');
  }
});

test('A NON-FACTUAL ACTIVITY IS NOT FORCED TO INVENT ONE', () => {
  // A story problem about stars asserts nothing about the world.
  const bridge = ACTIVITIES.find(a => a.activity_id === 'act_star_bridge');
  assert.equal(bridge.factual, undefined,
    'the Star Bridge now claims to teach a fact about the world');
  assert.equal(bridge.provenance, undefined,
    'a story problem was given a provenance it does not need');
});

test('THE ENGINE REFUSES A FACTUAL ACTIVITY WITHOUT PROVENANCE', () => {
  const base = {
    activity_id:'act_test_only', domain:'GEOGRAPHY', concept:'x', age_bands:['EARLY'],
    difficulty:1, learning_objective:'x', interaction_model:'story_problem',
    completion_rule:'correct_answer', version:1, factual:true
  };
  assert.throws(() => education.registerActivity(base),
    /FACTUAL_ACTIVITY_REQUIRES_PROVENANCE/,
    'a factual activity can now be registered with no source');
});

test('EVERY ACTIVITY DECLARES THE BANDS IT IS FOR', () => {
  for (const a of ACTIVITIES){
    assert.ok(Array.isArray(a.age_bands) && a.age_bands.length,
      a.activity_id+' declares no age bands');
    for (const b of a.age_bands)
      assert.ok(['EARLY','MIDDLE','OLDER'].includes(b), a.activity_id+' has an unknown band: '+b);
  }
});

test('AN UNKNOWN BAND FALLS BACK TO THE GENTLEST QUESTION', () => {
  // A child whose band cannot be determined must not be handed the hardest one.
  const bridge = ACTIVITIES.find(a => a.activity_id === 'act_star_bridge');
  assert.equal(education.promptFor(bridge, 'UNKNOWN'), bridge.prompt_by_band.EARLY,
    'an unknown band no longer falls back to the youngest prompt');
  assert.equal(education.checkAnswer(bridge, 'UNKNOWN', bridge.answer_by_band.EARLY), true);
  assert.equal(education.checkAnswer(bridge, 'UNKNOWN', bridge.answer_by_band.OLDER), false,
    'an unknown band is being marked against the oldest answer');
});

test('THE CATALOGUE SAYS OUT LOUD THAT IT IS BUILDER-AUTHORED', () => {
  const src = fs.readFileSync('src/core/activities-catalog.js','utf8');
  assert.match(src, /builder-authored, NOT externally validated/i,
    'the catalogue stopped admitting who wrote it');
  // and the dependency register still carries the external review that is missing
  const reg = fs.readFileSync('docs/LIONLAND_EXTERNAL_DEPENDENCY_REGISTER.md','utf8');
  assert.ok(/legal|review|audit/i.test(reg),
    'external review is no longer recorded as a dependency');
});
