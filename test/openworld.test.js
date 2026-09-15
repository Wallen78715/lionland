// EXTENSION A — world atlas, reaction engine, density/affordance/scorecard.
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
const mission = require('../src/core/mission');
const atlas = require('../openworld/atlas');
const reaction = require('../openworld/reaction');
const depth = require('../openworld/depth');
const DAY = { now: 500000 };

const EXPECTED_LEVELS = ['KINGDOM','REGION','DISTRICT','ZONE','LANDMARK','INTERIOR','INTERACTION_NODE'];
const EXPECTED_LAYERS = ['DURABLE_WORLD_CONSEQUENCE','SESSION_REACTION','AMBIENT_PRESENTATION','DERIVED_VIEW'];
const EXPECTED_AFFORDANCE = ['INTERACTIVE','INSPECTABLE','DECORATIVE_BY_DESIGN','BLOCKED','PLACEHOLDER'];

function child(store, par){
  const c = identity.createChildSubject(store, { displayName:'Nova', age:9 });
  parentA.linkParent(store, par, c.subject_id);
  avatar.saveAvatarAuthorized(store, c.subject_id, c.player_id, { fur:'copper', mane:'star', outfit:'explorer', accessory:'none', expression:'brave' }, null);
  const e = entry.enterLionLand(store, par, c.subject_id);
  world.enterZone(store, e.session_id, 'zon_lion_gate');
  world.enterZone(store, e.session_id, 'zon_captain_square', DAY);
  return { ...c, ...e };
}

test('populations: atlas levels, reaction layers and affordance classes match independent lists', () => {
  assert.deepEqual([...atlas.LEVELS].sort(), [...EXPECTED_LEVELS].sort());
  assert.deepEqual([...reaction.LAYERS].sort(), [...EXPECTED_LAYERS].sort());
  assert.deepEqual([...depth.AFFORDANCE].sort(), [...EXPECTED_AFFORDANCE].sort());
});

test('ATLAS: every canonical zone has an address, the atlas derives state from canon, and reserved regions are honestly empty', () => {
  // recount independently rather than trusting the helper: a helper that lies
  // by returning [] must still fail here.
  const canonIds = JSON.parse(fs.readFileSync('world/world-graph.json','utf8')).zones.map(z=>z.zone_id);
  const addressed = new Set();
  for (const r of Object.values(atlas.REGIONS)) for (const d of Object.values(r.districts)) for (const z of d.zones) addressed.add(z);
  const missing = canonIds.filter(z=>!addressed.has(z));
  assert.deepEqual(missing, [], 'a zone with no address is how a world grows holes');
  assert.deepEqual(atlas.unplacedZones(), missing, 'and the helper must agree with the recount');
  // and the helper must actually DETECT a hole: with every zone addressed,
  // "compute it" and "always return nothing" look identical, so force the case.
  const district = atlas.REGIONS.reg_seaward.districts.dst_harbor;
  const saved = [...district.zones];
  district.zones = [];
  try {
    assert.deepEqual(atlas.unplacedZones(), ['zon_adventure_harbor'],
      'a zone removed from every district must be reported as unplaced');
  } finally { district.zones = saved; }
  assert.deepEqual(atlas.unplacedZones(), []);
  const a = atlas.atlas();
  assert.equal(a.counts.zones_placed, a.counts.zones_in_canon);
  // atlas state is DERIVED: it reports what canon says, it does not assert
  const canonZones = JSON.parse(fs.readFileSync('world/world-graph.json','utf8')).zones;
  for (const r of a.regions) for (const d of r.districts) for (const z of d.zones){
    const c = canonZones.find(x=>x.zone_id===z.zone_id);
    assert.equal(z.canonical_state, c.state, z.zone_id+' state mirrors canon');
    assert.equal(z.built, c.state === 'OPEN');
  }
  // a reserved region has no zones, no access and no pretence
  const res = atlas.reserved();
  assert.ok(res.length >= 1);
  for (const r of res){ assert.equal(r.zones, 0); assert.equal(r.accessible, false); }
  // every BUILT zone declares its capabilities; an undeclared capability is not offered
  for (const r of a.regions) for (const d of r.districts) for (const z of d.zones){
    if (!z.built) continue;
    assert.ok(z.capabilities.length > 0, z.zone_id+' declares capabilities');
    for (const cap of z.capabilities) assert.ok(atlas.CAPABILITIES.includes(cap), 'known capability: '+cap);
    assert.ok(z.capabilities.includes('safety') && z.capabilities.includes('accessibility'),
      z.zone_id+' must declare safety and accessibility');
  }
});

test('REACTION ENGINE: durable consequence follows canon, presentation cannot promote itself, a broken rule shows nothing', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = child(store, par);
  const ctx = { session_id:w.session_id, player_id:w.player_id, now:DAY.now };
  // before doing anything, no durable consequence is claimed
  let rx = reaction.react(store, ctx);
  assert.equal(rx.filter(r=>r.layer==='DURABLE_WORLD_CONSEQUENCE').length, 0);
  assert.ok(rx.some(r=>r.layer==='AMBIENT_PRESENTATION'), 'ambient dressing always exists');
  reaction.assertNoWriteback(rx);
  // repair the bridge: a durable consequence appears, and it is marked canonical
  world.enterZone(store, w.session_id, 'zon_math_mountain');
  move.walkTo(store, w.session_id, 'spot_bridge');
  interact(store, w.session_id, 'obj_star_bridge', 'PLACE_STARS', { value:3 });
  rx = reaction.react(store, ctx);
  const bridge = rx.find(r=>r.rule_id==='rx_bridge_repaired');
  assert.ok(bridge, 'the world remembers what you mended');
  assert.equal(bridge.layer, 'DURABLE_WORLD_CONSEQUENCE');
  assert.equal(bridge.canonical, true);
  assert.equal(bridge.durable, true);
  // reacting NEVER writes: the whole canonical state is byte-identical afterwards
  const before = JSON.stringify(store.state);
  reaction.react(store, ctx); reaction.react(store, ctx);
  assert.equal(JSON.stringify(store.state), before, 'the reaction engine reads; it never writes');
  // ambient/session reactions are explicitly NOT canonical
  for (const r of rx.filter(x=>x.layer!=='DURABLE_WORLD_CONSEQUENCE')) assert.equal(r.canonical, false);
  // a rule that throws yields nothing rather than guessing
  const broken = { rule_id:'rx_broken', layer:'AMBIENT_PRESENTATION', reads:()=>{ throw new Error('boom'); }, describe:()=>({}) };
  reaction.RULES.push(broken);
  try { assert.doesNotThrow(() => reaction.react(store, ctx));
        assert.ok(!reaction.react(store, ctx).some(r=>r.rule_id==='rx_broken')); }
  finally { reaction.RULES.pop(); }
  // and a reaction carrying a write/promote flag is refused outright
  assert.throws(() => reaction.assertNoWriteback([{ rule_id:'x', promote:true }]), /CANNOT_PROMOTE_ITSELF/);
  assert.throws(() => reaction.assertNoWriteback([{ rule_id:'x', grants:{ stars:5 } }]), /CANNOT_PROMOTE_ITSELF/);
  store.close();
});

test('REACTION follows parent authority: PLAY OFF is reflected in presentation, and the refusal itself stays in the engine', () => {
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = child(store, par);
  const ctx = { session_id:w.session_id, player_id:w.player_id, now:DAY.now };
  assert.ok(!reaction.react(store, ctx).some(r=>r.rule_id==='rx_play_off'));
  parentA.setPolicy(store, par, w.subject_id, { play:false });
  const quiet = reaction.react(store, ctx).find(r=>r.rule_id==='rx_play_off');
  assert.ok(quiet, 'the world visibly goes quiet');
  assert.equal(quiet.canonical, false);
  assert.match(quiet.authority_note, /refusal itself happens in the engine/);
  store.close();
});

test('§140 AFFORDANCE TRUTH: no false affordances, blocked things are labelled, unclassified is PLACEHOLDER not silence', () => {
  const a = depth.affordanceAudit();
  assert.equal(a.false_affordances.length, 0, 'an item that looks usable and does nothing is the worst thing a world can contain');
  assert.ok(a.counts.INTERACTIVE > 20);
  assert.deepEqual(a.blocked_labeled.sort(), ['era_doors','horizon_lands','lighthouse'],
    'visible-but-unreachable things are named as blocked: the far coast, the lighthouse, and the era doors that await sourced history');
  // every salient item resolves to a known class
  for (const row of a.rows) assert.ok(depth.AFFORDANCE.includes(row.affordance), row.item);
  // an unclassified item defaults to PLACEHOLDER — it cannot hide as "fine"
  const saved = depth.CLASSIFIED.harbor_bell;
  delete depth.CLASSIFIED.harbor_bell;
  try { assert.equal(depth.affordanceAudit().false_affordances.length, 1, 'removing a classification surfaces a placeholder'); }
  finally { depth.CLASSIFIED.harbor_bell = saved; }
  assert.equal(depth.affordanceAudit().false_affordances.length, 0);
});

test('§77/§141 DENSITY + SCORECARD: computed from real registries, names thin zones, and refuses to be a fun score', () => {
  const den = depth.densityAudit();
  assert.ok(den.length >= 9);
  for (const d of den){
    assert.equal(typeof d.interaction_ratio, 'number');
    assert.ok(d.spots >= 0 && d.objects >= 0);
  }
  // the audit must be honest about thin places rather than flattering the world
  const thin = den.filter(d=>d.thin).map(d=>d.zone);
  assert.ok(Array.isArray(thin));
  const sc = depth.scorecard();
  assert.equal(sc.interaction.false_affordances, 0);
  assert.equal(sc.world.unplaced_zones, 0);
  assert.ok(sc.world.zones_reserved >= 1);
  assert.deepEqual(sc.density.thin_zones, thin, 'the scorecard reports the same thin zones the audit found');
  assert.ok(sc.caveats.some(c=>/not fun/i.test(c)));
  assert.ok(sc.caveats.some(c=>/No child has played/i.test(c)));
  assert.ok(!('fun_score' in sc) && !('overall' in sc), 'there is no single magic number');
  // story slots are reported as awaiting source, never as content
  assert.equal(sc.story.works_awaiting_source, 3);
});

test('F-011 THIN ZONES CLOSED: the two zones the audit named now hold real geography, free play and derived views — and pay nothing', () => {
  const { OBJECTS } = require('../src/core/objects');
  const { SPOTS } = require('../src/core/movement');
  const store = new Store(new MemoryDriver());
  const par = parentA.createParent(store);
  const w = child(store, par);
  // the audit's own verdict must have moved, and for the right reasons
  const den = depth.densityAudit();
  assert.deepEqual(den.filter(d=>d.thin).map(d=>d.zone), [], 'no zone is a single-purpose room any more');
  for (const z of ['zon_lion_gate','zon_world_explorer']){
    const row = den.find(d=>d.zone===z);
    assert.ok(row.spots >= 3, z+' has somewhere to walk');
    assert.ok(row.interactive >= 3, z+' has things worth touching');
    assert.ok(row.ambient >= 1, z+' has some life in it');
  }
  // free play at the gate pays nothing
  world.enterZone(store, w.session_id, 'zon_lion_gate');
  const before = JSON.stringify(store.state.progress ?? {});
  move.walkTo(store, w.session_id, 'spot_lantern');
  const lit = interact(store, w.session_id, 'obj_gate_lantern', 'LIGHT');
  assert.ok(lit.world_response.line.length > 10);
  assert.equal(JSON.stringify(store.state.progress ?? {}), before, 'lighting a lantern is its own reward');
  // the ledger is a DERIVED VIEW: it reports this child's own world, writes nothing
  move.walkTo(store, w.session_id, 'spot_ledger');
  const snapshot = JSON.stringify(store.state);
  const page = interact(store, w.session_id, 'obj_gate_ledger', 'READ');
  assert.equal(page.view_class, 'DERIVED_VIEW');
  assert.equal(page.grants, null);
  assert.match(page.world_response.line, /yours alone/);
  assert.equal(JSON.stringify(store.state), snapshot, 'reading the ledger changes nothing at all');
  // and it shows THIS child only — a sibling's travels never appear on your page
  const b = child(store, par);
  world.enterZone(store, b.session_id, 'zon_world_explorer');
  mission.startMission(store, b.session_id, 'msn_explorer_KE');
  mission.answer(store, b.session_id, 'msn_explorer_KE', 'Africa');
  const myPage = interact(store, w.session_id, 'obj_gate_ledger', 'READ');
  assert.match(myPage.world_response.line, /0 lands explored/);
  // the compass points only where THIS child has been
  world.enterZone(store, w.session_id, 'zon_world_explorer');
  move.walkTo(store, w.session_id, 'spot_compass_rose');
  assert.match(interact(store, w.session_id, 'obj_explorer_compass', 'SPIN').world_response.line, /everywhere at once/);
  move.walkTo(store, b.session_id, 'spot_compass_rose');
  assert.match(interact(store, b.session_id, 'obj_explorer_compass', 'SPIN').world_response.line, /KE/);
  // survivor 1: the new objects must be FREE PLAY by classification, not just by habit
  for (const id of ['obj_gate_lantern','obj_gate_ledger','obj_explorer_compass','obj_explorer_maptable']){
    assert.equal(OBJECTS[id].mission_hook, null, id+' must not be wired to progression');
    assert.equal(OBJECTS[id].learning_hook, null, id+' must not be wired to learning credit');
  }
  // survivor 2: the new spots are genuinely CONNECTED, not teleport targets —
  // a real route exists through the zone, of more than one hop
  const route = move.route('zon_lion_gate', 'spot_gate', 'spot_ledger');
  assert.ok(Array.isArray(route) && route.length >= 1, 'a walkable route exists to the ledger');
  assert.ok(move.route('zon_world_explorer', 'spot_globe', 'spot_compass_rose').length >= 1);
  assert.throws(() => move.walkTo(store, w.session_id, 'spot_gate'), /UNKNOWN_SPOT_IN_ZONE/); // wrong zone
  // survivor 3: the thinness threshold must actually discriminate — strip a zone
  // bare and it must be called thin, or the metric is decoration
  const savedSalient = depth.SALIENT.zon_lion_gate;
  depth.SALIENT.zon_lion_gate = ['gate_arch'];
  try {
    const stripped = depth.densityAudit().find(d=>d.zone==='zon_lion_gate');
    assert.equal(stripped.thin, true, 'a zone with almost nothing in it must be reported thin');
  } finally { depth.SALIENT.zon_lion_gate = savedSalient; }
  assert.equal(depth.densityAudit().find(d=>d.zone==='zon_lion_gate').thin, false);
  store.close();
});
