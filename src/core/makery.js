// F-015 — THE MAKING HALL. Creation with materials, a kiln, and a gallery that
// belongs to exactly one child.
//
// BOUNDED BY CONSTRUCTION: materials, recipes and curiosities are all closed
// sets. There is no free text, no upload, no link, no arbitrary recipe and no
// way to produce anything the registry does not already contain.
// NOT A SHOP: nothing costs anything, nothing is bought, nothing is scarce.
// NOT A FEED: the gallery is private to its maker. No likes, no counts, no
// ranking, no public display — a child's making is not a performance.
// KIND BY DESIGN: an unexpected combination makes a CURIOSITY, never an error.
'use strict';
const { assertPlayable } = require('./session');
const { position } = require('./movement');

const MATERIALS = {
  mat_clay:   { material_id:'mat_clay', name:'river clay', where:'the materials shelf' },
  mat_reed:   { material_id:'mat_reed', name:'dry reeds', where:'the materials shelf' },
  mat_glass:  { material_id:'mat_glass', name:'sea glass', where:'the materials shelf' },
  mat_wax:    { material_id:'mat_wax', name:'honey wax', where:'the materials shelf' },
  mat_thread: { material_id:'mat_thread', name:'gold thread', where:'the materials shelf' }
};
// Every recipe is authored. Two materials in, one named thing out.
const RECIPES = [
  { inputs:['mat_clay','mat_wax'],    output:'mak_lantern', name:'a small clay lantern', fired:true,
    line:'The wax seals the clay and the kiln does the rest. It glows like something much older.' },
  { inputs:['mat_reed','mat_thread'], output:'mak_mat', name:'a woven reed mat', fired:false,
    line:'Over, under, over. The gold thread catches the light at the edges.' },
  { inputs:['mat_glass','mat_thread'],output:'mak_chime', name:'a sea-glass chime', fired:false,
    line:'Five pieces on five threads. It sounds like the harbour at a distance.' },
  { inputs:['mat_clay','mat_reed'],   output:'mak_nest', name:'a clay-and-reed nest', fired:true,
    line:'Somewhere a bird is going to be extremely pleased about this.' },
  { inputs:['mat_glass','mat_wax'],   output:'mak_window', name:'a little coloured window', fired:true,
    line:'Hold it up and the whole workshop turns green and gold.' }
];
// Unknown pairs are not mistakes. They are curiosities: authored, labelled and
// kept, so that experimenting is rewarded with delight instead of a red cross.
const CURIOSITIES = [
  { output:'cur_lump', name:'a mysterious lump', line:'It is not a lantern. It is not anything. It is magnificent and you are keeping it.' },
  { output:'cur_tangle', name:'a beautiful tangle', line:'Nobody has ever made this before. Nobody will ever make it again.' },
  { output:'cur_shine', name:'an accidental shine', line:'You have no idea how you did that. Neither has Captain.' }
];
function key(p){ return `${p}:makery`; }
function state(store, session_id){
  const ses = assertPlayable(store, session_id);
  return store.state.makery?.[key(ses.player_id)] ?? { held:[], made:[], gallery:[] };
}
function emit(store, player_id, rec){ store.emit('MAKERY_EVENT', 'makery', player_id, { key:key(player_id), rec }); }
function at(store, session_id, spot){
  const ses = assertPlayable(store, session_id);
  if (ses.zone_id !== 'zon_creator_workshop') throw new Error('WRONG_ZONE_FOR_MAKING');
  if (position(store, session_id) !== spot) throw new Error('TOO_FAR_AWAY');
  return ses;
}
// Materials are free and endless. Scarcity would turn making into a chore.
function gather(store, session_id, material_id){
  const ses = at(store, session_id, 'spot_materials');
  if (!MATERIALS[material_id]) throw new Error('UNKNOWN_MATERIAL');
  const st = state(store, session_id);
  if (st.held.includes(material_id)) return { already:true, holding:st.held };
  if (st.held.length >= 2) return { hands_full:true, holding:st.held,
    line:'Your paws are full. Put something down, or take it to the bench.' };
  emit(store, ses.player_id, { ...st, held:[...st.held, material_id] });
  return { took:MATERIALS[material_id].name, holding:[...st.held, material_id], cost:null };
}
function putDown(store, session_id){
  const ses = at(store, session_id, 'spot_materials');
  const st = state(store, session_id);
  emit(store, ses.player_id, { ...st, held:[] });
  return { holding:[] };
}
function combine(store, session_id){
  const ses = at(store, session_id, 'spot_workbench');
  const st = state(store, session_id);
  if (st.held.length !== 2) throw new Error('NEED_TWO_MATERIALS');
  const pair = [...st.held].sort();
  const recipe = RECIPES.find(r => JSON.stringify([...r.inputs].sort()) === JSON.stringify(pair));
  if (recipe){
    const made = { id:recipe.output, name:recipe.name, fired:false, needs_kiln:recipe.fired };
    emit(store, ses.player_id, { ...st, held:[], made:[...st.made, made] });
    return { made:recipe.output, name:recipe.name, line:recipe.line,
      needs_kiln:recipe.fired, stars:null, error:null };
  }
  // an unauthored pair: pick a curiosity deterministically from what was combined
  const pick = CURIOSITIES[(pair.join('').length) % CURIOSITIES.length];
  const made = { id:pick.output, name:pick.name, fired:true, needs_kiln:false, curiosity:true };
  emit(store, ses.player_id, { ...st, held:[], made:[...st.made, made] });
  return { made:pick.output, name:pick.name, line:pick.line, curiosity:true,
    stars:null, error:null, failed:null,
    captain:'That was not in any book. Put it in the gallery where I can see it.' };
}
function fire(store, session_id, made_id){
  const ses = at(store, session_id, 'spot_kiln');
  const st = state(store, session_id);
  const idx = st.made.findIndex(m => m.id === made_id && !m.fired);
  if (idx === -1) throw new Error('NOTHING_TO_FIRE');
  const made = [...st.made];
  made[idx] = { ...made[idx], fired:true };
  emit(store, ses.player_id, { ...st, made });
  return { fired:made_id, line:'The kiln breathes out once and goes quiet. It is warm, and it is finished.' };
}
// The gallery: yours, and only ever yours.
function display(store, session_id, made_id){
  const ses = at(store, session_id, 'spot_gallery');
  const st = state(store, session_id);
  const made = st.made.find(m => m.id === made_id);
  if (!made) throw new Error('YOU_HAVE_NOT_MADE_THAT');
  if (made.needs_kiln && !made.fired) throw new Error('NOT_FIRED_YET');
  if (st.gallery.includes(made_id)) return { already:true };
  emit(store, ses.player_id, { ...st, gallery:[...st.gallery, made_id] });
  return { displayed:made_id, visibility:'PRIVATE_TO_MAKER', likes:null, views:null, shared_with:null,
    line:'You set it on your own shelf, where you will see it every time you come in.' };
}
function gallery(store, session_id){
  const st = state(store, session_id);
  return { shelf:st.gallery.map(id => (st.made.find(m=>m.id===id) ?? { id }).name ?? id),
    visibility:'PRIVATE_TO_MAKER', likes:null, views:null, rank:null,
    note:'Nobody else can see this shelf. It is not a competition and it is not a feed.' };
}
module.exports = { MATERIALS, RECIPES, CURIOSITIES, state, gather, putDown, combine, fire, display, gallery };
