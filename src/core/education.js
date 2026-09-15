// §015/§016/§033 — reusable learning engine. Activities are registered data with
// required fields + provenance, not hardwired screens. Facts carry source refs.
'use strict';
const REQUIRED = ['activity_id','domain','concept','age_bands','difficulty','learning_objective','interaction_model','completion_rule','version'];
const _registry = new Map();

function registerActivity(a){
  for (const f of REQUIRED) if (!(f in a)) throw new Error(`ACTIVITY_MISSING_FIELD: ${f}`);
  if (a.factual && !a.provenance) throw new Error('FACTUAL_ACTIVITY_REQUIRES_PROVENANCE'); // §033
  if (_registry.has(a.activity_id)) throw new Error('DUPLICATE_ACTIVITY');
  _registry.set(a.activity_id, a);
  return a.activity_id;
}
function getActivity(id){ const a=_registry.get(id); if(!a) throw new Error('UNKNOWN_ACTIVITY'); return a; }
function listActivities(){ return [..._registry.values()].map(a=>({ ...a })); }
function promptFor(activity, band){
  const b = band==='UNKNOWN' ? 'EARLY' : band;
  return activity.prompt_by_band[b] ?? activity.prompt_by_band.EARLY;
}
function checkAnswer(activity, band, value){
  const b = band==='UNKNOWN' ? 'EARLY' : band;
  const expected = activity.answer_by_band ? activity.answer_by_band[b] : activity.answer;
  return value === expected;
}
function _resetForTest(){ _registry.clear(); }
module.exports = { registerActivity, getActivity, listActivities, promptFor, checkAnswer, _resetForTest };
