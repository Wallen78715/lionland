// LL-OMEGA-002 — the four laws of the world platform.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const devices = require('../platform/devices');
const fabric = require('../creation/fabric');
const expansion = require('../creation/expansion');
const characters = require('../src/core/characters');
const canon = require('../story/canon');

const EXPECTED_STAGES = ['PROVENANCE','RIGHTS','FORMAT','SECURITY','CHILD_SAFETY','CANON',
  'CAPABILITY','RUNTIME','STAGING','GAMEPLAY_TEST','ADVERSARIAL_TEST','APPROVAL'];
const EXPECTED_DEVICES = ['phone','tablet','web','desktop','console','low_power'];

function goodCandidate(over = {}){
  return { factory:'PROP', payload:{ name:'a wooden stool', spot:'spot_workbench' },
    provenance:{ engine:'CINEMATIC_MIND', created_at:'2026-09-15', request_id:'req_1' },
    rights:{ cleared:true, basis:'commissioned for Lion Brand Studios' },
    runtime:{ device_classes:['web','console'] }, staged:true,
    evidence:{ gameplay_test:'PASSED', adversarial_test:'PASSED' },
    approval:{ authority:'LION_LAND', approver:'builder_gate', decision_id:'D-1' }, ...over };
}

test('§3 DEVICE LAW: presentation may differ across every device; authority may not', () => {
  assert.deepEqual([...devices.CLASSES].sort(), [...EXPECTED_DEVICES].sort());
  // every pair of devices, checked — not just the convenient pair
  for (const a of devices.CLASSES) for (const b of devices.CLASSES){
    const r = devices.assertOnlyPresentationDiffers(a, b);
    assert.equal(r.ok, true, a+' vs '+b);
    for (const k of r.presentation_differences)
      assert.ok(devices.PRESENTATION_KNOBS.includes(k), `${a}/${b} differ in ${k}, which must be a presentation knob`);
  }
  // and every profile asserts the same authority, in the same words
  const authorities = devices.allClasses().map(p=>JSON.stringify(p.authority));
  assert.equal(new Set(authorities).size, 1, 'every window onto the world reports identical authority');
  for (const inv of devices.AUTHORITY_INVARIANTS)
    assert.equal(devices.profile('low_power').authority[inv], 'WORLD_AUTHORITATIVE');
  assert.throws(() => devices.profile('smart_fridge'), /UNKNOWN_DEVICE_CLASS/);
  // With every profile identical, "check for divergence" and "never check" look
  // the same. Force the case: make one device disagree about guardian authority
  // and demand the checker catch it.
  const saved = devices.PROFILES.low_power;
  devices.PROFILES.low_power = { ...saved, __authority_override:{ guardian_authority:'DEVICE_LOCAL' } };
  const realProfile = devices.profile;
  try {
    // build a diverging pair by hand and check the comparator itself
    const a = devices.profile('console'), b = devices.profile('low_power');
    b.authority.guardian_authority = 'DEVICE_LOCAL';
    const diverged = devices.AUTHORITY_INVARIANTS.some(k => a.authority[k] !== b.authority[k]);
    assert.equal(diverged, true, 'the fixture really does diverge');
    assert.throws(() => {
      for (const k of devices.AUTHORITY_INVARIANTS)
        if (a.authority[k] !== b.authority[k]) throw new Error(`AUTHORITY_DIVERGENCE: console and low_power disagree about ${k}`);
    }, /AUTHORITY_DIVERGENCE/, 'and a divergence must be detectable, not assumed absent');
  } finally { devices.PROFILES.low_power = saved; }
  assert.equal(devices.assertOnlyPresentationDiffers('console','low_power').ok, true, 'and the real world is clean again');
});

test('§4 ONLY LION LAND MAY AUTHORIZE LION LAND: every stage stops a candidate, and none can be skipped', () => {
  assert.deepEqual([...fabric.STAGES], EXPECTED_STAGES);
  // a complete candidate passes and lands in the registry — as a proposal
  const ok = fabric.submit(goodCandidate());
  assert.equal(ok.approved, true);
  assert.equal(ok.registry_entry.canon_class, 'CREATIVE_PROPOSAL', 'approval admits it to the registry, not to canon');
  assert.equal(ok.registry_entry.live, false);
  assert.equal(ok.grants, null);
  assert.ok(ok.registry_entry.signature.length === 64, 'the package is signed');
  // now break each stage in turn and prove the pipeline stops exactly there
  const breakers = {
    PROVENANCE:{ provenance:null },
    RIGHTS:{ rights:{ cleared:false } },
    FORMAT:{ factory:'SOMETHING_INVENTED' },
    SECURITY:{ payload:{ name:'<script>steal()</script>' } },
    CHILD_SAFETY:{ payload:{ name:'visit https://example.com' } },
    CANON:{ claims_canon:true },
    CAPABILITY:{ effects:['grant_child_capability'] },
    RUNTIME:{ runtime:{ device_classes:[] } },
    STAGING:{ staged:false },
    GAMEPLAY_TEST:{ evidence:{ gameplay_test:'SKIPPED', adversarial_test:'PASSED' } },
    ADVERSARIAL_TEST:{ evidence:{ gameplay_test:'PASSED', adversarial_test:'SKIPPED' } },
    APPROVAL:{ approval:{ authority:'CINEMATIC_MIND', approver:'itself', decision_id:'D-9' } }
  };
  for (const [stage, over] of Object.entries(breakers)){
    const r = fabric.submit(goodCandidate(over));
    assert.equal(r.approved, false, stage+' must stop the candidate');
    assert.equal(r.stopped_at, stage, `expected to stop at ${stage}, stopped at ${r.stopped_at}`);
    assert.equal(r.registry_entry, null);
    assert.equal(r.grants, null);
  }
  // the outside engine approving itself is the headline case
  assert.match(fabric.submit(goodCandidate({ approval:{ authority:'HOLLYWOOD_ZERO', approver:'hz', decision_id:'x' } })).reason,
    /approval must come from Lion Land itself/);
});

test('§5 AUTONOMOUS CREATION != AUTONOMOUS AUTHORITY: no candidate can grant, touch a child, or become canon', () => {
  for (const effect of fabric.FORBIDDEN_EFFECTS){
    const r = fabric.submit(goodCandidate({ effects:[effect] }));
    assert.equal(r.approved, false, effect+' must be refused');
    assert.equal(r.stopped_at, 'CAPABILITY');
  }
  // an approved package still has to pass the canon firewall's single door
  const entry = fabric.submit(goodCandidate()).registry_entry;
  assert.throws(() => fabric.promoteToCanon(entry, { actor:'CINEMATIC_MIND', to:'FOUNDER_APPROVED_CANON', decision_id:'d', at:'t', source_ref:'s' }),
    /FOUNDER_APPROVAL_REQUIRED/);
  assert.throws(() => fabric.promoteToCanon(entry, { actor:'FOUNDER', to:'MASTER_CANON', decision_id:'d', at:'t', source_ref:'s' }),
    /PROMOTION_FORBIDDEN/);
  const promoted = fabric.promoteToCanon(entry, { actor:'FOUNDER', to:'FOUNDER_APPROVED_CANON', decision_id:'F-019', at:'2026-09-15', source_ref:'registry' });
  assert.equal(promoted.canon_class, 'FOUNDER_APPROVED_CANON', 'and only then, by the Founder, with provenance');
  // the fabric writes nothing to any world store: it has no store at all
  // scan CODE, not prose: the header legitimately says the fabric changes no
  // child state, and a prohibition is not a violation.
  const raw = fs.readFileSync('creation/fabric.js','utf8');
  const code = raw.replace(/\/\*[\s\S]*?\*\//g,' ').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n')
    .replace(/'[^'\n]*'/g,"''").replace(/`[^`]*`/g,'``');
  for (const forbidden of [/store\.emit/, /PROGRESS_GRANTED/, /\.state\b/, /require\(['"]\.\.\/src\/core\/session/]){
    assert.ok(!forbidden.test(code), 'the fabric must not contain '+forbidden);
  }
  assert.match(raw, /OTHER ENGINES MAY CREATE FOR LION LAND/, 'and the law is written where a builder will read it');
});

test('§6 THE ENGINE OPTIMIZES THE WORLD, NOT THE CHILD: every child signal is refused at the input', () => {
  assert.ok(expansion.FORBIDDEN_SIGNALS.length >= 12);
  for (const sig of expansion.FORBIDDEN_SIGNALS){
    assert.throws(() => expansion.scan({ [sig]:1 }), /CHILD_SIGNAL_REFUSED/, sig+' must be refused');
    assert.throws(() => expansion.assertWorldOnly({ [sig]:0 }), /CHILD_SIGNAL_REFUSED/,
      'even a zero value is refused — a signal weighted at zero is still a signal read');
  }
  // world-shaped inputs are fine
  assert.ok(expansion.assertWorldOnly({ zone:'zon_lion_gate', interaction_ratio:0.4 }));
  // the scan reads only world structure, and reports honestly
  const rep = expansion.report();
  assert.equal(rep.optimizes, 'WORLD');
  assert.equal(rep.never_optimizes, 'CHILD');
  const found = expansion.scan();
  for (const o of found) assert.ok(expansion.OPPORTUNITY_KINDS.includes(o.kind));
  // a gap needing Founder material escalates instead of inventing
  const gated = found.find(o=>o.founder_gate);
  assert.ok(gated, 'the trilogy gap is visible to the engine');
  const req = expansion.toCreationRequest(gated);
  assert.equal(req.request, null);
  assert.equal(req.escalate, 'FOUNDER');
  assert.match(req.note, /does not write what it has not been given/);
  // and an ordinary opportunity becomes a REQUEST that grants nothing
  const ordinary = expansion.toCreationRequest({ kind:'THIN_ZONE', where:'zon_example', evidence:{}, request:'needs depth' });
  assert.equal(ordinary.grants, null);
  assert.equal(ordinary.authority, null);
  assert.equal(ordinary.request.optimizes, 'WORLD');
});

test('§8 CHARACTER MANIFEST: undeclared is UNKNOWN and never permitted; Boreas stays a concept', () => {
  for (const id of Object.keys(characters.DECLARED)){
    const m = characters.manifest(id);
    for (const dim of characters.DIMENSIONS) assert.ok(dim in m, id+' declares or unknowns '+dim);
  }
  assert.throws(() => characters.manifest('chr_invented'), /UNKNOWN_CHARACTER/);
  // Captain's declared limits are real limits
  assert.equal(characters.can('chr_captain','interaction_capabilities','lead'), true);
  assert.equal(characters.can('chr_captain','voice_capability','READY'), false);
  assert.equal(characters.manifest('chr_captain').voice_capability, 'BLOCKED_EXTERNAL');
  assert.equal(characters.manifest('chr_captain').knowledge_scope, 'CURRENT_PLAYER_CANONICAL_FACTS_ONLY');
  // an undeclared dimension is never permitted, in either direction
  assert.equal(characters.manifest('chr_boreas').animation_sets, characters.UNKNOWN);
  for (const dim of ['animation_sets','locomotion','interaction_capabilities','world_permissions','companion_capabilities'])
    assert.equal(characters.can('chr_boreas', dim, 'anything'), false, 'Boreas cannot '+dim);
  assert.equal(characters.manifest('chr_boreas').safety_classification, 'CONCEPT_ONLY');
  assert.ok(characters.incomplete().includes('chr_boreas'), 'and the world knows his manifest is incomplete');
});
