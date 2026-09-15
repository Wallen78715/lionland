// LL-F-002G §2-§5/§9 — TRAVEL ENGINE. Smallest correct model. Travel state is
// session-transient (restart during transit recovers to the origin dock; only
// true ARRIVED facts persist). Animation cannot create DEPARTED. Captain rides
// the same governed transitions — no teleporting between scenes.
'use strict';
const { position } = require('./movement');
const { assertPlayable } = require('./session');

// Generalized vehicle contract: a future vessel declares these fields and needs
// no change to canonical travel authority.
const VEHICLE_CONTRACT = ['vehicle_id','type','name','name_status','location','berth','availability',
  'capacity','routes','interaction_capabilities','access_policy','deck_spots','presentation','state','version'];
const DECK_SPOTS = ['deck_helm','deck_bow','deck_rail'];
const DECK_ACTIONS = { STEER:'You hold the wheel. The Wavesong answers like a big patient animal.',
  RING_BELL:'Clang! The sound rolls out over open water and comes back smaller.',
  LOOK_HORIZON:'Far off: islands, a lighthouse, an unknown coast. Visible \u2014 not reachable.' };
const VEHICLES = {
  veh_wavesong: {
    vehicle_id:'veh_wavesong', type:'harbor_ship', name:'The Wavesong', name_status:'FOUNDER_APPROVED_CANON',
    location:'zon_adventure_harbor', berth:'spot_berth', availability:'AVAILABLE',
    capacity:'PLAYER_PLUS_CHARACTERS', routes:['rt_isle_whispers'],
    interaction_capabilities:['RING_BELL','LOOK_HORIZON','SET_BEARING','STEER'],
    deck_spots:['deck_helm','deck_bow','deck_rail'],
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
    passenger: ses.player_id, deck_spot:'deck_rail', state:'BOARDING', bearing_set:false, disembarked:false });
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
function aboard(store, session_id){ // deck view: derives entirely from travel state
  const t = travelState(store, session_id);
  if (!t || !['BOARDING','IN_TRANSIT'].includes(t.state)) return null;
  const v = VEHICLES[t.vehicle_id];
  return { vehicle:v.name, spot:t.deck_spot, spots:v.deck_spots,
    actions: t.state === 'IN_TRANSIT' ? ['STEER','RING_BELL','LOOK_HORIZON'] : ['RING_BELL'] };
}
function moveOnDeck(store, session_id, deck_spot){
  assertPlayable(store, session_id);
  const t = travelState(store, session_id);
  if (!t || !['BOARDING','IN_TRANSIT'].includes(t.state)) throw new Error('NOT_ABOARD');
  if (!DECK_SPOTS.includes(deck_spot)) throw new Error('UNKNOWN_DECK_SPOT');
  emit(store, session_id, { ...t, deck_spot });
  return { deck_spot };
}
function deckAction(store, session_id, action){ // free play at sea: grants nothing
  const ses = assertPlayable(store, session_id);
  const t = travelState(store, session_id);
  if (!t || t.state !== 'IN_TRANSIT') throw new Error('NOT_IN_TRANSIT');
  if (!DECK_ACTIONS[action]) throw new Error('UNKNOWN_DECK_ACTION');
  if (action === 'STEER' && t.deck_spot !== 'deck_helm') throw new Error('TOO_FAR_AWAY: walk to the wheel');
  return { action, line: DECK_ACTIONS[action], reward:null };
}
function disembark(store, session_id){ // ARRIVED -> ashore; idempotent, passenger-bound
  const ses = assertPlayable(store, session_id);
  const t = travelState(store, session_id);
  if (!t || t.state !== 'ARRIVED') throw new Error('NOT_ARRIVED');
  if (t.passenger && t.passenger !== ses.player_id) throw new Error('WRONG_PASSENGER');
  if (t.disembarked) return { disembarked:true, already:true };
  emit(store, session_id, { ...t, disembarked:true, deck_spot:null });
  return { disembarked:true, ashore:t.destination };
}
function vehicleView(store, session_id){ // the separated state the contract requires
  const t = travelState(store, session_id);
  if (!t) return null;
  return { vehicle:t.vehicle_id, route:t.route_id, origin:t.origin, destination:t.destination,
    passenger:t.passenger ?? null, session:session_id,
    boarding: t.state === 'BOARDING', transit: t.state === 'IN_TRANSIT',
    arrival_authority: t.state === 'ARRIVED', disembarked: !!t.disembarked };
}
function destinationStatus(store, player_id, destination){
  return store.state.destinations?.[`${player_id}:${destination}`]?.status ?? 'RUMORED';
}
module.exports = { VEHICLES, ROUTES, VEHICLE_CONTRACT, DECK_SPOTS, DECK_ACTIONS, travelState, board, depart, setBearing, arrive, returnVoyage, destinationStatus, aboard, moveOnDeck, deckAction, disembark, vehicleView };
