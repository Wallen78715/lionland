// LL-F-002D §1-§9 — CAPTAIN PRESENCE ENGINE. Captain occupies a governed
// location; proximity gates interaction; knowledge is derived from canonical
// state (dialogue follows state, never manufactures it); journeys are
// session-transient by design. Rendering state is never authoritative.
'use strict';
const { position, walkTo, route } = require('./movement');
const worldtime = require('./worldtime');
const collection = require('./collection');

const HOME = { zone_id:'zon_captain_square', spot:'spot_captain' };
// §6 daily rhythm: where Captain is and what he is doing, by world phase.
const RHYTHM = {
  MORNING: { spot:'spot_fountain',    activity:'WATCHING_SUNRISE', line:'Morning light on the fountain — my favorite hour.' },
  DAY:     { spot:'spot_captain',     activity:'GREETING',         line:'A fine bright day for adventures!' },
  EVENING: { spot:'spot_stage_steps', activity:'HUMMING_A_TUNE',   line:'Evenings are for old songs. Hmm-hm-hmm...' },
  NIGHT:   { spot:'spot_telescope',   activity:'STARGAZING',       line:'Shh — the stars are out. Come look with me.' }
};
function rhythmFor(now){ return { ...RHYTHM[worldtime.phase(now)], phase: worldtime.phase(now) }; }
// canonical rhythm application: called at square entry; never disturbs journeys.
function applyRhythm(store, session_id, now = Date.now()){
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state !== 'ACTIVE') return;
  const cur = store.state.captain[session_id];
  if (cur && cur.journey) return; // a walk together outranks the routine
  const r = rhythmFor(now);
  emit(store, session_id, { zone_id:'zon_captain_square', spot:r.spot, activity:r.activity, attention:null, journey:null });
}
const JOURNEYS = {
  jn_mountain_path: {
    journey_id:'jn_mountain_path', zone_id:'zon_captain_square',
    destination:'spot_mountain_path', resolve:'ARRIVAL',
    invite_known_lumen: 'Lumen is pulling toward the mountains — come, I will walk you to the path!',
    invite_known_bridge: 'To the Star Bridge, then! Follow me to the mountain path.',
    invite_default: 'This way, little lion — follow me!',
    arrive: 'Here — the path climbs to the Star Bridge. Lumen and I are right behind you!'
  },
  jn_telescope: {
    journey_id:'jn_telescope', zone_id:'zon_captain_square', resolve:'TELESCOPE_LOOKED',
    destination:'spot_telescope',
    invite_known_lumen: 'Lumen told me the sky has been extra twinkly. Come — I want to show you something!',
    invite_known_bridge: 'Ever since you repaired the Star Bridge, the sky has changed. Come — I want to show you something!',
    invite_default: 'I want to show you something wonderful. Will you walk with me?',
    ask: 'Here we are! Look through the telescope and tell me what you see.',
    react_known_lumen: 'That twinkle... I think it is where Lumen\u2019s family sings! One day we will visit. \u2728',
    react_default: 'A twinkle past the tower! The world is bigger than any map, little lion.'
  }
};
function defaultState(){ return { ...HOME, activity:'IDLE', attention:null, journey:null }; }
function captainState(store, session_id){
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state !== 'ACTIVE') throw new Error('SESSION_NOT_ACTIVE'); // §14 absolute
  return store.state.captain[session_id] ?? defaultState();
}
function emit(store, session_id, next){
  store.emit('CAPTAIN_EVENT', 'captain', session_id, { session_id, state: next });
}
// §2/§3 — proximity + derived awareness. UI cannot spoof this: it reads
// canonical player position and canonical Captain position only.
function near(store, session_id){
  const c = captainState(store, session_id);
  const ses = store.state.sessions[session_id];
  return ses.zone_id === c.zone_id && position(store, session_id) === c.spot;
}
function awareness(store, session_id){
  const c = captainState(store, session_id);
  const ses = store.state.sessions[session_id];
  if (ses.zone_id !== c.zone_id) return { sees_player:false, presentation:'ABOUT_HIS_DAY' };
  if (near(store, session_id)) return { sees_player:true, presentation:'FACING_PLAYER' };
  return { sees_player:true, presentation:'TURNS_TOWARD_PLAYER' }; // governed cue, not sentience
}
// §8 — CHARACTER KNOWLEDGE: derived exclusively from canonical state.
function captainKnowledge(store, session_id){
  const ses = store.state.sessions[session_id];
  const m = store.state.missions[`${ses.player_id}:msn_first_adventure`];
  return {
    lion_name: store.state.players[ses.player_id]?.displayName ?? null,
    knows_bridge_repaired: m?.status === 'COMPLETED',
    knows_lumen: collection.discovered(store, ses.player_id, 'col_lumen'),
    zones_seen_together: [...new Set(ses.zone_history||[])]
  };
}
// §9 — interaction wheel: only possible actions appear; the wheel is not authority.
function pickJourney(store, session_id){ // context decides where Captain leads
  try{
    const adv = require('./adventure');
    const stg = adv.currentStage(store, session_id);
    if (stg && stg.stage_id === 'stg_bridge') return 'jn_mountain_path';
  }catch(e){}
  return 'jn_telescope';
}
function interactionWheel(store, session_id){
  const c = captainState(store, session_id);
  if (!near(store, session_id)) return { available:false, reason:'TOO_FAR_AWAY', actions:[] };
  const acts = ['TALK','HELP'];
  if (c.journey === null && c.zone_id === 'zon_captain_square') acts.push('SHOW_ME');
  if (c.journey && c.journey.stage === 'INVITED') acts.push('FOLLOW');
  acts.push('GOODBYE');
  return { available:true, actions:acts };
}
// governed output: every channel consumes THIS. §11 expressions are
// presentation intents; §12 no channel gets independent authority.
function output(text, expression, animation){
  return { text, expression, animation_intent: animation ?? null,
    channels:['TEXT_PRESENTATION'], // VOICE_PRESENTATION / ANIMATION_PRESENTATION consume the same object when they exist
    authority:'GOVERNED_CAPTAIN_CONTRACT' };
}
function talk(store, session_id, now = Date.now()){
  if (!near(store, session_id)) throw new Error('TOO_FAR_AWAY: walk to Captain first');
  const k = captainKnowledge(store, session_id);
  const flavor = ' ' + rhythmFor(now).line;
  if (k.knows_lumen) return output(`${k.lion_name}! Lumen was just humming about you!` + flavor, 'HAPPY', 'warm_nod');
  if (k.knows_bridge_repaired) return output(`${k.lion_name}, the Star Bridge still shines because of you!` + flavor, 'ENCOURAGING', 'warm_nod');
  return output(`Welcome, ${k.lion_name}! Lion Land is yours to explore.` + flavor, 'CURIOUS', 'warm_nod');
}
// §4/§6 — WALK WITH CAPTAIN. Journey is a canonical state machine; Captain
// traverses valid spots only; transient by design (dies with the session).
function invite(store, session_id, journey_id){
  const c = captainState(store, session_id);
  if (!near(store, session_id)) throw new Error('TOO_FAR_AWAY: walk to Captain first');
  if (c.journey) throw new Error('JOURNEY_ALREADY_ACTIVE'); // §16 double-invite
  const j = JOURNEYS[journey_id ?? pickJourney(store, session_id)];
  if (c.zone_id !== j.zone_id) throw new Error('JOURNEY_NOT_AVAILABLE_HERE');
  const k = captainKnowledge(store, session_id);
  const line = k.knows_lumen ? j.invite_known_lumen : k.knows_bridge_repaired ? j.invite_known_bridge : j.invite_default;
  // §2 routing fix: CURRENT POSITION -> VALID ROUTE GRAPH -> DESTINATION
  const path = route(c.zone_id, c.spot, j.destination);
  if (!path) throw new Error('NO_VALID_ROUTE'); // length-1 = already there; follow simply arrives
  emit(store, session_id, { ...c, activity:'INVITING', journey:{ journey_id:j.journey_id, stage:'INVITED', step:0, path } });
  return output(line, 'CURIOUS', 'beckon');
}
function follow(store, session_id){
  const c = captainState(store, session_id);
  if (!c.journey || c.journey.stage !== 'INVITED') throw new Error('NO_INVITATION_PENDING'); // §16 follow-twice
  emit(store, session_id, { ...c, activity:'WALKING', journey:{ ...c.journey, stage:'WALKING' } });
  return { following:true };
}
function advance(store, session_id){ // one governed step along the ROUTED path
  const c = captainState(store, session_id);
  if (!c.journey || c.journey.stage !== 'WALKING') throw new Error('CAPTAIN_NOT_WALKING');
  const j = JOURNEYS[c.journey.journey_id];
  const nextStep = c.journey.step + 1;
  const spot = c.journey.path[nextStep];
  if (!spot) throw new Error('PATH_EXHAUSTED');
  const arrived = nextStep === c.journey.path.length - 1;
  if (arrived && j.resolve === 'ARRIVAL'){ // journeys that resolve by arriving
    emit(store, session_id, { ...defaultState(), spot, activity:'IDLE' });
    return { spot, arrived:true, resolved:true, ask: output(j.arrive, 'ENCOURAGING', 'point_ahead') };
  }
  emit(store, session_id, { ...c, spot,
    activity: arrived ? 'AWAITING_CHILD_ACTION' : 'WALKING',
    journey:{ ...c.journey, step: nextStep, stage: arrived ? 'ARRIVED' : 'WALKING' } });
  return { spot, arrived, ask: arrived ? output(j.ask, 'ENCOURAGING', 'point_at_telescope') : null };
}
function resolveJourney(store, session_id){ // call after the child performed the asked interaction
  const c = captainState(store, session_id);
  if (!c.journey || c.journey.stage !== 'ARRIVED') throw new Error('NOTHING_TO_RESOLVE');
  const looked = store.state.objects[`${store.state.sessions[session_id].player_id}:obj_square_telescope`]?.looked;
  if (!looked) throw new Error('CHILD_ACTION_NOT_DONE'); // dialogue cannot manufacture state (§8)
  const j = JOURNEYS[c.journey.journey_id];
  const k = captainKnowledge(store, session_id);
  emit(store, session_id, { ...defaultState(), spot:c.spot, activity:'IDLE' }); // journey resolved; Captain stays where he is
  return output(k.knows_lumen ? j.react_known_lumen : j.react_default, 'CELEBRATING', 'happy_bounce');
}
module.exports = { captainState, near, awareness, applyRhythm, rhythmFor, RHYTHM, captainKnowledge, interactionWheel, talk, invite, follow, advance, resolveJourney, JOURNEYS, defaultState };
