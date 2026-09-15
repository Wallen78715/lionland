// §009 — CREATE YOUR LION. Catalog-based customization; no unrestricted uploads.
'use strict';
const CATALOG = {
  fur:    ['golden','sand','copper','snow','night'],
  mane:   ['classic','wild','braided','short','star'],
  outfit: ['explorer','captain_cadet','scientist','artist','athlete'],
  accessory: ['none','scarf','goggles','backpack','flower'],
  expression: ['happy','curious','brave','calm']
};
const FLAGS = ['SE','US','FR','EG','JP','BR','IN','KE','DE','MX',null]; // optional country representation (§014), educational not ranking
function saveAvatar(store, player_id, look, country_flag = null) {
  for (const [slot, val] of Object.entries(look)) {
    if (!CATALOG[slot] || !CATALOG[slot].includes(val)) throw new Error(`INVALID_AVATAR_ITEM: ${slot}=${val}`); // untrusted content never becomes state (§072)
  }
  for (const slot of Object.keys(CATALOG)) if (!(slot in look)) throw new Error(`MISSING_SLOT: ${slot}`);
  if (!FLAGS.includes(country_flag)) throw new Error('INVALID_FLAG');
  store.emit('AVATAR_SAVED', player_id, player_id, { player_id, look, country_flag, asset_source:'CATALOG_PLACEHOLDER', moderation_state:'CATALOG_PREAPPROVED', version:1 });
  return { player_id, look, country_flag };
}
function saveAvatarAuthorized(store, subject_id, player_id, look, country_flag){
  const p = store.state.players[player_id];
  if (!p || p.subject_id !== subject_id) throw new Error('UNAUTHORIZED_AVATAR_EDIT'); // §12
  return saveAvatar(store, player_id, look, country_flag);
}
module.exports = { saveAvatarAuthorized, CATALOG, FLAGS, saveAvatar };
