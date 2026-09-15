// F-022 — OCEAN DEPTH, built on the transport/travel substrate rather than
// beside it.
//
// THE OCEAN IS A PLACE, NOT A LOADING SCREEN.
// A VOYAGE MUST BE EXPERIENCED TO COUNT AS A VOYAGE: landfall by this path
// requires that the waypoints were actually sailed, in order.
//
// WEATHER CHANGES WHAT IS ADVISABLE, NEVER WHETHER A CHILD CAN ARRIVE. The
// direct route is open in every condition. Misty weather closes the long
// northern route only — which is a choice made poorer, never a door shut.
// Authority stays where it already lives: this module ends every arrival in
// expedition.arriveIsland, which ends in travel.arrive.
'use strict';
const { assertPlayable } = require('./session');
const worldtime = require('./worldtime');
const travel = require('./travel');

const SEA_ROUTES = {
  sea_direct: { route_id:'sea_direct', name:'the direct crossing', bearing:'EAST',
    waypoints:['wp_harbour_mouth','wp_open_water','wp_isle_approach'],
    weather_closed:[], line:'Straight out past the headland and east until the island shows.' },
  sea_north:  { route_id:'sea_north', name:'the long northern reach', bearing:'EAST',
    waypoints:['wp_harbour_mouth','wp_north_reef','wp_open_water','wp_isle_approach'],
    weather_closed:['MISTY'], line:'Longer, colder, and it passes the reef where things wash up.' }
};
const WAYPOINTS = {
  wp_harbour_mouth:{ id:'wp_harbour_mouth', sees:'The harbour shrinks behind you until the bell is just a glint.' },
  wp_open_water:   { id:'wp_open_water', sees:'No land in any direction. The Wavesong feels much smaller out here.' },
  wp_north_reef:   { id:'wp_north_reef', sees:'Pale water over rock, and something tangled in the weed.',
    discovery:{ id:'dsc_reef_flotsam', name:'a float of green glass', provenance:'LION_LAND_STORY' } },
  wp_isle_approach:{ id:'wp_isle_approach', sees:'The island stands up out of the sea, closer than you expected.' }
};
// A VOYAGE DOES NOT OUTLIVE ITS SESSION. Ocean state is keyed by SESSION, exactly
// as travel is, and dies with it through the 002I transient-death invariant.
// Found in the Grand Kingdom Journey: it was keyed by player and survived, which
// would have meant a child returning days later to a half-finished crossing.
function key(session_id){ return session_id; }
function state(store, session_id){
  assertPlayable(store, session_id);
  return store.state.ocean?.[key(session_id)] ?? { route:null, sailed:[], found:[] };
}
function emit(store, session_id, rec){ store.emit('OCEAN_EVENT', 'ocean', session_id, { key:key(session_id), rec }); }
function atSea(store, session_id){
  const ses = assertPlayable(store, session_id);
  const t = travel.travelState(store, session_id);
  if (!t || t.state !== 'IN_TRANSIT') throw new Error('NOT_AT_SEA');
  return ses;
}
// Route choice, with weather as advice rather than a wall.
function routes(store, session_id, now = Date.now()){
  assertPlayable(store, session_id);
  const wx = worldtime.weather(now);
  return Object.values(SEA_ROUTES).map(r => ({ route_id:r.route_id, name:r.name, line:r.line,
    legs:r.waypoints.length, open: !r.weather_closed.includes(wx),
    closed_by: r.weather_closed.includes(wx) ? wx : null,
    note: r.weather_closed.includes(wx) ? 'The reef is invisible in this. Captain says not today.' : null }));
}
function setRoute(store, session_id, route_id, now = Date.now()){
  const ses = atSea(store, session_id);
  const r = SEA_ROUTES[route_id]; if (!r) throw new Error('UNKNOWN_SEA_ROUTE');
  const wx = worldtime.weather(now);
  if (r.weather_closed.includes(wx)) throw new Error('ROUTE_CLOSED_BY_WEATHER');
  emit(store, session_id, { ...state(store, session_id), route:route_id, sailed:[] });
  return { route:r.name, legs:r.waypoints.length, first:WAYPOINTS[r.waypoints[0]].sees,
    captain:'Good choice. Hold her steady and tell me what you see.' };
}
// Sailing a leg. This is the part that makes it a voyage.
function sail(store, session_id){
  const ses = atSea(store, session_id);
  const st = state(store, session_id);
  if (!st.route) throw new Error('NO_ROUTE_CHOSEN');
  const r = SEA_ROUTES[st.route];
  const next = r.waypoints[st.sailed.length];
  if (!next) return { done:true, line:'The island is right there. You can make landfall whenever you like.' };
  const wp = WAYPOINTS[next];
  const found = wp.discovery && !st.found.includes(wp.discovery.id) ? wp.discovery : null;
  emit(store, session_id, { ...st, sailed:[...st.sailed, next],
    found: found ? [...st.found, found.id] : st.found });
  return { waypoint:next, sees:wp.sees, legs_sailed:st.sailed.length + 1, of:r.waypoints.length,
    found: found ? { ...found, stars:null } : null,
    coral: found ? require('./companions').line('col_coral','nav_right') : null };
}
// Landfall. The voyage must have been sailed; then the ISLAND's own authority
// decides, through the engines that already own it.
function makeLandfall(store, session_id){
  const ses = atSea(store, session_id);
  const st = state(store, session_id);
  if (!st.route) throw new Error('NO_ROUTE_CHOSEN');
  const r = SEA_ROUTES[st.route];
  const remaining = r.waypoints.filter(w => !st.sailed.includes(w));
  if (remaining.length)
    throw new Error(`VOYAGE_NOT_SAILED: ${remaining.length} of ${r.waypoints.length} legs still ahead`);
  const arrived = require('./expedition').arriveIsland(store, session_id); // authority stays there
  return { ...arrived, sailed:r.waypoints.length, route:r.name, fabricated:false,
    line:'The Wavesong noses in until the hull touches sand. You are here because you sailed here.' };
}
function log(store, session_id){
  const st = state(store, session_id);
  const r = st.route ? SEA_ROUTES[st.route] : null;
  return { route:r?.name ?? null, sailed:st.sailed.length, of:r?.waypoints.length ?? null,
    found:st.found, can_make_landfall: !!r && st.sailed.length === r.waypoints.length };
}
module.exports = { SEA_ROUTES, WAYPOINTS, state, routes, setRoute, sail, makeLandfall, log };
