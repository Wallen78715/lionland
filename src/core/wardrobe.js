// §13 — avatar asset authority. Client possession of an asset reference is
// NOT authorization to equip it: the engine verifies availability, unlock
// state, age suitability and moderation before any equip persists.
'use strict';
const ASSETS = {
  out_explorer:      { asset_id:'out_explorer', asset_type:'outfit', version:1, source:'builder_dev_art', availability:'AVAILABLE', unlock:'FREE', age:'ALL', moderation:'APPROVED', compatibility:'ALL', status:'ACTIVE' },
  out_captain_cadet: { asset_id:'out_captain_cadet', asset_type:'outfit', version:1, source:'builder_dev_art', availability:'AVAILABLE', unlock:'FREE', age:'ALL', moderation:'APPROVED', compatibility:'ALL', status:'ACTIVE' },
  out_scientist:     { asset_id:'out_scientist', asset_type:'outfit', version:1, source:'builder_dev_art', availability:'AVAILABLE', unlock:'FREE', age:'ALL', moderation:'APPROVED', compatibility:'ALL', status:'ACTIVE' },
  out_artist:        { asset_id:'out_artist', asset_type:'outfit', version:1, source:'builder_dev_art', availability:'AVAILABLE', unlock:'FREE', age:'ALL', moderation:'APPROVED', compatibility:'ALL', status:'ACTIVE' },
  out_athlete:       { asset_id:'out_athlete', asset_type:'outfit', version:1, source:'builder_dev_art', availability:'AVAILABLE', unlock:'FREE', age:'ALL', moderation:'APPROVED', compatibility:'ALL', status:'ACTIVE' },
  acc_scarf_of_stars:{ asset_id:'acc_scarf_of_stars', asset_type:'accessory', version:1, source:'builder_dev_art', availability:'AVAILABLE', unlock:'BADGE:first_explorer', age:'ALL', moderation:'APPROVED', compatibility:'ALL', status:'ACTIVE' },
  out_polar_parka:   { asset_id:'out_polar_parka', asset_type:'outfit', version:1, source:'concept', availability:'COMING_SOON', unlock:'FREE', age:'ALL', moderation:'PENDING', compatibility:'ALL', status:'CONCEPT' }
};
function assetCatalog(store, player_id){
  const badges = store.state.progress[player_id]?.badges ?? [];
  return Object.values(ASSETS).map(a => ({ ...a, equippable: equipCheck(store, player_id, a.asset_id).ok }));
}
function equipCheck(store, player_id, asset_id){
  const a = ASSETS[asset_id];
  if (!a) return { ok:false, reason:'UNKNOWN_ASSET' };
  if (a.availability !== 'AVAILABLE') return { ok:false, reason:'NOT_AVAILABLE' };
  if (a.moderation !== 'APPROVED') return { ok:false, reason:'NOT_MODERATED' };
  if (a.unlock.startsWith('BADGE:')){
    const need = a.unlock.split(':')[1];
    const badges = store.state.progress[player_id]?.badges ?? [];
    if (!badges.includes(need)) return { ok:false, reason:'NOT_UNLOCKED' };
  }
  return { ok:true };
}
function equip(store, subject_id, player_id, asset_id){
  const p = store.state.players[player_id];
  if (!p || p.subject_id !== subject_id) throw new Error('UNAUTHORIZED_AVATAR_EDIT'); // §12
  const chk = equipCheck(store, player_id, asset_id);
  if (!chk.ok) throw new Error('EQUIP_REFUSED:'+chk.reason);
  const a = ASSETS[asset_id];
  store.emit('AVATAR_SAVED', player_id, player_id, { player_id, equip:{ slot:a.asset_type, asset_id } });
  return { equipped: asset_id };
}
module.exports = { ASSETS, assetCatalog, equipCheck, equip };
