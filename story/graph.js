// LL-GAME-001 §29/§39 — CANONICAL STORY GRAPH. work -> act -> sequence -> scene
// -> beat -> choice -> branch -> consequence -> convergence -> ending.
// "Infinite" here means COMBINATORIAL AUTHORED possibility: every reachable
// branch is authored, and nothing generates canon at runtime.
'use strict';
const canon = require('./canon');
const GRAPH_SCHEMA_VERSION = 1;

// The three trilogy works exist as SLOTS. Their content is not present in any
// authorized source available to this build, so the engine holds the shape and
// refuses to invent the substance. (Founder gate: supply the story material.)
const WORKS = {
  wrk_mystery_agency_york: { work_id:'wrk_mystery_agency_york', title:'Mystery Agency York', part:1,
    canon_class:'MASTER_CANON', content_status:'AWAITING_FOUNDER_SOURCE', graph_version:null, acts:[] },
  wrk_the_last_beach:      { work_id:'wrk_the_last_beach', title:'The Last Beach', part:2,
    canon_class:'MASTER_CANON', content_status:'AWAITING_FOUNDER_SOURCE', graph_version:null, acts:[] },
  wrk_from_earth_to_space: { work_id:'wrk_from_earth_to_space', title:'From Earth to Space', part:3,
    canon_class:'MASTER_CANON', content_status:'AWAITING_FOUNDER_SOURCE', graph_version:null, acts:[] },
  // A fixture work with NO relationship to the trilogy, used only to prove the
  // engine. It can never be promoted and never appears to a child.
  wrk_fixture_lanterns: { work_id:'wrk_fixture_lanterns', title:'The Lantern Test (engine fixture)',
    part:null, canon_class:'SYNTHETIC_FIXTURE', content_status:'FIXTURE_COMPLETE',
    graph_version:GRAPH_SCHEMA_VERSION, audience:'ENGINE_TESTS_ONLY',
    perspectives:['psp_finder','psp_keeper'],
    scenes:{
      scn_open:   { scene_id:'scn_open', act:1, requires:[], beats:['bt_arrive'],
        choices:[{ choice_id:'ch_ask', label:'Ask about the lantern', grants_knowledge:['kn_lantern_name'], to:'scn_market' },
                 { choice_id:'ch_watch', label:'Watch quietly', grants_knowledge:['kn_watcher_seen'], to:'scn_market' }] },
      scn_market: { scene_id:'scn_market', act:2, requires:['scn_open'], beats:['bt_crowd'],
        choices:[{ choice_id:'ch_share', label:'Share what you know', requires_knowledge:['kn_lantern_name'],
                   grants_knowledge:['kn_trust'], to:'scn_finale' },
                 { choice_id:'ch_follow', label:'Follow the watcher', requires_knowledge:['kn_watcher_seen'],
                   grants_knowledge:['kn_trail'], to:'scn_finale' },
                 { choice_id:'ch_wait', label:'Wait for morning', grants_knowledge:[], to:'scn_finale' }] },
      scn_finale: { scene_id:'scn_finale', act:3, requires:['scn_market'], beats:['bt_lanterns'], choices:[] }
    },
    endings:[
      { ending_id:'end_together', label:'The lanterns rise together', requires_knowledge:['kn_trust'] },
      { ending_id:'end_trail',    label:'The quiet trail',            requires_knowledge:['kn_trail'] },
      { ending_id:'end_morning',  label:'Morning comes anyway',       requires_knowledge:[] } // always reachable: no dead ends
    ]
  }
};
function work(work_id){ const w = WORKS[work_id]; if (!w) throw new Error('UNKNOWN_WORK'); return w; }
function playable(work_id){
  const w = work(work_id);
  if (w.content_status === 'AWAITING_FOUNDER_SOURCE')
    return { playable:false, reason:'CONTENT_NOT_SUPPLIED',
      message:`${w.title} has no authorized story content in this build. The engine will not invent it.` };
  return { playable:true };
}
// §69 reachability: every ending must be reachable by SOME authored path, and
// every choice must lead somewhere that exists. Computed, never asserted.
function reachability(work_id){
  const w = work(work_id);
  if (!w.scenes) return { scenes:0, endings:0, unreachable_endings:[], dangling_choices:[], paths:0 };
  const dangling = [];
  for (const s of Object.values(w.scenes))
    for (const c of s.choices) if (c.to && !w.scenes[c.to]) dangling.push(c.choice_id);
  // walk every authored path, collecting knowledge sets
  const outcomes = [];
  (function walk(scene_id, knowledge, path){
    const s = w.scenes[scene_id];
    if (!s) return;
    if (s.choices.length === 0){ outcomes.push({ knowledge:new Set(knowledge), path:[...path] }); return; }
    for (const c of s.choices){
      if ((c.requires_knowledge ?? []).some(k=>!knowledge.has(k))) continue;
      const next = new Set(knowledge); for (const k of (c.grants_knowledge ?? [])) next.add(k);
      walk(c.to, next, [...path, c.choice_id]);
    }
  })(Object.values(w.scenes).find(s=>s.requires.length===0).scene_id, new Set(), []);
  const reached = new Set();
  for (const o of outcomes)
    for (const e of w.endings)
      if ((e.requires_knowledge ?? []).every(k=>o.knowledge.has(k))) reached.add(e.ending_id);
  return { scenes:Object.keys(w.scenes).length, endings:w.endings.length, paths:outcomes.length,
    unreachable_endings: w.endings.filter(e=>!reached.has(e.ending_id)).map(e=>e.ending_id),
    dangling_choices: dangling };
}
function catalogue(){ // what a child could be offered: fixtures never appear
  return Object.values(WORKS).filter(w=>w.canon_class !== 'SYNTHETIC_FIXTURE')
    .map(w=>({ work_id:w.work_id, title:w.title, part:w.part, canon_class:w.canon_class,
      content_status:w.content_status, playable: playable(w.work_id).playable }));
}
module.exports = { GRAPH_SCHEMA_VERSION, WORKS, work, playable, reachability, catalogue };
