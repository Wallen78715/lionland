// WAVE 5 — THE TOWER'S THREE WAYS UP, EACH PROVEN ALONE.
//
// A mutant that broke ONE route survived the kingdom journey, because the
// journey climbs using all three and the tower is deliberately redundant. That
// redundancy is a feature — a child who cannot solve a riddle can still search —
// but it means each route must be proven on its own or two could quietly break.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { loadClient } = require('./helpers/client-harness.js');
const tower = require('../src/core/tower');

function childInTower(){
  const c = loadClient();
  c.ui.newExplorer();
  c.document.getElementById('nameIn').value = 'Nova';
  c.ui.setAge(9); c.ui.thisIsMyLion(); c.ui.skipArrival();
  c.ui.walk('spot_gate'); c.ui.useObject('obj_gate_doors','OPEN');
  c.ui.goZone('zon_captain_square'); c.ui.goZone('zon_knowledge_tower');
  return c;
}
const floorsOpen = c => tower.progress(c.app.store, c.app.session_id).floors_opened;

test('THE RIDDLE ALONE OPENS A FLOOR', () => {
  const c = childInTower();
  const fl = tower.FLOORS.f_gears;
  c.ui.walk(fl.spot);
  const before = floorsOpen(c);
  const r = tower.answerRiddle(c.app.store, c.app.session_id, fl.riddle.answer);
  assert.equal(r.correct, true, 'the right answer was refused');
  assert.equal(r.opened_way, 'UP', 'the riddle route no longer opens the way');
  assert.ok(floorsOpen(c) > before, 'answering the riddle opened nothing');
});

test('SEARCHING ALONE OPENS A FLOOR — for a child who cannot solve it', () => {
  const c = childInTower();
  const fl = tower.FLOORS.f_gears;
  c.ui.walk(fl.spot);
  const before = floorsOpen(c);
  const s = tower.search(c.app.store, c.app.session_id);
  assert.ok(s.found, 'searching found nothing');
  assert.equal(s.opened_way, 'UP', 'the discovery route no longer opens the way');
  assert.ok(floorsOpen(c) > before, 'searching opened nothing');
});

test('THE MECHANISM ALONE OPENS A FLOOR — real reasoning, not a guess', () => {
  const c = childInTower();
  const fl = tower.FLOORS.f_gears;
  c.ui.walk(fl.spot);
  const before = floorsOpen(c);
  const m = tower.turn(c.app.store, c.app.session_id, fl.mechanism.answer);
  assert.equal(m.opened_way, 'UP', 'the mechanism route no longer opens the way');
  assert.ok(floorsOpen(c) > before, 'working the mechanism opened nothing');
  // it is arithmetic a child can actually do: twelve turns, four to one, three round
  assert.match(fl.mechanism.prompt, /FOUR turns/i);
  assert.equal(fl.mechanism.answer, '3');
});

test('A WRONG MECHANISM ANSWER COSTS NOTHING EITHER', () => {
  const c = childInTower();
  const fl = tower.FLOORS.f_gears;
  c.ui.walk(fl.spot);
  const before = floorsOpen(c);
  const wrong = fl.mechanism.options.find(o => o !== fl.mechanism.answer);
  const m = tower.turn(c.app.store, c.app.session_id, wrong);
  assert.notEqual(m.opened_way, 'UP');
  assert.equal(floorsOpen(c), before, 'a wrong turn changed the tower');
  assert.equal(m.penalty, null, 'a wrong turn carried a penalty');
  assert.equal(m.shame, null, 'a wrong turn carried shame');
  assert.equal(m.retry_count, null, 'attempts are being counted');
  // and it can be worked again
  assert.equal(tower.turn(c.app.store, c.app.session_id, fl.mechanism.answer).opened_way, 'UP',
    'a wrong turn locked the mechanism');
});

test('A WRONG RIDDLE ANSWER COSTS NOTHING', () => {
  const c = childInTower();
  const fl = tower.FLOORS.f_gears;
  c.ui.walk(fl.spot);
  const before = floorsOpen(c);
  const wrong = fl.riddle.options.find(o => o !== fl.riddle.answer);
  const r = tower.answerRiddle(c.app.store, c.app.session_id, wrong);
  assert.equal(r.correct, false);
  assert.equal(floorsOpen(c), before, 'a wrong answer changed the tower');
  assert.ok(!/wrong|fail|no!|try harder/i.test(JSON.stringify(r)),
    'the tower scolded a wrong answer: '+JSON.stringify(r).slice(0,80));
  // and the child may simply try again
  const r2 = tower.answerRiddle(c.app.store, c.app.session_id, fl.riddle.answer);
  assert.equal(r2.correct, true, 'a wrong answer locked the child out');
});

test('EVERY FLOOR WITH A RIDDLE OFFERS AT LEAST TWO WAYS UP', () => {
  // The redundancy is the accessibility property: no single skill gates the climb.
  for (const fl of Object.values(tower.FLOORS)){
    if (!fl.riddle) continue;
    assert.ok(fl.hides || fl.mechanism,
      fl.floor_id+' can only be passed by solving its riddle');
  }
});

test('THE CLIMB IS NEVER SCORED, AT ANY FLOOR', () => {
  const c = childInTower();
  for (const fl of Object.values(tower.FLOORS)){
    if (!fl.spot) continue;
    c.ui.walk(fl.spot);
    if (fl.riddle) {
      const r = tower.answerRiddle(c.app.store, c.app.session_id, fl.riddle.answer);
      for (const k of ['score','stars','rating','rank']) assert.equal(r[k], undefined, fl.floor_id+' returns '+k);
    }
    if (fl.artifact) {
      const t = tower.take(c.app.store, c.app.session_id);
      for (const k of ['score','stars','rating','rank']) assert.equal(t[k], undefined, fl.floor_id+' scores an artifact');
    }
  }
  c.ui.walk('spot_observatory');
  assert.equal(tower.wakeOrrery(c.app.store, c.app.session_id).stars, null);
});
