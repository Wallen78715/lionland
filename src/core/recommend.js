// §076 — Captain's recommendations optimize for learning value + variety within
// age band and parent policy. NEVER for maximum screen time.
'use strict';
const education = require('./education');
function recommendNext(store, session_id){
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state!=='ACTIVE') throw new Error('SESSION_NOT_ACTIVE');
  const band = store.state.subjects[ses.subject_id].band;
  const done = new Set(Object.entries(store.state.missions)
    .filter(([k,v]) => k.startsWith(ses.player_id+':') && v.status==='COMPLETED')
    .map(([k]) => k.split(':')[1]));
  const acts = education.listActivities().filter(a => a.age_bands.includes(band) || band==='UNKNOWN');
  const doneDomains = new Set(acts.filter(a=>done.has('msn_'+a.activity_id) || done.has(a.activity_id)).map(a=>a.domain));
  // variety first: prefer an untried domain; then lowest difficulty
  const untried = acts.filter(a => !doneDomains.has(a.domain));
  const pool = (untried.length? untried : acts).sort((x,y)=>x.difficulty-y.difficulty);
  const pick = pool[0] ?? null;
  return pick ? { activity_id: pick.activity_id, domain: pick.domain,
    reason: untried.length? 'NEW_DOMAIN_VARIETY' : 'CONTINUE_PRACTICE' } : null;
}
module.exports = { recommendNext };
