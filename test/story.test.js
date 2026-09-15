// LL-GAME-001 — canon firewall, story graph, player timelines, story saves.
// Golden + hostile story journeys.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const { FsDriver } = require('../src/core/driver-fs');
const { MemoryDriver } = require('../src/core/driver-memory');
const identity = require('../src/core/identity');
const parentA = require('../src/core/parentAuthority');
const session = require('../src/core/session');
const world = require('../src/core/worldgraph');
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const canon = require('../story/canon');
const graph = require('../story/graph');
const timeline = require('../story/timeline');
const savegame = require('../platform/save');
const DAY = { now: 500000 };

const EXPECTED_CLASSES = ['MASTER_CANON','FOUNDER_APPROVED_CANON','PLAYER_TIMELINE','CREATIVE_PROPOSAL',
  'SYNTHETIC_FIXTURE','DERIVED_VIEW','EXPERIMENTAL_OUTPUT'];
const EXPECTED_WORKS = ['wrk_mystery_agency_york','wrk_the_last_beach','wrk_from_earth_to_space','wrk_fixture_lanterns'];

function child(store, par, name='Nova', age=9){
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  return { ...c, ...e };
}

test('populations: canon classes and registered works match independent lists', () => {
  assert.deepEqual([...canon.CLASSES].sort(), [...EXPECTED_CLASSES].sort());
  assert.deepEqual(Object.keys(graph.WORKS).sort(), [...EXPECTED_WORKS].sort());
  // the three trilogy parts exist as MASTER_CANON slots, in order
  for (const [id, part] of [['wrk_mystery_agency_york',1],['wrk_the_last_beach',2],['wrk_from_earth_to_space',3]]){
    const w = graph.work(id);
    assert.equal(w.canon_class, 'MASTER_CANON');
    assert.equal(w.part, part);
  }
});

test('CANON FIREWALL: nothing promotes itself; only a provenance-bearing Founder decision promotes a proposal', () => {
  // every class that can never become canon
  for (const cls of ['PLAYER_TIMELINE','EXPERIMENTAL_OUTPUT','DERIVED_VIEW','SYNTHETIC_FIXTURE','MASTER_CANON','FOUNDER_APPROVED_CANON']){
    assert.throws(() => canon.promote({ canon_class:cls },
      { actor:'FOUNDER', to:'MASTER_CANON', decision_id:'d', at:'t', source_ref:'s' }), /PROMOTION_FORBIDDEN/, cls);
  }
  const proposal = { canon_class:'CREATIVE_PROPOSAL', title:'an idea' };
  // a proposal still needs a real Founder decision with provenance
  assert.throws(() => canon.promote(proposal, { actor:'BUILDER', to:'FOUNDER_APPROVED_CANON', decision_id:'d', at:'t', source_ref:'s' }), /FOUNDER_APPROVAL_REQUIRED/);
  assert.throws(() => canon.promote(proposal, { actor:'FOUNDER', to:'FOUNDER_APPROVED_CANON' }), /APPROVAL_LACKS_PROVENANCE/);
  assert.throws(() => canon.promote(proposal, { actor:'FOUNDER', to:'MASTER_CANON', decision_id:'d', at:'t', source_ref:'s' }), /PROMOTION_FORBIDDEN/);
  const approved = canon.promote(proposal, { actor:'FOUNDER', to:'FOUNDER_APPROVED_CANON', decision_id:'F-011', at:'2026-09-15', source_ref:'directive' });
  assert.equal(approved.canon_class, 'FOUNDER_APPROVED_CANON');
  assert.equal(approved.provenance.decision_id, 'F-011');
  assert.equal(approved.provenance.promoted_from, 'CREATIVE_PROPOSAL', 'the original class is retained');
  // master canon is read-only to the running game
  assert.throws(() => canon.assertNotMutatingCanon({ canon_class:'MASTER_CANON' }, { any:'edit' }), /READ_ONLY/);
  // an unknown class is treated as experimental, never as canon
  assert.equal(canon.classify({ canon_class:'TOTALLY_MADE_UP' }).canonical, undefined);
  assert.equal(canon.classify({ canon_class:'TOTALLY_MADE_UP' }).class, 'EXPERIMENTAL_OUTPUT');
});

test('CONTENT GATE: the trilogy will not be invented — unsupplied works refuse to start and say so plainly', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = child(store, par);
  for (const id of ['wrk_mystery_agency_york','wrk_the_last_beach','wrk_from_earth_to_space']){
    const p = graph.playable(id);
    assert.equal(p.playable, false);
    assert.equal(p.reason, 'CONTENT_NOT_SUPPLIED');
    assert.match(p.message, /will not invent it/);
    assert.throws(() => timeline.begin(store, w.session_id, { work_id:id, perspective:'anything' }), /STORY_CONTENT_NOT_SUPPLIED/);
    assert.equal(graph.work(id).acts.length, 0, 'no fabricated structure sits in the slot');
  }
  // and the engine fixture never appears in a child's catalogue
  assert.ok(!graph.catalogue().some(x=>x.work_id === 'wrk_fixture_lanterns'));
  store.close();
});

test('GOLDEN STORY JOURNEY: perspective, choices that gate later choices, earned ending, replay as a NEW telling, durable across restart', () => {
  const dir = fs.mkdtempSync('/tmp/ll-story-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const w = child(store, par);
  assert.throws(() => timeline.begin(store, w.session_id, { work_id:'wrk_fixture_lanterns', perspective:'psp_nobody' }), /UNKNOWN_PERSPECTIVE/);
  const t = timeline.begin(store, w.session_id, { work_id:'wrk_fixture_lanterns', perspective:'psp_finder' });
  assert.equal(t.canon_class, 'PLAYER_TIMELINE');
  // at the opening, gated choices are visibly closed rather than silently absent
  const open1 = timeline.available(store, w.session_id, t.timeline_id);
  assert.equal(open1.length, 2);
  assert.ok(open1.every(c=>c.open));
  timeline.choose(store, w.session_id, t.timeline_id, 'ch_ask');
  const open2 = timeline.available(store, w.session_id, t.timeline_id);
  const share = open2.find(c=>c.choice_id==='ch_share');
  const follow = open2.find(c=>c.choice_id==='ch_follow');
  assert.equal(share.open, true, 'asking earned the knowledge that opens sharing');
  assert.equal(follow.open, false, 'watching was not done, so the trail is closed — choices have consequence');
  assert.throws(() => timeline.choose(store, w.session_id, t.timeline_id, 'ch_follow'), /CHOICE_NOT_OPEN/);
  assert.throws(() => timeline.choose(store, w.session_id, t.timeline_id, 'ch_ask'), /UNKNOWN_CHOICE/); // not in this scene
  timeline.choose(store, w.session_id, t.timeline_id, 'ch_share');
  // endings: only what was earned
  const eligible = timeline.eligibleEndings(store, w.session_id, t.timeline_id).map(e=>e.ending_id);
  assert.deepEqual(eligible.sort(), ['end_morning','end_together']);
  assert.throws(() => timeline.finish(store, w.session_id, t.timeline_id, 'end_trail'), /ENDING_NOT_EARNED/);
  const fin = timeline.finish(store, w.session_id, t.timeline_id, 'end_together');
  assert.equal(fin.canon_class, 'PLAYER_TIMELINE');
  assert.match(fin.note, /stays exactly as it was written/);
  assert.equal(store.state.progress[w.player_id].stars, 0, 'a story is a memory, not a payout');
  assert.ok(store.state.progress[w.player_id].badges.includes('story_told'));
  assert.equal(timeline.finish(store, w.session_id, t.timeline_id, 'end_together').already, true);
  assert.throws(() => timeline.choose(store, w.session_id, t.timeline_id, 'ch_wait'), /TIMELINE_ALREADY_ENDED/);
  // replay from the other perspective is a NEW telling; the first is untouched
  const t2 = timeline.replay(store, w.session_id, t.timeline_id, { perspective:'psp_keeper' });
  assert.notEqual(t2.timeline_id, t.timeline_id);
  assert.equal(timeline.state(store, w.session_id, t.timeline_id).ending, 'end_together');
  assert.equal(timeline.state(store, w.session_id, t2.timeline_id).ending, null);
  timeline.choose(store, w.session_id, t2.timeline_id, 'ch_watch');
  timeline.choose(store, w.session_id, t2.timeline_id, 'ch_follow');
  assert.deepEqual(timeline.eligibleEndings(store, w.session_id, t2.timeline_id).map(e=>e.ending_id).sort(), ['end_morning','end_trail']);
  timeline.finish(store, w.session_id, t2.timeline_id, 'end_trail');
  assert.equal(timeline.myTimelines(store, w.player_id).length, 2, 'two tellings, both kept');
  // restart: both tellings survive exactly, and no story grant is duplicated
  const grants = Object.keys(store.state.progress[w.player_id].grants).length;
  session.parentTerminate(store, par, w.session_id);
  store.close(); store = new Store(new FsDriver(dir));
  assert.equal(timeline.myTimelines(store, w.player_id).length, 2);
  assert.equal(Object.keys(store.state.progress[w.player_id].grants).length, grants);
  store.close();
});

test('HOSTILE STORY JOURNEY: cross-child timelines, forged endings, version drift, dead session', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const a = child(store, par, 'Nova', 9);
  const b = child(store, par, 'Miro', 7);
  const t = timeline.begin(store, a.session_id, { work_id:'wrk_fixture_lanterns', perspective:'psp_finder' });
  // a sibling cannot see, read, choose in or finish another child's telling
  assert.throws(() => timeline.state(store, b.session_id, t.timeline_id), /UNKNOWN_TIMELINE/);
  assert.throws(() => timeline.choose(store, b.session_id, t.timeline_id, 'ch_ask'), /UNKNOWN_TIMELINE/);
  assert.throws(() => timeline.finish(store, b.session_id, t.timeline_id, 'end_morning'), /UNKNOWN_TIMELINE/);
  assert.equal(timeline.myTimelines(store, b.player_id).length, 0);
  // an ending cannot be taken before the story is at an ending
  assert.throws(() => timeline.finish(store, a.session_id, t.timeline_id, 'end_morning'), /STORY_NOT_AT_AN_ENDING/);
  // a forged choice id and a forged ending id both refuse
  assert.throws(() => timeline.choose(store, a.session_id, t.timeline_id, 'ch_i_win'), /UNKNOWN_CHOICE/);
  timeline.choose(store, a.session_id, t.timeline_id, 'ch_watch');
  timeline.choose(store, a.session_id, t.timeline_id, 'ch_wait');
  assert.throws(() => timeline.finish(store, a.session_id, t.timeline_id, 'end_invented'), /ENDING_NOT_EARNED/);
  // §44: a save bound to another graph version refuses rather than reinterpreting
  const base = savegame.write(['{}'], { platform_user:'pu_1' });
  const bound = savegame.bindStory(base, { work_id:'wrk_fixture_lanterns', graph_version:1, timeline_id:t.timeline_id });
  assert.equal(savegame.checkStoryBinding(bound, 1).ok, true);
  const drift = savegame.checkStoryBinding(bound, 2);
  assert.equal(drift.ok, false);
  assert.equal(drift.failure, 'STORY_GRAPH_VERSION_MISMATCH');
  assert.match(drift.message, /will not reinterpret your choices/);
  // §44 in the ENGINE, not only the save: a telling recorded under an older
  // graph version refuses to continue rather than reinterpreting its choice ids
  const rec = store.state.timelines[`${a.player_id}:timeline:${t.timeline_id}`];
  store.emit('TIMELINE_EVENT', t.timeline_id, a.player_id, {
    key:`${a.player_id}:timeline:${t.timeline_id}`, rec:{ ...rec, graph_version: 0, ending:null, scene:'scn_market' } });
  assert.throws(() => timeline.choose(store, a.session_id, t.timeline_id, 'ch_wait'), /GRAPH_VERSION_MISMATCH/);
  store.emit('TIMELINE_EVENT', t.timeline_id, a.player_id, { key:`${a.player_id}:timeline:${t.timeline_id}`, rec });

  // a dead session tells no stories
  session.parentTerminate(store, par, a.session_id);
  assert.throws(() => timeline.choose(store, a.session_id, t.timeline_id, 'ch_wait'), /SESSION_NOT_ACTIVE/);
  assert.throws(() => timeline.begin(store, a.session_id, { work_id:'wrk_fixture_lanterns', perspective:'psp_finder' }), /SESSION_NOT_ACTIVE/);
  store.close();
});

test('§69 REACHABILITY: every authored ending is reachable and no choice leads nowhere', () => {
  const r = graph.reachability('wrk_fixture_lanterns');
  assert.deepEqual(r.unreachable_endings, [], 'an unreachable ending is authored content nobody can ever see');
  assert.deepEqual(r.dangling_choices, [], 'a choice that leads nowhere is a broken promise');
  assert.ok(r.paths >= r.endings, 'at least as many authored paths as endings');
  assert.ok(r.scenes > 0);
});
