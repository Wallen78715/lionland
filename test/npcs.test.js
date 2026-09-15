// F-020 — NPC SOCIETY. Inhabitants, not vending machines; memories, not scores.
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
const move = require('../src/core/movement');
const { interact } = require('../src/core/interact');
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const npcs = require('../src/core/npcs');
const presence = require('../src/core/presence');
const T = { MORNING:100000, DAY:500000, EVENING:950000, NIGHT:1300000 };

function resident(store, par, name='Nova', age=9){
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'happy' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', { now:T.DAY });
  return { ...c, ...e };
}

test('populations: every inhabitant is classed NPC or BACKGROUND_CHARACTER, lives somewhere, and works', () => {
  assert.deepEqual([...npcs.CLASSES].sort(), ['BACKGROUND_CHARACTER','NPC']);
  const all = Object.values(npcs.NPCS);
  assert.ok(all.length >= 5, 'the kingdom has people in it');
  for (const n of all){
    assert.ok(npcs.CLASSES.includes(n.cls), n.npc_id+' is classed');
    assert.notEqual(n.cls, 'REAL_PLAYER');
    assert.ok(n.home && n.job, n.npc_id+' lives somewhere and does something');
    for (const phase of ['MORNING','DAY','EVENING','NIGHT'])
      assert.ok(n.routine[phase], n.npc_id+' is somewhere at '+phase);
    for (const k of Object.keys(n.notices ?? {}))
      assert.ok(npcs.NOTICEABLE[k], n.npc_id+' notices only real world facts: '+k);
  }
  // the engine cannot emit REAL_PLAYER for an inhabitant, anywhere
  const src = fs.readFileSync('src/core/npcs.js','utf8').replace(/\/\/.*$/gm,'');
  assert.ok(!/REAL_PLAYER/.test(src), 'no code path can class an inhabitant as a real player');
});

test('NEVER FABRICATE LIVE PRESENCE: pretend people are counted as pretend, and real players are zero', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = resident(store, par);
  const present = npcs.here(store, w.session_id, T.DAY);
  assert.ok(present.length >= 1, 'the square is not empty at midday');
  for (const p of present){
    assert.equal(p.synthetic, true);
    assert.equal(p.is_real_child, false);
    assert.equal(p.live_children_here, null, 'the engine never reports a count of live children');
    assert.notEqual(p.participant_class, 'REAL_PLAYER');
  }
  const c = npcs.census();
  assert.equal(c.real_players, 0);
  assert.equal(c.live_children, null);
  assert.match(c.note, /no networked players at all/);
  // and the social presence engine still reports exactly one real player: the child
  world.enterZone(store, w.session_id, 'zon_lion_cafe');
  presence.joinVenue(store, w.session_id, 'zon_lion_cafe');
  const roster = presence.roster(store, w.session_id);
  assert.equal(roster.filter(r=>r.cls === 'REAL_PLAYER').length, 1);
  assert.equal(roster.find(r=>r.cls === 'REAL_PLAYER').is_self, true);
  store.close();
});

test('THEY KEEP HOURS: an inhabitant is where their routine says, and nowhere else', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = resident(store, par);
  // the lamplighter is at the gate in the morning and the square by day
  world.enterZone(store, w.session_id, 'zon_lion_gate');
  assert.ok(npcs.here(store, w.session_id, T.MORNING).some(n=>n.npc_id==='npc_lamplighter'));
  assert.ok(!npcs.here(store, w.session_id, T.DAY).some(n=>n.npc_id==='npc_lamplighter'));
  world.enterZone(store, w.session_id, 'zon_captain_square', { now:T.DAY });
  assert.ok(npcs.here(store, w.session_id, T.DAY).some(n=>n.npc_id==='npc_lamplighter'));
  // talking to someone who is not here is refused rather than conjuring them
  assert.throws(() => npcs.talk(store, w.session_id, 'npc_keeper', T.DAY), /NOT_HERE_RIGHT_NOW/);
  assert.throws(() => npcs.talk(store, w.session_id, 'npc_invented', T.DAY), /UNKNOWN_NPC/);
  // routines are deterministic: the same hour always gives the same street
  assert.deepEqual(npcs.here(store, w.session_id, T.DAY), npcs.here(store, w.session_id, T.DAY));
  store.close();
});

test('RELATIONSHIP WITHOUT REPUTATION: they remember what you DID, and there is no number anywhere', () => {
  const dir = fs.mkdtempSync('/tmp/ll-npc-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const w = resident(store, par);
  // first meeting: a greeting, and nothing noticed yet
  const first = npcs.talk(store, w.session_id, 'npc_lamplighter', T.DAY);
  assert.equal(first.participant_class, 'NPC');
  assert.deepEqual(first.remembers, []);
  for (const k of ['reputation','score','level','standing','popularity','grants','stars'])
    assert.equal(first[k], null, 'no '+k+' exists on an inhabitant\u2019s reply');
  assert.match(first.note, /what you did here, not what you are like/);
  // do something real in the world, then come back
  world.enterZone(store, w.session_id, 'zon_math_mountain');
  move.walkTo(store, w.session_id, 'spot_bridge');
  interact(store, w.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  world.enterZone(store, w.session_id, 'zon_captain_square', { now:T.DAY });
  const second = npcs.talk(store, w.session_id, 'npc_lamplighter', T.DAY);
  assert.deepEqual(second.remembers, ['bridge_mended']);
  assert.match(second.says, /bridge is shining again/);
  // the stored memory is a list of world facts, never a rating
  const rel = npcs.relationship(store, w.session_id, 'npc_lamplighter');
  assert.deepEqual(rel.remembers, ['bridge_mended']);
  assert.equal(rel.reputation, null);
  assert.equal(rel.rank, null);
  assert.ok(!JSON.stringify(store.state.npcs).match(/reputation|score|level|standing|popular|rating/i),
    'nothing numeric about a child is stored anywhere in the society');
  // and they grant nothing: the world is unchanged by a conversation
  const before = JSON.stringify(store.state.progress ?? {});
  npcs.talk(store, w.session_id, 'npc_lamplighter', T.DAY);
  assert.equal(JSON.stringify(store.state.progress ?? {}), before, 'inhabitants react; engines award');
  // durable across restart
  session.parentTerminate(store, par, w.session_id);
  store.close(); store = new Store(new FsDriver(dir));
  assert.deepEqual(store.state.npcs[`${w.player_id}:npcs`].npc_lamplighter.remembers, ['bridge_mended']);
  store.close();
});

test('BOUNDED KNOWLEDGE: an inhabitant knows only the child in front of them', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const a = resident(store, par, 'Nova', 9);
  const b = resident(store, par, 'Miro', 6);
  // A mends the bridge; B has not
  world.enterZone(store, a.session_id, 'zon_math_mountain');
  move.walkTo(store, a.session_id, 'spot_bridge');
  interact(store, a.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  world.enterZone(store, a.session_id, 'zon_captain_square', { now:T.DAY });
  assert.deepEqual(npcs.noticed(store, a.session_id, 'npc_lamplighter'), ['bridge_mended']);
  assert.deepEqual(npcs.noticed(store, b.session_id, 'npc_lamplighter'), [],
    "the lamplighter cannot see another child's world");
  npcs.talk(store, a.session_id, 'npc_lamplighter', T.DAY);
  const bSees = npcs.talk(store, b.session_id, 'npc_lamplighter', T.DAY);
  assert.deepEqual(bSees.remembers, []);
  assert.deepEqual(npcs.relationship(store, b.session_id, 'npc_lamplighter').remembers, []);
  // parent authority and session death apply here as everywhere
  parentA.setPolicy(store, par, a.subject_id, { play:false });
  assert.throws(() => npcs.talk(store, a.session_id, 'npc_lamplighter', T.DAY), /PLAY_NOT_PERMITTED/);
  parentA.setPolicy(store, par, a.subject_id, { play:true });
  session.parentTerminate(store, par, a.session_id);
  assert.throws(() => npcs.here(store, a.session_id, T.DAY), /SESSION_NOT_ACTIVE/);
  store.close();
});
