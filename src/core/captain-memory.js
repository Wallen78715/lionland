// §040 — Captain world memory: explicit classes, derived from governed world
// progress only, expires with its sources. No behavioral profiling.
'use strict';
const { MISSIONS } = require('./mission');
const CLASSES = ['PLACES_DISCOVERED','MISSIONS_COMPLETED','BADGES_EARNED','LIONS_DISCOVERED']; // closed list — no mystery classes
function captainMemory(store, session_id){
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state!=='ACTIVE') throw new Error('SESSION_NOT_ACTIVE');
  const visited = [...new Set(ses.zone_history||[])];
  const completed = Object.entries(store.state.missions)
    .filter(([k,v]) => k.startsWith(ses.player_id+':') && v.status==='COMPLETED')
    .map(([k]) => k.split(':')[1]);
  const prog = store.state.progress[ses.player_id] || { badges:[] };
  const lions = Object.entries(store.state.collections[ses.player_id]||{}).filter(([,v])=>v.state==='DISCOVERED').map(([k])=>k);
  return { classes: CLASSES, PLACES_DISCOVERED: visited, MISSIONS_COMPLETED: completed, BADGES_EARNED: prog.badges, LIONS_DISCOVERED: lions,
           derivation:'DERIVED from session zone_history + mission/progress state; expires with those sources (§040)' };
}
function memoryLine(store, session_id){
  const m = captainMemory(store, session_id);
  if (m.LIONS_DISCOVERED.includes('col_lumen')) return 'Lumen the Star Lion still hums about the day you found it!';
  if (m.MISSIONS_COMPLETED.includes('msn_first_adventure')) return 'You repaired the Star Bridge — I still see it shining!';
  const explored = m.MISSIONS_COMPLETED.filter(x=>x.startsWith('msn_explorer_')).length;
  if (explored >= 2) return `You have discovered ${explored} countries already, little explorer!`;
  if (explored === 1) return 'You found your first country on the great globe!';
  if (m.PLACES_DISCOVERED.length > 2) return 'You are getting to know Lion Land so well!';
  return null; // nothing to remember yet — silence is honest
}
module.exports = { captainMemory, memoryLine, CLASSES };
