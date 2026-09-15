// LL-F-002G §6/§7 — EXPEDITION ENGINE above travel. "The Island of Whispers"
// (name: CREATIVE_PROPOSAL). Expedition facts persist; transit does not.
'use strict';
const { assertPlayable } = require('./session');
const collection = require('./collection');
const travel = require('./travel');
const { position } = require('./movement');

const EXPEDITIONS = {
  exp_isle_whispers: {
    expedition_id:'exp_isle_whispers', title:'The Island of Whispers', title_status:'FOUNDER_APPROVED_CANON',
    route_id:'rt_isle_whispers', vehicle_id:'veh_wavesong',
    eligibility: (store, ses) => collection.discovered(store, ses.player_id, 'col_coral'),
    brief:'Coral keeps looking east and singing the same three notes. The sailors say there is an island out there where the rocks whisper. Shall we find it?',
    objective:'Listen to the whisper stones',
    // fictional Lion Land symbol — labeled fiction, never fact (§17)
    stones_riddle: { YOUNG:'The stones whisper: "We face where the sun wakes up." Which way is that?',
                     OLDER:'The stones whisper: "We face where the sun climbs out of the sea each morning." Which way do they face?' },
    answer:'EAST', wrong:'The stones hum softly and wait. Watch the morning sun over the water...',
    fiction_label:'LION_LAND_FICTION: whisper stones and their markings are invented for this world',
    optional:{ id:'opt_tidepool_shell', at:'spot_tidepool',
      line:'In the tide pool you find a spiral shell that fits your paw perfectly. Coral taps it \u2014 it sings one soft sea-note! Yours to keep.' }
  }
};
function key(p){ return `${p}:exp_isle_whispers`; }
function state(store, session_id){
  const ses = assertPlayable(store, session_id);
  const rec = store.state.expeditions[key(ses.player_id)];
  const x = EXPEDITIONS.exp_isle_whispers;
  if (rec) return { ...rec, expedition_id:x.expedition_id, title:x.title, title_status:x.title_status };
  return { status: x.eligibility(store, ses) ? 'AVAILABLE' : 'INELIGIBLE', expedition_id:x.expedition_id, title:x.title, title_status:x.title_status };
}
function emitS(store, ses, status, extra={}){
  store.emit('EXPEDITION_EVENT', 'exp_isle_whispers', ses.player_id, { key:key(ses.player_id), status, ...extra });
}
function prepare(store, session_id){
  const ses = assertPlayable(store, session_id);
  const st = state(store, session_id);
  if (st.status === 'INELIGIBLE') throw new Error('EXPEDITION_NOT_ELIGIBLE');
  if (!['AVAILABLE'].includes(st.status)) return { already:true, status:st.status };
  emitS(store, ses, 'PREPARING');
  return { status:'PREPARING', brief: EXPEDITIONS.exp_isle_whispers.brief };
}
function boardShip(store, session_id){
  const ses = assertPlayable(store, session_id);
  const st = state(store, session_id);
  const eligible = ['PREPARING','OBJECTIVE_DISCOVERED'].includes(st.status); // outbound or return leg
  const x = EXPEDITIONS.exp_isle_whispers;
  if (st.status === 'PREPARING'){
    const b = travel.board(store, session_id, x.vehicle_id, x.route_id, eligible);
    emitS(store, ses, 'TRAVELLING');
    return b;
  }
  throw new Error('EXPEDITION_NOT_PREPARED');
}
function arriveIsland(store, session_id){
  const ses = assertPlayable(store, session_id);
  const a = travel.arrive(store, session_id);
  emitS(store, ses, 'EXPLORING');
  return a;
}
function listenToStones(store, session_id, direction){
  const ses = assertPlayable(store, session_id);
  const st = state(store, session_id);
  if (st.status !== 'EXPLORING') throw new Error('NOT_EXPLORING');
  if (ses.zone_id !== 'zon_isle_whispers') throw new Error('WRONG_ZONE');
  if (position(store, session_id) !== 'spot_stones') throw new Error('TOO_FAR_AWAY: walk to the stones');
  const x = EXPEDITIONS.exp_isle_whispers;
  if (direction !== x.answer) return { correct:false, feedback:x.wrong }; // safe, no change
  emitS(store, ses, 'OBJECTIVE_DISCOVERED');
  return { correct:true,
    whisper:'The stones sigh together: "...the starlight sleeps beyond the northern mist..." and fall silent.',
    coral_reaction:'Coral goes very still, listening \u2014 then splashes twice, solemnly. It heard something it knows.',
    fiction: x.fiction_label };
}
function findOptional(store, session_id){
  const ses = assertPlayable(store, session_id);
  const st = state(store, session_id);
  if (!['EXPLORING','OBJECTIVE_DISCOVERED'].includes(st.status)) throw new Error('NOT_ON_ISLAND');
  if (ses.zone_id !== 'zon_isle_whispers' || position(store, session_id) !== 'spot_tidepool') throw new Error('TOO_FAR_AWAY: walk to the tide pool');
  const x = EXPEDITIONS.exp_isle_whispers;
  const gid = `grant_${ses.player_id}_shell_of_one_note`;
  store.emit('PROGRESS_GRANTED', ses.player_id, 'system', { player_id:ses.player_id, grant_id:gid, stars:0, badge:'shell_of_one_note' });
  return { found:true, line:x.optional.line }; // idempotent by grant key; finding twice is just as nice
}
function returnHome(store, session_id){
  const ses = assertPlayable(store, session_id);
  const st = state(store, session_id);
  if (st.status !== 'OBJECTIVE_DISCOVERED') throw new Error('OBJECTIVE_NOT_DONE');
  const r = travel.returnVoyage(store, session_id);
  emitS(store, ses, 'COMPLETED');
  store.emit('PROGRESS_GRANTED', ses.player_id, 'system', { player_id:ses.player_id,
    grant_id:`grant_${ses.player_id}_exp_isle_whispers`, stars:2, badge:'island_listener' });
  return { ...r, completed:true,
    captain:'Back safe, with a secret in our pockets! "Beyond the northern mist..." \u2014 one day, little lion. One day.' };
}
module.exports = { EXPEDITIONS, state, prepare, boardShip, arriveIsland, listenToStones, findOptional, returnHome };
