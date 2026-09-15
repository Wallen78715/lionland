// F-014 — THE KNOWLEDGE TOWER. A vertical mystery, not an educational room.
//
// BINDING RULE (Founder): the child climbs because they want to know what is at
// the top. Learning is what happens on the way.
//
// THE ARCHITECTURE MOVES. Each landing is sealed until its mechanism turns, so
// climbing is a physical act, not a menu. Crucially, EVERY floor has more than
// one way through: turn the mechanism, answer the echo, or find what the floor
// hides. A wrong answer NEVER blocks and never shames — it moves the tower into
// a different configuration, which opens a different route and a different
// discovery. Being wrong is how you find the hidden stair.
'use strict';
const { assertPlayable } = require('./session');
const { position } = require('./movement');

const FLOORS = {
  f_hall: { floor_id:'f_hall', level:0, spot:'spot_tower_hall', name:'The Turning Hall',
    sealed:false, blend:['STORY','LOGIC'], captain:'Nobody has been to the top in a long while. Shall we?' },
  f_gears: { floor_id:'f_gears', level:1, spot:'spot_gears', name:'The Floor of Gears',
    blend:['MATHS','LOGIC'],
    mechanism:{ id:'mech_gears', prompt:'Three brass gears. The big one turns once for every FOUR turns of the small one. Turn the small one twelve times \u2014 how many times does the big one go round?',
      options:['1','3','4','12'], answer:'3',
      right:'The gears lock into place with a deep clunk and the ceiling opens.',
      wrong:'The gears slip into a different arrangement \u2014 and a narrow gap grinds open behind them.' },
    riddle:{ id:'rid_gears', prompt:'I have teeth but never eat, I turn but never walk. What am I?', options:['A gear','A lion','A river'], answer:'A gear' },
    hides:{ id:'hid_gears', what:'a brass key shaped like a paw', leads_to:'spot_hidden_stair' },
    artifact:{ artifact_id:'art_gear_tooth', name:'A single brass tooth', line:'Warm, worn smooth. Somebody carried this for years.' },
    captain:'Listen \u2014 the whole tower is one machine. This floor is its heart.' },
  f_maps: { floor_id:'f_maps', level:2, spot:'spot_maps', name:'The Room of Old Maps',
    blend:['GEOGRAPHY','STORY'],
    mechanism:{ id:'mech_maps', prompt:'The great wall map has one island drawn twice, in two different seas. Which sea is the LIE?',
      options:['The northern sea','The eastern sea','Neither \u2014 the island moved'], answer:'Neither \u2014 the island moved',
      right:'The map slides aside. Behind it: stairs, and a draught that smells of salt.',
      wrong:'The map rolls itself up with a snap, revealing a older map beneath \u2014 and a different way on.' },
    riddle:{ id:'rid_maps', prompt:'Which way does a compass point when it is lying on its back?', options:['North','Still north','Down'], answer:'Still north' },
    hides:{ id:'hid_maps', what:'a map with your own harbour inked in a stranger\u2019s hand', leads_to:'spot_echoes' },
    artifact:{ artifact_id:'art_torn_map', name:'A torn map corner', line:'The coastline matches Adventure Harbor. Older, though. Much older.' },
    captain:'Someone mapped our harbour before we did. That is a good mystery.' },
  f_echoes: { floor_id:'f_echoes', level:3, spot:'spot_echoes', name:'The Hall of Echoes',
    blend:['LANGUAGE','LOGIC'],
    mechanism:{ id:'mech_echoes', prompt:'The hall repeats the LAST word you say. To open the door you must say a sentence whose last word is its own echo. Choose one:',
      options:['"Open the door door"','"Echo"','"Say nothing"'], answer:'"Echo"',
      right:'The word comes back doubled and the door swings wide.',
      wrong:'The hall swallows the words and hums instead \u2014 the hum shakes dust off a hatch in the floor.' },
    riddle:{ id:'rid_echoes', prompt:'I speak only when spoken to, and only your own words. What am I?', options:['An echo','A friend','A book'], answer:'An echo' },
    hides:{ id:'hid_echoes', what:'a hatch under the dust', leads_to:'spot_prisms' },
    artifact:{ artifact_id:'art_echo_shell', name:'A listening shell', line:'Hold it up and you hear this room, even when you have left it.' },
    captain:'Careful what you call up here. It answers.' },
  f_prisms: { floor_id:'f_prisms', level:4, spot:'spot_prisms', name:'The Prism Gallery',
    blend:['SCIENCE','MATHS'],
    mechanism:{ id:'mech_prisms', prompt:'Five prisms, one beam. To light the stair you must send the beam through the prisms in the order of the colours it makes. Which colour comes FIRST?',
      options:['Red','Green','Violet'], answer:'Red',
      right:'The beam bends through all five and paints a staircase of light.',
      wrong:'The beam scatters wildly \u2014 and where it strikes the wall, a door you had not seen glows around its edges.',
      truth:'SIMPLIFIED_MODEL: a children\u2019s picture of light and colour, not a reviewed physics simulation.' },
    riddle:{ id:'rid_prisms', prompt:'What do you get if you send white light through glass just so?', options:['All the colours','No colours','A shadow'], answer:'All the colours' },
    hides:{ id:'hid_prisms', what:'a glass lens with a lion etched in it', leads_to:'spot_observatory' },
    artifact:{ artifact_id:'art_lion_lens', name:'A lion-etched lens', line:'Look through it and everything gains a faint gold edge.' },
    captain:'The Wonder Lab would love this floor. Do not tell them.' },
  f_observatory: { floor_id:'f_observatory', level:5, spot:'spot_observatory', name:'The Observatory',
    blend:['SCIENCE','STORY'], summit:true,
    artifact:{ artifact_id:'art_orrery_key', name:'The orrery key', line:'Small, heavy, and it fits something enormous.' },
    captain:'There it is. The whole sky in brass, and it has been waiting.' }
};
const ROUTES = ['MECHANISM','RIDDLE','DISCOVERY']; // three honest ways through every floor
const ORDER = ['f_hall','f_gears','f_maps','f_echoes','f_prisms','f_observatory'];

function key(p){ return `${p}:tower`; }
function state(store, session_id){
  const ses = assertPlayable(store, session_id);
  return store.state.tower?.[key(ses.player_id)] ??
    // you walk in and the gear floor is right there; the tower seals from the
    // SECOND floor up, so the first thing a child meets is a way on, not a wall.
    { opened:['f_hall','f_gears'], artifacts:[], routes:{}, configuration:'ALIGNED', orrery:false };
}
function emit(store, player_id, rec){ store.emit('TOWER_EVENT', 'tower', player_id, { key:key(player_id), rec }); }
function inTower(store, session_id){
  const ses = assertPlayable(store, session_id);
  if (ses.zone_id !== 'zon_knowledge_tower') throw new Error('WRONG_ZONE_FOR_TOWER');
  return ses;
}
function floorAt(spot){ return Object.values(FLOORS).find(f=>f.spot === spot) ?? null; }
function opened(store, session_id, floor_id){ return state(store, session_id).opened.includes(floor_id); }

// Standing on a sealed landing tells you so, physically, and offers every way on.
function look(store, session_id){
  const ses = inTower(store, session_id);
  const spot = position(store, session_id);
  if (spot === 'spot_hidden_stair'){
    const st = state(store, session_id);
    return { hidden_stair:true, usable: st.artifacts.includes('art_gear_tooth') || st.routes.f_gears === 'DISCOVERY',
      line: 'A stair with no handrail, spiralling up inside the wall. It skips two floors entirely.' };
  }
  const f = floorAt(spot);
  if (!f) throw new Error('NOT_A_LANDING');
  const st = state(store, session_id);
  if (!st.opened.includes(f.floor_id))
    return { floor:f.name, sealed:true, line:'The landing is dark. The architecture above has not turned yet.',
      captain:'Something down here moves something up there. Have a look around.' };
  return { floor:f.name, sealed:false, blend:f.blend ?? [], captain:f.captain,
    ways_on: f.summit ? [] : ROUTES,
    mechanism: f.mechanism ? { prompt:f.mechanism.prompt, options:f.mechanism.options, truth:f.mechanism.truth ?? null } : null,
    riddle: f.riddle ? { prompt:f.riddle.prompt, options:f.riddle.options } : null,
    artifact_here: f.artifact && !st.artifacts.includes(f.artifact.artifact_id) ? 'something is here' : null };
}
// The mechanism. Right opens the way up. WRONG RECONFIGURES THE TOWER and opens
// a different way — never a failure, never a penalty, never a retry counter.
function turn(store, session_id, choice){
  const ses = inTower(store, session_id);
  const f = floorAt(position(store, session_id));
  if (!f || !f.mechanism) throw new Error('NO_MECHANISM_HERE');
  if (!opened(store, session_id, f.floor_id)) throw new Error('LANDING_SEALED');
  if (!f.mechanism.options.includes(choice)) throw new Error('UNKNOWN_CHOICE');
  const st = state(store, session_id);
  const correct = choice === f.mechanism.answer;
  const next = ORDER[ORDER.indexOf(f.floor_id) + 1];
  if (correct){
    emit(store, ses.player_id, { ...st, opened:[...new Set([...st.opened, next])],
      routes:{ ...st.routes, [f.floor_id]:'MECHANISM' }, configuration:'ALIGNED' });
    return { opened_way:'UP', line:f.mechanism.right, penalty:null, captain:f.captain };
  }
  // the tower moves instead
  emit(store, ses.player_id, { ...st, configuration:'SHIFTED',
    discovered:[...new Set([...(st.discovered ?? []), f.hides.id])] });
  return { opened_way:'ELSEWHERE', line:f.mechanism.wrong, penalty:null, shame:null, retry_count:null,
    now_visible:f.hides.what, captain:'Ha! Look what that did. I would never have found that on purpose.',
    note:'Nothing was wrong here. The tower simply went another way.' };
}
// The riddle: a second honest route, same destination.
function answerRiddle(store, session_id, choice){
  const ses = inTower(store, session_id);
  const f = floorAt(position(store, session_id));
  if (!f || !f.riddle) throw new Error('NO_RIDDLE_HERE');
  if (!opened(store, session_id, f.floor_id)) throw new Error('LANDING_SEALED');
  const st = state(store, session_id);
  if (choice !== f.riddle.answer)
    return { correct:false, penalty:null, captain:'Say it again slowly. The tower is patient and so am I.' };
  const next = ORDER[ORDER.indexOf(f.floor_id) + 1];
  emit(store, ses.player_id, { ...st, opened:[...new Set([...st.opened, next])],
    routes:{ ...st.routes, [f.floor_id]:'RIDDLE' } });
  return { correct:true, opened_way:'UP', captain:'That is the one. Up we go.' };
}
// The third route: what the floor hides, found by looking rather than answering.
function search(store, session_id){
  const ses = inTower(store, session_id);
  const f = floorAt(position(store, session_id));
  if (!f || !f.hides) throw new Error('NOTHING_HIDDEN_HERE');
  if (!opened(store, session_id, f.floor_id)) throw new Error('LANDING_SEALED');
  const st = state(store, session_id);
  const next = ORDER[ORDER.indexOf(f.floor_id) + 1];
  emit(store, ses.player_id, { ...st, opened:[...new Set([...st.opened, next])],
    routes:{ ...st.routes, [f.floor_id]:'DISCOVERY' },
    discovered:[...new Set([...(st.discovered ?? []), f.hides.id])] });
  return { found:f.hides.what, opened_way:'UP', leads_to:f.hides.leads_to,
    captain:'You went looking instead of answering. That is its own kind of clever.' };
}
// Artifacts: one of each in the world, taken by being there. No grind, no stars.
function take(store, session_id){
  const ses = inTower(store, session_id);
  const f = floorAt(position(store, session_id));
  if (!f || !f.artifact) throw new Error('NOTHING_TO_TAKE_HERE');
  if (!opened(store, session_id, f.floor_id)) throw new Error('LANDING_SEALED');
  const st = state(store, session_id);
  if (st.artifacts.includes(f.artifact.artifact_id)) return { already:true, artifact:f.artifact.name };
  emit(store, ses.player_id, { ...st, artifacts:[...st.artifacts, f.artifact.artifact_id] });
  return { artifact:f.artifact.artifact_id, name:f.artifact.name, line:f.artifact.line, stars:null };
}
// The summit. The reason to climb — and it answers none of the Founder mysteries.
function wakeOrrery(store, session_id){
  const ses = inTower(store, session_id);
  if (position(store, session_id) !== 'spot_observatory') throw new Error('NOT_AT_THE_SUMMIT');
  if (!opened(store, session_id, 'f_observatory')) throw new Error('LANDING_SEALED');
  const st = state(store, session_id);
  if (!st.artifacts.includes('art_orrery_key')) throw new Error('NO_KEY: something small and heavy is missing');
  if (st.orrery) return { already:true };
  emit(store, ses.player_id, { ...st, orrery:true });
  store.emit('PROGRESS_GRANTED', ses.player_id, 'system', { player_id:ses.player_id,
    grant_id:`grant_${ses.player_id}_tower_summit`, stars:0, badge:'climbed_the_tower' });
  return { orrery:true, stars:null,
    line:'The key turns. Brass planets lift, swing, and begin to move \u2014 the whole sky, wheeling slowly over your head, lit from inside.',
    captain:'THAT is what was at the top. Worth the climb, little lion?',
    note:'Nothing here explains the Starlight Door or the northern mist. Those are still theirs to keep.' };
}
function progress(store, session_id){
  const st = state(store, session_id);
  return { floors_opened:st.opened.length, of:ORDER.length, artifacts:st.artifacts.length,
    routes_taken:st.routes, orrery:st.orrery, configuration:st.configuration };
}
module.exports = { FLOORS, ORDER, ROUTES, state, look, turn, answerRiddle, search, take, wakeOrrery, progress, opened };
