// F-016 — THE CAPTAIN STAGE. A small theatre where Captain hosts and a child may
// step up.
//
// THE BINDING LAW: PERFORMING IS NEVER EVALUATED. There is no score, no rating,
// no rank, no applause meter and no best performer. The audience reacts as a
// described FEELING — never as a number a child could chase or lose.
// NO FOMO: every show is always available and repeatable. Missing one costs
// nothing, because nothing here is ever "on" only once.
// THE AUDIENCE IS PRETEND, and the engine cannot represent it otherwise.
'use strict';
const { assertPlayable } = require('./session');
const { position } = require('./movement');
const presence = require('./presence');

// Parts a child can take. A closed enum: no free text ever reaches a stage.
const PARTS = ['HOLD_THE_LIGHT','SOUND_THE_CUE','JOIN_THE_CHORUS','WORK_THE_CURTAIN','TAKE_A_BOW'];
const PART_WORDS = {
  HOLD_THE_LIGHT:'hold the lantern steady', SOUND_THE_CUE:'sound the cue',
  JOIN_THE_CHORUS:'join the chorus', WORK_THE_CURTAIN:'work the curtain', TAKE_A_BOW:'take a bow'
};
const SHOWS = {
  shw_shadow_tale: { show_id:'shw_shadow_tale', name:'The Shadow Tale', always_available:true, repeatable:true,
    about:'Captain tells a story with his paws and a lantern, and the wall does the rest.',
    parts:['HOLD_THE_LIGHT','SOUND_THE_CUE','TAKE_A_BOW'],
    captain:'Come up here. I need someone with steady paws and no fear of the dark.' },
  shw_lantern_song: { show_id:'shw_lantern_song', name:'The Lantern Song', always_available:true, repeatable:true,
    about:'An old tune everyone already knows, sung slightly wrong on purpose.',
    parts:['JOIN_THE_CHORUS','WORK_THE_CURTAIN','TAKE_A_BOW'],
    captain:'You do not have to be good at it. That is rather the point.' },
  shw_sound_guess: { show_id:'shw_sound_guess', name:'What Was That Noise?', always_available:true, repeatable:true,
    about:'Captain makes a sound behind the curtain and the whole room guesses, badly.',
    parts:['SOUND_THE_CUE','WORK_THE_CURTAIN','TAKE_A_BOW'],
    captain:'Nobody has ever guessed the third one. Nobody.' }
};
// How the pretend audience answers. Feelings, never numbers.
const AUDIENCE = [
  'The room goes warm and noisy all at once.',
  'Somebody at the back laughs so hard they have to be patted on the shoulder.',
  'A hush, then everyone breathes out together. That is the good kind of quiet.',
  'The pretend lions stamp their paws until the floorboards buzz.'
];
function key(p){ return `${p}:stage`; }
function state(store, session_id){
  const ses = assertPlayable(store, session_id);
  return store.state.stage?.[key(ses.player_id)] ?? { onstage:null, parts_taken:[], shows_seen:[] };
}
function emit(store, player_id, rec){ store.emit('STAGE_EVENT', 'stage', player_id, { key:key(player_id), rec }); }
function inTheatre(store, session_id){
  const ses = assertPlayable(store, session_id);
  if (ses.zone_id !== 'zon_captain_stage') throw new Error('WRONG_ZONE_FOR_STAGE');
  return ses;
}
// Watching needs only permission to play: it is an audience seat, not a social act.
function watch(store, session_id, show_id){
  const ses = inTheatre(store, session_id);
  const show = SHOWS[show_id]; if (!show) throw new Error('UNKNOWN_SHOW');
  if (position(store, session_id) !== 'spot_seats') throw new Error('TOO_FAR_AWAY: take a seat first');
  const st = state(store, session_id);
  emit(store, ses.player_id, { ...st, shows_seen:[...new Set([...st.shows_seen, show_id])] });
  return { watching:show.name, about:show.about, captain:show.captain,
    always_available:true, missable:false, starts_in:null, ends_in:null,
    audience:'pretend friends \u2014 not real children',
    note:'This show is always here. You can never miss it.' };
}
// Taking part happens alongside others, so it respects the guardian's social
// setting. Watching never does — nobody should be shut out of an audience.
function socialTier(store, subject_id){
  const pol = store.state.links[subject_id]?.policy;
  if (!pol || pol.social === false) return 'OFF';
  return 'ON';
}
function stepUp(store, session_id, show_id, part){
  const ses = inTheatre(store, session_id);
  const show = SHOWS[show_id]; if (!show) throw new Error('UNKNOWN_SHOW');
  if (position(store, session_id) !== 'spot_stage') throw new Error('TOO_FAR_AWAY: walk up onto the stage');
  if (socialTier(store, ses.subject_id) === 'OFF') throw new Error('SOCIAL_OFF');
  if (!PARTS.includes(part)) throw new Error('UNKNOWN_PART');
  if (!show.parts.includes(part)) throw new Error('PART_NOT_IN_THIS_SHOW');
  const st = state(store, session_id);
  if (st.onstage) throw new Error('ALREADY_ONSTAGE');
  emit(store, ses.player_id, { ...st, onstage:{ show_id, part } });
  return { onstage:show.name, part, doing:PART_WORDS[part],
    captain:show.captain, score:null, rating:null, rank:null,
    note:'Nobody is marking this. Do it however you like.' };
}
// The audience answers with a feeling. Deterministic so it is never a slot
// machine, and carrying explicit nulls where a metric would live.
function perform(store, session_id){
  const ses = inTheatre(store, session_id);
  const st = state(store, session_id);
  if (!st.onstage) throw new Error('NOT_ONSTAGE');
  const idx = (st.parts_taken.length + st.onstage.part.length) % AUDIENCE.length;
  const taken = [...new Set([...st.parts_taken, st.onstage.part])];
  emit(store, ses.player_id, { ...st, parts_taken:taken });
  // one badge, ever, for having joined in at all. Zero stars.
  store.emit('PROGRESS_GRANTED', ses.player_id, 'system', { player_id:ses.player_id,
    grant_id:`grant_${ses.player_id}_stage_joined_in`, stars:0, badge:'joined_the_show' });
  return { audience:AUDIENCE[idx], applause_count:null, score:null, rating:null, rank:null, best:null,
    captain:'That is how it is done. Exactly like that.',
    note:'The lions out there are pretend, and nobody counted anything.' };
}
// Stepping down is always allowed and always well received.
function stepDown(store, session_id){
  const ses = inTheatre(store, session_id);
  const st = state(store, session_id);
  if (!st.onstage) return { offstage:true, already:true };
  emit(store, ses.player_id, { ...st, onstage:null });
  return { offstage:true, penalty:null,
    captain:'Down you come. Watching is a proper job too \u2014 somebody has to laugh in the right places.' };
}
// The house itself: free play in the wings and the lightbox, paying nothing.
const HOUSE = {
  spot_wings:   { action:'PULL_THE_ROPE', line:'The curtain sweeps open on an empty stage. Somewhere, dust applauds.' },
  spot_lightbox:{ action:'CHANGE_THE_GEL', line:'You slide a coloured gel across. The whole theatre turns sunset.' }
};
function houseAction(store, session_id, action){
  const ses = inTheatre(store, session_id);
  const here = HOUSE[position(store, session_id)];
  if (!here || here.action !== action) throw new Error('NOT_HERE');
  return { line:here.line, reward:null };
}
function showbill(store, session_id){
  assertPlayable(store, session_id);
  return Object.values(SHOWS).map(s=>({ show_id:s.show_id, name:s.name, about:s.about,
    always_available:s.always_available, repeatable:s.repeatable, starts_in:null, missable:false }));
}
module.exports = { PARTS, PART_WORDS, SHOWS, AUDIENCE, HOUSE, state, showbill, watch, stepUp, perform, stepDown, houseAction, socialTier };
