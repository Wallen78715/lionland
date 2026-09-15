// WAVE 9 — GOVERNED COMMUNICATION. One pipeline, every stage enforced:
// sender → recipient/context → relationship → age policy → parent policy →
// venue policy → capability → safety → Language Bridge → delivery/refusal →
// evidence. There is NO free-text path: the only sendable things are enum
// emotes and catalog presets — arbitrary PII architecturally cannot transit.
'use strict';
const { assertPlayable } = require('./session');
const presence = require('./presence');
const langbridge = require('./langbridge');
const expression = require('./expression');
const socialGraph = require('./socialGraph');

const TIERS = ['OFF','EMOTES','PRESETS']; // parent-governed, ascending capability
// derives from the ONE existing parent policy authority (links[subject].policy):
// social:false => OFF; communication EMOTES_ONLY => EMOTES; else PRESETS.
function tierOf(store, subject_id){
  const pol = store.state.links[subject_id]?.policy;
  if (!pol || pol.social === false) return 'OFF';
  if (pol.communication === 'EMOTES_ONLY') return 'EMOTES';
  return 'PRESETS';
}
function tierAllows(tier, kind){
  if (tier === 'OFF') return false;
  if (tier === 'EMOTES') return kind === 'EMOTE';
  return kind === 'EMOTE' || kind === 'PRESET';
}
function send(store, session_id, msg){
  // 1 sender authority (live session + play policy)
  const ses = assertPlayable(store, session_id);
  // 2 recipient/context: must share the venue roster
  const ros = presence.roster(store, session_id);
  if (ros.length === 0) throw new Error('NOT_IN_A_SOCIAL_VENUE');
  const to = ros.find(r => r.participant_id === msg.to && !r.is_self);
  if (!to) throw new Error('RECIPIENT_NOT_PRESENT');
  // 3 relationship: block bites every downstream capability
  if (socialGraph.relationship(store, ses.player_id, msg.to) === 'BLOCKED') throw new Error('RELATIONSHIP_BLOCKED');
  // 3.5 message shape: only two kinds exist. An unknown kind is malformed
  // input, rejected before policy — arbitrary fields never reach the pipeline.
  if (msg.kind !== 'EMOTE' && msg.kind !== 'PRESET') throw new Error('UNKNOWN_MESSAGE_KIND');
  // 4-5 age + parent policy (tier)
  const tier = tierOf(store, ses.subject_id);
  if (!tierAllows(tier, msg.kind)) throw new Error(tier === 'OFF' ? 'SOCIAL_OFF' : 'TIER_EMOTES_ONLY');
  // 6-7 capability + safety: enum/catalog membership IS the safety floor —
  // there is no field in this pipeline that can carry arbitrary text.
  let delivered;
  if (msg.kind === 'EMOTE'){
    if (!expression.EMOTES.includes(msg.emote)) throw new Error('UNKNOWN_EMOTE');
    delivered = { kind:'EMOTE', emote:msg.emote, to:to.participant_id };
  } else if (msg.kind === 'PRESET'){
    // 8 Language Bridge renders into the recipient's language, provenance kept
    const r = langbridge.render(msg.preset_id, to.lang);
    delivered = { kind:'PRESET', ...r, to:to.participant_id };
  }
  // 9-10 delivery + evidence (minimal: kind + intent, never a transcript)
  store.emit('SOCIAL_EVENT', to.participant_id, ses.player_id, {
    from:ses.player_id, to:to.participant_id, kind:delivered.kind,
    intent: delivered.source_intent ?? delivered.emote });
  // synthetic participants respond deterministically, honestly synthetic
  const reply = to.cls === 'SYNTHETIC_PLAYER'
    ? { from:to.displayName, synthetic:true, ...langbridge.render('p_hello', 'en'), note:'(pretend friend replies)' }
    : null;
  return { delivered, reply };
}
module.exports = { TIERS, tierOf, tierAllows, send };
