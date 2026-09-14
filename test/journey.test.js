// §036/§071 — composed first-playable journey across identity, parent authority,
// world, Captain, mission, communication, progression. Synthetic users only.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { Store } = require('../src/core/store');
const identity = require('../src/core/identity');
const parent = require('../src/core/parentAuthority');
const session = require('../src/core/session');
const world = require('../src/core/worldgraph');
const captain = require('../src/core/captain');
const avatar = require('../src/core/avatar');
const mission = require('../src/core/mission');
const cafe = require('../src/core/cafe');

const tmp = () => fs.mkdtempSync('/tmp/ll-'); // §053 isolated roots

test('first playable journey: gate → captain → square → mission → café → progress', () => {
  const store = new Store(tmp());
  const par = parent.createParent(store);
  const { subject_id, player_id, band } = identity.createChildSubject(store, { displayName:'Nora', age:8 });
  assert.equal(band, 'MIDDLE');
  parent.linkParent(store, par, subject_id);
  avatar.saveAvatar(store, player_id, { fur:'golden', mane:'wild', outfit:'explorer', accessory:'scarf', expression:'curious' }, 'SE');
  const ses = session.startSession(store, subject_id, player_id);
  world.enterZone(store, ses, 'zon_lion_gate');
  const greet = captain.interact(store, ses, 'GREETING');
  assert.match(greet.text, /Captain Commander/);
  assert.equal(greet.authority, 'SCRIPTED_CATALOG');
  world.enterZone(store, ses, 'zon_captain_square');
  const map = world.worldMap(store, ses);
  assert.equal(map.find(z=>z.zone_id==='zon_math_mountain').status, 'AVAILABLE');
  assert.equal(map.find(z=>z.zone_id==='zon_science_lab').status, 'COMING_SOON'); // §038 honest
  world.enterZone(store, ses, 'zon_math_mountain');
  const m = mission.startMission(store, ses, 'msn_first_adventure');
  assert.equal(m.status, 'ACTIVE');
  const wrong = mission.answer(store, ses, 'msn_first_adventure', 99);
  assert.equal(wrong.correct, false);
  const win = mission.answer(store, ses, 'msn_first_adventure', 3);
  assert.equal(win.correct, true);
  world.enterZone(store, ses, 'zon_lion_cafe');
  const room = cafe.enterCafe(store, ses);
  assert.ok(room.guests.every(g=>g.synthetic===true)); // §060 labeled synthetic
  const msg = cafe.sendPreset(store, ses, 'p_hello', 'ply_synth_amira');
  assert.equal(msg.receiver_language, 'ar'); // §013 language bridge
  const prog = store.state.progress[player_id];
  assert.equal(prog.stars, 3);
  assert.ok(prog.badges.includes('first_explorer'));
  store.close();
});

test('§057 idempotency: repeated mission completion grants reward once', () => {
  const store = new Store(tmp());
  const par = parent.createParent(store);
  const { subject_id, player_id } = identity.createChildSubject(store, { displayName:'Idem', age:8 });
  parent.linkParent(store, par, subject_id);
  const ses = session.startSession(store, subject_id, player_id);
  world.enterZone(store, ses, 'zon_lion_gate');
  world.enterZone(store, ses, 'zon_math_mountain');
  mission.startMission(store, ses, 'msn_first_adventure');
  mission.answer(store, ses, 'msn_first_adventure', 3);
  const again = mission.startMission(store, ses, 'msn_first_adventure');
  assert.equal(again.already, true);
  // Even a forced duplicate grant event is idempotent at the reducer:
  store.emit('PROGRESS_GRANTED', player_id, 'system', { player_id, grant_id:`grant_${player_id}_msn_first_adventure`, stars:3, badge:'first_explorer' });
  assert.equal(store.state.progress[player_id].stars, 3);
  store.close();
});

test('§055 restart: state survives replay from event log', () => {
  const dir = tmp();
  let store = new Store(dir);
  const par = parent.createParent(store);
  const { subject_id, player_id } = identity.createChildSubject(store, { displayName:'Rex', age:5 });
  parent.linkParent(store, par, subject_id);
  const ses = session.startSession(store, subject_id, player_id);
  world.enterZone(store, ses, 'zon_lion_gate');
  world.enterZone(store, ses, 'zon_math_mountain');
  mission.startMission(store, ses, 'msn_first_adventure');
  mission.answer(store, ses, 'msn_first_adventure', 3); // EARLY band answer
  store.close();
  store = new Store(dir); // restart + replay
  assert.equal(store.state.progress[player_id].stars, 3);
  assert.equal(store.state.sessions[ses].zone_id, 'zon_math_mountain');
  store.close();
});
