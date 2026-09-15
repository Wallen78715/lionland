// §008/§009 — spatial world model: regions, adjacency, landmarks, per-player
// discovery. Availability truth composed from zone state + player history.
'use strict';
const SPACE = require('../../world/world-space.json');
const { zone, zoneState } = require('./worldgraph');

function adjacency(){
  const adj = {};
  for (const [a,b] of SPACE.paths){ (adj[a]=adj[a]||[]).push(b); (adj[b]=adj[b]||[]).push(a); }
  return adj;
}
function place(zone_id){ return SPACE.places.find(p=>p.zone_id===zone_id) ?? null; }
function neighbors(zone_id){ return adjacency()[zone_id] ?? []; }
// §009 truthful composite status for a player's map
function spatialMap(store, session_id){
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state!=='ACTIVE') throw new Error('SESSION_NOT_ACTIVE');
  const visited = new Set(ses.zone_history || []);
  const subj = store.state.subjects[ses.subject_id];
  const placesOut = SPACE.places.map(p => {
    const z = zoneState(store, p.zone_id);
    let status;
    if (z.state !== 'OPEN') status = z.state;                       // COMING_SOON honest
    else if (visited.has(p.zone_id)) status = 'DISCOVERED';
    else if (!z.age_bands.includes(subj.band) && subj.band!=='UNKNOWN') status = 'LOCKED';
    else status = 'OPEN';
    return { zone_id:p.zone_id, name:z.name, region:p.region, coords:p.coords,
             landmark:p.landmark, status, here: ses.zone_id===p.zone_id };
  });
  // §15/§16: secrets stay hidden until canonically revealed — record existence never reveals
  const secrets = [];
  const adv = store.state.adventures[`${ses.player_id}:adv_starlight`];
  if (adv?.status === 'COMPLETED') secrets.push({ secret_id:'sec_starlight_door', name:'The Starlight Door',
    state:'VISIBLE', note:'Revealed by The Secret of the Starlight. Not yet enterable.' });
  return { regions: SPACE.regions, places: placesOut, paths: SPACE.paths, secrets,
           horizon: SPACE.horizon_concepts.map(c=>({ ...c })) }; // CONCEPT_ONLY stays labeled
}
module.exports = { spatialMap, neighbors, place, SPACE };
