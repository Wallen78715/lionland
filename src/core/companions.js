// LL-F-002G §10/§11 — GENERALIZED COMPANION ARCHITECTURE. Character data
// drives legitimate differences; engines never branch on lion identity.
// Each config derives presence and voice from canonical state only.
'use strict';
const collection = require('./collection');

const COMPANIONS = {
  col_lumen: {
    lion_id:'col_lumen', voice:'starlight hum', cue_style:'number-rhythm light',
    presence(store, ses, ctx){ // ctx: { adventureStage, travel }
      if (ctx.adventureStage){
        return { at: ctx.adventureStage.lumen_at, mood:'URGENT', via:'adventure' };
      }
      if (ctx.adventureCompleted && ses.zone_id === 'zon_science_lab') return { at:'spot_machine', mood:'JOYFUL' };
      if (ses.zone_id === 'zon_captain_square') return { at:'spot_fountain', mood:'CALM' };
      return null;
    },
    lines: { greet:'Lumen glows warmly and hums: "2, 4, 6, 8!" \u2728' }
  },
  col_coral: {
    lion_id:'col_coral', voice:'sea-song and splash patterns', cue_style:'navigation reactions',
    presence(store, ses, ctx){
      if (ctx.travel && ['BOARDING','DEPARTED','IN_TRANSIT'].includes(ctx.travel.state))
        return { at:'aboard', mood:'NAVIGATING', via:'travel' }; // Coral rides the bow wave
      if (ses.zone_id === 'zon_adventure_harbor') return { at:'spot_pier', mood:'PLAYFUL' };
      if (ses.zone_id === 'zon_isle_whispers') return { at:'spot_shore', mood:'CURIOUS' };
      return null;
    },
    lines: { greet:'Coral surfaces, balances a lost button on its nose, and winks. \u{1F30A}',
             nav_right:'Coral leaps clean over the bow \u2014 splash-splash! The right way!',
             nav_drift:'Coral circles the ship slowly, tail flat. Hmm... the water says otherwise.' }
  }
};
function present(store, session_id){
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state !== 'ACTIVE') return [];
  let ctx = { travel: store.state.travel?.[session_id] ?? null };
  try{
    const adv = require('./adventure');
    ctx.adventureStage = (function(){ const st = adv.currentStage(store, session_id); return st && ses.zone_id === st.zone ? st : null; })();
    ctx.adventureCompleted = adv.state(store, session_id).status === 'COMPLETED';
  }catch(e){}
  const out = [];
  for (const cfg of Object.values(COMPANIONS)){
    if (!collection.discovered(store, ses.player_id, cfg.lion_id)) continue; // presence follows canon, always
    const p = cfg.presence(store, ses, ctx);
    if (p) out.push({ lion_id: cfg.lion_id, name: collection.displayName(cfg.lion_id), ...p });
  }
  return out;
}
function line(lion_id, key){ return COMPANIONS[lion_id]?.lines?.[key] ?? null; }
module.exports = { COMPANIONS, present, line };
