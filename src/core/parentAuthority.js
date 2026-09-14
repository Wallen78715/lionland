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
function setPolicy(store, actor_parent_id, subject_id, patch) {
  const link = store.state.links[subject_id];
  if (!link || link.parent_id !== actor_parent_id) throw new Error('UNAUTHORIZED: not the linked guardian'); // §051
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
module.exports = { createParent, linkParent, setPolicy, getPolicy, emergencyRestrict, DEFAULT_POLICY };
