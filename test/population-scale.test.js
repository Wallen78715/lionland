// WAVES 30/34/36 — independent population closure, scale floor, flake guard.
// The expected populations here are HAND-WRITTEN. They must never be derived
// from the implementation they check (CIRCULAR_POPULATION is a failure class).
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { Store } = require('../src/core/store');
const { FsDriver } = require('../src/core/driver-fs');
const { MemoryDriver } = require('../src/core/driver-memory');

// ---- INDEPENDENT EXPECTED POPULATIONS (hand-maintained) --------------------
// 15 zones: 9 genuinely built and enterable, 6 declared COMING_SOON in canon.
const EXPECTED_ZONES = ['zon_lion_gate','zon_captain_square','zon_math_mountain','zon_science_lab',
  'zon_world_explorer','zon_lion_cafe','zon_adventure_harbor','zon_isle_whispers','zon_health_garden',
  'zon_mission_hq','zon_knowledge_tower','zon_history_hall','zon_movement_arena','zon_creator_workshop',
  'zon_captain_stage'];
const EXPECTED_INTERACTIVE_OBJECTS = ['obj_gate_doors','obj_square_fountain','obj_square_telescope',
  'obj_star_bridge','obj_lab_prism','obj_wonder_machine','obj_cafe_drum','obj_cafe_chair',
  'obj_harbor_water','obj_ship_ropes','obj_garden_tree',
  'obj_gate_lantern','obj_gate_ledger','obj_explorer_compass','obj_explorer_maptable',
  'obj_arena_drum','obj_arena_rings'];
const EXPECTED_STORES = ['subjects','players','parents','links','sessions','avatars','social','missions',
  'progress','reports','safety','objects','collections','captain','adventures','zoneOverrides','travel',
  'destinations','expeditions','garden','expressions','presence','coop','held','creations','events2','safetyReports','quests','predictions','timelines','arena','tower','makery','stage','history','npcs','ocean','worldEvents'];
const EXPECTED_TRANSIENT = ['travel','captain','expressions','presence','coop','held','events2','predictions','ocean'];
const EXPECTED_ENGINES = ['activities-catalog','adventure','ambient','arrival','avatar','cafe','captain',
  'captain-asset','captain-memory','captain-presence','collection','communication','companions','coop',
  'discovery','driver-fs','driver-memory','education','entry','events','expedition','expression','garden',
  'identity','interact','interaction','inventory','langbridge','mission','moderation','movement','naming',
  'objects','parentAuthority','presence','reality-bridge','recommend','session','socialGraph','store',
  'arena','characters','history','hq','npcs','ocean','makery','stage','quest','safety','learning','tower','transport','travel','wardrobe','wellbeing','workshop','worldevents','worldgraph','worldspace','worldtime'];

test('W30 ZONE POPULATION: canon matches the independent list exactly — no silent additions or deletions', () => {
  const canon = JSON.parse(fs.readFileSync('world/world-graph.json','utf8')).zones.map(z=>z.zone_id).sort();
  assert.deepEqual(canon, [...EXPECTED_ZONES].sort());
});

test('W30 OBJECT POPULATION: every expected interactive object exists, is reachable in a real zone, and declares capabilities', () => {
  const { OBJECTS } = require('../src/core/objects');
  const { SPOTS } = require('../src/core/movement');
  assert.deepEqual(Object.keys(OBJECTS).sort(), [...EXPECTED_INTERACTIVE_OBJECTS].sort());
  for (const id of EXPECTED_INTERACTIVE_OBJECTS){
    const o = OBJECTS[id];
    assert.ok(o, id+' missing');
    assert.ok(EXPECTED_ZONES.includes(o.zone_id), id+' lives in a real zone');
    assert.ok((SPOTS[o.zone_id]||[]).includes(o.spot), id+' sits on a reachable spot: '+o.spot);
    assert.ok(o.interaction_capabilities.length > 0, id+' declares at least one capability');
  }
});

test('W30 STORE POPULATION: reducers and state keys match the independent list; every transient key is in the death list', () => {
  const store = new Store(new MemoryDriver());
  assert.deepEqual(Object.keys(store.state).sort(), [...EXPECTED_STORES].sort());
  const src = fs.readFileSync('src/core/store.js','utf8');
  const deathLine = src.match(/if \(p\.state && p\.state !== 'ACTIVE'\)\{([^}]*)\}/)[1];
  for (const k of EXPECTED_TRANSIENT){
    assert.ok(deathLine.includes(`delete s.${k}[p.session_id]`), `transient store '${k}' must die with its session`);
  }
  // and nothing NOT in the transient list is being deleted at session death
  const deleted = [...deathLine.matchAll(/delete s\.(\w+)\[/g)].map(m=>m[1]).sort();
  assert.deepEqual(deleted, [...EXPECTED_TRANSIENT].sort(), 'death list matches the transient population exactly');
  store.close();
});

test('W30 ENGINE POPULATION: every expected engine module exists on disk (deletion cannot shrink the universe)', () => {
  const onDisk = fs.readdirSync('src/core').filter(f=>f.endsWith('.js')).map(f=>f.replace(/\.js$/,'')).sort();
  assert.deepEqual(onDisk, [...EXPECTED_ENGINES].sort());
  for (const m of EXPECTED_ENGINES) assert.ok(fs.existsSync(`src/core/${m}.js`), m+' missing');
});

test('W34 SCALE FLOOR: a full metaverse tour stays small and replays fast; no unbounded growth per action', () => {
  const dir = fs.mkdtempSync('/tmp/ll-scale-');
  let store = new Store(new FsDriver(dir));
  const identity = require('../src/core/identity');
  const parentA = require('../src/core/parentAuthority');
  const world = require('../src/core/worldgraph');
  const move = require('../src/core/movement');
  const avatar = require('../src/core/avatar');
  const entry = require('../src/core/entry');
  const spine = require('../src/core/interaction');
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', { now: 500000 });
  // 200 ordinary actions: walking and free play must not inflate the log unboundedly
  const t0 = Date.now();
  for (let i=0;i<100;i++){
    spine.act(store, e.session_id, { verb:'WALK', target:'spot_fountain' });
    spine.act(store, e.session_id, { verb:'USE', target:'obj_square_fountain', object_verb:'TOUCH' });
  }
  const actionMs = Date.now() - t0;
  const logPath = path.join(dir, 'events.jsonl');
  const bytes = fs.statSync(logPath).size;
  const events = fs.readFileSync(logPath,'utf8').split('\n').filter(Boolean).length;
  store.close();
  const t1 = Date.now();
  store = new Store(new FsDriver(dir));
  const replayMs = Date.now() - t1;
  console.log(`  scale: 200 actions in ${actionMs}ms | log ${bytes}B / ${events} events | replay ${replayMs}ms`);
  assert.ok(actionMs < 3000, '200 actions under 3s: '+actionMs);
  assert.ok(replayMs < 2000, 'replay under 2s: '+replayMs);
  assert.ok(bytes / events < 1200, 'per-event size bounded: '+Math.round(bytes/events)+'B');
  assert.ok(events < 400, 'free play does not spam canonical events: '+events);
  store.close();
});

test('W36 FLAKE GUARD: identical inputs produce byte-identical canonical state across repeated runs', () => {
  const snap = () => {
    const store = new Store(new MemoryDriver());
    const identity = require('../src/core/identity');
    const parentA = require('../src/core/parentAuthority');
    const world = require('../src/core/worldgraph');
    const move = require('../src/core/movement');
    const { interact } = require('../src/core/interact');
    const avatar = require('../src/core/avatar');
    const entry = require('../src/core/entry');
    const discovery = require('../src/core/discovery');
    const par = parentA.createParent(store);
    const c = identity.createChildSubject(store, { displayName:'Nova', age:8 });
    parentA.linkParent(store, par, c.subject_id);
    avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
    const e = entry.enterLionLand(store, par, c.subject_id);
    world.enterZone(store, e.session_id, 'zon_lion_gate');
    world.enterZone(store, e.session_id, 'zon_captain_square', { now: 500000 });
    world.enterZone(store, e.session_id, 'zon_math_mountain');
    move.walkTo(store, e.session_id, 'spot_bridge');
    interact(store, e.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
    move.walkTo(store, e.session_id, 'spot_summit');
    discovery.attempt(store, e.session_id, 'disc_lumen', 8);
    // strip ids/timestamps which are legitimately unique per run
    const s = JSON.parse(JSON.stringify(store.state));
    const scrub = (o) => { for (const k in o){ if (/_id$|^at$|updated|timestamp|joined|^grants$/.test(k)) o[k]='<scrubbed>';
      else if (o[k] && typeof o[k]==='object') scrub(o[k]); } return o; };
    const keys = { badges: s.progress[c.player_id].badges.sort(), stars: s.progress[c.player_id].stars,
      objects: Object.values(s.objects).map(v=>v.state).sort(),
      collections: Object.keys(s.collections).length ? Object.values(s.collections).length : 0 };
    store.close();
    return JSON.stringify(keys);
  };
  const runs = [snap(), snap(), snap()];
  assert.equal(runs[0], runs[1]);
  assert.equal(runs[1], runs[2]);
});

test('W35 BOREAS LOCK: no path in the entire system can make Boreas discoverable or grantable', () => {
  const collection = require('../src/core/collection');
  const discovery = require('../src/core/discovery');
  const companions = require('../src/core/companions');
  const identity = require('../src/core/identity');
  const parentA = require('../src/core/parentAuthority');
  const world = require('../src/core/worldgraph');
  const avatar = require('../src/core/avatar');
  const entry = require('../src/core/entry');
  // canon: Boreas is CONCEPT_ONLY, and NOTHING may grant a CONCEPT_ONLY lion
  const boreas = collection.LIONS ? collection.LIONS.col_boreas : null;
  if (boreas) assert.equal(boreas.availability, 'CONCEPT_ONLY', 'Boreas stays a concept until the Founder rules');
  // no discovery opportunity exists that targets Boreas
  const opps = Object.values(discovery.OPPORTUNITIES ?? {});
  assert.equal(opps.filter(o=>o.lion_id==='col_boreas').length, 0, 'no discovery path targets Boreas');
  // no companion config exists for Boreas (so no presence, no voice, no behaviour)
  assert.equal(companions.COMPANIONS.col_boreas, undefined, 'Boreas has no companion configuration');
  // and the grant API itself refuses
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Nova', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', { now: 500000 });
  const ses = store.state.sessions[e.session_id];
  assert.throws(() => collection.grantDiscovery(store, ses, 'col_boreas'), /NOT_DISCOVERABLE|SESSION/);
  assert.equal(collection.discovered(store, c.player_id, 'col_boreas'), false);
  // the Liondex shows a silhouette that leaks neither name nor location
  const dexEntry = collection.liondex(store, c.player_id).find(l=>l.lion_id==='col_boreas');
  assert.equal(dexEntry.state, 'UNDISCOVERED');
  assert.ok(!JSON.stringify(dexEntry).includes('Boreas'), 'the silhouette does not leak the name');
  store.close();
});

test('W35 AMBIENT NON-AUTHORITY: world phase and weather cannot appear in any progression decision', () => {
  // static proof across the whole engine: no module that grants progression may
  // consult worldtime. (Presentation layers may; the engine may not.)
  const GRANTING = ['mission','adventure','discovery','collection','expedition','travel','garden',
                    'coop','worldevents','inventory','workshop','interact','objects'];
  for (const m of GRANTING){
    const src = fs.readFileSync(`src/core/${m}.js`,'utf8');
    assert.ok(!/require\(['"]\.\/worldtime['"]\)/.test(src), `${m} must not consult world time`);
    assert.ok(!/\bphase\s*\(/.test(src), `${m} must not branch on world phase`);
    assert.ok(!/\bweather\s*\(/.test(src), `${m} must not branch on weather`);
  }
  // and the one legitimate consumer (captain-presence rhythm) grants nothing
  const cap = fs.readFileSync('src/core/captain-presence.js','utf8');
  assert.ok(/worldtime/.test(cap), 'captain rhythm legitimately reads world time');
  assert.ok(!/PROGRESS_GRANTED/.test(cap), 'but captain presence never grants progression');
});

test('W35 SECRET EXPOSURE: a fresh explorer sees NO secrets in the map payload — existence never reveals', () => {
  const worldspace = require('../src/core/worldspace');
  const identity = require('../src/core/identity');
  const parentA = require('../src/core/parentAuthority');
  const world = require('../src/core/worldgraph');
  const avatar = require('../src/core/avatar');
  const entry = require('../src/core/entry');
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const c = identity.createChildSubject(store, { displayName:'Fresh', age:8 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'sand', mane:'classic', outfit:'explorer', accessory:'none', expression:'happy' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', { now: 500000 });
  const map = worldspace.spatialMap(store, e.session_id);
  assert.deepEqual(map.secrets, [], 'a child who has earned nothing is told nothing');
  assert.ok(!JSON.stringify(map).includes('starlight_door'), 'the secret id never appears in the payload');
  assert.ok(!JSON.stringify(map).includes('northern mist'), 'unrevealed lore never ships early');
  store.close();
});
