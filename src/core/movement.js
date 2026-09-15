// LL-F-002A MOVEMENT — avatar position is canonical per-session state. Spots are
// named places inside a zone; interaction requires proximity. Not page-changing.
'use strict';
const SPOTS = {
  zon_lion_gate:      ['spot_arrival','spot_gate','spot_lantern','spot_ledger'],
  zon_captain_square: ['spot_fountain','spot_captain','spot_cafe_door','spot_mountain_path','spot_globe_portal','spot_stage_steps','spot_telescope'],
  zon_math_mountain:  ['spot_trailhead','spot_bridge','spot_summit'],
  zon_lion_cafe:      ['spot_door','spot_table','spot_drum'],
  zon_world_explorer: ['spot_globe','spot_map_table','spot_compass_rose'],
  zon_movement_arena: ['spot_arena_gate','spot_arena_floor','spot_arena_rings'],
  zon_knowledge_tower: ['spot_tower_hall','spot_gears','spot_maps','spot_echoes','spot_prisms','spot_observatory','spot_hidden_stair'],
  zon_creator_workshop: ['spot_workshop_door','spot_workbench','spot_materials','spot_kiln','spot_gallery'],
  zon_captain_stage: ['spot_stage_doors','spot_seats','spot_stage','spot_wings','spot_lightbox'],
  zon_history_hall: ['spot_hall_doors','spot_oven_room','spot_rigging_room','spot_waterclock_room','spot_evidence_table'],
  zon_mission_hq: ['spot_hq_door','spot_big_board','spot_captain_desk'],
  zon_science_lab:    ['spot_lab_door','spot_prism','spot_machine'],
  zon_adventure_harbor: ['spot_docks','spot_pier','spot_bell','spot_berth'],
  zon_isle_whispers:    ['spot_shore','spot_tidepool','spot_stones'],
  zon_health_garden:    ['spot_garden_gate','spot_plots','spot_well']
};
const VERBS = ['WALK','RUN','SIT','STOP'];
// LL-F-002E §2 — spot adjacency per zone (node/path world; no fake continuous nav)
const SPOT_GRAPH = {
  zon_mission_hq: { spot_hq_door:['spot_big_board','spot_captain_desk'], spot_big_board:['spot_hq_door','spot_captain_desk'], spot_captain_desk:['spot_hq_door','spot_big_board'] },
  zon_history_hall: {
    spot_hall_doors:['spot_oven_room','spot_rigging_room','spot_waterclock_room','spot_evidence_table'],
    spot_oven_room:['spot_hall_doors','spot_evidence_table'],
    spot_rigging_room:['spot_hall_doors','spot_evidence_table'],
    spot_waterclock_room:['spot_hall_doors','spot_evidence_table'],
    spot_evidence_table:['spot_hall_doors','spot_oven_room','spot_rigging_room','spot_waterclock_room']
  },
  zon_captain_stage: {
    spot_stage_doors:['spot_seats'],
    spot_seats:['spot_stage_doors','spot_stage','spot_wings'],
    spot_stage:['spot_seats','spot_wings'],
    spot_wings:['spot_seats','spot_stage','spot_lightbox'],
    spot_lightbox:['spot_wings']
  },
  zon_creator_workshop: {
    spot_workshop_door:['spot_workbench','spot_materials','spot_gallery'],
    spot_workbench:['spot_workshop_door','spot_materials','spot_kiln'],
    spot_materials:['spot_workshop_door','spot_workbench'],
    spot_kiln:['spot_workbench'],
    spot_gallery:['spot_workshop_door']
  },
  zon_knowledge_tower: {
    spot_tower_hall:['spot_gears','spot_hidden_stair'],
    spot_gears:['spot_tower_hall','spot_maps'],
    spot_maps:['spot_gears','spot_echoes'],
    spot_echoes:['spot_maps','spot_prisms'],
    spot_prisms:['spot_echoes','spot_observatory'],
    spot_observatory:['spot_prisms'],
    spot_hidden_stair:['spot_tower_hall','spot_echoes']
  },
  zon_movement_arena: { spot_arena_gate:['spot_arena_floor','spot_arena_rings'], spot_arena_floor:['spot_arena_gate','spot_arena_rings'], spot_arena_rings:['spot_arena_gate','spot_arena_floor'] },
  zon_world_explorer: { spot_globe:['spot_map_table','spot_compass_rose'], spot_map_table:['spot_globe','spot_compass_rose'], spot_compass_rose:['spot_globe','spot_map_table'] },
  zon_captain_square: {
    spot_fountain: ['spot_captain','spot_cafe_door','spot_mountain_path','spot_globe_portal','spot_stage_steps','spot_telescope'],
    spot_captain: ['spot_fountain'],
    spot_cafe_door: ['spot_fountain'],
    spot_mountain_path: ['spot_fountain'],
    spot_globe_portal: ['spot_fountain','spot_stage_steps'],
    spot_stage_steps: ['spot_fountain','spot_globe_portal'],
    spot_telescope: ['spot_fountain']
  },
  zon_math_mountain: { spot_trailhead:['spot_bridge'], spot_bridge:['spot_trailhead','spot_summit'], spot_summit:['spot_bridge'] },
  zon_lion_cafe: { spot_door:['spot_table','spot_drum'], spot_table:['spot_door','spot_drum'], spot_drum:['spot_door','spot_table'] },
  zon_lion_gate: { spot_lantern:['spot_gate','spot_ledger'], spot_ledger:['spot_gate','spot_lantern'], spot_arrival:['spot_gate'], spot_gate:['spot_arrival','spot_lantern','spot_ledger'] },
  zon_science_lab: { spot_lab_door:['spot_prism','spot_machine'], spot_prism:['spot_lab_door','spot_machine'], spot_machine:['spot_lab_door','spot_prism'] },
  zon_adventure_harbor: { spot_docks:['spot_pier','spot_bell','spot_berth'], spot_pier:['spot_docks'], spot_bell:['spot_docks'], spot_berth:['spot_docks'] },
  zon_isle_whispers: { spot_shore:['spot_tidepool','spot_stones'], spot_tidepool:['spot_shore'], spot_stones:['spot_shore'] },
  zon_health_garden: { spot_garden_gate:['spot_plots','spot_well'], spot_plots:['spot_garden_gate','spot_well'], spot_well:['spot_garden_gate','spot_plots'] }
};
function route(zone_id, from, to){ // BFS over the spot graph — smallest correct routing
  const g = SPOT_GRAPH[zone_id];
  if (!g || !g[from] || !g[to] && from!==to) return null;
  if (from === to) return [from];
  const prev = { [from]: null }; const q = [from];
  while (q.length){
    const cur = q.shift();
    for (const nxt of (g[cur]||[])){
      if (nxt in prev) continue;
      prev[nxt] = cur;
      if (nxt === to){ const path=[to]; let p=cur; while(p){ path.unshift(p); p=prev[p]; } return path; }
      q.push(nxt);
    }
  }
  return null;
}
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
module.exports = { spotsIn, walkTo, position, route, VERBS, SPOTS, SPOT_GRAPH };
