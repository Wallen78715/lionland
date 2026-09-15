// §007 — parent authority as a first-class, server-enforced system. Authority ≠ surveillance.
'use strict';
const crypto = require('node:crypto');
const DEFAULT_POLICY = { play:true, social:true, communication:'PRESETS_ONLY', friends:'PARENT_APPROVAL', purchases:'FORBIDDEN', daily_minutes:60, events:true };

function createParent(store) {
  const parent_id = `par_${crypto.randomUUID()}`;
  store.emit('PARENT_CREATED', parent_id, 'system', { parent_id, synthetic:true });
  return parent_id;
}
function linkParent(store, parent_id, subject_id) {
  if (!store.state.parents[parent_id]) throw new Error('UNKNOWN_PARENT');
  if (!store.state.subjects[subject_id]) throw new Error('UNKNOWN_SUBJECT');
  store.emit('PARENT_LINKED', subject_id, parent_id, { subject_id, parent_id, policy: { ...DEFAULT_POLICY } });
}
// A guardian policy is a safety control. An unrecognised value must be REFUSED
// at this boundary, because the alternative — merging it and hoping the readers
// cope — was found by audit to fail OPEN: an unknown communication value fell
// through to the most permissive tier a child's age band allows.
const POLICY_VALUES = {
  play:[true,false], social:[true,false], events:[true,false],
  // The real vocabulary, taken from what the system already uses rather than
  // from what seemed plausible. An earlier version of this list omitted
  // STRUCTURED_MESSAGES and PRESETS_AND_PHRASES and would have refused settings
  // the product has always supported.
  communication:['OFF','EMOTES_ONLY','PRESETS_ONLY','PRESETS_AND_PHRASES','STRUCTURED_MESSAGES'],
  friends:['NONE','PARENT_APPROVAL','OPEN'],
  purchases:['FORBIDDEN']
};
function validatePolicyPatch(patch){
  for (const [k, v] of Object.entries(patch ?? {})){
    if (k === 'daily_minutes'){
      if (!Number.isInteger(v) || v < 0 || v > 1440) throw new Error(`INVALID_POLICY_VALUE: daily_minutes ${v}`);
      continue;
    }
    const allowed = POLICY_VALUES[k];
    if (!allowed) throw new Error(`UNKNOWN_POLICY_KEY: ${k}`);
    if (!allowed.includes(v)) throw new Error(`INVALID_POLICY_VALUE: ${k}=${JSON.stringify(v)}`);
  }
  return true;
}
function setPolicy(store, actor_parent_id, subject_id, patch) {
  const link = store.state.links[subject_id];
  if (!link || link.parent_id !== actor_parent_id) throw new Error('UNAUTHORIZED: not the linked guardian'); // §051
  validatePolicyPatch(patch);
  const policy = { ...link.policy, ...patch };
  store.emit('PARENT_POLICY_SET', subject_id, actor_parent_id, { subject_id, policy });
  return policy;
}
function getPolicy(store, subject_id) { return store.state.links[subject_id]?.policy ?? null; }
// §007/§041 — emergency restriction & termination with ACTUAL effect (session module enforces).
function emergencyRestrict(store, actor_parent_id, subject_id) {
  const link = store.state.links[subject_id];
  if (!link || link.parent_id !== actor_parent_id) throw new Error('UNAUTHORIZED');
  store.emit('SAFETY_STATE_SET', subject_id, actor_parent_id, { subject_id, state:'PARENT_ACTION_REQUIRED', reason_class:'PARENT_EMERGENCY' });
}
module.exports = { POLICY_VALUES, validatePolicyPatch, createParent, linkParent, setPolicy, getPolicy, emergencyRestrict, DEFAULT_POLICY };
