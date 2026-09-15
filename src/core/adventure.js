// LL-F-002E §3/§4 — ADVENTURE ENGINE + "The Secret of the Starlight"
// (title: CREATIVE PROPOSAL). Reusable stage machine above missions; every
// consequence is canonical; presentation derives from state; Lumen and
// Captain participate but NEVER grant progression.
'use strict';
const collection = require('./collection');
const { position } = require('./movement');
const { assertPlayable } = require('./session');

const ADVENTURES = {
  adv_starlight: {
    adventure_id:'adv_starlight',
    title:'The Secret of the Starlight', title_status:'CREATIVE_PROPOSAL',
    eligibility: (store, ses) => collection.discovered(store, ses.player_id, 'col_lumen'),
    stages: [
      { stage_id:'stg_flicker', zone:'zon_captain_square', spot:'spot_fountain',
        name:'The Flicker',
        lumen_at:'spot_fountain',
        clue:'Lumen circles the fountain, flickering like a worried candle. Its hum has gone wobbly.',
        action:'COMFORT_LUMEN' },
      { stage_id:'stg_bridge', zone:'zon_math_mountain', spot:'spot_bridge',
        name:'The Bridge Listens',
        lumen_at:'spot_bridge',
        clue:'At the Star Bridge, Lumen hums three notes at the stars \u2014 and three colors answer: a pattern!',
        action:'HEAR_PATTERN' },
      { stage_id:'stg_wonderlab', zone:'zon_science_lab', spot:'spot_machine',
        name:'The Wonder Machine',
        lumen_at:'spot_machine',
        clue:'Inside The Wonder Lab, an old starlight machine wakes when Lumen comes near. It wants the pattern.',
        action:'SOLVE_EXPERIMENT' }
    ],
    completion_badge:'starlight_keeper'
  }
};
// engine-side experiment truth: the pattern NEVER travels to the client (§30)
const PATTERNS = { YOUNG:['GOLD','BLUE','GOLD'], OLDER:['BLUE','GOLD','RED','BLUE'] };
const COLORS = ['GOLD','BLUE','RED'];

function key(ses){ return `${ses.player_id}:adv_starlight`; }
function state(store, session_id){
  const ses = assertPlayable(store, session_id); // §23 parent authority bites everywhere
  const a = ADVENTURES.adv_starlight;
  const rec = store.state.adventures[key(ses)];
  if (rec) return { ...rec, adventure_id:a.adventure_id, title:a.title, title_status:a.title_status };
  return { status: a.eligibility(store, ses) ? 'AVAILABLE' : 'INELIGIBLE', stage: null,
           adventure_id:a.adventure_id, title:a.title, title_status:a.title_status };
}
function currentStage(store, session_id){
  const st = state(store, session_id);
  if (st.status !== 'STARTED') return null;
  return ADVENTURES.adv_starlight.stages.find(s => s.stage_id === st.stage) ?? null;
}
function lumenPresence(store, session_id){ // §10 presentation state derives from canon
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state !== 'ACTIVE') return null;
  if (!collection.discovered(store, ses.player_id, 'col_lumen')) return null;
  const st = state(store, session_id);
  if (st.status === 'STARTED'){
    const stg = currentStage(store, session_id);
    if (stg && ses.zone_id === stg.zone) return { at: stg.lumen_at, mood:'URGENT', stage: stg.stage_id };
  }
  if (st.status === 'COMPLETED' && ses.zone_id === 'zon_science_lab') return { at:'spot_machine', mood:'JOYFUL', stage:null };
  if (ses.zone_id === 'zon_captain_square') return { at:'spot_fountain', mood:'CALM', stage:null };
  return null;
}
function discover(store, session_id){ // Captain notices; the child learns an adventure exists
  const ses = assertPlayable(store, session_id);
  const st = state(store, session_id);
  if (st.status === 'INELIGIBLE') throw new Error('ADVENTURE_NOT_ELIGIBLE');
  if (st.status !== 'AVAILABLE') return { already:true, status: st.status };
  store.emit('ADVENTURE_EVENT', 'adv_starlight', ses.player_id, { key:key(ses), status:'DISCOVERED', stage:null });
  return { status:'DISCOVERED',
    captain:'Something is wrong with the starlight, little lion. Lumen has been flickering all morning. Will you help us?' };
}
function start(store, session_id){
  const ses = assertPlayable(store, session_id);
  const st = state(store, session_id);
  if (st.status === 'STARTED') return { already:true, stage: st.stage };
  if (st.status !== 'DISCOVERED') throw new Error('ADVENTURE_NOT_DISCOVERED');
  store.emit('ADVENTURE_EVENT', 'adv_starlight', ses.player_id, { key:key(ses), status:'STARTED', stage:'stg_flicker' });
  return { status:'STARTED', stage:'stg_flicker' };
}
function stageAction(store, session_id, action, args = {}){
  const ses = assertPlayable(store, session_id);
  const stg = currentStage(store, session_id);
  if (!stg) throw new Error('NO_ACTIVE_STAGE');
  if (ses.zone_id !== stg.zone) throw new Error('WRONG_ZONE_FOR_STAGE');
  if (position(store, session_id) !== stg.spot) throw new Error('TOO_FAR_AWAY: walk closer first');
  if (action !== stg.action) throw new Error('WRONG_STAGE_ACTION');
  if (action === 'COMFORT_LUMEN'){
    return completeStage(store, ses, stg, {
      lumen:'Lumen presses its warm head against your paw. The flicker steadies... a little. It looks toward the mountains.',
      captain:'It wants to show us something at the Star Bridge. Lead on, brave lion!' });
  }
  if (action === 'HEAR_PATTERN'){
    const band = store.state.subjects[ses.subject_id].band;
    const pat = PATTERNS[band === 'OLDER' ? 'OLDER' : 'YOUNG'];
    const r = completeStage(store, ses, stg, {
      lumen:'Lumen hums, and the stars answer in colors!',
      captain:'A color pattern! The old Wonder Lab has a machine that speaks starlight. It has been asleep for years \u2014 let us wake it!' });
    return { ...r, pattern_shown: pat }; // shown ONCE here as world behavior; the machine itself never echoes it
  }
  if (action === 'SOLVE_EXPERIMENT'){
    const band = store.state.subjects[ses.subject_id].band;
    const pat = PATTERNS[band === 'OLDER' ? 'OLDER' : 'YOUNG'];
    const guess = args.sequence ?? [];
    if (guess.length !== pat.length || !guess.every(c => COLORS.includes(c))) {
      return { correct:false, safe_response:'The machine burps a friendly cloud of sparkles and resets. Try a full pattern!' }; // §21 failure is play
    }
    if (!guess.every((c,i) => c === pat[i])) {
      return { correct:false, safe_response:'Colors swirl, mix into a silly rainbow puddle of light, and drain away. Lumen giggles. Try again!' };
    }
    const r = completeStage(store, ses, stg, {
      lumen:'Lumen spins through the beam, blazing like a tiny sun!',
      captain:'You woke the starlight machine! Look \u2014 it is pointing at something... a door made of starlight, past the mist!' });
    return { correct:true, ...r };
  }
  throw new Error('UNKNOWN_STAGE_ACTION');
}
function completeStage(store, ses, stg, reactions){
  const a = ADVENTURES.adv_starlight;
  const idx = a.stages.findIndex(s => s.stage_id === stg.stage_id);
  const next = a.stages[idx+1];
  if (next){
    store.emit('ADVENTURE_EVENT', 'adv_starlight', ses.player_id, { key:key(ses), status:'STARTED', stage:next.stage_id });
    // §13 world consequence: completing the bridge stage OPENS The Wonder Lab canonically
    if (stg.stage_id === 'stg_bridge' && !store.state.zoneOverrides['zon_science_lab']){
      store.emit('ZONE_OVERRIDE', 'zon_science_lab', ses.player_id, { zone_id:'zon_science_lab', state:'OPEN', provenance:'ADVENTURE_UNLOCK:adv_starlight' });
    }
    return { stage_completed: stg.stage_id, next_stage: next.stage_id, reactions };
  }
  store.emit('ADVENTURE_EVENT', 'adv_starlight', ses.player_id, { key:key(ses), status:'COMPLETED', stage:null });
  // machine stays awake forever (object consequence) + reward via the CANONICAL
  // idempotent grant path (§057 grants map — duplicate grant impossible)
  store.emit('OBJECT_EVENT', 'obj_wonder_machine', ses.player_id, { key:`${ses.player_id}:obj_wonder_machine`, state:'AWAKE' });
  store.emit('PROGRESS_GRANTED', ses.player_id, 'system', { player_id:ses.player_id,
    grant_id:`grant_${ses.player_id}_adv_starlight`, stars:2, badge:a.completion_badge });
  return { stage_completed: stg.stage_id, adventure_completed:true, reactions };
}
// §22 accessibility: memory must not gate the adventure — Lumen re-hums the
// pattern, but ONLY while the lab stage is active (earned, governed re-show).
function hummedPattern(store, session_id){
  const ses = assertPlayable(store, session_id);
  const stg = currentStage(store, session_id);
  if (!stg || stg.stage_id !== 'stg_wonderlab') throw new Error('LUMEN_HAS_NOTHING_TO_HUM');
  const band = store.state.subjects[ses.subject_id].band;
  return { pattern: PATTERNS[band === 'OLDER' ? 'OLDER' : 'YOUNG'] };
}
module.exports = { ADVENTURES, state, currentStage, lumenPresence, discover, start, stageAction, hummedPattern, COLORS };
