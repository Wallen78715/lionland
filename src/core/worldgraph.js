// §004/§038 — canonical world graph. UI must not invent accessible areas. LOCKED means locked.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { assertActive } = require('./session');

const GRAPH = JSON.parse(fs.readFileSync(path.join(__dirname,'../../world/world-graph.json'),'utf8'));

function zones() { return GRAPH.zones.map(z => ({ ...z })); }
function zone(zone_id) { return GRAPH.zones.find(z => z.zone_id === zone_id) ?? null; }

function enterZone(store, session_id, zone_id) {
  const ses = assertActive(store, session_id); // authority at the boundary (§051)
  const z = zone(zone_id);
  if (!z) throw new Error('UNKNOWN_ZONE');
  if (z.state !== 'OPEN') throw new Error(`ZONE_NOT_OPEN: ${z.state}`); // COMING_SOON means not implemented
  const subj = store.state.subjects[ses.subject_id];
  if (!z.age_bands.includes(subj.band) && subj.band !== 'UNKNOWN') throw new Error('AGE_BAND_NOT_PERMITTED');
  if (subj.band === 'UNKNOWN' && z.type !== 'ENTRY') throw new Error('UNKNOWN_BAND_RESTRICTED'); // UNKNOWN stays possible, handled conservatively
  for (const req of z.access.requires) {
    if (req === 'entered_gate' && !(ses.zone_history||[]).includes('zon_lion_gate')) throw new Error('ACCESS_REQUIREMENT_NOT_MET: entered_gate');
  }
  store.emit('ZONE_ENTERED', session_id, ses.player_id, { session_id, zone_id });
  return { zone_id, name: z.name };
}
// §038 — map derives from canonical zone state, per session.
function worldMap(store, session_id) {
  const ses = assertActive(store, session_id);
  const subj = store.state.subjects[ses.subject_id];
  return GRAPH.zones.map(z => ({
    zone_id: z.zone_id, name: z.name, type: z.type,
    status: z.state !== 'OPEN' ? z.state
          : !z.age_bands.includes(subj.band) ? 'LOCKED'
          : z.access.requires.includes('entered_gate') && !(ses.zone_history||[]).includes('zon_lion_gate') ? 'LOCKED'
          : 'AVAILABLE'
  }));
}
module.exports = { zones, zone, enterZone, worldMap };
