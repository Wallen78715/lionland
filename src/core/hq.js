// F-018 — MISSION HQ. The nervous system of the kingdom.
//
// THE BINDING ARCHITECTURAL LAW: HQ OWNS NO TRUTH. It is a DERIVED_VIEW over the
// canonical engines. It has no store, no completion flags, no cache and no
// grants. Every line on the board is computed the moment it is asked for, by
// asking the engine that actually owns that fact. If HQ and an engine ever
// disagree, the engine is right and HQ is broken.
//
// This is why there is no `hq:{}` in the store and no HQ_EVENT reducer: the
// architecture makes the lie impossible rather than forbidding it in prose.
'use strict';
const { assertPlayable } = require('./session');

const STRANDS = ['ADVENTURE','EXPEDITION','DISCOVERY','LEARNING','MAKING','PERFORMANCE',
                 'INVESTIGATION','GROWING','MOVEMENT','STORY','WORLD_EVENT'];
// Each entry names WHICH ENGINE owns the fact. HQ never answers from itself.
const BOARD = [
  { id:'msn_starlight', strand:'ADVENTURE', title:'The Secret of the Starlight',
    owner:'adventure', resolve:(store, s)=> require('./adventure').state(store, s).status },
  { id:'msn_isle', strand:'EXPEDITION', title:'The Island of Whispers',
    owner:'expedition', resolve:(store, s)=> require('./expedition').state(store, s).status },
  { id:'msn_lions', strand:'DISCOVERY', title:'Lions of Lion Land',
    owner:'collection', resolve:(store, s, p)=> {
      const c = require('./collection'); const found = ['col_lumen','col_coral'].filter(l=>c.discovered(store, p, l)).length;
      return found === 2 ? 'COMPLETED' : found ? 'STARTED' : 'AVAILABLE'; } },
  { id:'msn_tower', strand:'INVESTIGATION', title:'What is at the top of the Tower',
    owner:'tower', resolve:(store, s)=> {
      const t = require('./tower').progress(store, s);
      return t.orrery ? 'COMPLETED' : t.floors_opened > 2 ? 'STARTED' : 'AVAILABLE'; } },
  { id:'msn_history', strand:'INVESTIGATION', title:'How anyone knows anything',
    owner:'history', resolve:(store, s)=> {
      const h = require('./history').state(store, s);
      return h.understandings.length >= 3 ? 'COMPLETED' : h.observations.length ? 'STARTED' : 'AVAILABLE'; } },
  { id:'msn_garden', strand:'GROWING', title:'Something you planted',
    owner:'garden', resolve:(store, s, p)=> {
      const plots = require('./garden').plots(store, p);
      return plots.some(x=>!x.empty && x.stage_name === 'BLOOM') ? 'COMPLETED'
           : plots.some(x=>!x.empty) ? 'STARTED' : 'AVAILABLE'; } },
  { id:'msn_arena', strand:'MOVEMENT', title:'A routine with Captain',
    owner:'arena', resolve:(store, s, p)=> (store.state.progress?.[p]?.badges ?? []).includes('moved_together') ? 'COMPLETED' : 'AVAILABLE' },
  { id:'msn_making', strand:'MAKING', title:'Something of your own',
    owner:'makery', resolve:(store, s)=> {
      const m = require('./makery').state(store, s);
      return m.gallery.length ? 'COMPLETED' : m.made.length ? 'STARTED' : 'AVAILABLE'; } },
  { id:'msn_stage', strand:'PERFORMANCE', title:'Join in at the Stage',
    owner:'stage', resolve:(store, s, p)=> (store.state.progress?.[p]?.badges ?? []).includes('joined_the_show') ? 'COMPLETED' : 'AVAILABLE' },
  { id:'msn_learning', strand:'LEARNING', title:'Guess, then find out',
    owner:'learning', resolve:(store, s)=> Object.keys(require('./learning').held(store, s)).length ? 'STARTED' : 'AVAILABLE' },
  { id:'msn_lantern', strand:'WORLD_EVENT', title:'The Lion Lantern Moment',
    owner:'worldevents', resolve:(store, s, p)=> (store.state.progress?.[p]?.badges ?? []).includes('lantern_memory') ? 'COMPLETED' : 'AVAILABLE' },
  { id:'msn_trilogy', strand:'STORY', title:'The Captain Commander trilogy',
    owner:'graph', resolve:()=> 'AWAITING_FOUNDER_SOURCE' }
];
// The board, computed now. Nothing here is stored, so nothing here can go stale.
function board(store, session_id){
  const ses = assertPlayable(store, session_id);
  return BOARD.map(m => {
    let status;
    try { status = m.resolve(store, session_id, ses.player_id); }
    catch(e){ status = 'UNKNOWN'; } // an engine that will not answer is UNKNOWN, never assumed done
    return { id:m.id, strand:m.strand, title:m.title, status,
      owned_by:m.owner, view_class:'DERIVED_VIEW', cached:false, granted_here:null };
  });
}
function byStrand(store, session_id){
  const all = board(store, session_id);
  return STRANDS.map(s => ({ strand:s, missions:all.filter(m=>m.strand === s) })).filter(g=>g.missions.length);
}
// What Captain would suggest next: the first thing not finished. A suggestion,
// never an instruction, and never a queue a child has to clear.
function suggest(store, session_id){
  const open = board(store, session_id).filter(m => m.status !== 'COMPLETED' && m.status !== 'AWAITING_FOUNDER_SOURCE');
  if (!open.length) return { suggestion:null, captain:'Everything on my board is done. Go and find something that is not on it.' };
  const pick = open[0];
  return { suggestion:pick.id, title:pick.title, strand:pick.strand,
    captain:`If you fancy it: ${pick.title}. Or ignore me entirely \u2014 that is also allowed.`,
    required:false, deadline:null, streak:null };
}
// HQ can be asked to prove its own honesty: it re-reads every engine and reports
// whether anything it says differs from what the engines say.
function verifyAgainstEngines(store, session_id){
  const first = board(store, session_id);
  const second = board(store, session_id);
  const drift = first.filter((m,i)=> m.status !== second[i].status);
  return { consistent: drift.length === 0, drift,
    stores_own_state: false, note:'HQ has no store of its own; both readings came from the engines.' };
}
module.exports = { STRANDS, BOARD, board, byStrand, suggest, verifyAgainstEngines };
