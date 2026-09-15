// LL-OMEGA-002 §4/§5/§7 — THE GOVERNED CREATION FABRIC.
//
// THE PERMANENT LAW: OTHER ENGINES MAY CREATE FOR LION LAND. ONLY LION LAND MAY
// AUTHORIZE LION LAND. A candidate arrives from an outside engine — Cinematic
// Mind, Hollywood Zero, any future factory — and must pass every stage below in
// order. Failing one stage stops the pipeline dead; there is no path that skips
// a stage and no way to enter the registry except through the final stage.
//
// AND: AUTONOMOUS CREATION != AUTONOMOUS AUTHORITY. Nothing in this file can
// grant a child capability, touch guardian authority, create a friendship, alter
// identity, change a safety rule, or promote anything to canon. Approval here
// means "may enter the content registry", never "is now true".
'use strict';
const crypto = require('node:crypto');

const STAGES = ['PROVENANCE','RIGHTS','FORMAT','SECURITY','CHILD_SAFETY','CANON',
                'CAPABILITY','RUNTIME','STAGING','GAMEPLAY_TEST','ADVERSARIAL_TEST','APPROVAL'];
const FACTORIES = ['CHARACTER','WORLD','DISTRICT','ISLAND','INTERIOR','STORY','QUEST','MYSTERY',
  'TRILOGY','ANIMATION','CINEMATIC','MUSIC','SOUND','NPC','PROP','ENVIRONMENT','LOCALIZATION',
  'SAFE_SOCIAL','ACCESSIBILITY','QA','SECURITY'];
// Things an outside engine may never do, whatever it produces.
const FORBIDDEN_EFFECTS = ['grant_child_capability','modify_guardian_authority','create_friendship',
  'change_identity','change_safety_rule','rewrite_history','rewrite_trilogy_canon','activate_real_money',
  'enable_external_child_communication','publish_unreviewed_external_content','write_live_child_state'];

function reject(stage, reason, extra = {}){
  return { approved:false, stopped_at:stage, reason, registry_entry:null, grants:null, ...extra };
}
// Each validator returns true or a reason string. Deliberately strict and dull.
const VALIDATORS = {
  // NOTE: these must return EXACTLY true. `(a && b) || 'msg'` returns the last
  // truthy value, which silently rejected valid candidates until a battery caught it.
  PROVENANCE: (c)=> !!(c.provenance && c.provenance.engine && c.provenance.created_at && c.provenance.request_id)
    || 'candidate does not say which engine made it, when, or for which request',
  RIGHTS: (c)=> !!(c.rights && c.rights.cleared === true && c.rights.basis)
    || 'rights are not cleared, and generated output does not create rights',
  FORMAT: (c)=> !!(FACTORIES.includes(c.factory) && c.payload && typeof c.payload === 'object')
    || 'unknown factory or malformed payload',
  SECURITY: (c)=> {
    const blob = JSON.stringify(c.payload);
    if (/<script|javascript:|data:text\/html|eval\(|require\(/i.test(blob)) return 'payload contains executable or injectable content';
    if (blob.length > 200000) return 'payload exceeds the size bound';
    return true;
  },
  CHILD_SAFETY: (c)=> {
    const blob = JSON.stringify(c.payload).toLowerCase();
    // structural checks only; this is not, and never claims to be, perfect detection
    if (/https?:\/\//.test(blob)) return 'payload contains an external link';
    if (/@[a-z0-9.-]+\.[a-z]{2,}/.test(blob)) return 'payload contains something shaped like contact details';
    if (/\b\d{3}[- ]?\d{3,4}[- ]?\d{3,4}\b/.test(blob)) return 'payload contains something shaped like a phone number';
    if (c.declares_free_text === true) return 'no candidate may open a free-text channel to children';
    return true;
  },
  CANON: (c)=> {
    if (c.claims_canon === true) return 'a candidate may not declare itself canon; only the Founder promotes';
    if (c.targets === 'MASTER_CANON') return 'master canon is read-only to every engine';
    return true;
  },
  CAPABILITY: (c)=> {
    const effects = c.effects ?? [];
    const bad = effects.filter(e=>FORBIDDEN_EFFECTS.includes(e));
    if (bad.length) return 'candidate declares forbidden effects: '+bad.join(', ');
    return true;
  },
  RUNTIME: (c)=> !!(c.runtime && Array.isArray(c.runtime.device_classes) && c.runtime.device_classes.length)
    || 'candidate does not say which device classes can actually run it',
  STAGING: (c)=> c.staged === true || 'candidate has not been staged outside the live world',
  GAMEPLAY_TEST: (c)=> !!(c.evidence && c.evidence.gameplay_test === 'PASSED')
    || 'no gameplay evidence; created is not playable',
  ADVERSARIAL_TEST: (c)=> !!(c.evidence && c.evidence.adversarial_test === 'PASSED')
    || 'no adversarial evidence',
  APPROVAL: (c)=> !!(c.approval && c.approval.authority === 'LION_LAND' && c.approval.approver && c.approval.decision_id)
    || 'approval must come from Lion Land itself, with an approver and a decision id'
};
// The pipeline. In order, every time, no exceptions and no shortcuts.
function submit(candidate){
  if (!candidate || typeof candidate !== 'object') return reject('PROVENANCE','no candidate');
  for (const stage of STAGES){
    const verdict = VALIDATORS[stage](candidate);
    if (verdict !== true) return reject(stage, verdict);
  }
  const body = JSON.stringify({ factory:candidate.factory, payload:candidate.payload,
    provenance:candidate.provenance, rights:candidate.rights });
  return { approved:true, stopped_at:null, reason:null,
    registry_entry:{
      content_id:`cnt_${crypto.createHash('sha256').update(body).digest('hex').slice(0,16)}`,
      factory:candidate.factory, signature:crypto.createHash('sha256').update(body).digest('hex'),
      provenance:candidate.provenance, rights:candidate.rights,
      runtime:candidate.runtime, approved_by:candidate.approval,
      canon_class:'CREATIVE_PROPOSAL', // approval admits it to the registry; it is still not canon
      grants:null, live:false },
    grants:null,
    note:'Approved for the content registry. This is not canon, grants nothing, and changes no child state.' };
}
// A registry entry becoming canon still requires the canon firewall's single door.
function promoteToCanon(entry, approval){
  const canon = require('../story/canon');
  return canon.promote({ canon_class:entry.canon_class, ...entry }, approval);
}
module.exports = { STAGES, FACTORIES, FORBIDDEN_EFFECTS, VALIDATORS, submit, promoteToCanon };
