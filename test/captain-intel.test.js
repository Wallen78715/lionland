// LL-X LAB-001 / xp_captain. He is someone standing there, not a model of you.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const { MemoryDriver } = require('../src/core/driver-memory');
const identity = require('../src/core/identity');
const parentA = require('../src/core/parentAuthority');
const world = require('../src/core/worldgraph');
const move = require('../src/core/movement');
const { interact } = require('../src/core/interact');
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const garden = require('../src/core/garden');
const captain = require('../xlab/captain');
const registry = require('../xlab/registry');
const DAY = { now: 500000 };

function child(store){
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:9 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  return { par, ...c, ...e };
}

test('the card claims no child modelling, and the module proves it statically', () => {
  assert.equal(registry.complete('xp_captain').complete, true);
  const card = registry.card('xp_captain');
  assert.ok(card.non_claims.includes('it does not detect struggling'));
  assert.match(card.counterfactual_control, /differing only in whether a door is open/);
  // STATIC PROOF: the module contains no machinery for measuring a child
  const raw = fs.readFileSync('xlab/captain.js','utf8');
  // Strip comments AND explicit-absence declarations (`frustration:null`) before
  // scanning: a field that exists to assert something is absent is not the
  // machinery for producing it. This is the fourth time in this programme that a
  // scan has flagged a prohibition as a violation; the habit is now automatic.
  const code = raw.replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n')
    .replace(/\w+\s*:\s*null/g,'ABSENT');
  for (const rx of [/attempts?\s*\+\+/, /fail(ure)?_?count/i, /struggl/i, /frustrat/i, /Date\.now\(\)\s*-/,
                    /setTimeout/, /retry_count/, /difficulty/i, /skill/i])
    assert.ok(!rx.test(code), 'no child-measuring machinery: '+rx);
  // and the fields that would hold such a thing are present and null
  const store = new Store(new MemoryDriver());
  const w = child(store);
  const s = captain.situation(store, w.session_id);
  for (const k of ['measured_child','attempts','failures','time_spent','frustration']) assert.equal(s[k], null);
  store.close();
});

test('NEGATIVE CONTROL: a Captain who knows nothing offers only his greeting', () => {
  const store = new Store(new MemoryDriver());
  const w = child(store);
  // standing in the square having done nothing: no situation, no claim
  const o = captain.offer(store, w.session_id);
  assert.equal(o.says, captain.GENERIC);
  assert.equal(o.situation, null);
  assert.equal(o.justified_by, null);
  assert.equal(o.solves_it, false);
  assert.equal(o.grants, null);
  store.close();
});

test('THE COUNTERFACTUAL: same child, same spot — the offer changes only when the WORLD changes', () => {
  const store = new Store(new MemoryDriver());
  const w = child(store);
  const before = captain.offer(store, w.session_id);
  assert.equal(before.situation, null, 'nothing to say yet');
  // change the world: mend the bridge, find Lumen, which opens the lab door
  world.enterZone(store, w.session_id, 'zon_math_mountain');
  move.walkTo(store, w.session_id, 'spot_bridge');
  interact(store, w.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  // at the mountain he can speak to what he witnessed, if he witnessed it
  const atMountain = captain.offer(store, w.session_id, { told:['f_bridge_repaired'] });
  assert.equal(atMountain.situation, 'sit_bridge_mended');
  assert.equal(atMountain.justified_by, 'f_bridge_repaired');
  assert.match(atMountain.says, /You mended that/);
  // the SAME child in the SAME spot with the world unchanged but nothing told
  const untold = captain.offer(store, w.session_id);
  assert.notEqual(untold.situation, 'sit_bridge_mended',
    'he will not mention what he has no source for — the knowledge boundary holds inside the offer');
  // and a world-state situation needs no knowledge at all: plant something
  world.enterZone(store, w.session_id, 'zon_captain_square', DAY);
  world.enterZone(store, w.session_id, 'zon_health_garden');
  move.walkTo(store, w.session_id, 'spot_plots');
  const emptyGarden = captain.offer(store, w.session_id);
  assert.equal(emptyGarden.situation, null, 'an empty garden gives him nothing to say');
  garden.plant(store, w.session_id, 'plot_1', 'seed_sunfruit');
  const grown = captain.offer(store, w.session_id);
  assert.equal(grown.situation, 'sit_garden_growing');
  assert.equal(grown.justified_by, 'WORLD_STATE');
  assert.match(grown.says, /still be growing tomorrow/);
  // the world drove that, not a profile: nothing about the child changed
  assert.equal(captain.situation(store, w.session_id).measured_child, null);
  store.close();
});

test('HE SUGGESTS, HE DOES NOT ASSIGN OR SOLVE — and help never escalates', () => {
  const store = new Store(new MemoryDriver());
  const w = child(store);
  for (const s of captain.SITUATIONS){
    assert.ok(!/the answer is|press |type |it is \d/i.test(s.offer), s.id+' must not solve it');
  }
  const o = captain.offer(store, w.session_id);
  assert.equal(o.required, false);
  assert.equal(o.deadline, null);
  assert.equal(o.streak, null);
  // and the same must hold for a REAL matched offer, not just the greeting —
  // an offer he actually wants to make is exactly where a deadline would creep in
  world.enterZone(store, w.session_id, 'zon_health_garden');
  move.walkTo(store, w.session_id, 'spot_plots');
  garden.plant(store, w.session_id, 'plot_1', 'seed_moonmelon');
  const real = captain.offer(store, w.session_id);
  assert.equal(real.situation, 'sit_garden_growing', 'a genuine offer, not the fallback');
  assert.equal(real.required, false);
  assert.equal(real.deadline, null);
  assert.equal(real.streak, null);
  assert.equal(real.measured_child, null);
  assert.equal(real.grants, null);
  // and a knowledge-justified offer too, which is a different branch entirely
  world.enterZone(store, w.session_id, 'zon_captain_square', DAY);
  world.enterZone(store, w.session_id, 'zon_math_mountain');
  move.walkTo(store, w.session_id, 'spot_bridge');
  interact(store, w.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  const known = captain.offer(store, w.session_id, { told:['f_bridge_repaired'] });
  assert.equal(known.situation, 'sit_bridge_mended');
  assert.equal(known.required, false);
  assert.equal(known.deadline, null);
  assert.equal(known.streak, null);
  assert.equal(known.measured_child, null);
  // help comes when asked, points at a direction, and is identical every time
  const first = captain.helpWith(store, w.session_id, 'tower');
  assert.equal(first.gave_answer, false);
  assert.equal(first.escalated, false);
  assert.equal(first.after_failures, null);
  for (let i=0;i<10;i++){
    const again = captain.helpWith(store, w.session_id, 'tower');
    assert.equal(again.says, first.says, 'the tenth ask gets the same answer, without a sigh');
    assert.equal(again.escalated, false);
  }
  assert.match(first.note, /without a sigh/);
  // an unknown topic offers the menu rather than inventing advice
  const unknown = captain.helpWith(store, w.session_id, 'how_to_win');
  assert.equal(unknown.gave_answer, false);
  assert.match(unknown.says, /Ask me about/);
  store.close();
});

test('AUTHORITY: he offers nothing while play is off, and nothing at all to a dead session', () => {
  const store = new Store(new MemoryDriver());
  const w = child(store);
  parentA.setPolicy(store, w.par, w.subject_id, { play:false });
  assert.throws(() => captain.offer(store, w.session_id), /PLAY_NOT_PERMITTED/);
  assert.throws(() => captain.situation(store, w.session_id), /PLAY_NOT_PERMITTED/);
  assert.throws(() => captain.helpWith(store, w.session_id, 'tower'), /PLAY_NOT_PERMITTED/);
  parentA.setPolicy(store, w.par, w.subject_id, { play:true });
  require('../src/core/session').parentTerminate(store, w.par, w.session_id);
  assert.throws(() => captain.offer(store, w.session_id), /SESSION_NOT_ACTIVE/);
  store.close();
});
