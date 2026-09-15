// LL-F-002C §1/§2 — LION COLLECTION ENGINE. The player's avatar and collectible
// lions are different concepts: MY LION is a body; a DISCOVERED LION is a friend
// in the collection. Grants happen only here. No gambling mechanics exist.
'use strict';
const LIONS = {
  col_lumen: {
    lion_id:'col_lumen', archetype:'STAR_LION', asset:'dev_svg_lumen',
    origin:'Born where the Star Bridge touches the sky', discovery_class:'HIDDEN_WORLD',
    story:'Lumen only appears to explorers who repair what is broken. It hums old counting songs.',
    learning_association:'MATHEMATICS', abilities:['GLOW','COUNT_ALONG'],
    unlock_conditions:{ mission:'msn_first_adventure' },
    provenance:'FOUNDER_APPROVED_CANON', version:1, availability:'DISCOVERABLE',
    interaction_capabilities:['GREET','PLAY']
  },
  col_coral: {
    lion_id:'col_coral', archetype:'HARBOR_LION', asset:'dev_svg_coral',
    origin:'Sleeps under the tall ships of Adventure Harbor', discovery_class:'HIDDEN_WORLD',
    story:'Coral collects lost buttons and true stories from every shore. It smells like salt and sunshine.',
    learning_association:'GEOGRAPHY', abilities:['SPLASH'],
    unlock_conditions:{ zone_open:'zon_adventure_harbor' },
    provenance:'FOUNDER_APPROVED_CANON', discovery_mechanics:'FOUNDER_APPROVED_CANON (F-007)',
    version:1, availability:'DISCOVERABLE',
    interaction_capabilities:['GREET']
  },
  col_boreas: {
    lion_id:'col_boreas', archetype:'POLAR_LION', asset:'dev_svg_boreas',
    origin:'Somewhere past the northern mist', discovery_class:'HORIZON',
    story:'???', learning_association:null, abilities:[],
    unlock_conditions:{ concept:'con_polar_world' },
    provenance:'FOUNDER_APPROVED_CONCEPT', version:1, availability:'CONCEPT_ONLY',
    interaction_capabilities:[]
  }
};
function liondex(store, player_id){
  const owned = store.state.collections[player_id] ?? {};
  return Object.values(LIONS).map(l => {
    const st = owned[l.lion_id]?.state ?? 'UNDISCOVERED';
    if (st === 'DISCOVERED') return { lion_id:l.lion_id, state:'DISCOVERED', name:displayName(l.lion_id),
      archetype:l.archetype, story:l.story, origin:l.origin, abilities:l.abilities,
      learning_association:l.learning_association, discovered_at: owned[l.lion_id].at };
    // undiscovered: silhouette — no story, no fabricated location, honest availability
    return { lion_id:l.lion_id, state:'UNDISCOVERED', silhouette:true,
      availability:l.availability, hint: l.availability==='DISCOVERABLE' ? 'Something is waiting in Lion Land...' :
        l.availability==='LOCKED' ? 'A place must open first.' : 'Just a story for now.' };
  });
}
function displayName(lion_id){ return { col_lumen:'Lumen', col_coral:'Coral', col_boreas:'Boreas' }[lion_id] ?? lion_id; }
function grantDiscovery(store, session_id, lion_id){ // called ONLY by the discovery engine
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state!=='ACTIVE') throw new Error('SESSION_NOT_ACTIVE');
  const lion = LIONS[lion_id];
  if (!lion) throw new Error('UNKNOWN_COLLECTIBLE');
  if (lion.availability !== 'DISCOVERABLE') throw new Error('NOT_DISCOVERABLE');
  const owned = store.state.collections[ses.player_id] ?? {};
  if (owned[lion_id]?.state === 'DISCOVERED') return { lion_id, already:true }; // idempotent
  store.emit('COLLECTION_EVENT', lion_id, ses.player_id, { player_id: ses.player_id, lion_id, state:'DISCOVERED' });
  return { lion_id, already:false, name: displayName(lion_id) };
}
function discovered(store, player_id, lion_id){ return (store.state.collections[player_id]??{})[lion_id]?.state === 'DISCOVERED'; }
module.exports = { LIONS, liondex, grantDiscovery, discovered, displayName };
