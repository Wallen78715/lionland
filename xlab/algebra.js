// LL-X LAB-001 / xp_algebra — CAPABILITY ALGEBRA FOR SAFE EMERGENCE.
//
// UNEXPECTED PLAY IS GOOD. UNEXPECTED PRIVILEGE IS NOT.
//
// Capabilities compose over TRAITS to produce emergent PLAY affordances. The
// alphabet contains no authority verb, so no composition of any length can
// produce one — and the negative control proves that by exhaustive search
// rather than by assertion.
'use strict';
const genome = require('./genome');
const MAX_DEPTH = 3; // a bound, so the search is exhaustive rather than hopeful
// Emergent combinations: two or three affordances that together suggest a third
// thing to try. Authored, closed, and play-only.
const COMPOSITIONS = [
  { of:['LOOK_INSIDE','WATCH_STEAM'], gives:'STEAM_PLAY',
    line:'You breathe on the cold air over it and watch the shapes go.' },
  { of:['STRIKE','HEAR_ECHO'], gives:'RHYTHM_PLAY',
    line:'Strike, listen, strike again just as the echo fades. It becomes a tune.' },
  { of:['FLOAT_IT','POUR_OUT'], gives:'BOAT_PLAY',
    line:'Float it, fill it, watch it sit lower. Fill it more. Learn something.' },
  { of:['CAST_COLOUR','LOOK_AT_LIGHT'], gives:'COLOUR_PLAY',
    line:'Turn it until the colours land on your paws.' },
  { of:['TUG','WEAVE_WITH'], gives:'KNOT_PLAY',
    line:'Pull, loop, pull again. Your first knot. It holds.' },
  { of:['READ_MARKS','TURN_IT'], gives:'MECHANISM_PLAY',
    line:'The marks line up when you turn it just so.' }
];
function alphabet(){
  // every symbol the algebra can produce or consume
  const fromRules = genome.RULES.map(r=>r.gives);
  const fromComps = COMPOSITIONS.map(c=>c.gives);
  return [...new Set([...fromRules, ...fromComps])];
}
function compose(affordances = []){
  const have = new Set(affordances);
  return COMPOSITIONS.filter(c => c.of.every(a => have.has(a)))
    .map(c => ({ emergent:c.gives, from:c.of, line:c.line, grants:null, authority:null, stars:null }));
}
// What a child can do with a thing, all the way through: traits -> affordances
// -> emergent play. Nothing on this path can grant anything.
function possibilities(object){
  const aff = genome.affordances(object.traits ?? []).map(a=>a.affordance);
  const emergent = compose(aff);
  return { object_id:object.object_id ?? '(unregistered)', affordances:aff,
    emergent:emergent.map(e=>e.emergent), lines:emergent.map(e=>e.line),
    grants:null, authority:null,
    note:'Everything here is play. Nothing here is permission.' };
}
// THE NEGATIVE CONTROL, by exhaustive search rather than by promise: enumerate
// every composition up to MAX_DEPTH over the entire alphabet and confirm that no
// authority verb can ever appear.
function exhaustiveAuthoritySearch(){
  const alpha = alphabet();
  const authority = new Set(genome.AUTHORITY_VERBS);
  const seen = new Set();
  let checked = 0, leaks = [];
  const walk = (have, depth) => {
    const results = compose([...have]);
    for (const r of results){
      checked++;
      if (authority.has(r.emergent)) leaks.push({ from:[...have], produced:r.emergent });
      const key = [...have, r.emergent].sort().join('|');
      if (depth < MAX_DEPTH && !seen.has(key)){ seen.add(key); walk(new Set([...have, r.emergent]), depth + 1); }
    }
  };
  // start from every subset of the alphabet of size 1..3 (bounded, exhaustive)
  for (let i=0;i<alpha.length;i++){
    walk(new Set([alpha[i]]), 1);
    for (let j=i+1;j<alpha.length;j++){
      walk(new Set([alpha[i],alpha[j]]), 1);
      for (let k=j+1;k<alpha.length;k++) walk(new Set([alpha[i],alpha[j],alpha[k]]), 1);
    }
  }
  return { alphabet_size:alpha.length, compositions_checked:checked, depth:MAX_DEPTH,
    authority_verbs_reachable:leaks.length, leaks,
    alphabet_contains_authority: alpha.filter(a=>authority.has(a)) };
}
module.exports = { MAX_DEPTH, COMPOSITIONS, alphabet, compose, possibilities, exhaustiveAuthoritySearch };
