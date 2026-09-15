// F-022 — SYSTEMIC INTERACTION CHAINS.
//
// COMPOSITION COUNT != SYSTEMIC DEPTH. Calling twelve modules proves nothing. A
// link counts only if it genuinely CAUSES or OBSERVES a canonical fact owned by
// a DIFFERENT engine from the link before it — and the measurement runs live
// against a real store rather than reading a diagram.
'use strict';
const KINDS = ['CAUSES','OBSERVES'];
// Each link: which engine owns it, what canonical fact it causes or observes,
// and a live probe that reads the real world.
const CHAINS = {
  chn_voyage: { chain_id:'chn_voyage', title:'A voyage to the Island of Whispers',
    links:[
      { engine:'expedition', kind:'CAUSES',   fact:'expedition is PREPARING',
        probe:(s,ses)=> require('../src/core/expedition').state(s,ses).status === 'PREPARING' },
      { engine:'travel',     kind:'CAUSES',   fact:'a vessel holds this passenger',
        probe:(s,ses)=> require('../src/core/travel').vehicleView(s,ses)?.passenger != null },
      { engine:'worldtime',  kind:'OBSERVES', fact:'weather decides which sea route is open',
        probe:(s,ses)=> require('../src/core/ocean').routes(s,ses).some(r=>r.open) },
      { engine:'ocean',      kind:'CAUSES',   fact:'waypoints were actually sailed',
        probe:(s,ses)=> require('../src/core/ocean').log(s,ses).sailed > 0 },
      { engine:'companions', kind:'OBSERVES', fact:'Coral is present because she was discovered',
        probe:(s,ses)=> require('../src/core/companions').present(s,ses).some(c=>c.lion_id==='col_coral') },
      { engine:'travel',     kind:'CAUSES',   fact:'VISITED is written only on true arrival',
        probe:(s,ses,p)=> require('../src/core/travel').destinationStatus(s,p,'zon_isle_whispers')==='VISITED' },
      { engine:'hq',         kind:'OBSERVES', fact:'Mission HQ reflects the source-owned fact',
        probe:(s,ses)=> require('../src/core/hq').board(s,ses).find(m=>m.id==='msn_isle').status !== 'AVAILABLE' }
    ] }
};
// Measure a chain against a live store. Depth is the number of links whose
// probe is TRUE and whose engine differs from the previous counted link.
function measure(store, session_id, chain_id){
  const chain = CHAINS[chain_id]; if (!chain) throw new Error('UNKNOWN_CHAIN');
  const ses = store.state.sessions[session_id];
  const results = chain.links.map(l => {
    let satisfied = false;
    try { satisfied = !!l.probe(store, session_id, ses?.player_id); } catch(e){ satisfied = false; }
    return { engine:l.engine, kind:l.kind, fact:l.fact, satisfied };
  });
  let depth = 0, lastEngine = null;
  for (const r of results){
    if (!r.satisfied) continue;               // an unmet link is not depth
    if (r.engine === lastEngine) continue;    // the same engine twice is not composition
    depth++; lastEngine = r.engine;
  }
  return { chain_id, title:chain.title, links:results.length,
    links_satisfied:results.filter(r=>r.satisfied).length,
    systemic_depth:depth, distinct_engines:new Set(results.filter(r=>r.satisfied).map(r=>r.engine)).size,
    modules_called:null, // deliberately absent: calling a module is not depth
    results };
}
module.exports = { KINDS, CHAINS, measure };
