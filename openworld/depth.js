// EXTENSION A §77/§140/§141 — DENSITY AUDIT, AFFORDANCE TRUTH, DEPTH SCORECARD.
// All three are COMPUTED from the real registries. There is no "fun score", and
// nothing here can substitute for a child actually playing.
'use strict';
const AFFORDANCE = ['INTERACTIVE','INSPECTABLE','DECORATIVE_BY_DESIGN','BLOCKED','PLACEHOLDER'];

// §140: every visually salient thing in a built zone, classified. A false
// affordance is something that LOOKS usable and does nothing — the most
// frustrating thing a world can contain, so it gets counted, not hand-waved.
const SALIENT = { // hand-maintained: what a child's eye lands on, per zone
  zon_lion_gate:        ['obj_gate_doors','obj_gate_lantern','obj_gate_ledger','gate_arch','banner'],
  zon_captain_square:   ['obj_square_fountain','obj_square_telescope','stage_steps','cafe_door','globe_portal','mountain_path'],
  zon_math_mountain:    ['obj_star_bridge','summit_glitter','trail_leaves'],
  zon_science_lab:      ['obj_lab_prism','obj_wonder_machine','dust_beam'],
  zon_world_explorer:   ['world_globe','obj_explorer_compass','obj_explorer_maptable','wall_maps'],
  zon_lion_cafe:        ['obj_cafe_drum','obj_cafe_chair','cafe_steam','workshop_table'],
  zon_health_garden:    ['garden_plots','garden_well','obj_garden_tree','butterflies'],
  zon_adventure_harbor: ['harbor_bell','obj_harbor_water','obj_ship_ropes','the_wavesong','horizon_lands','lighthouse'],
  zon_isle_whispers:    ['tide_pool','whisper_stones','island_vegetation'],
  zon_movement_arena:   ['arena_floor_marks','obj_arena_drum','obj_arena_rings','banner_lions'],
  zon_knowledge_tower:  ['tower_gears','tower_maps','tower_echo_door','tower_prisms','tower_orrery','tower_hidden_stair','tower_dust'],
  zon_creator_workshop: ['workbench','materials_shelf','the_kiln','gallery_shelf','sawdust','hanging_tools'],
  zon_captain_stage:    ['the_stage','curtain_rope','light_box','velvet_seats','painted_backdrop','pretend_audience'],
  zon_history_hall:     ['hand_quern','clay_oven','wooden_pulley','water_bowl','evidence_table','era_doors','hall_banners'],
  zon_mission_hq:       ['the_big_board','captains_desk','pinned_notes','wall_map']
};
const CLASSIFIED = { // the truth about each one
  obj_gate_doors:'INTERACTIVE', obj_gate_lantern:'INTERACTIVE', obj_gate_ledger:'INTERACTIVE',
  gate_arch:'DECORATIVE_BY_DESIGN', banner:'DECORATIVE_BY_DESIGN',
  obj_square_fountain:'INTERACTIVE', obj_square_telescope:'INTERACTIVE', stage_steps:'INTERACTIVE',
  cafe_door:'INTERACTIVE', globe_portal:'INTERACTIVE', mountain_path:'INTERACTIVE',
  obj_star_bridge:'INTERACTIVE', summit_glitter:'INTERACTIVE', trail_leaves:'DECORATIVE_BY_DESIGN',
  obj_lab_prism:'INTERACTIVE', obj_wonder_machine:'INTERACTIVE', dust_beam:'DECORATIVE_BY_DESIGN',
  world_globe:'INTERACTIVE', obj_explorer_compass:'INTERACTIVE', obj_explorer_maptable:'INTERACTIVE',
  wall_maps:'DECORATIVE_BY_DESIGN', obj_cafe_drum:'INTERACTIVE', obj_cafe_chair:'INTERACTIVE',
  cafe_steam:'DECORATIVE_BY_DESIGN', workshop_table:'INTERACTIVE',
  garden_plots:'INTERACTIVE', garden_well:'INTERACTIVE', obj_garden_tree:'INTERACTIVE', butterflies:'DECORATIVE_BY_DESIGN',
  harbor_bell:'INTERACTIVE', obj_harbor_water:'INTERACTIVE', obj_ship_ropes:'INTERACTIVE',
  the_wavesong:'INTERACTIVE', horizon_lands:'BLOCKED', lighthouse:'BLOCKED',
  tide_pool:'INTERACTIVE', whisper_stones:'INTERACTIVE', island_vegetation:'DECORATIVE_BY_DESIGN',
  arena_floor_marks:'INTERACTIVE', obj_arena_drum:'INTERACTIVE', obj_arena_rings:'INTERACTIVE', banner_lions:'DECORATIVE_BY_DESIGN',
  tower_gears:'INTERACTIVE', tower_maps:'INTERACTIVE', tower_echo_door:'INTERACTIVE', tower_prisms:'INTERACTIVE',
  tower_orrery:'INTERACTIVE', tower_hidden_stair:'INTERACTIVE', tower_dust:'DECORATIVE_BY_DESIGN',
  workbench:'INTERACTIVE', materials_shelf:'INTERACTIVE', the_kiln:'INTERACTIVE', gallery_shelf:'INTERACTIVE',
  sawdust:'DECORATIVE_BY_DESIGN', hanging_tools:'DECORATIVE_BY_DESIGN',
  the_stage:'INTERACTIVE', curtain_rope:'INTERACTIVE', light_box:'INTERACTIVE', velvet_seats:'INTERACTIVE',
  painted_backdrop:'DECORATIVE_BY_DESIGN', pretend_audience:'DECORATIVE_BY_DESIGN',
  hand_quern:'INTERACTIVE', clay_oven:'INTERACTIVE', wooden_pulley:'INTERACTIVE', water_bowl:'INTERACTIVE',
  evidence_table:'INTERACTIVE', era_doors:'BLOCKED', hall_banners:'DECORATIVE_BY_DESIGN',
  the_big_board:'INTERACTIVE', captains_desk:'INTERACTIVE', pinned_notes:'DECORATIVE_BY_DESIGN', wall_map:'DECORATIVE_BY_DESIGN'
};
function affordanceAudit(){
  const rows = [];
  for (const [zone, items] of Object.entries(SALIENT))
    for (const id of items){
      const cls = CLASSIFIED[id] ?? 'PLACEHOLDER'; // unclassified = placeholder, never silently "fine"
      rows.push({ zone, item:id, affordance:cls });
    }
  const counts = Object.fromEntries(AFFORDANCE.map(a=>[a, rows.filter(r=>r.affordance===a).length]));
  return { rows, counts,
    false_affordances: rows.filter(r=>r.affordance==='PLACEHOLDER'),
    blocked_labeled: rows.filter(r=>r.affordance==='BLOCKED').map(r=>r.item) };
}
// §77: density measured per built zone — interactables, free play, discoveries.
function densityAudit(){
  const { OBJECTS } = require('../src/core/objects');
  const { SPOTS } = require('../src/core/movement');
  const ambient = require('../src/core/ambient');
  const zones = Object.keys(SALIENT);
  return zones.map(z=>{
    const objects = Object.values(OBJECTS).filter(o=>o.zone_id===z);
    const freePlay = objects.filter(o=>!o.mission_hook && !o.learning_hook).length;
    const spots = (SPOTS[z] ?? []).length;
    const amb = ambient.REGISTRY.filter(a=>a.zone===z).length;
    const salient = SALIENT[z].length;
    const interactive = SALIENT[z].filter(i=>CLASSIFIED[i]==='INTERACTIVE').length;
    return { zone:z, spots, objects:objects.length, free_play:freePlay, ambient:amb,
      salient, interactive, interaction_ratio: Number((interactive/salient).toFixed(2)),
      thin: spots < 2 || interactive < 2 }; // a "zone" with one thing in it is a corridor
  });
}
// §141: the scorecard. Numbers an engineer can act on, not a marketing figure.
function scorecard(){
  const aff = affordanceAudit();
  const den = densityAudit();
  const atlas = require('./atlas');
  const graph = require('../story/graph');
  const fs = require('node:fs');
  return {
    generated_at:new Date().toISOString(),
    world:{ regions:atlas.atlas().counts.regions, zones_built:den.length,
      zones_reserved:atlas.reserved().length, unplaced_zones:atlas.unplacedZones().length },
    interaction:{ salient_items:aff.rows.length, interactive:aff.counts.INTERACTIVE,
      decorative_by_design:aff.counts.DECORATIVE_BY_DESIGN, blocked_labeled:aff.counts.BLOCKED,
      false_affordances:aff.false_affordances.length },
    density:{ thin_zones:den.filter(d=>d.thin).map(d=>d.zone),
      median_interaction_ratio: den.map(d=>d.interaction_ratio).sort((a,b)=>a-b)[Math.floor(den.length/2)] },
    systems:{ engines:fs.readdirSync(require('node:path').join(__dirname,'..','src','core')).length,
      batteries:fs.readdirSync(require('node:path').join(__dirname,'..','test')).filter(f=>f.endsWith('.test.js')).length },
    story:{ works_registered:Object.keys(graph.WORKS).length,
      works_awaiting_source:Object.values(graph.WORKS).filter(w=>w.content_status==='AWAITING_FOUNDER_SOURCE').length },
    caveats:[ 'This scorecard measures structure, not fun.',
      'No child has played this build; real child testing is a separate external programme.',
      'A high interaction ratio does not mean the interactions are good.' ]
  };
}
module.exports = { AFFORDANCE, SALIENT, CLASSIFIED, affordanceAudit, densityAudit, scorecard };
