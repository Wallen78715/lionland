// LL-F-002H §3 — AMBIENT LIFE REGISTRY. Pure presentation descriptors: no
// canonical events, no interactivity implied, deterministic per zone+clock.
'use strict';
const { phase, weather } = require('./worldtime');
const REGISTRY = [
  { ambient_id:'amb_hq_paper', zone:'zon_mission_hq', phases:['MORNING','DAY','EVENING','NIGHT'], hint:'pinned notes lift in the draught' },
  { ambient_id:'amb_history_drip', zone:'zon_history_hall', phases:['MORNING','DAY','EVENING','NIGHT'], hint:'somewhere a water clock is still dripping' },
  { ambient_id:'amb_history_flour',zone:'zon_history_hall', phases:['MORNING','DAY'], hint:'flour dust hangs near the bread room' },
  { ambient_id:'amb_stage_dust',   zone:'zon_captain_stage', phases:['MORNING','DAY','EVENING','NIGHT'], hint:'dust turns slowly in the stage light' },
  { ambient_id:'amb_stage_murmur', zone:'zon_captain_stage', phases:['EVENING','NIGHT'], hint:'a low pretend-audience murmur, warm and shapeless' },
  { ambient_id:'amb_workshop_motes', zone:'zon_creator_workshop', phases:['MORNING','DAY','EVENING','NIGHT'], hint:'sawdust drifts through the window light' },
  { ambient_id:'amb_workshop_kiln',  zone:'zon_creator_workshop', phases:['MORNING','DAY','EVENING','NIGHT'], hint:'the kiln ticks as it cools' },
  { ambient_id:'amb_tower_dust',   zone:'zon_knowledge_tower', phases:['MORNING','DAY','EVENING','NIGHT'], hint:'dust turns slowly in the shaft light' },
  { ambient_id:'amb_tower_ticking',zone:'zon_knowledge_tower', phases:['MORNING','DAY','EVENING','NIGHT'], hint:'somewhere above, something is still ticking' },
  { ambient_id:'amb_arena_echo',     zone:'zon_movement_arena', phases:['MORNING','DAY','EVENING','NIGHT'], hint:'your paw-steps echo off the high walls' },
  { ambient_id:'amb_arena_dust',     zone:'zon_movement_arena', phases:['DAY','EVENING'], hint:'chalk dust hangs in the light' },
  { ambient_id:'amb_gate_moths',     zone:'zon_lion_gate', phases:['EVENING','NIGHT'], hint:'moths circle the gate lantern' },
  { ambient_id:'amb_gate_dust',      zone:'zon_lion_gate', phases:['MORNING','DAY'], hint:'sunlight picks out dust on the gate stones' },
  { ambient_id:'amb_explorer_pages', zone:'zon_world_explorer', phases:['MORNING','DAY','EVENING','NIGHT'], hint:'map corners lift and settle in the draught' },
  { ambient_id:'amb_square_birds',     zone:'zon_captain_square', phases:['MORNING','DAY'],  hint:'small birds hop near the fountain' },
  { ambient_id:'amb_square_fireflies', zone:'zon_captain_square', phases:['EVENING','NIGHT'],hint:'fireflies drift over the grass' },
  { ambient_id:'amb_harbor_gulls',     zone:'zon_adventure_harbor', phases:['MORNING','DAY','EVENING'], hint:'gulls wheel over the masts' },
  { ambient_id:'amb_harbor_lap',       zone:'zon_adventure_harbor', phases:['MORNING','DAY','EVENING','NIGHT'], hint:'water laps against the pier' },
  { ambient_id:'amb_cafe_steam',       zone:'zon_lion_cafe', phases:['MORNING','DAY','EVENING','NIGHT'], hint:'steam curls from warm cups' },
  { ambient_id:'amb_mountain_leaves',  zone:'zon_math_mountain', phases:['DAY','EVENING'], hint:'leaves tumble along the trail' },
  { ambient_id:'amb_isle_breeze',      zone:'zon_isle_whispers', phases:['MORNING','DAY','EVENING','NIGHT'], hint:'grass bends in the sea breeze' },
  { ambient_id:'amb_garden_butterflies', zone:'zon_health_garden', phases:['MORNING','DAY'], hint:'butterflies loop between the orchard rings' },
  { ambient_id:'amb_garden_crickets', zone:'zon_health_garden', phases:['EVENING','NIGHT'], hint:'crickets sing in the warm grass' },
  { ambient_id:'amb_lab_dust',         zone:'zon_science_lab', phases:['MORNING','DAY','EVENING','NIGHT'], hint:'dust motes float in the light beam' }
];
function ambientFor(zone_id, now = Date.now()){
  const ph = phase(now), wx = weather(now);
  return REGISTRY
    .filter(a => a.zone === zone_id && a.phases.includes(ph))
    .map(a => ({ ...a, phase: ph, weather: wx, interactive:false }));
}
module.exports = { REGISTRY, ambientFor };
