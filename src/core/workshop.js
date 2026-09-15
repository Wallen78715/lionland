// WAVE 15 — CREATOR WORKSHOP. Bounded creation: the child arranges APPROVED
// components on a small grid. No free text, no uploads, no links, no code —
// a creation is a list of (component_id, x, y) triples and a title chosen
// from an approved word list. Creation is DURABLE and OWNED; it is never canon.
'use strict';
const { assertPlayable } = require('./session');
const { position } = require('./movement');
const COMPONENTS = {
  cmp_star:   { component_id:'cmp_star',   name:'Star',        glyph:'star' },
  cmp_leaf:   { component_id:'cmp_leaf',   name:'Leaf',        glyph:'leaf' },
  cmp_shell:  { component_id:'cmp_shell',  name:'Shell',       glyph:'shell' },
  cmp_lantern:{ component_id:'cmp_lantern',name:'Lantern',     glyph:'lantern' },
  cmp_flower: { component_id:'cmp_flower', name:'Flower',      glyph:'flower' },
  cmp_pawprint:{component_id:'cmp_pawprint',name:'Paw Print',  glyph:'paw' }
};
// Approved title words: the child composes a name from a closed vocabulary.
// This is why no arbitrary text (or PII) can ever live in a creation title.
const TITLE_WORDS = ['Sunny','Starry','Brave','Quiet','Golden','Little','Wandering','Happy',
                     'Garden','Harbor','Mountain','Island','Meadow','Lantern','Song','Dream'];
const GRID = { w:5, h:4, max_pieces:12 };
const STATUS = ['DRAFT','SAVED'];
function key(p, id){ return `${p}:creation:${id}`; }
// Two benches now: the cafe table where making began, and the workbench in the
// Creator Workshop. Same rules, same closed vocabularies, same ownership.
const BENCHES = [ { zone:'zon_lion_cafe', spot:'spot_table', hint:'sit at the table' },
                  { zone:'zon_creator_workshop', spot:'spot_workbench', hint:'stand at the workbench' } ];
function atBench(store, session_id){
  const ses = assertPlayable(store, session_id);
  const bench = BENCHES.find(b => b.zone === ses.zone_id);
  if (!bench) throw new Error('WRONG_ZONE_FOR_WORKSHOP');
  if (position(store, session_id) !== bench.spot) throw new Error('TOO_FAR_AWAY: '+bench.hint);
  return ses;
}
function validate(pieces, title_words){
  if (!Array.isArray(pieces) || pieces.length === 0) throw new Error('EMPTY_CREATION');
  if (pieces.length > GRID.max_pieces) throw new Error('TOO_MANY_PIECES');
  for (const p of pieces){
    if (!COMPONENTS[p.component_id]) throw new Error('UNKNOWN_COMPONENT'); // closed set: no injection surface
    if (!Number.isInteger(p.x) || !Number.isInteger(p.y) || p.x<0 || p.y<0 || p.x>=GRID.w || p.y>=GRID.h) throw new Error('OFF_GRID');
  }
  if (!Array.isArray(title_words) || title_words.length < 1 || title_words.length > 3) throw new Error('BAD_TITLE_LENGTH');
  for (const w of title_words) if (!TITLE_WORDS.includes(w)) throw new Error('UNKNOWN_TITLE_WORD'); // closed vocabulary: no free text, no PII
  return true;
}
function save(store, session_id, { creation_id, pieces, title_words }){
  const ses = atBench(store, session_id);
  validate(pieces, title_words);
  const id = creation_id ?? `cre_${ses.player_id}_${Object.keys(store.state.creations||{}).length+1}`;
  const existing = store.state.creations?.[key(ses.player_id, id)];
  if (existing && existing.owner !== ses.player_id) throw new Error('NOT_YOUR_CREATION');
  store.emit('CREATION_EVENT', id, ses.player_id, { key:key(ses.player_id, id),
    rec:{ creation_id:id, owner:ses.player_id, pieces, title: title_words.join(' '),
          status:'SAVED', canon:false, visibility:'PRIVATE_TO_SELF' } });
  return { saved:id, title:title_words.join(' '), canon:false,
    note:'Yours to keep. Lion Land keeps its own stories separate \u2014 your creation stays yours.' };
}
function mine(store, player_id){
  return Object.values(store.state.creations ?? {}).filter(c=>c.owner===player_id);
}
function remove(store, session_id, creation_id){
  const ses = atBench(store, session_id);
  const rec = store.state.creations?.[key(ses.player_id, creation_id)];
  if (!rec) throw new Error('UNKNOWN_CREATION');
  if (rec.owner !== ses.player_id) throw new Error('NOT_YOUR_CREATION');
  store.emit('CREATION_EVENT', creation_id, ses.player_id, { key:key(ses.player_id, creation_id), rec:null });
  return { deleted:creation_id };
}
module.exports = { COMPONENTS, TITLE_WORDS, GRID, STATUS, BENCHES, save, mine, remove, validate };
