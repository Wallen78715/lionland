// WAVES 22/28/29 — family isolation at scale, concurrency/ordering contention,
// and the malformed/hostile input campaign.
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
const wardrobe = require('../src/core/wardrobe');
const entry = require('../src/core/entry');
const mission = require('../src/core/mission');
const discovery = require('../src/core/discovery');
const collection = require('../src/core/collection');
const garden = require('../src/core/garden');
const inventory = require('../src/core/inventory');
const workshop = require('../src/core/workshop');
const presence = require('../src/core/presence');
const comm = require('../src/core/communication');
const coop = require('../src/core/coop');
const spine = require('../src/core/interaction');
const socialGraph = require('../src/core/socialGraph');
const DAY = { now: 500000 };

function kid(store, par, name, age){
  const c = identity.createChildSubject(store, { displayName:name, age });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  return { ...c, ...e };
}

test('W22 FAMILY OF FOUR: every durable subsystem stays player-scoped, and parent policy is scoped to the right child', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const [a,b,c,d] = [kid(store,par,'Nova',9), kid(store,par,'Miro',6), kid(store,par,'Zara',11), kid(store,par,'Tuk',7)];
  // A earns everything earnable
  world.enterZone(store, a.session_id, 'zon_math_mountain');
  move.walkTo(store, a.session_id, 'spot_bridge'); interact(store, a.session_id, 'obj_star_bridge','PLACE_STARS',{value:3});
  move.walkTo(store, a.session_id, 'spot_summit'); discovery.attempt(store, a.session_id, 'disc_lumen', 8);
  world.enterZone(store, a.session_id, 'zon_world_explorer');
  mission.startMission(store, a.session_id, 'msn_explorer_KE'); mission.answer(store, a.session_id, 'msn_explorer_KE','Africa');
  wardrobe.equip(store, a.subject_id, a.player_id, 'acc_scarf_of_stars');
  world.enterZone(store, a.session_id, 'zon_health_garden'); move.walkTo(store, a.session_id, 'spot_plots');
  garden.plant(store, a.session_id, 'plot_1', 'seed_sunfruit'); garden.water(store, a.session_id, 'plot_1');
  world.enterZone(store, a.session_id, 'zon_lion_cafe'); move.walkTo(store, a.session_id, 'spot_table');
  workshop.save(store, a.session_id, { pieces:[{component_id:'cmp_star',x:0,y:0}], title_words:['Starry'] });
  // every sibling sees NOTHING of it
  for (const other of [b,c,d]){
    assert.equal(collection.discovered(store, other.player_id, 'col_lumen'), false, 'collection');
    assert.equal((store.state.progress[other.player_id]?.badges ?? []).length, 0, 'badges');
    assert.deepEqual(inventory.owned(store, other.player_id), [], 'items');
    assert.deepEqual(workshop.mine(store, other.player_id), [], 'creations');
    assert.equal(store.state.avatars[other.player_id].equipped?.accessory, undefined, 'equipment');
    world.enterZone(store, other.session_id, 'zon_health_garden');
    move.walkTo(store, other.session_id, 'spot_plots');
    assert.ok(garden.plots(store, other.player_id).every(p=>p.empty), 'garden plots');
    assert.equal(store.state.objects[`${other.player_id}:obj_star_bridge`]?.state ?? 'BROKEN', 'BROKEN', 'world object state');
  }
  // TWO GUARDIANS: policy scope must follow the SUBJECT, not "some link".
  // (A single-guardian family cannot observe this — the first link is coincidentally correct.)
  world.enterZone(store, a.session_id, 'zon_captain_square', DAY);
  const par2 = parentA.createParent(store);
  const other = kid(store, par2, 'Iris', 8);
  parentA.setPolicy(store, par2, other.subject_id, { play:false });
  assert.throws(() => move.walkTo(store, other.session_id, 'spot_fountain'), /PLAY_NOT_PERMITTED/);
  assert.ok(move.walkTo(store, a.session_id, 'spot_fountain'), 'other guardian\'s restriction must not touch this family');
  // and the wrong guardian cannot set policy for a child that is not theirs
  assert.throws(() => parentA.setPolicy(store, par2, a.subject_id, { play:false }), /UNAUTHORIZED/);
  assert.ok(move.walkTo(store, a.session_id, 'spot_captain'));

  // TWO EARNERS: both A and C earn progression, so a reducer that writes to
  // "the first progress record" can no longer look correct by coincidence.
  world.enterZone(store, c.session_id, 'zon_math_mountain');
  move.walkTo(store, c.session_id, 'spot_bridge');
  interact(store, c.session_id, 'obj_star_bridge','PLACE_STARS',{value:3});
  assert.ok(store.state.progress[c.player_id].stars > 0, 'C earned their own stars');
  assert.notEqual(store.state.progress[a.player_id].stars, undefined);
  const aStars = store.state.progress[a.player_id].stars;
  world.enterZone(store, c.session_id, 'zon_world_explorer');
  mission.startMission(store, c.session_id, 'msn_explorer_KE');
  mission.answer(store, c.session_id, 'msn_explorer_KE','Africa');
  assert.equal(store.state.progress[a.player_id].stars, aStars, "C's earnings never land in A's progress");
  assert.ok(store.state.progress[c.player_id].badges.includes('first_explorer'));
  assert.equal(store.state.progress[b.player_id] === undefined || store.state.progress[b.player_id].stars === 0, true, 'non-earning sibling has no progress record at all');

  // one child cannot dress another child's lion
  assert.throws(() => wardrobe.equip(store, b.subject_id, a.player_id, 'acc_scarf_of_stars'), /UNAUTHORIZED/);
  assert.throws(() => avatar.saveAvatarAuthorized(store, b.subject_id, a.player_id, { fur:'night', mane:'wild', outfit:'artist', accessory:'none', expression:'happy' }, null), /UNAUTHORIZED/);
  // parent policy scoping: restricting Miro leaves the others untouched
  world.enterZone(store, b.session_id, 'zon_captain_square', DAY);
  world.enterZone(store, c.session_id, 'zon_captain_square', DAY);
  world.enterZone(store, d.session_id, 'zon_captain_square', DAY);
  parentA.setPolicy(store, par, b.subject_id, { play:false });
  assert.throws(() => move.walkTo(store, b.session_id, 'spot_fountain'), /PLAY_NOT_PERMITTED/);
  assert.ok(move.walkTo(store, c.session_id, 'spot_captain'), 'sibling unaffected');
  assert.ok(move.walkTo(store, d.session_id, 'spot_telescope'), 'sibling unaffected');
  store.close();
});

test('W28 CONCURRENCY: contended pairs resolve with deterministic precedence, never double-award, never half-state', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const a = kid(store, par, 'Nova', 9);
  // discover + duplicate discover interleaved
  world.enterZone(store, a.session_id, 'zon_math_mountain');
  move.walkTo(store, a.session_id, 'spot_bridge'); interact(store, a.session_id, 'obj_star_bridge','PLACE_STARS',{value:3});
  move.walkTo(store, a.session_id, 'spot_summit');
  const d1 = discovery.attempt(store, a.session_id, 'disc_lumen', 8);
  const d2 = discovery.attempt(store, a.session_id, 'disc_lumen', 8);
  assert.equal(d1.correct && d2.correct, true);
  assert.equal(d2.grant.already, true);
  assert.equal(store.state.progress[a.player_id].badges.filter(x=>x==='first_explorer').length, 1, 'no double award');
  // equip + revoke: policy revocation wins at the next boundary
  wardrobe.equip(store, a.subject_id, a.player_id, 'acc_scarf_of_stars');
  parentA.setPolicy(store, par, a.subject_id, { play:false });
  assert.throws(() => move.walkTo(store, a.session_id, 'spot_bridge'), /PLAY_NOT_PERMITTED/);
  assert.equal(store.state.avatars[a.player_id].equipped.accessory, 'acc_scarf_of_stars', 'durable equipment unaffected by play policy');
  parentA.setPolicy(store, par, a.subject_id, { play:true });
  // approve + block: block wins and bites communication
  world.enterZone(store, a.session_id, 'zon_lion_cafe');
  presence.joinVenue(store, a.session_id, 'zon_lion_cafe');
  socialGraph.requestFriend(store, a.player_id, 'ply_synth_saga');
  socialGraph.approveFriend(store, par, a.player_id, 'ply_synth_saga');
  socialGraph.block(store, a.player_id, 'ply_synth_saga');
  assert.equal(socialGraph.relationship(store, a.player_id, 'ply_synth_saga'), 'BLOCKED');
  assert.throws(() => comm.send(store, a.session_id, { kind:'EMOTE', emote:'WAVE', to:'ply_synth_saga' }), /RELATIONSHIP_BLOCKED/);
  // leave + contribute: session death mid-coop discards transient participation, keeps nothing half-done
  coop.start(store, a.session_id); coop.contribute(store, a.session_id, 'DRUM_TA');
  session.parentTerminate(store, par, a.session_id);
  assert.equal(store.state.coop[a.session_id], undefined);
  assert.equal((store.state.progress[a.player_id].badges ?? []).includes('made_music_together'), false, 'no half-completion award');
  store.close();
});

test('W29 MALFORMED INPUT: nulls, wrong types, oversized, unicode, control chars, extreme numbers — refused calmly, nothing persisted', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const a = kid(store, par, 'Nova', 9);
  const snapshot = JSON.stringify(store.state);
  const junk = [null, undefined, 0, -1, 1e308, -1e308, NaN, '', ' ', '\u0000', '\uFFFF', '../../etc/passwd',
                'A'.repeat(10000), {}, [], true, '<script>alert(1)</script>', 'spot_captain\u0000evil'];
  for (const j of junk){
    // movement targets
    const r = spine.act(store, a.session_id, { verb:'WALK', target:j });
    assert.equal(r.refused, true, 'walk to '+String(j).slice(0,12));
    assert.ok(r.child_line.length > 0);
    // object ids and verbs
    assert.equal(spine.act(store, a.session_id, { verb:'USE', target:j, object_verb:'OPEN' }).refused, true);
    assert.equal(spine.act(store, a.session_id, { verb:'INSPECT', target:j }).refused, true);
    assert.equal(spine.act(store, a.session_id, { verb:'EMOTE', emote:j }).refused, true);
    // garden/workshop shapes
    assert.throws(() => workshop.validate([{component_id:j,x:0,y:0}], ['Sunny']));
    if (!Number.isInteger(j) || j < 0 || j >= workshop.GRID.w) assert.throws(() => workshop.validate([{component_id:'cmp_star',x:j,y:0}], ['Sunny']), /OFF_GRID/);
    assert.throws(() => workshop.validate([{component_id:'cmp_star',x:0,y:0}], [j]));
  }
  // malformed verbs themselves
  for (const v of [null, 42, {}, 'walk', 'WALK ', 'WALK;DROP']) {
    assert.equal(spine.act(store, a.session_id, { verb:v, target:'spot_captain' }).reason_code, 'UNKNOWN_VERB');
  }
  assert.equal(JSON.stringify(store.state), snapshot, 'hostile input changed NOTHING in canonical state');
  store.close();
});

test('W29b EVENT LOG HOSTILITY: unknown types, malformed payloads, truncation — never silently "repaired" into plausible truth', () => {
  const dir = fs.mkdtempSync('/tmp/ll-logattack-');
  let store = new Store(new FsDriver(dir));
  const par = parentA.createParent(store);
  const a = kid(store, par, 'Nova', 9);
  world.enterZone(store, a.session_id, 'zon_math_mountain');
  move.walkTo(store, a.session_id, 'spot_bridge');
  interact(store, a.session_id, 'obj_star_bridge','PLACE_STARS',{value:3});
  store.close();
  const logPath = require('path').join(dir, fs.readdirSync(dir).find(f=>f.endsWith('.jsonl')));
  const lines = fs.readFileSync(logPath,'utf8').split('\n').filter(Boolean);
  // unknown event type is REJECTED loudly, not absorbed
  fs.writeFileSync(logPath, [...lines, JSON.stringify({ type:'TOTALLY_UNKNOWN_EVENT', payload:{ player_id:a.player_id, stars:9999 } })].join('\n')+'\n');
  assert.throws(() => new Store(new FsDriver(dir)), /UNKNOWN_EVENT_TYPE/);
  // W29b hardening proof: a refused replay must NOT strand the writer lock —
  // otherwise one corrupt line makes the world permanently unopenable.
  assert.equal(fs.existsSync(require('path').join(dir,'WRITER.lock')), false, 'lock released after refused replay');
  // truncated final line: dropped as unparseable-or-rejected, never half-applied
  fs.writeFileSync(logPath, lines.join('\n') + '\n' + lines[lines.length-1].slice(0, 40));
  let truncated = null, truncErr = null;
  try { truncated = new Store(new FsDriver(dir)); } catch(e){ truncErr = e; }
  assert.ok(truncErr || truncated, 'truncation either refuses or ignores the partial line — never invents');
  if (truncated){
    // whatever it reconstructed, it must not have invented progression beyond the intact prefix
    assert.equal(truncated.state.objects[`${a.player_id}:obj_star_bridge`]?.state ?? 'BROKEN', 'REPAIRED');
    truncated.close();
  }
  // restore the good log and prove it still replays truthfully
  fs.writeFileSync(logPath, lines.join('\n')+'\n');
  store = new Store(new FsDriver(dir));
  assert.equal(store.state.objects[`${a.player_id}:obj_star_bridge`].state, 'REPAIRED');
  store.close();
});
