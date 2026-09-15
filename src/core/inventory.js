// WAVE 5 — INVENTORY & POSSESSIONS. Separates OWNERSHIP (durable) from EQUIP
// (durable, one per slot) from HELD (session-transient). Items enter ONLY
// through canonical grants — there is no mint API a client could reach.
// No randomized acquisition, no real money: commerce seam documented, inert.
'use strict';
const { assertPlayable } = require('./session');
const ITEMS = {
  itm_shell_of_one_note:{ item_id:'itm_shell_of_one_note', name:'Shell of One Note', kind:'KEEPSAKE', from_badge:'shell_of_one_note', holdable:true,  line:'It sings one soft sea-note when you hold it.' },
  itm_garden_basket:    { item_id:'itm_garden_basket',     name:'Garden Basket',     kind:'TOOL',     from_badge:'garden_grower',      holdable:true,  line:'A woven basket that smells faintly of sunfruit.' },
  itm_band_ribbon:      { item_id:'itm_band_ribbon',       name:'Band Ribbon',       kind:'KEEPSAKE', from_badge:'made_music_together',holdable:false, line:'A ribbon from the day the caf\u00e9 made a song.' }
};
const COMMERCE = { status:'OFF', note:'Future commerce seam documented only: no store, no currency, no randomized acquisition, no real money. REAL_MONEY=OFF.' };
// Ownership DERIVES from canonical badges: nothing to forge, nothing to duplicate.
function owned(store, player_id){
  const badges = store.state.progress?.[player_id]?.badges ?? [];
  return Object.values(ITEMS).filter(i => badges.includes(i.from_badge));
}
function ownsItem(store, player_id, item_id){ return owned(store, player_id).some(i=>i.item_id===item_id); }
function hold(store, session_id, item_id){
  const ses = assertPlayable(store, session_id);
  const it = ITEMS[item_id]; if (!it) throw new Error('UNKNOWN_ITEM');
  if (!ownsItem(store, ses.player_id, item_id)) throw new Error('ITEM_NOT_OWNED'); // cross-child reach fails here
  if (!it.holdable) throw new Error('ITEM_NOT_HOLDABLE');
  store.emit('HELD_EVENT', item_id, session_id, { session_id, item_id });
  return { holding:item_id, line:it.line };
}
function drop(store, session_id){
  assertPlayable(store, session_id);
  store.emit('HELD_EVENT', 'none', session_id, { session_id, item_id:null });
  return { holding:null };
}
function held(store, session_id){ return store.state.held?.[session_id] ?? null; }
module.exports = { ITEMS, COMMERCE, owned, ownsItem, hold, drop, held };
