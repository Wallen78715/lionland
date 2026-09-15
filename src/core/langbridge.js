// WAVE 10 — LANGUAGE BRIDGE. Structured source intent → normalized meaning →
// policy → translation → rendered output. Translation failure NEVER invents
// meaning; it returns an explicit failure state with the untranslated intent.
// Translation changes representation, not trust.
'use strict';
const VERSION = 'lb-2';
const CATALOG = {
  p_hello:      { intent:'GREETING',        renders:{ en:'Hello!', sv:'Hej!', es:'\u00a1Hola!', fr:'Bonjour !', ja:'\u3053\u3093\u306b\u3061\u306f\uff01', ar:'\u0645\u0631\u062d\u0628\u0627!' } },
  p_lets_play:  { intent:'INVITE_PLAY',     renders:{ en:'Let\u2019s play!', sv:'Ska vi leka?', es:'\u00a1Vamos a jugar!', fr:'On joue ?', ja:'\u3042\u305d\u307c\u3046\uff01', ar:'\u0647\u064a\u0627 \u0646\u0644\u0639\u0628!' } },
  p_well_done:  { intent:'PRAISE',          renders:{ en:'Well done!', sv:'Bra jobbat!', es:'\u00a1Bien hecho!', fr:'Bravo !', ja:'\u3088\u304f\u3067\u304d\u307e\u3057\u305f\uff01', ar:'\u0623\u062d\u0633\u0646\u062a!' } },
  p_thank_you:  { intent:'THANKS',          renders:{ en:'Thank you!', sv:'Tack!', es:'\u00a1Gracias!', fr:'Merci !', ja:'\u3042\u308a\u304c\u3068\u3046\uff01', ar:'\u0634\u0643\u0631\u0627!' } },
  p_goodbye:    { intent:'FAREWELL',        renders:{ en:'Goodbye!', sv:'Hej d\u00e5!', es:'\u00a1Adi\u00f3s!', fr:'Au revoir !', ja:'\u3055\u3088\u3046\u306a\u3089\uff01', ar:'\u0645\u0639 \u0627\u0644\u0633\u0644\u0627\u0645\u0629!' } },
  p_your_turn:  { intent:'TURN_TAKING',     renders:{ en:'Your turn!', sv:'Din tur!', es:'\u00a1Te toca!', fr:'\u00c0 toi !', ja:'\u306f\u3044\u3001\u3069\u3046\u305e\uff01', ar:'\u062f\u0648\u0631\u0643!' } }
};
function render(preset_id, target_lang){
  const p = CATALOG[preset_id];
  if (!p) throw new Error('UNKNOWN_PRESET');
  const base = { preset_id, source_intent:p.intent, source_lang:'en', version:VERSION };
  if (!p.renders[target_lang]){
    return { ...base, failure:'LANGUAGE_UNSUPPORTED', rendered:p.renders.en, rendered_lang:'en',
      provenance:'UNTRANSLATED_FALLBACK \u2014 shown in source language; meaning NOT invented' };
  }
  return { ...base, rendered:p.renders[target_lang], rendered_lang:target_lang,
    provenance:'GOVERNED_PHRASEBOOK translation, version '+VERSION };
}
module.exports = { CATALOG, render, VERSION };
