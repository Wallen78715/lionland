// F-021 — THE TRANSPORT NETWORK. A view of how the kingdom connects, plus one
// new service: the lion tram that runs the Square to the High Halls.
//
// BINDING LAWS:
//   A ROUTE IS NEVER A WAY AROUND AUTHORITY. This module moves nobody by
//     itself. Every ride ends in worldgraph.enterZone, which enforces that
//     zone's own access requirement — so the Island of Whispers stays ship-only
//     no matter what a timetable says.
//   NO WAITING GATES CONTENT. Every service is ALWAYS_AVAILABLE. The tram is at
//     the stop when you are at the stop. A schedule that made a child wait real
//     minutes for something they needed would be a punishment wearing a
//     timetable, and there is no field here that could express one.
//   THE NETWORK AGREES WITH THE WORLD, and says so when it does not.
'use strict';
const { assertPlayable } = require('./session');
const { position } = require('./movement');
const world = require('./worldgraph');

const MODES = ['WALK','TRAM','FERRY','SHIP'];
const SERVICES = {
  svc_paths: { service_id:'svc_paths', mode:'WALK', name:'the paths',
    availability:'ALWAYS_AVAILABLE', wait_seconds:0,
    legs:[['zon_lion_gate','zon_captain_square'],['zon_captain_square','zon_math_mountain'],
          ['zon_captain_square','zon_lion_cafe'],['zon_captain_square','zon_world_explorer'],
          ['zon_captain_square','zon_health_garden'],['zon_captain_square','zon_adventure_harbor'],
          ['zon_captain_square','zon_science_lab']] },
  svc_tram: { service_id:'svc_tram', mode:'TRAM', name:'the lion tram',
    availability:'ALWAYS_AVAILABLE', wait_seconds:0, stop_zone:'zon_captain_square', stop_spot:'spot_globe_portal',
    flavour:'A short brass tram with one bench and no driver. It is always at the stop, because a child should never be made to wait for a place they want to go.',
    legs:[['zon_captain_square','zon_knowledge_tower'],['zon_captain_square','zon_creator_workshop'],
          ['zon_captain_square','zon_captain_stage'],['zon_captain_square','zon_history_hall'],
          ['zon_captain_square','zon_mission_hq'],['zon_captain_square','zon_movement_arena']] },
  svc_wavesong: { service_id:'svc_wavesong', mode:'SHIP', name:'The Wavesong',
    availability:'EXPEDITION_ONLY', wait_seconds:0, owner_engine:'expedition',
    legs:[['zon_adventure_harbor','zon_isle_whispers']],
    note:'This one is not a service you board from a network. It is an expedition, and it stays that way.' }
};
// Read the world through the engine that owns it, not off the disk. The disk
// version worked in Node and could never work in a browser — a client-only
// defect that every engine battery missed because engines run in Node.
function zonesInCanon(){ return world.zones(); }
// The network as a graph, derived. Nothing here is stored.
function network(){
  const zones = Object.fromEntries(zonesInCanon().map(z=>[z.zone_id, z]));
  const edges = [];
  for (const s of Object.values(SERVICES))
    for (const [a,b] of s.legs)
      edges.push({ from:a, to:b, mode:s.mode, service:s.service_id,
        availability:s.availability, wait_seconds:s.wait_seconds,
        to_requires: zones[b]?.access?.requires ?? [] });
  return { edges, services:Object.keys(SERVICES).length,
    note:'A map of how the kingdom connects. It carries nobody by itself.' };
}
// What a child can board from where they are standing, right now.
function departures(store, session_id){
  const ses = assertPlayable(store, session_id);
  const out = [];
  for (const s of Object.values(SERVICES)){
    if (s.availability !== 'ALWAYS_AVAILABLE') continue;
    for (const [a,b] of s.legs){
      if (a !== ses.zone_id) continue;
      const st = world.zoneState(store, b);
      out.push({ to:b, mode:s.mode, service:s.service_id,
        zone_state:st.state, boardable: st.state === 'OPEN',
        wait_seconds:0, departs:'now', missable:false });
    }
  }
  return out;
}
// Riding. The ONLY thing this does is walk you to the stop and then hand the
// move to worldgraph, which applies that zone's own access rules.
function ride(store, session_id, service_id, to_zone, opts = {}){
  const ses = assertPlayable(store, session_id);
  const s = SERVICES[service_id]; if (!s) throw new Error('UNKNOWN_SERVICE');
  if (s.availability !== 'ALWAYS_AVAILABLE')
    throw new Error(`SERVICE_NOT_BOARDABLE_HERE: ${s.name} is ${s.availability.toLowerCase().replace(/_/g,' ')}`);
  const leg = s.legs.find(([a,b]) => a === ses.zone_id && b === to_zone);
  if (!leg) throw new Error('NO_SUCH_LEG');
  if (s.stop_spot && position(store, session_id) !== s.stop_spot)
    throw new Error(`TOO_FAR_AWAY: walk to the ${s.name} stop`);
  // the destination's own authority decides, exactly as if you had walked
  const arrived = world.enterZone(store, session_id, to_zone, opts);
  return { rode:s.mode, service:s.service_id, arrived:arrived.zone_id, name:arrived.name,
    waited_seconds:0, bypassed_authority:false,
    line: s.mode === 'TRAM' ? 'The tram hums, leans into the curve, and lets you off.' : 'You walk it.' };
}
// §236-style cross-check: the network must agree with the world it claims to map.
function verifyAgainstWorld(){
  const zones = new Set(zonesInCanon().map(z=>z.zone_id));
  const { SPOT_GRAPH } = require('./movement');
  const unknown_endpoints = [], unreachable_zones = [], gated_by_service = [];
  const reachable = new Set(['zon_lion_gate']);
  for (const s of Object.values(SERVICES))
    for (const [a,b] of s.legs){
      if (!zones.has(a)) unknown_endpoints.push({ service:s.service_id, zone:a });
      if (!zones.has(b)) unknown_endpoints.push({ service:s.service_id, zone:b });
      reachable.add(a); reachable.add(b);
      // Which requirements may a public service deliver you past? Only ones any
      // child satisfies by ordinary play. `entered_gate` is satisfied by walking
      // in, and enterZone enforces it however you arrive — that is fine. But a
      // requirement like `expedition_arrival` means "you must have sailed here",
      // and a tram that dropped you at the island would make that a lie.
      const z = zonesInCanon().find(x=>x.zone_id === b);
      const hard = (z?.access?.requires ?? []).filter(r => r !== 'entered_gate');
      if (hard.length && s.availability === 'ALWAYS_AVAILABLE')
        gated_by_service.push({ service:s.service_id, zone:b, requires:hard,
          why:'an always-available service must never route into a zone that requires having arrived another way' });
    }
  for (const z of zones) if (!reachable.has(z)) unreachable_zones.push(z);
  return { unknown_endpoints, unreachable_zones, gated_by_service,
    clean: unknown_endpoints.length === 0 && unreachable_zones.length === 0 && gated_by_service.length === 0 };
}
module.exports = { MODES, SERVICES, network, departures, ride, verifyAgainstWorld };
