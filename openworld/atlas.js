// EXTENSION A §76 — OPEN-WORLD MODEL 4.0. KINGDOM -> REGION -> DISTRICT -> ZONE
// -> LANDMARK -> INTERIOR -> INTERACTION_NODE. The atlas WRAPS the existing 15
// canonical zones rather than replacing them: world authority stays in
// worldgraph.js, and this layer adds place structure, capabilities and honest
// RESERVED markers for what is not built. Nothing here grants access.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const LEVELS = ['KINGDOM','REGION','DISTRICT','ZONE','LANDMARK','INTERIOR','INTERACTION_NODE'];
const BUILD_STATES = ['BUILT','PARTIALLY_BUILT','COMING_SOON','RESERVED_UNBUILT'];
// Capability declaration per traversable area (§76). Absent means NOT offered.
const CAPABILITIES = ['locomotion','camera','social','quest','story','safety','accessibility','persistence'];

const REGIONS = {
  reg_heartlands: { region_id:'reg_heartlands', name:'The Heartlands', build:'BUILT',
    districts:{
      dst_gate_square:{ district_id:'dst_gate_square', name:'Gate & Square', zones:['zon_lion_gate','zon_captain_square'] },
      dst_learning:   { district_id:'dst_learning', name:'The Learning Slopes', zones:['zon_math_mountain','zon_science_lab','zon_world_explorer'] },
      dst_commons:    { district_id:'dst_commons', name:'The Commons', zones:['zon_lion_cafe','zon_health_garden'] }
    } },
  reg_seaward: { region_id:'reg_seaward', name:'The Seaward Reach', build:'BUILT',
    districts:{
      dst_harbor:{ district_id:'dst_harbor', name:'Adventure Harbor', zones:['zon_adventure_harbor'] },
      dst_isles:{ district_id:'dst_isles', name:'The Whisper Isles', zones:['zon_isle_whispers'] }
    } },
  reg_highhall: { region_id:'reg_highhall', name:'The High Halls', build:'PARTIALLY_BUILT',
    districts:{ dst_halls:{ district_id:'dst_halls', name:'Halls District',
      zones:['zon_knowledge_tower','zon_history_hall','zon_movement_arena','zon_creator_workshop','zon_captain_stage','zon_mission_hq'] } } },
  // §77: large future regions stay RESERVED rather than becoming fake explorable
  // space. A reserved region has no zones, no fake doors and no map presence.
  reg_northern_mist: { region_id:'reg_northern_mist', name:'(reserved)', build:'RESERVED_UNBUILT',
    districts:{}, note:'Reserved. No content, no access, no map marker. Founder lore unresolved.' }
};
const ZONE_CAPS = { // declared per built zone; anything absent is simply not offered
  zon_lion_gate:['locomotion','camera','safety','accessibility','persistence'],
  zon_captain_square:['locomotion','camera','social','quest','story','safety','accessibility','persistence'],
  zon_math_mountain:['locomotion','camera','quest','safety','accessibility','persistence'],
  zon_science_lab:['locomotion','camera','quest','safety','accessibility','persistence'],
  zon_world_explorer:['locomotion','camera','quest','safety','accessibility','persistence'],
  zon_lion_cafe:['locomotion','camera','social','quest','safety','accessibility','persistence'],
  zon_health_garden:['locomotion','camera','quest','safety','accessibility','persistence'],
  zon_adventure_harbor:['locomotion','camera','social','quest','safety','accessibility','persistence'],
  zon_isle_whispers:['locomotion','camera','quest','story','safety','accessibility','persistence'],
  zon_movement_arena:['locomotion','camera','quest','safety','accessibility','persistence'],
  zon_knowledge_tower:['locomotion','camera','quest','story','safety','accessibility','persistence'],
  zon_creator_workshop:['locomotion','camera','quest','safety','accessibility','persistence'],
  zon_captain_stage:['locomotion','camera','social','story','safety','accessibility','persistence'],
  zon_history_hall:['locomotion','camera','quest','story','safety','accessibility','persistence'],
  zon_mission_hq:['locomotion','camera','quest','story','safety','accessibility','persistence']
};
function canonZones(){
  const p = path.join(__dirname,'..','world','world-graph.json');
  return JSON.parse(fs.readFileSync(p,'utf8')).zones;
}
// The atlas is DERIVED: it reads canonical zone state and never asserts its own.
function atlas(){
  const zones = Object.fromEntries(canonZones().map(z=>[z.zone_id, z]));
  const regions = Object.values(REGIONS).map(r=>({
    region_id:r.region_id, name:r.name, build:r.build, note:r.note ?? null,
    districts: Object.values(r.districts).map(d=>({
      district_id:d.district_id, name:d.name,
      zones: d.zones.map(zid=>({ zone_id:zid,
        name: zones[zid]?.name ?? '(unknown to canon)',
        canonical_state: zones[zid]?.state ?? 'UNKNOWN',
        capabilities: ZONE_CAPS[zid] ?? [],
        built: (zones[zid]?.state === 'OPEN') }))
    }))
  }));
  return { schema:'lionland.atlas/1', levels:LEVELS, kingdom:'Lion Land', regions,
    counts:{ regions:regions.length,
      districts:regions.reduce((n,r)=>n+r.districts.length,0),
      zones_placed:regions.reduce((n,r)=>n+r.districts.reduce((m,d)=>m+d.zones.length,0),0),
      zones_in_canon:Object.keys(zones).length } };
}
// Every canonical zone must be placed somewhere: an unplaced zone is a room
// with no address, which is exactly how worlds quietly grow holes.
function unplacedZones(){
  const placed = new Set(Object.values(REGIONS).flatMap(r=>Object.values(r.districts).flatMap(d=>d.zones)));
  return canonZones().map(z=>z.zone_id).filter(z=>!placed.has(z));
}
function regionOf(zone_id){
  for (const r of Object.values(REGIONS))
    for (const d of Object.values(r.districts))
      if (d.zones.includes(zone_id)) return { region:r.region_id, district:d.district_id };
  return null;
}
function reserved(){ return Object.values(REGIONS).filter(r=>r.build==='RESERVED_UNBUILT')
  .map(r=>({ region_id:r.region_id, note:r.note, zones:0, accessible:false })); }
module.exports = { LEVELS, BUILD_STATES, CAPABILITIES, REGIONS, ZONE_CAPS, atlas, unplacedZones, regionOf, reserved };
