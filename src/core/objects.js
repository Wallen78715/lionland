// LL-F-002A — canonical INTERACTIVE OBJECT contract + registry. Objects are
// stateful in the canonical store; presentation renders authority's decision.
'use strict';
const OBJECTS = {
  obj_gate_doors: {
    object_id:'obj_gate_doors', zone_id:'zon_lion_gate', object_type:'door',
    spot:'spot_gate', interaction_capabilities:['OPEN'], age_policy:'ALL',
    authority:'session', required_state:{ CLOSED:'OPEN' }, initial:'CLOSED',
    animation_hook:'gates_swing', sound_hook:'gate_chime', mission_hook:null,
    learning_hook:null, evidence_requirement:'minimal', scope:'player', version:1
  },
  obj_star_bridge: {
    object_id:'obj_star_bridge', zone_id:'zon_math_mountain', object_type:'bridge',
    spot:'spot_bridge', interaction_capabilities:['PLACE_STARS'], age_policy:'ALL',
    authority:'mission_engine', required_state:{ BROKEN:'REPAIRED' }, initial:'BROKEN',
    animation_hook:'bridge_light_up', sound_hook:'star_shimmer',
    mission_hook:'msn_first_adventure', learning_hook:'act_star_bridge',
    evidence_requirement:'minimal', scope:'player', version:1
  },
  obj_square_telescope: {
    object_id:'obj_square_telescope', zone_id:'zon_captain_square', object_type:'telescope',
    spot:'spot_telescope', interaction_capabilities:['LOOK'], age_policy:'ALL',
    authority:'session', required_state:{ IDLE:'IDLE' }, initial:'IDLE',
    animation_hook:'telescope_tilt', sound_hook:'soft_twinkle', mission_hook:null,
    learning_hook:null, evidence_requirement:'minimal', scope:'player', version:1,
    discovery:'con_sky_station' // looking reveals a horizon tease — CONCEPT_ONLY stays a story
  },
  obj_cafe_drum: {
    object_id:'obj_cafe_drum', zone_id:'zon_lion_cafe', object_type:'instrument',
    spot:'spot_drum', interaction_capabilities:['PLAY'], age_policy:'ALL',
    authority:'session', required_state:{ IDLE:'IDLE' }, initial:'IDLE',
    animation_hook:'drum_bounce', sound_hook:'drum_tap', mission_hook:null,
    learning_hook:null, evidence_requirement:'minimal', scope:'player', version:1
  }
  ,obj_square_fountain: {
    object_id:'obj_square_fountain', zone_id:'zon_captain_square', object_type:'fountain',
    spot:'spot_fountain', interaction_capabilities:['TOUCH'], age_policy:'ALL',
    authority:'session', required_state:{ IDLE:'IDLE' }, initial:'IDLE',
    animation_hook:'ripple_ring', sound_hook:'water_plip',
    mission_hook:null, learning_hook:null, evidence_requirement:'minimal', scope:'player', version:1
  },
  obj_harbor_water: {
    object_id:'obj_harbor_water', zone_id:'zon_adventure_harbor', object_type:'water_edge',
    spot:'spot_docks', interaction_capabilities:['SPLASH'], age_policy:'ALL',
    authority:'session', required_state:{ IDLE:'IDLE' }, initial:'IDLE',
    animation_hook:'splash_ring', sound_hook:'soft_splash',
    mission_hook:null, learning_hook:null, evidence_requirement:'minimal', scope:'player', version:1
  },
  obj_arena_drum: {
    object_id:'obj_arena_drum', zone_id:'zon_movement_arena', object_type:'floor_drum',
    spot:'spot_arena_floor', interaction_capabilities:['BEAT'], age_policy:'ALL',
    authority:'session', required_state:{ IDLE:'IDLE' }, initial:'IDLE',
    animation_hook:'drum_ripple', sound_hook:'low_boom',
    mission_hook:null, learning_hook:null, evidence_requirement:'minimal', scope:'player', version:1
  },
  obj_arena_rings: {
    object_id:'obj_arena_rings', zone_id:'zon_movement_arena', object_type:'hanging_rings',
    spot:'spot_arena_rings', interaction_capabilities:['SWING'], age_policy:'ALL',
    authority:'session', required_state:{ IDLE:'IDLE' }, initial:'IDLE',
    animation_hook:'ring_sway', sound_hook:'rope_creak',
    mission_hook:null, learning_hook:null, evidence_requirement:'minimal', scope:'player', version:1
  },
  obj_gate_lantern: {
    object_id:'obj_gate_lantern', zone_id:'zon_lion_gate', object_type:'lantern',
    spot:'spot_lantern', interaction_capabilities:['LIGHT'], age_policy:'ALL',
    authority:'session', required_state:{ IDLE:'IDLE' }, initial:'IDLE',
    animation_hook:'warm_flare', sound_hook:'soft_whoosh',
    mission_hook:null, learning_hook:null, evidence_requirement:'minimal', scope:'player', version:1
  },
  obj_gate_ledger: {
    object_id:'obj_gate_ledger', zone_id:'zon_lion_gate', object_type:'travellers_ledger',
    spot:'spot_ledger', interaction_capabilities:['READ'], age_policy:'ALL',
    authority:'session', required_state:{ IDLE:'IDLE' }, initial:'IDLE',
    animation_hook:'page_turn', sound_hook:'paper_rustle', view_class:'DERIVED_VIEW',
    mission_hook:null, learning_hook:null, evidence_requirement:'minimal', scope:'player', version:1
  },
  obj_explorer_compass: {
    object_id:'obj_explorer_compass', zone_id:'zon_world_explorer', object_type:'compass_rose',
    spot:'spot_compass_rose', interaction_capabilities:['SPIN'], age_policy:'ALL',
    authority:'session', required_state:{ IDLE:'IDLE' }, initial:'IDLE',
    animation_hook:'needle_spin', sound_hook:'brass_tick',
    mission_hook:null, learning_hook:null, evidence_requirement:'minimal', scope:'player', version:1
  },
  obj_explorer_maptable: {
    object_id:'obj_explorer_maptable', zone_id:'zon_world_explorer', object_type:'map_table',
    spot:'spot_map_table', interaction_capabilities:['READ'], age_policy:'ALL',
    authority:'session', required_state:{ IDLE:'IDLE' }, initial:'IDLE',
    animation_hook:'map_unroll', sound_hook:'paper_rustle', view_class:'DERIVED_VIEW',
    mission_hook:null, learning_hook:null, evidence_requirement:'minimal', scope:'player', version:1
  },
  obj_cafe_chair: {
    object_id:'obj_cafe_chair', zone_id:'zon_lion_cafe', object_type:'cozy_chair',
    spot:'spot_table', interaction_capabilities:['SIT_ON'], age_policy:'ALL',
    authority:'session', required_state:{ IDLE:'IDLE' }, initial:'IDLE',
    animation_hook:'settle_in', sound_hook:'soft_creak',
    mission_hook:null, learning_hook:null, evidence_requirement:'minimal', scope:'player', version:1
  },
  obj_ship_ropes: {
    object_id:'obj_ship_ropes', zone_id:'zon_adventure_harbor', object_type:'mooring_ropes',
    spot:'spot_berth', interaction_capabilities:['TUG'], age_policy:'ALL',
    authority:'session', required_state:{ IDLE:'IDLE' }, initial:'IDLE',
    animation_hook:'rope_sway', sound_hook:'rope_creak',
    mission_hook:null, learning_hook:null, evidence_requirement:'minimal', scope:'player', version:1
  },
  obj_garden_tree: {
    object_id:'obj_garden_tree', zone_id:'zon_health_garden', object_type:'apple_tree',
    spot:'spot_well', interaction_capabilities:['SHAKE'], age_policy:'ALL',
    authority:'session', required_state:{ IDLE:'IDLE' }, initial:'IDLE',
    animation_hook:'leaf_shower', sound_hook:'rustle',
    mission_hook:null, learning_hook:null, evidence_requirement:'minimal', scope:'player', version:1
  },
  obj_wonder_machine: {
    object_id:'obj_wonder_machine', zone_id:'zon_science_lab', object_type:'machine',
    spot:'spot_machine', interaction_capabilities:['ACTIVATE'], age_policy:'ALL',
    authority:'adventure_engine', required_state:{ ASLEEP:'AWAKE' }, initial:'ASLEEP',
    animation_hook:'machine_glow', sound_hook:'deep_hum',
    mission_hook:null, learning_hook:'adv_starlight', evidence_requirement:'minimal', scope:'player', version:1
  },
  obj_lab_prism: {
    object_id:'obj_lab_prism', zone_id:'zon_science_lab', object_type:'prism',
    spot:'spot_prism', interaction_capabilities:['TURN'], age_policy:'ALL',
    authority:'session', required_state:{ IDLE:'IDLE' }, initial:'IDLE',
    animation_hook:'rainbow_sweep', sound_hook:'glass_chime',
    mission_hook:null, learning_hook:null, evidence_requirement:'minimal', scope:'player', version:1,
    truth:'SIMPLIFIED_MODEL: white light splitting into colors — simplified for children; not a reviewed physics simulation'
  }
};
function objectDef(id){ const o=OBJECTS[id]; if(!o) throw new Error('UNKNOWN_OBJECT'); return o; }
function objectState(store, session_or_player, object_id){
  const def = objectDef(object_id);
  const key = `${def.scope==='player'? session_or_player : 'world'}:${object_id}`;
  return store.state.objects?.[key]?.state ?? def.initial;
}
module.exports = { OBJECTS, objectDef, objectState };
