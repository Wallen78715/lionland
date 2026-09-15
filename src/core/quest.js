// LL-METAVERSE-002 GAP B — QUEST ENGINE 2.0. A reusable canonical quest graph
// above individual content. The Secret of the Starlight is PROJECTED through
// this engine (its 002E authority is untouched — no migration, no behaviour
// change), and a clearly-labelled SYNTHETIC_FIXTURE quest proves the generic
// machinery (prerequisites, branching, retry, evidence) without inventing canon.
'use strict';
const { assertPlayable } = require('./session');

const QUESTS = {
  qst_starlight: {
    quest_id:'qst_starlight', title:'The Secret of the Starlight',
    provenance:'FOUNDER_APPROVED_CANON', version:2, kind:'PROJECTED',
    delegate:'adventure', // authority stays in the adventure engine
    prerequisites:[{ type:'COLLECTION', lion_id:'col_lumen' }],
    stages:['stg_flicker','stg_bridge','stg_wonderlab']
  },
  qst_fixture_paths: {
    quest_id:'qst_fixture_paths', title:'Two Ways Round the Rock',
    provenance:'SYNTHETIC_FIXTURE', version:1, kind:'NATIVE',
    availability:'TEST_FIXTURE_ONLY', // never offered to a child
    prerequisites:[{ type:'BADGE', badge:'first_explorer' }],
    stages:{
      s_start:  { stage_id:'s_start',  requires:[],          next:['s_left','s_right'] }, // a real branch
      s_left:   { stage_id:'s_left',   requires:['s_start'], next:['s_end'] },
      s_right:  { stage_id:'s_right',  requires:['s_start'], next:['s_end'] },
      s_end:    { stage_id:'s_end',    requires:['s_left','s_right'], requires_any:true, next:[] }
    },
    entry:'s_start', terminal:'s_end',
    reward:{ grant_suffix:'fixture_paths', stars:0, badge:null }
  }
};
function key(p, q){ return `${p}:quest:${q}`; }
function rec(store, player_id, quest_id){ return store.state.quests?.[key(player_id, quest_id)] ?? null; }

function prerequisitesMet(store, ses, q){
  for (const pre of q.prerequisites ?? []){
    if (pre.type === 'COLLECTION'){
      if (!require('./collection').discovered(store, ses.player_id, pre.lion_id)) return false;
    } else if (pre.type === 'BADGE'){
      if (!(store.state.progress?.[ses.player_id]?.badges ?? []).includes(pre.badge)) return false;
    } else if (pre.type === 'QUEST'){
      if (state(store, ses.session_id ?? null, pre.quest_id)?.status !== 'COMPLETED') return false;
    } else return false; // unknown prerequisite type: doubt withholds
  }
  return true;
}
function state(store, session_id, quest_id){
  const ses = assertPlayable(store, session_id);
  const q = QUESTS[quest_id]; if (!q) throw new Error('UNKNOWN_QUEST');
  if (q.kind === 'PROJECTED'){
    // read-through projection: the delegate remains the single authority
    const d = require('./'+q.delegate);
    const s = d.state(store, session_id);
    return { quest_id, title:q.title, provenance:q.provenance, version:q.version,
      status:s.status, stage:s.stage ?? null, projected_from:q.delegate };
  }
  const r = rec(store, ses.player_id, quest_id);
  const available = prerequisitesMet(store, ses, q);
  return { quest_id, title:q.title, provenance:q.provenance, version:q.version,
    status: r?.status ?? (available ? 'AVAILABLE' : 'LOCKED'),
    stage: r?.stage ?? null, cleared: r?.cleared ?? [], attempts: r?.attempts ?? 0 };
}
function start(store, session_id, quest_id){
  const ses = assertPlayable(store, session_id);
  const q = QUESTS[quest_id]; if (!q) throw new Error('UNKNOWN_QUEST');
  if (q.kind === 'PROJECTED') throw new Error('PROJECTED_QUEST_STARTS_VIA_DELEGATE');
  if (!prerequisitesMet(store, ses, q)) throw new Error('PREREQUISITES_NOT_MET');
  if (rec(store, ses.player_id, quest_id)) throw new Error('QUEST_ALREADY_STARTED');
  emit(store, ses, quest_id, { status:'STARTED', stage:q.entry, cleared:[], attempts:0 });
  return { started:quest_id, stage:q.entry };
}
function emit(store, ses, quest_id, r){
  store.emit('QUEST_EVENT', quest_id, ses.player_id, { key:key(ses.player_id, quest_id), rec:r });
}
function stageAllowed(q, r, stage_id){
  const st = q.stages[stage_id]; if (!st) return false;
  if (st.requires.length === 0) return true;
  return st.requires_any ? st.requires.some(x=>r.cleared.includes(x))
                         : st.requires.every(x=>r.cleared.includes(x));
}
function clearStage(store, session_id, quest_id, stage_id, evidence){
  const ses = assertPlayable(store, session_id);
  const q = QUESTS[quest_id]; if (!q || q.kind !== 'NATIVE') throw new Error('UNKNOWN_QUEST');
  const r = rec(store, ses.player_id, quest_id); if (!r || r.status !== 'STARTED') throw new Error('QUEST_NOT_STARTED');
  if (!stageAllowed(q, r, stage_id)) throw new Error('STAGE_PREREQUISITES_NOT_MET'); // no stage skipping
  if (r.cleared.includes(stage_id)) return { already:true, cleared:r.cleared };
  if (!evidence || evidence.ok !== true){ // retry is free, completion is not
    emit(store, ses, quest_id, { ...r, attempts:r.attempts+1 });
    return { cleared:false, retry:true, attempts:r.attempts+1 };
  }
  const cleared = [...r.cleared, stage_id];
  const done = stage_id === q.terminal;
  emit(store, ses, quest_id, { ...r, stage: done ? q.terminal : stage_id, cleared, status: done ? 'COMPLETED' : 'STARTED' });
  if (done){
    store.emit('PROGRESS_GRANTED', ses.player_id, 'system', { player_id:ses.player_id,
      grant_id:`grant_${ses.player_id}_${q.reward.grant_suffix}`, stars:q.reward.stars, badge:q.reward.badge });
  }
  return { cleared:true, stage_id, completed:done, path:cleared };
}
function catalogue(store, session_id){ // what a CHILD may see: fixtures never appear
  return Object.values(QUESTS).filter(q=>q.availability !== 'TEST_FIXTURE_ONLY')
    .map(q=>({ quest_id:q.quest_id, title:q.title, provenance:q.provenance,
               status: state(store, session_id, q.quest_id).status }));
}
module.exports = { QUESTS, state, start, clearStage, catalogue, prerequisitesMet };
