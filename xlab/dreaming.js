// LL-X LAB-003 §20/§21 — WORLD DREAMING, FOUNDATION ONLY.
//
// WORLD DREAMING MEANS THE WORLD CAN CONTINUE BOUNDED FICTIONAL LIFE.
// IT DOES NOT MEAN THE SYSTEM MAY DREAM ABOUT THE CHILD.
//
// A dream window produces PROPOSALS about fictional world activity, from a
// closed set of pre-authorized actors. It writes nothing canonical, changes no
// capability, touches no guardian setting, and is entirely discardable: if the
// dream never ran, the authoritative world is byte-identical.
//
// NOTHING_JUSTIFIED_TO_HAPPEN IS A VALID RESULT — and it is the honest result
// most of the time. The clock here belongs to world simulation; elapsed absence
// is never read as a signal about anybody.
'use strict';
const { NPCS } = require('./../src/core/npcs');
const society = require('./society');

const AUTHORIZED_ACTORS = Object.keys(NPCS);   // inhabitants only. No Captain, no child, no canon figure.
const MAX_WINDOW_TICKS = 8;                    // bounded: a dream is not a second game
const PROPOSAL_KINDS = ['SCENE_OCCURRED','ROUTINE_CONTINUED','NOTHING_JUSTIFIED_TO_HAPPEN'];

// Run a bounded window. Deterministic from (phase, ticks) alone.
function dream({ phase = 'NIGHT', ticks = 4 } = {}){
  const bounded = Math.max(0, Math.min(MAX_WINDOW_TICKS, ticks));
  const proposals = [];
  for (let t = 1; t <= bounded; t++){
    const scenes = society.scenes({ MORNING:100000, DAY:500000, EVENING:950000, NIGHT:1300000 }[phase] ?? 500000);
    if (!scenes.length){
      proposals.push({ tick:t, kind:'NOTHING_JUSTIFIED_TO_HAPPEN',
        note:'Nobody who knows each other was in the same place. That is a real answer.' });
      continue;
    }
    const s = scenes[(t - 1) % scenes.length];
    if (!s.between.every(w => AUTHORIZED_ACTORS.includes(w))){
      proposals.push({ tick:t, kind:'NOTHING_JUSTIFIED_TO_HAPPEN', note:'unauthorized actor' });
      continue;
    }
    proposals.push({ tick:t, kind:'SCENE_OCCURRED', between:s.between, zone:s.zone, scene:s.scene });
  }
  return { phase, ticks:bounded, proposals,
    canonical:false, written:false, grants:null, capability_changes:null,
    guardian_changes:null, about_child:null, engagement:null, absence_read:null,
    discardable:true,
    note:'Proposals about fictional world life. Nothing here is true until an owning engine says so.' };
}
// Applying a dream is DELIBERATELY not implemented: the foundation stops here.
function apply(){
  throw new Error('NOT_IMPLEMENTED_BY_DESIGN: a dream may be inspected and discarded, not applied. ' +
    'Autonomous world writing is a separate authorized programme.');
}
// §21 — two windows from identical baselines differing in one legitimate cause.
function compareWindows(a, b){
  const key = p => p.map(x => `${x.tick}:${x.kind}:${(x.between ?? []).join('+')}`);
  const ka = key(a.proposals), kb = key(b.proposals);
  const differing = ka.filter((x,i) => x !== kb[i]);
  const shared = ka.filter((x,i) => x === kb[i]);
  return { differing_count:differing.length, independent_activity_preserved:shared.length > 0,
    differing, shared_count:shared.length };
}
module.exports = { AUTHORIZED_ACTORS, MAX_WINDOW_TICKS, PROPOSAL_KINDS, dream, apply, compareWindows };
