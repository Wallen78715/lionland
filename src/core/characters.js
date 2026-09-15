// LL-OMEGA-002 §8 — CHARACTER CAPABILITY MANIFEST. A new character must not
// require rewiring the world. Every dimension is declared, and ANY dimension not
// declared is UNKNOWN — never silently assumed to work, and never assumed safe.
'use strict';
const DIMENSIONS = ['identity','canon_status','asset_identity','animation_sets','locomotion','expressions',
  'voice_capability','dialogue_capability','knowledge_scope','memory_scope','story_roles',
  'social_capabilities','interaction_capabilities','world_permissions','traversal','companion_capabilities',
  'safety_classification','age_suitability','localization','provenance','rights','runtime_requirements'];
const UNKNOWN = 'UNKNOWN_UNSUPPORTED';
const DECLARED = {
  chr_captain: { identity:'Captain Commander', canon_status:'FOUNDER_APPROVED_CANON',
    asset_identity:'builder_dev_art', animation_sets:['idle','walk','point','celebrate'],
    locomotion:['walk','run','wait'], expressions:['warm','curious','delighted','solemn'],
    voice_capability:'BLOCKED_EXTERNAL', dialogue_capability:'GOVERNED_LINES_ONLY',
    knowledge_scope:'CURRENT_PLAYER_CANONICAL_FACTS_ONLY', memory_scope:'SESSION_AND_DURABLE_PLAYER_FACTS',
    story_roles:['host','guide','investigator'], social_capabilities:['host_activity','celebrate'],
    interaction_capabilities:['talk','invite','lead','react'], world_permissions:['move_within_authorized_zones'],
    traversal:['walk','follow_path','board_vehicle'], companion_capabilities:[],
    safety_classification:'CANON_CHARACTER', age_suitability:'ALL', localization:'en',
    provenance:'FOUNDER_CANON', rights:'LION_BRAND_STUDIOS', runtime_requirements:['2d_svg'] },
  chr_lumen: { identity:'Lumen', canon_status:'FOUNDER_APPROVED_CANON', asset_identity:'builder_dev_art',
    animation_sets:['drift','pulse'], locomotion:['drift'], expressions:['calm','urgent','joyful'],
    voice_capability:'NONE_BY_DESIGN', dialogue_capability:'HUM_ONLY',
    knowledge_scope:'ADVENTURE_STATE_ONLY', memory_scope:'NONE',
    story_roles:['companion'], social_capabilities:[], interaction_capabilities:['greet','cue'],
    world_permissions:['appear_where_collection_permits'], traversal:['drift'],
    companion_capabilities:['accompany'], safety_classification:'CANON_CHARACTER', age_suitability:'ALL',
    localization:'none', provenance:'FOUNDER_CANON', rights:'LION_BRAND_STUDIOS', runtime_requirements:['2d_svg'] },
  chr_coral: { identity:'Coral', canon_status:'FOUNDER_APPROVED_CANON', asset_identity:'builder_dev_art',
    animation_sets:['swim','splash'], locomotion:['swim'], expressions:['playful','navigating','solemn'],
    voice_capability:'NONE_BY_DESIGN', dialogue_capability:'SEA_SONG_ONLY',
    knowledge_scope:'TRAVEL_STATE_ONLY', memory_scope:'NONE', story_roles:['companion','navigator'],
    social_capabilities:[], interaction_capabilities:['greet','navigate_cue'],
    world_permissions:['appear_where_collection_permits'], traversal:['swim','ride_bow_wave'],
    companion_capabilities:['accompany','navigate'], safety_classification:'CANON_CHARACTER',
    age_suitability:'ALL', localization:'none', provenance:'FOUNDER_CANON', rights:'LION_BRAND_STUDIOS',
    runtime_requirements:['2d_svg'] },
  // Boreas exists as a manifest with almost nothing declared, which is the
  // honest shape of a character the Founder has not ruled on.
  chr_boreas: { identity:'Boreas', canon_status:'FOUNDER_APPROVED_CONCEPT', asset_identity:UNKNOWN,
    safety_classification:'CONCEPT_ONLY', provenance:'FOUNDER_CONCEPT', rights:'LION_BRAND_STUDIOS' }
};
// Reading a manifest fills every undeclared dimension with UNKNOWN. Nothing is
// ever assumed present, and nothing undeclared may be used.
function manifest(character_id){
  const d = DECLARED[character_id];
  if (!d) throw new Error('UNKNOWN_CHARACTER');
  const out = { character_id };
  for (const dim of DIMENSIONS) out[dim] = d[dim] ?? UNKNOWN;
  out.complete = DIMENSIONS.every(dim => out[dim] !== UNKNOWN);
  return out;
}
function can(character_id, dimension, capability){
  const m = manifest(character_id);
  const v = m[dimension];
  if (v === UNKNOWN) return false;               // undeclared is never permitted
  return Array.isArray(v) ? v.includes(capability) : v === capability;
}
function incomplete(){ return Object.keys(DECLARED).filter(id=>!manifest(id).complete); }
module.exports = { DIMENSIONS, UNKNOWN, DECLARED, manifest, can, incomplete };
