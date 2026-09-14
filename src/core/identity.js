// §006 — layered child-safe identity. subject (internal) → player (world) → avatar.
'use strict';
const crypto = require('node:crypto');
const { bandForAge } = require('../policy/agebands');

function createChildSubject(store, { displayName, age }) {
  if (typeof displayName!=='string' || !displayName.trim()) throw new Error('INVALID_DISPLAY_NAME');
  const subject_id = `sub_${crypto.randomUUID()}`;
  const band = bandForAge(age);
  // Data minimization (§026): we store age BAND for policy, not birth date.
  store.emit('SUBJECT_CREATED', subject_id, 'system', { subject_id, band, synthetic:true });
  const player_id = `ply_${crypto.randomUUID()}`;
  store.emit('PLAYER_CREATED', player_id, subject_id, { player_id, subject_id, displayName: displayName.trim().slice(0,20), created:true });
  return { subject_id, player_id, band };
}
// §006/§021 — the ONLY view other children may receive.
function publicProfile(store, player_id) {
  const p = store.state.players[player_id]; if (!p) return null;
  const av = store.state.avatars[player_id] || null;
  return { player_id, displayName: p.displayName, avatar: av ? av.look : null, country_flag: av?.country_flag ?? null };
}
module.exports = { createChildSubject, publicProfile };
