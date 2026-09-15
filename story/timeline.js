// LL-GAME-001 §29/§31/§34/§35 — PLAYER TIMELINES. A child's run through a work
// is a PLAYER_TIMELINE: durable, isolated, replayable — and permanently unable
// to become canon. Choices have honest consequence: knowledge gates later
// choices and decides which authored endings are eligible.
'use strict';
const { assertPlayable } = require('../src/core/session');
const graph = require('./graph');
const canon = require('./canon');

function key(player_id, timeline_id){ return `${player_id}:timeline:${timeline_id}`; }
function rec(store, player_id, timeline_id){ return store.state.timelines?.[key(player_id, timeline_id)] ?? null; }
function emit(store, player_id, timeline_id, r){
  store.emit('TIMELINE_EVENT', timeline_id, player_id, { key:key(player_id, timeline_id), rec:r });
}
function begin(store, session_id, { work_id, perspective, timeline_id }){
  const ses = assertPlayable(store, session_id);
  const w = graph.work(work_id);
  const p = graph.playable(work_id);
  if (!p.playable) throw new Error(`STORY_CONTENT_NOT_SUPPLIED: ${p.message}`);
  if (!(w.perspectives ?? []).includes(perspective)) throw new Error('UNKNOWN_PERSPECTIVE');
  const id = timeline_id ?? `tl_${ses.player_id}_${Object.keys(store.state.timelines ?? {}).length + 1}`;
  if (rec(store, ses.player_id, id)) throw new Error('TIMELINE_ALREADY_EXISTS');
  const opening = Object.values(w.scenes).find(s => s.requires.length === 0);
  emit(store, ses.player_id, id, { timeline_id:id, work_id, perspective,
    canon_class:'PLAYER_TIMELINE', graph_version:w.graph_version,
    scene:opening.scene_id, knowledge:[], choices:[], ending:null, owner:ses.player_id });
  return { timeline_id:id, scene:opening.scene_id, perspective, canon_class:'PLAYER_TIMELINE' };
}
function state(store, session_id, timeline_id){
  const ses = assertPlayable(store, session_id);
  const r = rec(store, ses.player_id, timeline_id);
  if (!r) throw new Error('UNKNOWN_TIMELINE'); // another child's timeline is simply not here
  return r;
}
function available(store, session_id, timeline_id){
  const r = state(store, session_id, timeline_id);
  const w = graph.work(r.work_id);
  const scene = w.scenes[r.scene];
  const known = new Set(r.knowledge);
  return scene.choices.map(c => ({ choice_id:c.choice_id, label:c.label,
    open: (c.requires_knowledge ?? []).every(k => known.has(k)) }));
}
function choose(store, session_id, timeline_id, choice_id){
  const ses = assertPlayable(store, session_id);
  const r = state(store, session_id, timeline_id);
  if (r.ending) throw new Error('TIMELINE_ALREADY_ENDED');
  const w = graph.work(r.work_id);
  if (r.graph_version !== w.graph_version) throw new Error('GRAPH_VERSION_MISMATCH'); // §44: never silently reinterpret
  const scene = w.scenes[r.scene];
  const c = scene.choices.find(x => x.choice_id === choice_id);
  if (!c) throw new Error('UNKNOWN_CHOICE');                       // no choice from another scene
  const known = new Set(r.knowledge);
  if ((c.requires_knowledge ?? []).some(k => !known.has(k))) throw new Error('CHOICE_NOT_OPEN'); // consequence is real
  for (const k of (c.grants_knowledge ?? [])) known.add(k);
  const next = { ...r, scene:c.to, knowledge:[...known], choices:[...r.choices, choice_id] };
  emit(store, ses.player_id, timeline_id, next);
  return { scene:next.scene, learned:c.grants_knowledge ?? [], choices_made:next.choices.length };
}
// §35: endings are AUTHORED and eligibility is earned. Nothing is generated.
function eligibleEndings(store, session_id, timeline_id){
  const r = state(store, session_id, timeline_id);
  const w = graph.work(r.work_id);
  const known = new Set(r.knowledge);
  return w.endings.filter(e => (e.requires_knowledge ?? []).every(k => known.has(k)))
    .map(e => ({ ending_id:e.ending_id, label:e.label }));
}
function finish(store, session_id, timeline_id, ending_id){
  const ses = assertPlayable(store, session_id);
  const r = state(store, session_id, timeline_id);
  if (r.ending) return { already:true, ending:r.ending };
  const w = graph.work(r.work_id);
  const scene = w.scenes[r.scene];
  if (scene.choices.length > 0) throw new Error('STORY_NOT_AT_AN_ENDING');
  const eligible = eligibleEndings(store, session_id, timeline_id).map(e => e.ending_id);
  if (!eligible.includes(ending_id)) throw new Error('ENDING_NOT_EARNED');
  emit(store, ses.player_id, timeline_id, { ...r, ending:ending_id });
  // A finished story is a memory, not a payout: no stars, no currency, no rank.
  store.emit('PROGRESS_GRANTED', ses.player_id, 'system', { player_id:ses.player_id,
    grant_id:`grant_${ses.player_id}_story_${r.work_id}`, stars:0, badge:'story_told' });
  return { ending:ending_id, canon_class:'PLAYER_TIMELINE',
    note:'This is your telling of it. The original story stays exactly as it was written.' };
}
// §45 chapter select / replay: a NEW timeline, never an edit of the old one.
function replay(store, session_id, timeline_id, { perspective }){
  const r = state(store, session_id, timeline_id);
  return begin(store, session_id, { work_id:r.work_id, perspective: perspective ?? r.perspective });
}
function myTimelines(store, player_id){
  return Object.values(store.state.timelines ?? {}).filter(t => t.owner === player_id);
}
module.exports = { begin, state, available, choose, eligibleEndings, finish, replay, myTimelines };
