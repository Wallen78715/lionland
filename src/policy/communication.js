// §012/§013 — progressive, governed communication. Free text NOT authorized.
'use strict';
const PRESETS = [
  { id:'p_hello',   text:{en:'Hello!',sv:'Hej!',fr:'Bonjour!',ar:'مرحبا!'} },
  { id:'p_play',    text:{en:'Want to play together?',sv:'Vill du leka tillsammans?',fr:'On joue ensemble?',ar:'هل تريد أن نلعب معًا؟'} },
  { id:'p_goodjob', text:{en:'Great job!',sv:'Bra jobbat!',fr:'Bravo!',ar:'أحسنت!'} },
  { id:'p_thanks',  text:{en:'Thank you!',sv:'Tack!',fr:'Merci!',ar:'شكرًا!'} },
  { id:'p_bye',     text:{en:'Goodbye!',sv:'Hejdå!',fr:'Au revoir!',ar:'مع السلامة!'} }
];
const EMOTES = ['wave','smile','cheer','dance','high_five'];
// Language bridge (§013): original → normalized intent → translation → moderation → rendered.
// Preset IDs ARE the normalized intent; rendering picks the receiver's language.
// Real free-text translation provider: BLOCKED_EXTERNAL. UNKNOWN stays possible.
function renderPreset(presetId, lang){
  const p = PRESETS.find(x=>x.id===presetId);
  if (!p) return { ok:false, state:'UNKNOWN' };
  return { ok:true, text: p.text[lang] ?? p.text.en, intent: presetId, provenance:'PRESET_CATALOG' };
}
function allowedModes(band, zoneSocialRules, parentPolicy, safetyState){
  if (safetyState==='COMMUNICATION_LIMITED'||safetyState==='RESTRICTED') return ['emotes'];
  if (zoneSocialRules==='NONE') return [];
  if (zoneSocialRules==='PRESENCE_ONLY') return ['emotes'];
  const base = band==='EARLY' ? ['emotes','presets'] : band==='MIDDLE' ? ['emotes','presets','safe_phrases'] : ['emotes','presets','safe_phrases','structured'];
  // FAIL CLOSED. A communication setting this function does not recognise used
  // to fall through to `base` — the MOST permissive tier for the child's band.
  // An unknown safety value must narrow permission, never widen it.
  const mode = parentPolicy && parentPolicy.communication;
  if (mode === 'OFF') return [];
  if (mode === 'EMOTES_ONLY') return ['emotes'];
  if (mode === 'PRESETS_ONLY') return base.filter(m=>['emotes','presets'].includes(m));
  if (mode === 'PRESETS_AND_PHRASES') return base.filter(m=>['emotes','presets','safe_phrases'].includes(m));
  if (mode === 'STRUCTURED_MESSAGES') return base;
  if (mode == null) return base;                 // no guardian setting: the band decides
  return ['emotes'];                             // anything else: most restrictive
}
module.exports = { PRESETS, EMOTES, renderPreset, allowedModes };
