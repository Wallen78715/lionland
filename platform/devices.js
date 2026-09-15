// LL-OMEGA-002 §3 — UNIVERSAL RUNTIME FABRIC. One lion, one Lion Land, many
// windows. A device profile may change what a child SEES. It may never change
// what is true, who is allowed, or who decides.
'use strict';
const CLASSES = ['phone','tablet','web','desktop','console','low_power'];
// Presentation dimensions a device is allowed to vary.
const PRESENTATION_KNOBS = ['input','crowd_density','asset_fidelity','ui_scale','reduced_motion','local_cache_mb'];
// Authority dimensions no device may ever vary. This list is the law.
const AUTHORITY_INVARIANTS = ['child_safety','identity_authority','canonical_truth',
  'social_authority','guardian_authority','world_authority'];
const PROFILES = {
  phone:     { device_class:'phone', input:['touch'], crowd_density:'low', asset_fidelity:'medium', ui_scale:'large', reduced_motion:false, local_cache_mb:64 },
  tablet:    { device_class:'tablet', input:['touch'], crowd_density:'medium', asset_fidelity:'high', ui_scale:'large', reduced_motion:false, local_cache_mb:256 },
  web:       { device_class:'web', input:['keyboard','mouse','touch'], crowd_density:'medium', asset_fidelity:'medium', ui_scale:'normal', reduced_motion:false, local_cache_mb:32 },
  desktop:   { device_class:'desktop', input:['keyboard','mouse','controller'], crowd_density:'high', asset_fidelity:'high', ui_scale:'normal', reduced_motion:false, local_cache_mb:1024 },
  console:   { device_class:'console', input:['controller'], crowd_density:'high', asset_fidelity:'high', ui_scale:'ten_foot', reduced_motion:false, local_cache_mb:2048 },
  low_power: { device_class:'low_power', input:['touch','keyboard'], crowd_density:'minimal', asset_fidelity:'low', ui_scale:'large', reduced_motion:true, local_cache_mb:16 }
};
function profile(device_class){
  const p = PROFILES[device_class];
  if (!p) throw new Error('UNKNOWN_DEVICE_CLASS');
  // every profile carries the invariants explicitly, always identical
  return { ...p, authority: Object.fromEntries(AUTHORITY_INVARIANTS.map(k=>[k,'WORLD_AUTHORITATIVE'])) };
}
// The law, mechanised: compare any two device profiles and prove that only
// presentation differs. Anything else is a divergence and throws.
function assertOnlyPresentationDiffers(a, b){
  const pa = profile(a), pb = profile(b);
  for (const k of AUTHORITY_INVARIANTS)
    if (pa.authority[k] !== pb.authority[k])
      throw new Error(`AUTHORITY_DIVERGENCE: ${a} and ${b} disagree about ${k}`);
  const differing = Object.keys(pa).filter(k => k !== 'authority' && JSON.stringify(pa[k]) !== JSON.stringify(pb[k]));
  for (const k of differing)
    if (!PRESENTATION_KNOBS.includes(k) && k !== 'device_class')
      throw new Error(`NON_PRESENTATION_DIVERGENCE: ${a} and ${b} differ in ${k}, which is not a presentation knob`);
  return { ok:true, presentation_differences:differing.filter(k=>k!=='device_class') };
}
function allClasses(){ return CLASSES.map(profile); }
module.exports = { CLASSES, PROFILES, PRESENTATION_KNOBS, AUTHORITY_INVARIANTS, profile, assertOnlyPresentationDiffers, allClasses };
