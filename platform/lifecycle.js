// LL-CONSOLE-001 §8/§11 — GAME FLOW + SUSPEND/RESUME. A console can suspend or
// sign a user out at any instant. The rule: suspension freezes PRESENTATION and
// never advances or duplicates canonical state; sign-out ends the world session
// exactly like a parent ending it. Resume re-derives; it never resurrects.
'use strict';
const STATES = ['BOOT','TITLE','PROFILE_SELECT','LOADING','PLAYING','PAUSED','SUSPENDED','SIGNED_OUT','ERROR'];
const LEGAL = {
  BOOT:['TITLE','ERROR'], TITLE:['PROFILE_SELECT','ERROR','SIGNED_OUT'],
  PROFILE_SELECT:['LOADING','TITLE','SIGNED_OUT'], LOADING:['PLAYING','ERROR','SIGNED_OUT','TITLE'],
  PLAYING:['PAUSED','SUSPENDED','SIGNED_OUT','TITLE','ERROR'],
  PAUSED:['PLAYING','TITLE','SUSPENDED','SIGNED_OUT'],
  SUSPENDED:['PLAYING','PAUSED','SIGNED_OUT','TITLE'], // resume returns where you were
  SIGNED_OUT:['TITLE'], ERROR:['TITLE']
};
function create(){ return { state:'BOOT', suspended_from:null, sign_in:'UNKNOWN', world_session:null }; }
function transition(lc, to, ctx = {}){
  if (!STATES.includes(to)) throw new Error('UNKNOWN_LIFECYCLE_STATE');
  if (!LEGAL[lc.state].includes(to)) throw new Error(`ILLEGAL_TRANSITION: ${lc.state} -> ${to}`);
  if (to === 'SUSPENDED') return { ...lc, state:'SUSPENDED', suspended_from: lc.state };
  if (lc.state === 'SUSPENDED' && (to === 'PLAYING' || to === 'PAUSED'))
    return { ...lc, state: lc.suspended_from === 'PAUSED' ? 'PAUSED' : to, suspended_from:null };
  if (to === 'SIGNED_OUT') return { ...lc, state:'SIGNED_OUT', world_session:null, suspended_from:null };
  return { ...lc, state:to, ...(ctx.world_session !== undefined ? { world_session:ctx.world_session } : {}) };
}
// Anything that would change the world is refused while suspended or signed out.
function canAct(lc){ return lc.state === 'PLAYING'; }
function guard(lc){ if (!canAct(lc)) throw new Error(`NOT_PLAYING: ${lc.state}`); }
module.exports = { STATES, LEGAL, create, transition, canAct, guard };
