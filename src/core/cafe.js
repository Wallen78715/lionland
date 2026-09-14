// §011/§036 — Lion Café: first governed social-space simulation. SYNTHETIC players,
// honestly labeled. Not real multiplayer (BLOCKED_EXTERNAL infrastructure §089).
'use strict';
const { allowedModes, renderPreset } = require('../policy/communication');
const SYNTHETIC_GUESTS = [
  { player_id:'ply_synth_leo',  displayName:'Leo',  synthetic:true, lang:'en' },
  { player_id:'ply_synth_amira',displayName:'Amira',synthetic:true, lang:'ar' },
  { player_id:'ply_synth_saga', displayName:'Saga', synthetic:true, lang:'sv' }
];
function enterCafe(store, session_id) {
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state!=='ACTIVE') throw new Error('SESSION_NOT_ACTIVE');
  if (ses.zone_id!=='zon_lion_cafe') throw new Error('NOT_IN_CAFE');
  return { host:'Captain Commander', guests: SYNTHETIC_GUESTS.map(g=>({ displayName:g.displayName, synthetic:true })), notice:'DEMO GUESTS — synthetic players, not real children (§060)' };
}
function sendPreset(store, session_id, presetId, to_synthetic_id) {
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state!=='ACTIVE') throw new Error('SESSION_NOT_ACTIVE');
  if (ses.zone_id!=='zon_lion_cafe') throw new Error('NOT_IN_CAFE');
  const subj = store.state.subjects[ses.subject_id];
  const policy = store.state.links[ses.subject_id]?.policy ?? null;
  const safety = store.state.safety[ses.subject_id]?.state ?? 'NORMAL';
  const modes = allowedModes(subj.band, 'GOVERNED_COMMUNICATION', policy, safety);
  if (!modes.includes('presets')) throw new Error('COMMUNICATION_MODE_NOT_ALLOWED');
  const guest = SYNTHETIC_GUESTS.find(g=>g.player_id===to_synthetic_id);
  if (!guest) throw new Error('UNKNOWN_GUEST');
  // Language bridge (§013): preset id = normalized intent; render in receiver language; provenance kept.
  const rendered = renderPreset(presetId, guest.lang);
  if (!rendered.ok) throw new Error('UNKNOWN_PRESET');
  store.emit('COMM_EVENT', session_id, ses.player_id, { intent:presetId, decision:'ALLOWED', mode:'presets' });
  return { delivered_to:guest.displayName, rendered_text:rendered.text, receiver_language:guest.lang, provenance:rendered.provenance, synthetic:true };
}
module.exports = { enterCafe, sendPreset, SYNTHETIC_GUESTS };
