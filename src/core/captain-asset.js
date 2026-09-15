// §004 — CAPTAIN_ASSET_ADAPTER. The approved Captain asset can replace the
// development representation without touching world logic. Truth is explicit.
'use strict';
const REGISTRY = {
  captain_portrait: { kind:'svg_dev', source:'builder_dev_art', approved:false,
    truth:'DEVELOPMENT REPRESENTATION — NOT the approved Captain Commander asset (F-001)' },
  captain_walk:     { kind:'none', source:null, approved:false, truth:'BLOCKED_EXTERNAL — approved animation asset not delivered' },
  captain_voice:    { kind:'none', source:null, approved:false, truth:'BLOCKED_EXTERNAL — no approved voice asset' }
};
function captainAsset(slot){
  const a = REGISTRY[slot];
  if (!a) throw new Error('UNKNOWN_ASSET_SLOT');
  return { slot, ...a };
}
function assetTruthReport(){ return Object.entries(REGISTRY).map(([slot,a])=>({ slot, ...a })); }
module.exports = { captainAsset, assetTruthReport };
