// LL-METAVERSE-002 GAP A — LEARNING BY DOING. Not more quizzes: a PREDICT →
// ACT → OBSERVE loop layered onto the surfaces that are already world actions.
// Predictions are SESSION_TRANSIENT and grant NOTHING, right or wrong — being
// wrong is how finding out works, and rewarding a guess would teach guessing.
// NOTE: synthetic battery completion is NOT evidence of educational efficacy.
// Nothing here diagnoses, measures a child, or leaves the device.
'use strict';
const { assertPlayable } = require('./session');

const PREDICTIONS = {
  prd_prism_colours: { prediction_id:'prd_prism_colours', domain:'SCIENCE', zone:'zon_science_lab',
    question:'What will happen when you turn the prism into the beam?',
    options:['Nothing','One bright dot','A band of colours','It goes dark'],
    observe_hint:'Turn the prism and watch the wall.',
    truth:'SIMPLIFIED_MODEL: white light splitting into colours \u2014 simplified for children, not a reviewed physics simulation.' },
  prd_bridge_stars:  { prediction_id:'prd_bridge_stars', domain:'MATHS', zone:'zon_math_mountain',
    question:'How many stars do you think the gap needs?',
    options:['1','2','3','4'], observe_hint:'Place stars on the bridge and see.' },
  prd_garden_stage:  { prediction_id:'prd_garden_stage', domain:'NATURE', zone:'zon_health_garden',
    question:'If you water it today, what will it look like next visit?',
    options:['The same','A little bigger','A flower already','Gone'],
    observe_hint:'Water it, go and play, and come back to look.' },
  prd_voyage_bearing:{ prediction_id:'prd_voyage_bearing', domain:'GEOGRAPHY', zone:'zon_adventure_harbor',
    question:'Which way do you think the island lies?',
    options:['North','East','South','West'], observe_hint:'Watch which way Coral keeps looking, then set the bearing.' }
};
function key(s){ return s; }
function held(store, session_id){ return store.state.predictions?.[session_id] ?? {}; }
function predict(store, session_id, prediction_id, value){
  const ses = assertPlayable(store, session_id);
  const p = PREDICTIONS[prediction_id]; if (!p) throw new Error('UNKNOWN_PREDICTION');
  if (!p.options.includes(String(value))) throw new Error('UNKNOWN_PREDICTION_OPTION'); // closed set: no free text
  if (ses.zone_id !== p.zone) throw new Error('WRONG_ZONE_FOR_PREDICTION');
  const cur = held(store, session_id);
  store.emit('PREDICTION_EVENT', prediction_id, session_id, { session_id, rec:{ ...cur, [prediction_id]:String(value) } });
  return { predicted:String(value), then:p.observe_hint, reward:null };
}
function observe(store, session_id, prediction_id, actual){
  assertPlayable(store, session_id);
  const p = PREDICTIONS[prediction_id]; if (!p) throw new Error('UNKNOWN_PREDICTION');
  const guess = held(store, session_id)[prediction_id] ?? null;
  const matched = guess !== null && String(actual) === guess;
  return { predicted:guess, actual:String(actual), matched,
    line: guess === null ? 'You watched it happen \u2014 next time try guessing first!'
        : matched ? 'You called it! Scientists feel exactly like that.'
                  : 'Not what you guessed \u2014 that is the most interesting kind of answer.',
    reward:null, truth: p.truth ?? null }; // never grants, never penalises
}
module.exports = { PREDICTIONS, predict, observe, held };
