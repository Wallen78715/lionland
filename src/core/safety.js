// LL-METAVERSE-002 GAP D — SAFETY ENGINE & CHILD HELP PATHS.
// Core distinction: an ordinary gameplay refusal is NOT a safety event. Forcing
// "you're too far from the fountain" into a safety taxonomy would drown the real
// signals. Every refusal is first CLASSIFIED by kind; only some kinds carry a
// safety outcome at all.
'use strict';
const { assertPlayable } = require('./session');

const OUTCOMES = ['ALLOWED','RESTRICTED','BLOCKED','REVIEW_REQUIRED','UNKNOWN'];
const KINDS = ['GAMEPLAY_REFUSAL','POLICY_RESTRICTION','SAFETY_BLOCK','UNCERTAINTY','REVIEW_REQUIRED','TECHNICAL_FAILURE'];

// Reason code -> { kind, outcome, why (child words), instead (what CAN I do) }.
// "why" and "instead" never expose policy internals, evidence, or another
// person's state. SILENCE IS NOT SAFETY: every entry answers both questions.
const CLASSIFY = {
  // --- ordinary play. No safety outcome: these are just the world's shape. ---
  TOO_FAR_AWAY:            { kind:'GAMEPLAY_REFUSAL', outcome:null, why:'Your lion is standing too far away.', instead:'Pad over to it and try again!' },
  UNKNOWN_SPOT_IN_ZONE:    { kind:'GAMEPLAY_REFUSAL', outcome:null, why:'There is no path to that spot from here.', instead:'Look for the glowing paw-prints \u2014 those are places you can go.' },
  OBJECT_NOT_IN_THIS_ZONE: { kind:'GAMEPLAY_REFUSAL', outcome:null, why:'That thing is somewhere else in Lion Land.', instead:'Check the map to see where it lives.' },
  VERB_NOT_SUPPORTED:      { kind:'GAMEPLAY_REFUSAL', outcome:null, why:'That does not work on this.', instead:'Try looking at it first \u2014 looking always works.' },
  UNKNOWN_VERB:            { kind:'GAMEPLAY_REFUSAL', outcome:null, why:'Lions cannot do that here.', instead:'Walk, look, touch, or call Captain over.' },
  ACCESS_REQUIREMENT_NOT_MET:{ kind:'GAMEPLAY_REFUSAL', outcome:null, why:'That place is not open to you yet.', instead:'Adventures open new doors \u2014 ask Captain what is next.' },
  EXPEDITION_NOT_ELIGIBLE: { kind:'GAMEPLAY_REFUSAL', outcome:null, why:'The ship only sails for explorers who have been exploring.', instead:'Visit the great globe and learn about a country first.' },
  // --- a grown-up decided. Named as a decision, never as the child's fault. ---
  PLAY_NOT_PERMITTED:      { kind:'POLICY_RESTRICTION', outcome:'RESTRICTED', why:'Lion Land is having quiet time right now. A grown-up chose that.', instead:'Come back when your grown-up opens it again \u2014 everything you made is safe.' },
  SOCIAL_OFF:              { kind:'POLICY_RESTRICTION', outcome:'RESTRICTED', why:'Playing with other lions is turned off right now.', instead:'You can still explore, garden, build and adventure.' },
  TIER_EMOTES_ONLY:        { kind:'POLICY_RESTRICTION', outcome:'RESTRICTED', why:'Right now you can wave and cheer, but not send phrases.', instead:'Try an emote \u2014 lions understand a good cheer!' },
  SESSION_NOT_ACTIVE:      { kind:'POLICY_RESTRICTION', outcome:'RESTRICTED', why:'This adventure has finished.', instead:'Ask a grown-up to start Lion Land again.' },
  // --- a person was blocked. The child's own choice is honoured, quietly. ---
  RELATIONSHIP_BLOCKED:    { kind:'SAFETY_BLOCK', outcome:'BLOCKED', why:'You blocked that lion, so messages do not go through.', instead:'You can unblock later if you change your mind. Nobody is told you blocked them.' },
  // --- shapes that cannot carry meaning. Not the child's fault either. ---
  UNKNOWN_EMOTE:           { kind:'GAMEPLAY_REFUSAL', outcome:null, why:'That is not one of the lion signals.', instead:'Pick a signal from the wheel \u2014 wave, cheer, laugh, dance.' },
  UNKNOWN_PRESET:          { kind:'GAMEPLAY_REFUSAL', outcome:null, why:'That is not one of the phrases lions can say.', instead:'Open the phrase book and choose one.' },
  UNKNOWN_MESSAGE_KIND:    { kind:'TECHNICAL_FAILURE', outcome:'UNKNOWN', why:'Something went wrong sending that.', instead:'Try again \u2014 and tell a grown-up if it keeps happening.' }
};

// DOUBT WITHHOLDS at the machine boundary: an unrecognised reason code is
// UNKNOWN, never ALLOWED. But at the child boundary it must still SPEAK.
function classify(reason_code){
  const hit = CLASSIFY[reason_code];
  if (hit) return { reason_code, ...hit };
  return { reason_code, kind:'UNCERTAINTY', outcome:'UNKNOWN',
    why:'Something stopped that, and Lion Land is not sure why.',
    instead:'Try something else \u2014 and you can always tap Help.' };
}
function isSafetyRelevant(reason_code){ return classify(reason_code).outcome !== null; }

// Child help surfaces -------------------------------------------------------
function whyCantI(reason_code){
  const c = classify(reason_code);
  return { why:c.why, instead:c.instead, kind:c.kind, outcome:c.outcome };
}
const HELP_TOPICS = [
  { topic_id:'hlp_block',  title:'A lion is bothering me', body:'You can block any lion. They will not be told. You can unblock whenever you like.', action:'BLOCK' },
  { topic_id:'hlp_report', title:'Something felt wrong',   body:'You can tell us about it. A grown-up you trust is always the best first person to tell, too.', action:'REPORT' },
  { topic_id:'hlp_stuck',  title:'I am stuck',             body:'Captain will walk you to the next thing. Nothing in Lion Land can be broken by trying.', action:'ASK_CAPTAIN' },
  { topic_id:'hlp_quiet',  title:'I want it quieter',      body:'You can turn off other lions and just explore. Ask your grown-up to change it.', action:'PARENT' }
];
function help(){ return { topics: HELP_TOPICS,
  note:'Lion Land never tells another lion that you asked for help.' }; }

const REPORT_CATEGORIES = ['MEAN_MESSAGE','SCARY','SOMEONE_ASKED_PERSONAL_THINGS','SOMETHING_BROKEN','SOMETHING_ELSE'];
// An honest report: recorded locally, acknowledged truthfully. There is no
// external human review service wired to this build, so we say exactly that
// and never imply police, parents or moderators have been notified.
function report(store, session_id, { category, about_participant = null }){
  const ses = assertPlayable(store, session_id);
  if (!REPORT_CATEGORIES.includes(category)) throw new Error('UNKNOWN_REPORT_CATEGORY');
  const report_id = `rep_${ses.player_id}_${Object.keys(store.state.safetyReports||{}).length+1}`;
  store.emit('SAFETY_REPORT', report_id, ses.player_id, { report_id, player_id:ses.player_id,
    category, about_participant, outcome:'REVIEW_REQUIRED',
    external_handoff:'BLOCKED_EXTERNAL', delivered_externally:false });
  return { report_id, outcome:'REVIEW_REQUIRED',
    external_handoff:'BLOCKED_EXTERNAL', delivered_externally:false,
    child_message:'Thank you for telling us. Lion Land wrote it down. Please tell a grown-up you trust as well \u2014 they can help in ways Lion Land cannot.',
    truth_note:'No external moderation service exists in this build; nothing was sent anywhere.' };
}
function myReports(store, player_id){
  return Object.values(store.state.safetyReports ?? {}).filter(r=>r.player_id===player_id);
}
module.exports = { OUTCOMES, KINDS, CLASSIFY, classify, UNMAPPED_PROBE:'__unmapped_probe__', isSafetyRelevant, whyCantI, help, HELP_TOPICS, report, myReports, REPORT_CATEGORIES };
