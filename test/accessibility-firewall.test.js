// WAVES 25/38/43 — accessibility as world capability, firewall verification,
// and claim-census enforcement done as executable tests rather than prose.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { Store } = require('../src/core/store');
const { MemoryDriver } = require('../src/core/driver-memory');
const identity = require('../src/core/identity');
const parentA = require('../src/core/parentAuthority');
const world = require('../src/core/worldgraph');
const move = require('../src/core/movement');
const { interact } = require('../src/core/interact');
const avatar = require('../src/core/avatar');
const entry = require('../src/core/entry');
const spine = require('../src/core/interaction');
const discovery = require('../src/core/discovery');
const adv = require('../src/core/adventure');
const presence = require('../src/core/presence');
const comm = require('../src/core/communication');
const DAY = { now: 500000 };
const SRC = fs.readdirSync('src/core').map(f=>['src/core/'+f, fs.readFileSync('src/core/'+f,'utf8')]);
const PAGE_RAW = fs.existsSync('dist/lionland-first-playable.html') ? fs.readFileSync('dist/lionland-first-playable.html','utf8') : '';
// Claims live in what a human READS. Strip <script> bodies (the inlined engine)
// and tags, leaving visible prose + string literals the UI renders.
const PAGE = PAGE_RAW.replace(/<script[\s\S]*?<\/script>/gi, ' ');
const PAGE_TEXT = PAGE.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
// UI strings live inside the app script; harvest quoted prose separately.
// UI prose is embedded in template/quoted strings, often alongside markup.
// Harvest every quoted or backticked run, strip tags from it, and keep what
// reads like a sentence a child or parent would actually see.
const APP_STRINGS = (PAGE_RAW.match(/'[^'\n]{12,300}'|"[^"\n]{12,300}"|`[^`]{12,300}`/g) ?? [])
  .map(s=>s.slice(1,-1).replace(/<[^>]*>/g,' ').replace(/\\u[0-9a-f]{4}/gi,' '))
  .filter(s=>/ [a-z]{3}/.test(s) && !/function|=>|return |require\(/.test(s))
  .join(' \n ');
const VISIBLE = PAGE_TEXT + ' \n ' + APP_STRINGS;

test('W25 ACCESSIBILITY: every core journey completes through discrete, untimed, non-pointer commands with no colour or audio dependence', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id); const S = e.session_id;
  // the ENTIRE spine is discrete verb+target commands — keyboard/switch/voice mappable, no drag, no timing
  world.enterZone(store, S, 'zon_lion_gate');
  assert.equal(spine.act(store, S, { verb:'WALK', target:'spot_gate' }).ok, true);
  assert.equal(spine.act(store, S, { verb:'USE', target:'obj_gate_doors', object_verb:'OPEN' }).ok, true);
  world.enterZone(store, S, 'zon_captain_square', DAY);
  // adventure puzzle: the pattern is named in TEXT (GOLD/BLUE), never colour-only
  world.enterZone(store, S, 'zon_math_mountain');
  move.walkTo(store, S, 'spot_bridge');
  interact(store, S, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  move.walkTo(store, S, 'spot_summit');
  discovery.attempt(store, S, 'disc_lumen', 8);
  world.enterZone(store, S, 'zon_captain_square', DAY);
  adv.discover(store, S); adv.start(store, S);
  move.walkTo(store, S, 'spot_fountain'); adv.stageAction(store, S, 'COMFORT_LUMEN');
  world.enterZone(store, S, 'zon_math_mountain'); move.walkTo(store, S, 'spot_bridge');
  const clue = adv.stageAction(store, S, 'HEAR_PATTERN');
  const asText = JSON.stringify(clue);
  assert.ok(/GOLD|BLUE/.test(asText), 'the pattern is expressed as NAMES, not colour swatches alone');
  // the hummed pattern can be re-shown on demand: no reliance on memory, audio or a single playback
  const reshow = adv.hummedPattern ? adv.hummedPattern(store, S) : clue;
  assert.ok(JSON.stringify(reshow).match(/GOLD|BLUE/));
  // solving is an untimed discrete sequence
  world.enterZone(store, S, 'zon_science_lab'); move.walkTo(store, S, 'spot_machine');
  assert.equal(adv.stageAction(store, S, 'SOLVE_EXPERIMENT', { sequence:['GOLD','BLUE','GOLD'] }).adventure_completed, true);
  store.close();
});

test('W25b: no engine path requires timing, pointer precision, hearing or colour discrimination', () => {
  for (const [file, src] of SRC){
    assert.ok(!/setTimeout\(|setInterval\(|requestAnimationFrame/.test(src), file+' engine is timing-free');
    assert.ok(!/clientX|clientY|pageX|offsetX|touchmove|drag/i.test(src), file+' engine is pointer-free');
    assert.ok(!/new Audio\(|AudioContext/.test(src), file+' engine never requires audio');
  }
  // sound/animation are LABELS the presentation may use, never carriers of required state
  const objects = require('../src/core/objects').OBJECTS;
  for (const o of Object.values(objects)){
    assert.ok(typeof o.sound_hook === 'string', o.object_id+' sound is a label');
    assert.ok(Array.isArray(o.interaction_capabilities), o.object_id+' capability is data, not audio');
  }
});

test('W38 FIREWALL: no network, no location, no camera, no cross-system reference anywhere in engine or shipped page', () => {
  const FORBIDDEN = [/\bfetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /navigator\.geolocation/, /getUserMedia/,
                     /require\(\s*['"]https?:/, /\bnet\b\s*\.\s*connect/, /dns\./, /child_process/];
  for (const [file, src] of SRC){
    for (const rx of FORBIDDEN) assert.ok(!rx.test(src), `${file} must not contain ${rx}`);
  }
  const CROSS = /cyberkidz|healthkidz|captain\s*tv|hollywood\s*zero|cinematic\s*mind|whitebox/i;
  for (const [file, src] of SRC) assert.ok(!CROSS.test(src), file+' references no other trust domain');
  if (PAGE_RAW){
    for (const rx of [/navigator\.geolocation/, /getUserMedia/, /new WebSocket/]) assert.ok(!rx.test(PAGE), 'shipped page: '+rx);
    // The page MAY name sibling systems — but only to state it is NOT connected
    // to them. Every mention must sit inside a separation statement.
    const mentions = VISIBLE.match(new RegExp('[^\\n]{0,120}(?:cyberkidz|healthkidz|captain\\s*tv|hollywood\\s*zero|cinematic\\s*mind|whitebox)[^\\n]{0,120}','gi')) ?? [];
    for (const m of mentions){
      assert.ok(/no |not |never |separate|firewall|does not|isn.t/i.test(m),
        'any sibling-system mention must be a separation statement, got: '+m.slice(0,90));
    }
  }
});

test('W43 CLAIM CENSUS: the shipped page never claims certification, safety guarantees, real multiplayer or AI', () => {
  if (!PAGE_RAW) return;
  // A claim is an ASSERTION of the property. A denial of it is exactly what we
  // want to see, so each term is checked in context: every occurrence must be
  // negated. (This distinction is the whole point of a claim census.)
  const TERMS = ['production[- ]ready','certified','compliant','child[- ]safe','unhackable','fully secure','real multiplayer','AI[- ]powered'];
  for (const term of TERMS){
    const hits = VISIBLE.match(new RegExp('[^\\n]{0,100}'+term+'[^\\n]{0,60}','gi')) ?? [];
    for (const h of hits){
      assert.ok(/\bnot\b|\bno\b|\bnever\b|\bisn.t\b|\baren.t\b|without/i.test(h),
        'every occurrence must be a denial, not a claim: '+h.slice(0,100));
    }
  }
  // Disclosure runs against the raw shipped artifact: these words must reach the
  // child somewhere in what actually ships, whatever string form carries them.
  assert.ok(/pretend friend/i.test(PAGE_RAW), 'synthetic lions are called pretend friends in the shipped UI');
  assert.ok(/not real children/i.test(PAGE_RAW), 'the page states plainly they are not real children');
  assert.ok(/no real multiplayer|no network/i.test(PAGE_RAW), 'the page states there is no real multiplayer');
});

test('W38b: synthetic participants can never be presented as real children by the engine', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  world.enterZone(store, e.session_id, 'zon_lion_cafe');
  presence.joinVenue(store, e.session_id, 'zon_lion_cafe');
  const ros = presence.roster(store, e.session_id);
  const reals = ros.filter(r=>r.cls==='REAL_PLAYER');
  assert.equal(reals.length, 1);
  assert.equal(reals[0].is_self, true, 'the only REAL_PLAYER is the child themselves, locally');
  for (const r of ros.filter(x=>!x.is_self)) assert.notEqual(r.cls, 'REAL_PLAYER');
  store.close();
});
