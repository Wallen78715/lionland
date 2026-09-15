// LL-F-002A MOVEMENT — avatar position is canonical per-session state. Spots are
// named places inside a zone; interaction requires proximity. Not page-changing.
'use strict';
const SPOTS = {
  zon_lion_gate:      ['spot_arrival','spot_gate'],
  zon_captain_square: ['spot_fountain','spot_captain','spot_cafe_door','spot_mountain_path','spot_globe_portal','spot_stage_steps','spot_telescope'],
  zon_math_mountain:  ['spot_trailhead','spot_bridge','spot_summit'],
  zon_lion_cafe:      ['spot_door','spot_table','spot_drum'],
  zon_world_explorer: ['spot_globe']
};
const VERBS = ['WALK','SIT','STOP'];
function spotsIn(zone_id){ return [...(SPOTS[zone_id]||[])]; }
function position(store, session_id){
  const ses = store.state.sessions[session_id];
  return ses?.pos ?? null;
}
function walkTo(store, session_id, spot, mode='WALK'){
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state!=='ACTIVE') throw new Error('SESSION_NOT_ACTIVE'); // RUN bypasses nothing (§5)
  require('./session').assertPlayable(store, session_id); // §16 live parent policy
  if (!ses.zone_id) throw new Error('NOT_IN_A_ZONE');
  if (!(SPOTS[ses.zone_id]||[]).includes(spot)) throw new Error('UNKNOWN_SPOT_IN_ZONE');
  if (mode!=='WALK' && mode!=='RUN') throw new Error('UNKNOWN_MOVE_MODE');
  store.emit('SESSION_EVENT', session_id, ses.player_id, { session_id, pos:spot, move_mode:mode });
  return { pos:spot, verb:mode };
}
module.exports = { spotsIn, walkTo, position, VERBS, SPOTS };
