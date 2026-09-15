// LL-F-002G §2-§5/§9 — TRAVEL ENGINE. Smallest correct model. Travel state is
// session-transient (restart during transit recovers to the origin dock; only
// true ARRIVED facts persist). Animation cannot create DEPARTED. Captain rides
// the same governed transitions — no teleporting between scenes.
'use strict';
const { position } = require('./movement');
const { assertPlayable } = require('./session');

const VEHICLES = {
  veh_wavesong: {
    vehicle_id:'veh_wavesong', type:'harbor_ship', name:'The Wavesong', name_status:'FOUNDER_APPROVED_CANON',
    location:'zon_adventure_harbor', berth:'spot_berth', availability:'AVAILABLE',
    capacity:'PLAYER_PLUS_CHARACTERS', routes:['rt_isle_whispers'],
    interaction_capabilities:['RING_BELL','LOOK_HORIZON','SET_BEARING'],
    access_policy:'EXPEDITION_ELIGIBLE', presentation:'dev_svg_ship', state:'MOORED', version:1
  }
};
const ROUTES = {
  rt_isle_whispers: { route_id:'rt_isle_whispers', origin:'zon_adventure_harbor', destination:'zon_isle_whispers',
    mode:'SHIP', bearing:'EAST', bearings:['NORTH','EAST','SOUTH','WEST'] }
};
function travelState(store, session_id){ return store.state.travel?.[session_id] ?? null; }
function emit(store, session_id, t){ store.emit('TRAVEL_EVENT', 'travel', session_id, { session_id, travel: t }); }

function board(store, session_id, vehicle_id, route_id, eligibility){
  const ses = assertPlayable(store, session_id);
  const v = VEHICLES[vehicle_id]; if (!v) throw new Error('UNKNOWN_VEHICLE');
  const r = ROUTES[route_id]; if (!r || !v.routes.includes(route_id)) throw new Error('UNKNOWN_ROUTE');
  if (ses.zone_id !== v.location) throw new Error('VEHICLE_NOT_HERE');
  if (position(store, session_id) !== v.berth) throw new Error('TOO_FAR_AWAY: walk to the berth');
  if (travelState(store, session_id)) throw new Error('ALREADY_TRAVELLING');
  if (!eligibility) throw new Error('BOARDING_NOT_AUTHORIZED'); // walking onto a visual deck is not authority (§4)
  emit(store, session_id, { vehicle_id, route_id, origin:r.origin, destination:r.destination,
    state:'BOARDING', bearing_set:false });
  return { state:'BOARDING', vehicle:v.name };
}
function depart(store, session_id){
  assertPlayable(store, session_id);
  const t = travelState(store, session_id);
  if (!t || t.state !== 'BOARDING') throw new Error('NOT_BOARDED');
  emit(store, session_id, { ...t, state:'IN_TRANSIT' }); // DEPARTED collapses into IN_TRANSIT (smallest correct)
  return { state:'IN_TRANSIT', presentation:{ bell:'harbor_bell', gulls:'scatter', sails:'unfurl', water:'wake' } };
}
function setBearing(store, session_id, bearing){ // Coral's navigation moment — wrong = gentle drift, never punishment
  assertPlayable(store, session_id);
  const t = travelState(store, session_id);
  if (!t || t.state !== 'IN_TRANSIT') throw new Error('NOT_IN_TRANSIT');
  const r = ROUTES[t.route_id];
  if (!r.bearings.includes(bearing)) throw new Error('UNKNOWN_BEARING');
  if (bearing !== r.bearing){
    return { correct:false, companion_line_key:'nav_drift' }; // no state change; the sea just waits
  }
  emit(store, session_id, { ...t, bearing_set:true });
  return { correct:true, companion_line_key:'nav_right' };
}
function arrive(store, session_id){
  const ses = assertPlayable(store, session_id);
  const t = travelState(store, session_id);
  if (!t || t.state !== 'IN_TRANSIT') throw new Error('ARRIVAL_WITHOUT_TRANSIT');
  if (!t.bearing_set) throw new Error('NO_BEARING_SET: Coral is still circling');
  emit(store, session_id, { ...t, state:'ARRIVED' });
  // durable world memory: the destination is now VISITED for this player, forever
  store.emit('DESTINATION_EVENT', t.destination, ses.player_id, { player_id:ses.player_id, destination:t.destination, status:'VISITED' });
  return { state:'ARRIVED', destination:t.destination };
}
function returnVoyage(store, session_id){ // §19 — return is architecture, not a page reload
  const ses = assertPlayable(store, session_id);
  const t = travelState(store, session_id);
  if (!t || t.state !== 'ARRIVED') throw new Error('NO_RETURN_WITHOUT_VALID_EXPEDITION');
  if (ses.zone_id !== t.destination) throw new Error('RETURN_FROM_WRONG_PLACE');
  emit(store, session_id, null); // travel record closes; the harbor takes you back through the normal world
  return { state:'RETURNED', to:t.origin };
}
function destinationStatus(store, player_id, destination){
  return store.state.destinations?.[`${player_id}:${destination}`]?.status ?? 'RUMORED';
}
module.exports = { VEHICLES, ROUTES, travelState, board, depart, setBearing, arrive, returnVoyage, destinationStatus };
