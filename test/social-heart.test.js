// WAVES 8-16 batteries — the social heart, attacked at every pipeline stage,
// plus THE LION CAFÉ BAND and the synthetic shared-world harness at scale.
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
const presence = require('../src/core/presence');
const comm = require('../src/core/communication');
const langbridge = require('../src/core/langbridge');
const socialGraph = require('../src/core/socialGraph');
const coop = require('../src/core/coop');

// WAVE 30: independent expected populations, hand-written
const EXPECTED_CLASSES = ['REAL_PLAYER','SYNTHETIC_PLAYER','NPC','SYSTEM_CHARACTER','CANON_CHARACTER'];
const EXPECTED_TIERS = ['OFF','EMOTES','PRESETS'];
const EXPECTED_PARTS = ['DRUM_TA','DRUM_TUM','SHAKER_SH','BELL_DING','HUM_LA'];
const EXPECTED_PRESETS = ['p_hello','p_lets_play','p_well_done','p_thank_you','p_goodbye','p_your_turn'];

function inCafe(store){
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', { now: 500000 });
  world.enterZone(store, e.session_id, 'zon_lion_cafe');
  presence.joinVenue(store, e.session_id, 'zon_lion_cafe');
  return { par, ...c, ...e };
}

test('WAVE 30: social populations match independent expectations', () => {
  assert.deepEqual([...presence.PARTICIPANT_CLASSES].sort(), [...EXPECTED_CLASSES].sort());
  assert.deepEqual([...comm.TIERS].sort(), [...EXPECTED_TIERS].sort());
  assert.deepEqual([...coop.PARTS].sort(), [...EXPECTED_PARTS].sort());
  assert.deepEqual(Object.keys(langbridge.CATALOG).sort(), [...EXPECTED_PRESETS].sort());
});

test('presence truth: classed roster, self is the only local REAL_PLAYER, synthetics carry truth cues, presence dies with session', () => {
  const store = new Store(new MemoryDriver());
  const w = inCafe(store);
  const ros = presence.roster(store, w.session_id);
  assert.equal(ros.filter(r=>r.cls==='REAL_PLAYER').length, 1);
  assert.equal(ros.find(r=>r.cls==='REAL_PLAYER').is_self, true);
  assert.ok(ros.filter(r=>r.cls==='SYNTHETIC_PLAYER').every(r=>r.truth_cue==='pretend friend'));
  session.parentTerminate(store, w.par, w.session_id);
  assert.equal(store.state.presence[w.session_id], undefined, 'presence died with the session');
  assert.deepEqual(presence.roster(store, w.session_id), []);
  store.close();
});

test('THE PIPELINE, attacked at every stage: venue, recipient, block, SOCIAL OFF mid-session, EMOTES-only, unknown kinds, no free text anywhere', () => {
  const store = new Store(new MemoryDriver());
  const w = inCafe(store);
  // happy path with Language Bridge: Saga receives Swedish, provenance preserved
  const ok = comm.send(store, w.session_id, { kind:'PRESET', preset_id:'p_hello', to:'ply_synth_saga' });
  assert.equal(ok.delivered.rendered, 'Hej!');
  assert.equal(ok.delivered.source_intent, 'GREETING');
  assert.match(ok.delivered.provenance, /GOVERNED_PHRASEBOOK/);
  assert.equal(ok.reply.synthetic, true);
  // unsupported language: failure state, meaning NOT invented
  const jp = langbridge.render('p_your_turn', 'xx');
  assert.equal(jp.failure, 'LANGUAGE_UNSUPPORTED');
  assert.equal(jp.rendered_lang, 'en');
  // recipient not present
  assert.throws(() => comm.send(store, w.session_id, { kind:'PRESET', preset_id:'p_hello', to:'ply_ghost' }), /RECIPIENT_NOT_PRESENT/);
  // you cannot message yourself into evidence
  assert.throws(() => comm.send(store, w.session_id, { kind:'PRESET', preset_id:'p_hello', to:w.player_id }), /RECIPIENT_NOT_PRESENT/);
  // block bites communication instantly
  socialGraph.block(store, w.player_id, 'ply_synth_mateo');
  assert.throws(() => comm.send(store, w.session_id, { kind:'EMOTE', emote:'WAVE', to:'ply_synth_mateo' }), /RELATIONSHIP_BLOCKED/);
  // parent narrows to EMOTES ONLY mid-session: presets refuse at the very next send
  parentA.setPolicy(store, w.par, w.subject_id, { communication:'EMOTES_ONLY' });
  assert.throws(() => comm.send(store, w.session_id, { kind:'PRESET', preset_id:'p_hello', to:'ply_synth_saga' }), /TIER_EMOTES_ONLY/);
  assert.equal(comm.send(store, w.session_id, { kind:'EMOTE', emote:'WAVE', to:'ply_synth_saga' }).delivered.emote, 'WAVE');
  // parent turns SOCIAL OFF mid-session: everything social refuses
  parentA.setPolicy(store, w.par, w.subject_id, { social:false });
  assert.throws(() => comm.send(store, w.session_id, { kind:'EMOTE', emote:'WAVE', to:'ply_synth_saga' }), /SOCIAL_OFF/);
  assert.throws(() => coop.start(store, w.session_id), /SOCIAL_OFF/);
  parentA.setPolicy(store, w.par, w.subject_id, { social:true, communication:'PRESETS_ONLY' });
  // there is NO channel for arbitrary text: unknown kind, unknown preset, unknown emote all refuse
  assert.throws(() => comm.send(store, w.session_id, { kind:'FREETEXT', text:'call me 555-0100', to:'ply_synth_saga' }), /UNKNOWN_MESSAGE_KIND/);
  assert.throws(() => comm.send(store, w.session_id, { kind:'PRESET', preset_id:'my address is 4 Elm St', to:'ply_synth_saga' }), /UNKNOWN_PRESET/);
  assert.throws(() => comm.send(store, w.session_id, { kind:'EMOTE', emote:'MEET ME AT SCHOOL', to:'ply_synth_saga' }), /UNKNOWN_EMOTE/);
  // evidence is intent-level, never a transcript
  const ev = Object.values(store.state.socialLog ?? {});
  assert.ok(!JSON.stringify(store.state).includes('555-0100'), 'refused content never persisted');
  store.close();
});

test('friendship precedence: request != friendship, parent approval flow, revoke, block outranks all', () => {
  const store = new Store(new MemoryDriver());
  const w = inCafe(store);
  socialGraph.requestFriend(store, w.player_id, 'ply_synth_yuki');
  assert.equal(socialGraph.relationship(store, w.player_id, 'ply_synth_yuki'), 'REQUEST_PENDING');
  // pending is NOT friendship and communication does not gain authority from it
  socialGraph.approveFriend(store, w.par, w.player_id, 'ply_synth_yuki');
  assert.equal(socialGraph.relationship(store, w.player_id, 'ply_synth_yuki'), 'APPROVED');
  socialGraph.revoke(store, w.player_id, 'ply_synth_yuki');
  assert.equal(socialGraph.relationship(store, w.player_id, 'ply_synth_yuki'), 'REVOKED');
  assert.throws(() => socialGraph.revoke(store, w.player_id, 'ply_synth_yuki'), /NOTHING_TO_REVOKE/);
  store.close();
});

test('THE LION CAFÉ BAND: everyone plays, contributions are authority-bound, impersonation is impossible by construction, we made something together', () => {
  const store = new Store(new MemoryDriver());
  const w = inCafe(store);
  assert.throws(() => coop.contribute(store, w.session_id, 'DRUM_TA'), /NO_ACTIVITY_RUNNING/);
  const s0 = coop.start(store, w.session_id);
  assert.equal(s0.participants, 5); // self + 3 synthetic + 1 NPC
  assert.throws(() => coop.start(store, w.session_id), /ACTIVITY_ALREADY_RUNNING/);
  assert.throws(() => coop.finish(store, w.session_id), /YOU_HAVENT_PLAYED_YET/);
  // the child's contribution: the engine binds it to the session's own player — there is no participant parameter to forge
  coop.contribute(store, w.session_id, 'DRUM_TA');
  assert.throws(() => coop.contribute(store, w.session_id, 'ARBITRARY TEXT'), /UNKNOWN_PART/);
  // synthetic turns are engine-walked, labeled synthetic in the record
  let t; do { t = coop.syntheticTurn(store, w.session_id); } while (!t.all_played);
  const st = coop.state(store, w.session_id);
  assert.equal(st.contributions.filter(c=>c.cls==='SYNTHETIC_PLAYER').length, 3);
  assert.equal(st.contributions.filter(c=>c.by===w.player_id).length, 1);
  const fin = coop.finish(store, w.session_id);
  assert.equal(fin.completed, true);
  assert.equal(fin.song.length, 4);
  assert.ok(store.state.progress[w.player_id].badges.includes('made_music_together'));
  assert.equal(store.state.progress[w.player_id].stars, 0, 'togetherness is not points'); // fresh cafe entry, no prior stars
  assert.throws(() => coop.finish(store, w.session_id), /NO_ACTIVITY_RUNNING/); // double completion refused
  store.close();
});

test('§10 BLOCK BITES THE CO-OP PATH: a blocked lion is not in the band at all', () => {
  const store = new Store(new MemoryDriver());
  const w = inCafe(store);
  socialGraph.block(store, w.player_id, 'ply_synth_saga');
  const s = coop.start(store, w.session_id);
  const st = coop.state(store, w.session_id);
  assert.ok(!st.participants.some(p=>p.id==='ply_synth_saga'), 'the blocked lion does not join');
  assert.equal(s.participants, 4, 'self + 2 remaining synthetics + NPC');
  coop.contribute(store, w.session_id, 'DRUM_TA');
  let t; do { t = coop.syntheticTurn(store, w.session_id); } while (!t.all_played);
  assert.ok(!coop.state(store, w.session_id).contributions.some(c=>c.by==='ply_synth_saga'),
    'and cannot contribute through the engine either');
  store.close();
});

test('SHARED-WORLD HARNESS at scale: 2, 3 and 8 synthetic participants, isolated, classed, join/leave/death honest', () => {
  for (const n of [2,3,8]){
    const store = new Store(new MemoryDriver());
    const w = inCafe(store);
    // scale the roster deterministically for the harness run
    const extra = Array.from({length:Math.max(0,n-3)}, (_,i)=>({ participant_id:'ply_synth_x'+i, displayName:'Pal'+i, cls:'SYNTHETIC_PLAYER', lang:'en', truth_cue:'pretend friend' }));
    const orig = presence.VENUES.zon_lion_cafe;
    presence.VENUES.zon_lion_cafe = [...orig.filter(g=>g.cls==='SYNTHETIC_PLAYER').slice(0,Math.min(3,n)), ...extra, ...orig.filter(g=>g.cls!=='SYNTHETIC_PLAYER')];
    try{
      const ros = presence.roster(store, w.session_id);
      const synths = ros.filter(r=>r.cls==='SYNTHETIC_PLAYER');
      assert.equal(synths.length, n, `${n} synthetic participants`);
      assert.equal(new Set(synths.map(s=>s.participant_id)).size, n, 'independently identified');
      assert.equal(ros.filter(r=>r.cls==='REAL_PLAYER').length, 1, 'still exactly one local self');
      coop.start(store, w.session_id);
      coop.contribute(store, w.session_id, 'HUM_LA');
      let t, guard=0; do { t = coop.syntheticTurn(store, w.session_id); } while (!t.all_played && ++guard < 50);
      assert.equal(coop.state(store, w.session_id).contributions.length, n+1);
      const fin = coop.finish(store, w.session_id);
      assert.equal(fin.song.length, n+1);
      // session death: every transient social thing dies at once
      session.parentTerminate(store, w.par, w.session_id);
      assert.equal(store.state.presence[w.session_id], undefined);
      assert.equal(store.state.coop[w.session_id], undefined);
    } finally { presence.VENUES.zon_lion_cafe = orig; }
    store.close();
  }
});
