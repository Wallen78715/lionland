// F-009 continuation — THE HEALTH GARDEN (mechanics: CREATIVE_PROPOSAL).
// The zone that proves SLOW persistence: what a child plants today is still
// growing tomorrow. Growth is CARE-DRIVEN, never clock-driven (002H law:
// time gates nothing): a plant grows when watered, at most once per session —
// so coming back is what makes things grow. Facts are gentle, builder-written,
// provenance-labeled. No withering, no guilt: an unwatered plant just waits.
'use strict';
const { assertPlayable } = require('./session');
const { position } = require('./movement');

const SEEDS = {
  seed_sunfruit:  { seed_id:'seed_sunfruit',  name:'Sun-Fruit',      fact:'Sunshine helps plants make their own food. Playing outside in daylight helps people feel good too!' },
  seed_moonmelon: { seed_id:'seed_moonmelon', name:'Moon-Melon',     fact:'Every living thing needs rest to grow \u2014 plants, lions, and you.' },
  seed_rainberry: { seed_id:'seed_rainberry', name:'Rainbow-Berry',  fact:'Water is life\u2019s favorite drink. Plants sip it through their roots!' }
};
const STAGES = ['SEED','SPROUT','BUD','BLOOM']; // BLOOM is harvestable
const FACT_PROVENANCE = 'BUILDER_WRITTEN_SIMPLIFIED \u2014 gentle nature facts for children; not medical or nutritional guidance';
const PLOTS = ['plot_1','plot_2','plot_3'];

function key(p, plot){ return `${p}:garden:${plot}`; }
function plots(store, player_id){
  return PLOTS.map(plot => {
    const rec = store.state.garden[key(player_id, plot)];
    return rec ? { plot, ...rec, stage_name: STAGES[rec.stage] } : { plot, empty:true };
  });
}
function plant(store, session_id, plot, seed_id){
  const ses = ctx(store, session_id);
  if (!PLOTS.includes(plot)) throw new Error('UNKNOWN_PLOT');
  if (!SEEDS[seed_id]) throw new Error('UNKNOWN_SEED');
  if (store.state.garden[key(ses.player_id, plot)]) throw new Error('PLOT_ALREADY_PLANTED');
  store.emit('GARDEN_EVENT', plot, ses.player_id, { key:key(ses.player_id, plot),
    rec:{ seed_id, stage:0, watered_in:[] } });
  return { planted: seed_id, plot, line:`You tuck the ${SEEDS[seed_id].name} seed into the warm earth.` };
}
function water(store, session_id, plot){
  const ses = ctx(store, session_id);
  const rec = store.state.garden[key(ses.player_id, plot)];
  if (!rec) throw new Error('NOTHING_PLANTED_HERE');
  if (rec.stage >= STAGES.length - 1) return { grown:false, line:'It is in full bloom \u2014 ready to pick!' };
  if (rec.watered_in.includes(session_id))
    return { grown:false, rested:false, line:'The soil is already dark and damp. Growing takes time \u2014 come back and see!' }; // once per session: returning IS the mechanic
  const next = rec.stage + 1;
  store.emit('GARDEN_EVENT', plot, ses.player_id, { key:key(ses.player_id, plot),
    rec:{ ...rec, stage: next, watered_in:[...rec.watered_in, session_id] } });
  const seed = SEEDS[rec.seed_id];
  return { grown:true, stage: STAGES[next],
    line: next === STAGES.length-1 ? `The ${seed.name} bursts into bloom!` : `A little ${STAGES[next].toLowerCase()} unfurls. ${seed.fact}`,
    fact_provenance: FACT_PROVENANCE };
}
function harvest(store, session_id, plot){
  const ses = ctx(store, session_id);
  const rec = store.state.garden[key(ses.player_id, plot)];
  if (!rec) throw new Error('NOTHING_PLANTED_HERE');
  if (rec.stage < STAGES.length - 1) throw new Error('NOT_IN_BLOOM_YET');
  store.emit('GARDEN_EVENT', plot, ses.player_id, { key:key(ses.player_id, plot), rec:null }); // plot returns to earth
  store.emit('PROGRESS_GRANTED', ses.player_id, 'system', { player_id:ses.player_id,
    grant_id:`grant_${ses.player_id}_first_harvest`, stars:1, badge:'garden_grower' }); // idempotent: first harvest only
  const seed = SEEDS[rec.seed_id];
  return { harvested: rec.seed_id,
    line:`You pick the ${seed.name}! Captain declares a tiny picnic on the spot. ${seed.fact}`,
    picnic:true, fact_provenance: FACT_PROVENANCE };
}
function ctx(store, session_id){
  const ses = assertPlayable(store, session_id);
  if (ses.zone_id !== 'zon_health_garden') throw new Error('WRONG_ZONE_FOR_GARDEN');
  if (position(store, session_id) !== 'spot_plots') throw new Error('TOO_FAR_AWAY: walk to the plots');
  return ses;
}
module.exports = { SEEDS, STAGES, PLOTS, plots, plant, water, harvest, FACT_PROVENANCE };
