'use strict';
/* Lion Land — Golden Interactive Journey UI (LL-F-002 / LL-F-002A).
   Every consequence comes from the engine: movement, object state, rewards,
   communication, termination. Presentation is downstream of authority. */
const L = globalThis.LionLand;
const FURS  = { golden:'#E8A83C', sand:'#D9B98A', copper:'#C46A3A', snow:'#EDE7DA', night:'#5A6B7A' };
const MANES = { classic:'#8A5222', wild:'#6E3D18', braided:'#A2632C', short:'#8A5222', star:'#4E3A6B' };
const FLAGEMOJI = { SE:'\u{1F1F8}\u{1F1EA}', US:'\u{1F1FA}\u{1F1F8}', FR:'\u{1F1EB}\u{1F1F7}', EG:'\u{1F1EA}\u{1F1EC}', JP:'\u{1F1EF}\u{1F1F5}', BR:'\u{1F1E7}\u{1F1F7}', IN:'\u{1F1EE}\u{1F1F3}', KE:'\u{1F1F0}\u{1F1EA}', DE:'\u{1F1E9}\u{1F1EA}', MX:'\u{1F1F2}\u{1F1FD}' };

const app = {
  store: new L.Store(new L.MemoryDriver()),
  parent_id: null, subject_id: null, player_id: null, session_id: null,
  look: { fur:'golden', mane:'classic', outfit:'explorer', accessory:'none', expression:'happy' },
  flag: null, name:'', age:7, tab:'world', screen:'opening', nameNote:null, pose:'stand', facing:1, activeSubject:null,
  cafeGuest:null, lastBubble:null, celebrating:false,
  arrival:null, squareView:'plaza', bridgeFizzle:false, discPanel:null, discOpp:null, discFizzle:false, capLine:null, capBusy:false, moveMode:'WALK', advSeq:[], advFizzle:false, advNote:null, patternPeek:null, expNote:null, expFizzle:false, gardenNote:null, seedPick:null, teleLine:null, expState:'pick', expCC:null, expBrief:null
};
const CHILD_SCOPED_DEFAULTS = JSON.parse(JSON.stringify({
  look: app.look, flag: app.flag, name: app.name, age: app.age, nameNote: app.nameNote,
  activeSubject: app.activeSubject, cafeGuest: app.cafeGuest, lastBubble: app.lastBubble,
  celebrating: app.celebrating, arrival: app.arrival, squareView: app.squareView,
  discPanel: app.discPanel, discOpp: app.discOpp, capLine: app.capLine, capBusy: app.capBusy,
  moveMode: app.moveMode, advSeq: app.advSeq, advNote: app.advNote, patternPeek: app.patternPeek,
  expNote: app.expNote, gardenNote: app.gardenNote, seedPick: app.seedPick, teleLine: app.teleLine,
  expState: app.expState, expCC: app.expCC, expBrief: app.expBrief, pose: app.pose, facing: app.facing,
  helpPanel: null, helpAction: null
}));
app.parent_id = L.parent.createParent(app.store);

function esc(s){ return String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function toast(msg){ const t=document.getElementById('toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove('show'),2600); }
function policy(){ return L.parent.getPolicy(app.store, app.subject_id); }
function sessionState(){ const s=app.session_id && app.store.state.sessions[app.session_id]; return s? s.state : null; }
function progress(){ return app.store.state.progress[app.player_id] || { stars:0, badges:[] }; }
function pos(){ return L.movement.position(app.store, app.session_id); }
function objState(id){ return L.objects.objectState(app.store, app.player_id, id); }
// FINDING 17 — NO ACTIVE SUBJECT/PLAYER => NO CHILD SESSION MAY REMAIN
// ACTIONABLE THROUGH THE CLIENT. Clearing the visible identity while leaving a
// live session_id behind made the previous child's world reachable from a
// screen that believed no child was present. Identity and authority now move
// together, and a guard below makes that structural rather than per-transition.
function releaseChildAuthority(){
  if (arrivalTimer){ clearInterval(arrivalTimer); arrivalTimer = null; }
  app.subject_id = null; app.player_id = null; app.session_id = null;
  app.activeSubject = null; app.arrival = null; app.cafeGuest = null;
  app.lastBubble = null; app.helpPanel = null; app.helpAction = null;
  app.look = { fur:'golden', mane:'classic', outfit:'explorer', accessory:'none', expression:'happy' };
  app.flag = null; app.pose = 'stand'; app.facing = 1;
}
// A child may act only when the client's identity and canon's session agree.
// A stale session must never be a capability tunnel.
function childAuthorityCoherent(){
  if (!app.subject_id || !app.player_id || !app.session_id) return false;
  const s = app.store.state.sessions[app.session_id];
  if (!s) return false;
  return s.player_id === app.player_id && s.subject_id === app.subject_id;
}
// FINDING 19 — `typeof matchMedia === 'function'` proves it exists, not that
// calling it is safe: some hardened browsers and privacy extensions make it
// throw, and the exception surfaced to the child as a failure message during
// ordinary onboarding. Asking is now safe, and a browser that will not answer
// is treated as no preference rather than as an error.
function prefersReducedMotion(){
  try { return typeof matchMedia === 'function' && !!matchMedia('(prefers-reduced-motion: reduce)').matches; }
  catch(e){ return false; }
}
function friendly(err){
  const m = err.message||'';
  if(m.includes('ZONE_NOT_OPEN')) return 'This place is still being built. Coming soon means coming soon!';
  if(m.includes('ACCESS_REQUIREMENT')){
    // FINDING 30 — thirteen zones need the gate; the island needs a VOYAGE. The
    // engine says which in its own error text ("arrive by ship") and this threw
    // it away, telling a child to walk through a gate they had already walked
    // through. A refusal should say what would actually help.
    if (/ship|sail|sea|expedition/i.test(m)) return 'That island is out at sea. You will need to sail there!';
    return 'Walk through Lion Gate first!';
  }
  if(m.includes('SESSION_NOT_ACTIVE')) return 'Playtime is paused. A grown-up can start it again.';
  if(m.includes('COMMUNICATION_MODE')){
    // FINDING 29 — one engine error, two different guardian settings. Saying
    // "emotes only" when a grown-up chose OFF tells a child something untrue
    // about their own parent's decision, and invites a wave that reaches nobody.
    try{
      const mode = (app.store.state.links[app.subject_id] || {}).policy?.communication;
      if (mode === 'OFF') return 'Your grown-up has chatting switched off for now.';
    }catch(e){}
    return 'Your grown-up chose emotes only for now. Try a wave!';
  }
  if(m.includes('PLAY_NOT_PERMITTED')) return 'Playtime is switched off right now.';
  if(m.includes('BLOCKED_BY_SAFETY')) return 'A grown-up needs to check in before we play.';
  if(m.includes('TOO_FAR_AWAY')) return 'Walk a little closer first!';
  // NEVER show a child an engine code. An unmapped failure is still a failure a
  // child must be able to make sense of, so it gets plain words and a way on.
  // (Found by audit: UNKNOWN_GUEST reached the screen verbatim.)
  if (m.includes('UNKNOWN_SESSION') || m.includes('NO_SESSION')) return 'Let us get you into the world first!';
  if (m.includes('INVALID_POLICY_VALUE') || m.includes('UNKNOWN_POLICY_KEY')) return 'That setting is not one Lion Land knows. Nothing was changed.';
  if (m.includes('UNAUTHORIZED')) return 'Only the grown-up who set this up can change it.';
  // Same class as FINDINGS 29 and 30: one message for two causes, false for one.
  // A missing PHRASE is not a missing FRIEND. Not child-reachable today (presets
  // come from buttons), so this is a latent mismatch rather than a live defect —
  // fixed here rather than left for the day a preset is ever passed by name.
  if (m.includes('UNKNOWN_PRESET')) return 'That way of saying it is not ready yet. Try another!';
  if (m.includes('UNKNOWN_GUEST')) return 'That friend is not here right now. Tap someone at the table!';
  if (m.includes('NOT_HERE') || m.includes('WRONG_ZONE')) return 'Not from here \u2014 try it where it lives!';
  if (m.includes('ALREADY')) return 'That is already done. Nothing to worry about!';
  return 'That did not work this time. Nothing is broken \u2014 try something else!';
}

/* ---------- lion + captain art (development representation, F-001) ---------- */
function lionSVG(look, size=120, flag=null){
  const fur=FURS[look.fur], mane=MANES[look.mane];
  const maneShape = look.mane==='wild'
    ? '<path d="M60 12 L72 26 L88 20 L86 38 L104 40 L92 54 L106 66 L88 70 L92 88 L74 82 L66 100 L54 84 L38 94 L40 74 L22 70 L34 58 L18 44 L38 40 L32 22 L50 28 Z"/>'
    : look.mane==='star'
    ? '<path d="M60 8 L68 34 L96 34 L74 50 L82 78 L60 62 L38 78 L46 50 L24 34 L52 34 Z" transform="translate(0,6) scale(1.08) translate(-5,-4)"/>'
    : look.mane==='short' ? '<circle cx="60" cy="56" r="34"/>'
    : look.mane==='braided' ? '<circle cx="60" cy="56" r="40"/><circle cx="26" cy="76" r="7"/><circle cx="94" cy="76" r="7"/><circle cx="30" cy="90" r="6"/><circle cx="90" cy="90" r="6"/>'
    : '<circle cx="60" cy="56" r="40"/>';
  const eyes = look.expression==='curious' ? '<circle cx="49" cy="52" r="4.6"/><circle cx="71" cy="50" r="5.4"/>'
    : look.expression==='brave' ? '<path d="M43 49 l12 4" stroke-width="4" stroke-linecap="round" fill="none" stroke="#26323C"/><path d="M77 49 l-12 4" stroke-width="4" stroke-linecap="round" fill="none" stroke="#26323C"/><circle cx="50" cy="55" r="4"/><circle cx="70" cy="55" r="4"/>'
    : look.expression==='calm' ? '<path d="M44 53 q5 4 10 0" stroke-width="3.6" stroke-linecap="round" fill="none" stroke="#26323C"/><path d="M66 53 q5 4 10 0" stroke-width="3.6" stroke-linecap="round" fill="none" stroke="#26323C"/>'
    : '<circle cx="49" cy="52" r="4.6"/><circle cx="71" cy="52" r="4.6"/>';
  const mouth = look.expression==='happy'
    ? '<path d="M52 70 q8 8 16 0" stroke="#26323C" stroke-width="3.4" fill="none" stroke-linecap="round"/>'
    : '<path d="M53 71 q7 5 14 0" stroke="#26323C" stroke-width="3.2" fill="none" stroke-linecap="round"/>';
  const outfit = look.outfit==='captain_cadet' ? '<rect x="42" y="92" width="36" height="22" rx="8" fill="#2C5568"/><circle cx="60" cy="102" r="5" fill="#FFC94D"/>'
    : look.outfit==='scientist' ? '<rect x="42" y="92" width="36" height="22" rx="8" fill="#EDE7DA"/><line x1="60" y1="92" x2="60" y2="114" stroke="#B9AA8F" stroke-width="2"/>'
    : look.outfit==='artist' ? '<rect x="42" y="92" width="36" height="22" rx="8" fill="#FF7B6B"/><circle cx="52" cy="102" r="3.4" fill="#FFC94D"/><circle cx="68" cy="102" r="3.4" fill="#7BC96F"/>'
    : look.outfit==='athlete' ? '<rect x="42" y="92" width="36" height="22" rx="8" fill="#7BC96F"/><path d="M46 100 h28" stroke="#FFF7E8" stroke-width="3.4"/>'
    : '<rect x="42" y="92" width="36" height="22" rx="8" fill="#C4893B"/><rect x="53" y="92" width="14" height="8" rx="3" fill="#8A5222"/>';
  const acc = look.accessory==='scarf' ? '<path d="M44 88 q16 10 32 0 l-3 9 q-13 8 -26 0 Z" fill="#FF7B6B"/>'
    : look.accessory==='goggles' ? '<circle cx="49" cy="52" r="9.5" fill="none" stroke="#2C5568" stroke-width="3.4"/><circle cx="71" cy="52" r="9.5" fill="none" stroke="#2C5568" stroke-width="3.4"/><line x1="58" y1="52" x2="62" y2="52" stroke="#2C5568" stroke-width="3.4"/>'
    : look.accessory==='backpack' ? '<rect x="30" y="94" width="11" height="17" rx="4" fill="#7BC96F"/>'
    : look.accessory==='flower' ? '<circle cx="88" cy="30" r="4.4" fill="#FF7B6B"/><circle cx="94" cy="35" r="4.4" fill="#FF7B6B"/><circle cx="88" cy="40" r="4.4" fill="#FF7B6B"/><circle cx="82" cy="35" r="4.4" fill="#FF7B6B"/><circle cx="88" cy="35" r="3.2" fill="#FFC94D"/>'
    : '';
  const flagB = flag ? `<text x="103" y="115" font-size="15" text-anchor="middle">${FLAGEMOJI[flag]||''}</text>` : '';
  const sit = (app.pose==='sit');
  return `<svg viewBox="0 0 120 122" width="${size}" height="${size*1.016}" role="img" aria-label="Your lion"><g transform="${app.facing<0?'translate(120,0) scale(-1,1)':''} ${sit?'translate(0,8)':''}">
    <g fill="${mane}">${maneShape}</g>${outfit}
    <circle cx="60" cy="58" r="27" fill="${fur}"/>
    <circle cx="41" cy="35" r="7.6" fill="${fur}"/><circle cx="79" cy="35" r="7.6" fill="${fur}"/>
    <circle cx="41" cy="36.5" r="3.6" fill="#F7C8A8"/><circle cx="79" cy="36.5" r="3.6" fill="#F7C8A8"/>
    <ellipse cx="60" cy="66" rx="9.5" ry="7.5" fill="#F2DEC4"/>
    <path d="M56 61 q4 -4 8 0 q-1 4 -4 4 q-3 0 -4 -4" fill="#26323C"/>
    <g fill="#26323C">${eyes}</g>${mouth}${acc}</g>${flagB}
  </svg>`;
}
function lionMini(look, x, y, scale=0.42){
  return `<g class="walker" transform="translate(${x},${y}) scale(${scale})" aria-hidden="true">
    <circle cx="0" cy="-14" r="30" fill="${MANES[look.mane]}"/>
    <circle cx="0" cy="-14" r="20" fill="${FURS[look.fur]}"/>
    <circle cx="-14" cy="-30" r="6" fill="${FURS[look.fur]}"/><circle cx="14" cy="-30" r="6" fill="${FURS[look.fur]}"/>
    <circle cx="-7" cy="-18" r="3" fill="#26323C"/><circle cx="7" cy="-18" r="3" fill="#26323C"/>
    <path d="M-6 -8 q6 6 12 0" stroke="#26323C" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <ellipse cx="0" cy="14" rx="14" ry="12" fill="${FURS[look.fur]}"/>
  </g>`;
}
function captainSVG(size=104){
  return `<svg viewBox="0 0 120 130" width="${size}" height="${size*1.08}" role="img" aria-label="Captain Commander (development art)">
    <circle cx="60" cy="62" r="42" fill="#7A4A1E"/>
    <rect x="40" y="98" width="40" height="26" rx="9" fill="#2C5568"/>
    <path d="M46 104 h28" stroke="#FFC94D" stroke-width="3"/>
    <circle cx="60" cy="64" r="28" fill="#E8A83C"/>
    <circle cx="40" cy="40" r="8" fill="#E8A83C"/><circle cx="80" cy="40" r="8" fill="#E8A83C"/>
    <path d="M34 30 q26 -18 52 0 l-4 8 q-22 -13 -44 0 Z" fill="#2C5568"/>
    <rect x="52" y="20" width="16" height="7" rx="3" fill="#FFC94D"/>
    <ellipse cx="60" cy="72" rx="10" ry="8" fill="#F2DEC4"/>
    <path d="M56 66 q4 -4 8 0 q-1 4 -4 4 q-3 0 -4 -4" fill="#26323C"/>
    <circle cx="49" cy="58" r="4.6" fill="#26323C"/><circle cx="71" cy="58" r="4.6" fill="#26323C"/>
    <path d="M51 77 q9 8 18 0" stroke="#26323C" stroke-width="3.4" fill="none" stroke-linecap="round"/>
  </svg>`;
}
function captainMini(x,y,scale=0.5){
  return `<g transform="translate(${x},${y}) scale(${scale})" aria-hidden="true">
    <circle cx="0" cy="-10" r="34" fill="#7A4A1E"/>
    <circle cx="0" cy="-10" r="22" fill="#E8A83C"/>
    <path d="M-20 -30 q20 -14 40 0 l-3 6 q-17 -10 -34 0 Z" fill="#2C5568"/>
    <rect x="-7" y="-40" width="14" height="6" rx="3" fill="#FFC94D"/>
    <circle cx="-8" cy="-14" r="3.4" fill="#26323C"/><circle cx="8" cy="-14" r="3.4" fill="#26323C"/>
    <path d="M-7 -2 q7 7 14 0" stroke="#26323C" stroke-width="2.8" fill="none" stroke-linecap="round"/>
    <rect x="-15" y="20" width="30" height="18" rx="7" fill="#2C5568"/>
  </g>`;
}
function starLionSVG(size=84){
  return `<svg viewBox="0 0 120 122" width="${size}" height="${size}" role="img" aria-label="Lumen the Star Lion">
    <circle cx="60" cy="56" r="40" fill="#FFF3D6" opacity=".35"/>
    <circle cx="60" cy="56" r="33" fill="#FFE9A8"/>
    <circle cx="60" cy="58" r="22" fill="#FFF7E8"/>
    <circle cx="44" cy="38" r="6" fill="#FFF7E8"/><circle cx="76" cy="38" r="6" fill="#FFF7E8"/>
    <circle cx="52" cy="54" r="3.6" fill="#B98A2E"/><circle cx="68" cy="54" r="3.6" fill="#B98A2E"/>
    <path d="M54 66 q6 6 12 0" stroke="#B98A2E" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M60 8 l3 8 h8 l-6 5 2 8 -7 -5 -7 5 2 -8 -6 -5 h8 Z" fill="#FFC94D"/>
    <circle cx="26" cy="70" r="2.4" fill="#FFC94D"/><circle cx="94" cy="66" r="2.4" fill="#FFC94D"/><circle cx="86" cy="90" r="2" fill="#FFC94D"/>
  </svg>`;
}
function silhouetteSVG(size=84){
  return `<svg viewBox="0 0 120 122" width="${size}" height="${size}" role="img" aria-label="An undiscovered lion">
    <circle cx="60" cy="56" r="40" fill="#43535F"/>
    <circle cx="60" cy="58" r="26" fill="#5A6B7A"/>
    <circle cx="44" cy="36" r="7" fill="#43535F"/><circle cx="76" cy="36" r="7" fill="#43535F"/>
    <text x="60" y="66" text-anchor="middle" font-size="26" fill="#26323C" font-weight="800">?</text>
  </svg>`;
}
function lumenMini(x, y, mood){
  const glow = mood==='JOYFUL' ? '#FFD97A' : mood==='URGENT' ? '#FFE9A8' : '#FFF3D6';
  const cls = mood==='URGENT' ? 'fadein' : '';
  return `<g class="${cls}" transform="translate(${x},${y}) scale(.34)" aria-label="Lumen the Star Lion">
    <circle cx="0" cy="0" r="34" fill="${glow}" opacity=".45"/>
    <circle cx="0" cy="0" r="24" fill="#FFE9A8"/><circle cx="0" cy="2" r="15" fill="#FFF7E8"/>
    <circle cx="-6" cy="-2" r="2.6" fill="#B98A2E"/><circle cx="6" cy="-2" r="2.6" fill="#B98A2E"/>
    <path d="M-5 7 q5 5 10 0" stroke="#B98A2E" stroke-width="2.6" fill="none"/>
    <path d="M0 -32 l2.5 6 h6 l-5 4 1.5 6 -5 -3.5 -5 3.5 1.5 -6 -5 -4 h6 Z" fill="#FFC94D"/>
  </g>`;
}
function lumenInScene(zone){
  try{
    const lp = L.adventure.lumenPresence(app.store, app.session_id);
    if (!lp) return '';
    const xy = SPOTXY[zone] && SPOTXY[zone][lp.at];
    if (!xy) return '';
    return lumenMini(xy[0]+22, xy[1]-26, lp.mood);
  }catch(e){ return ''; }
}
function captainSays(text){
  return `<div class="captain-says">${captainSVG(56)}<div><span class="who">Captain Commander</span><div class="words">${esc(text)}</div></div></div>`;
}

/* ---------- spot geometry per zone scene ---------- */
const SPOTXY = {
  zon_mission_hq: { spot_hq_door:[215,275], spot_big_board:[215,215], spot_captain_desk:[320,245] },
  zon_history_hall: { spot_hall_doors:[215,275], spot_oven_room:[105,235], spot_rigging_room:[215,205], spot_waterclock_room:[325,235], spot_evidence_table:[215,255] },
  zon_captain_stage: { spot_stage_doors:[215,278], spot_seats:[215,240], spot_stage:[215,185], spot_wings:[320,195], spot_lightbox:[350,240] },
  zon_creator_workshop: { spot_workshop_door:[215,275], spot_workbench:[215,222], spot_materials:[110,240], spot_kiln:[310,232], spot_gallery:[60,262] },
  zon_knowledge_tower: { spot_tower_hall:[215,275], spot_gears:[120,245], spot_maps:[300,235], spot_echoes:[150,205], spot_prisms:[290,185], spot_observatory:[215,150], spot_hidden_stair:[70,215] },
  zon_movement_arena: { spot_arena_gate:[215,272], spot_arena_floor:[215,222], spot_arena_rings:[320,200] },
  zon_lion_gate:      { spot_arrival:[120,255], spot_gate:[215,235], spot_lantern:[300,248], spot_ledger:[60,232] },
  zon_captain_square: { spot_fountain:[215,262], spot_captain:[188,238], spot_cafe_door:[92,258], spot_mountain_path:[62,170], spot_globe_portal:[368,132], spot_stage_steps:[342,262], spot_telescope:[300,180] },
  zon_math_mountain:  { spot_trailhead:[110,265], spot_bridge:[232,196], spot_summit:[152,120] },
  zon_lion_cafe:      { spot_door:[215,268], spot_table:[140,250], spot_drum:[300,250] },
  zon_world_explorer: { spot_globe:[215,250], spot_map_table:[110,238], spot_compass_rose:[320,244] },
  zon_science_lab: { spot_lab_door:[215,272], spot_prism:[110,226], spot_machine:[290,214] },
  zon_adventure_harbor: { spot_docks:[215,268], spot_pier:[320,240], spot_bell:[110,238], spot_berth:[290,182] },
  zon_isle_whispers: { spot_shore:[215,262], spot_tidepool:[110,240], spot_stones:[318,196] },
  zon_health_garden: { spot_garden_gate:[215,272], spot_plots:[215,220], spot_well:[96,236] }
};
/* what you can do where you stand (labels only — the engine decides) */
const SPOTACTIONS = {
  spot_gate:        [{label:'Open the gates', run:"ui.useObject('obj_gate_doors','OPEN')", when:()=>objState('obj_gate_doors')==='CLOSED'},
                     {label:'Step into Captain Square', run:"ui.goZone('zon_captain_square')", when:()=>objState('obj_gate_doors')==='OPEN'}],
  spot_arrival:     [],
  spot_captain:     [],
  spot_cafe_door:   [{label:'Enter Lion Caf\u00e9', run:"ui.goZone('zon_lion_cafe')"},
                     {label:'\u{1F33F} Through to the Health Garden', run:"ui.goZone('zon_health_garden')"}],
  spot_mountain_path:[{label:'Climb to Math Mountain', run:"ui.goZone('zon_math_mountain')"}],
  spot_cafe_door_garden_hint: [],
  spot_globe_portal:[{label:'Sail to World Explorer', run:"ui.goZone('zon_world_explorer')"},
                     {label:'Down to Adventure Harbor', run:"ui.goZone('zon_adventure_harbor')"}],
  spot_stage_steps: [{label:'Peek at Captain Stage', run:"ui.tryLocked('Captain Stage','COMING_SOON')"}],
  spot_telescope:   [{label:'Look through the telescope', run:"ui.useObject('obj_square_telescope','LOOK')"}],
  spot_fountain:    [{label:'\u{1F981} Ask Captain for help', run:"ui.openHelp()"},{label:'\u{1FAE7} Touch the water', run:"ui.useObject('obj_square_fountain','TOUCH')"},
                     {label:'Make a wish', run:"ui.wish()"},
                     {label:'\u{1F31F} Comfort Lumen', run:"ui.advAction('COMFORT_LUMEN')", when:()=>{try{const st=L.adventure.currentStage(app.store, app.session_id); return st && st.stage_id==='stg_flicker';}catch(e){return false;}}}],
  spot_bridge:      [{label:'\u{1F31F} Listen with Lumen', run:"ui.advAction('HEAR_PATTERN')", when:()=>{try{const st=L.adventure.currentStage(app.store, app.session_id); return st && st.stage_id==='stg_bridge';}catch(e){return false;}}}],
  spot_summit:      [{label:'Look at the glitter', run:"ui.openEncounter('disc_lumen')", when:()=>!!L.discovery.activeClue(app.store, app.session_id)},
                     {label:'Visit Lumen', run:"ui.greetLumen()", when:()=>L.collection.discovered(app.store, app.player_id, 'col_lumen')}],
  spot_trailhead:   [{label:'Walk to the Star Bridge', run:"ui.walk('spot_bridge')"},
                     {label:'Path to The Wonder Lab', run:"ui.goZone('zon_science_lab')", when:()=>{try{return L.world.zoneState(app.store,'zon_science_lab').state==='OPEN';}catch(e){return false;}}}],
  spot_door:        [{label:'Find a table', run:"ui.walk('spot_table')"}],
  spot_table:       [{label:'\u{1F6D1} Something felt wrong', run:"ui.reportSomething('SOMETHING_ELSE')"},],
  spot_drum:        [{label:'Play the drum', run:"ui.useObject('obj_cafe_drum','PLAY')"}],
  spot_globe:       [],
  spot_lab_door:    [],
  spot_prism:       [{label:'Turn the prism', run:"ui.useObject('obj_lab_prism','TURN')"}],
  spot_pier:        [{label:'Look under the pier', run:"ui.openEncounter('disc_coral')", when:()=>{try{const c=L.discovery.activeClue(app.store, app.session_id); return c && c.opportunity_id==='disc_coral';}catch(e){return false;}},},
                     {label:'Visit Coral', run:"ui.greetCoral()", when:()=>L.collection.discovered(app.store, app.player_id, 'col_coral')}],
  spot_bell:        [{label:'Ring the harbor bell', run:"ui.ringBell()"}],
  spot_berth:       [{label:'\u26F5 Board The Wavesong', run:"ui.expBoardShip()", when:()=>{try{return L.expedition.state(app.store, app.session_id).status==='PREPARING';}catch(e){return false;}}}],
  spot_shore:       [],
  spot_lantern:     [{label:'\u{1F3EE} Light the lantern', run:"ui.useObject('obj_gate_lantern','LIGHT')"}],
  spot_ledger:      [{label:'\u{1F4D6} Read the travellers\u2019 ledger', run:"ui.useObject('obj_gate_ledger','READ')"}],
  spot_map_table:   [{label:'\u{1F5FA} Read the map table', run:"ui.useObject('obj_explorer_maptable','READ')"}],
  spot_compass_rose:[{label:'\u{1F9ED} Spin the compass', run:"ui.useObject('obj_explorer_compass','SPIN')"}],
  spot_arena_floor: [{label:'\u{1FA98} Beat the floor drum', run:"ui.useObject('obj_arena_drum','BEAT')"},
                     {label:'\u{1F981} Ask Captain for a routine', run:"ui.arenaOffer()"}],
  spot_arena_rings: [{label:'\u{1F6DF} Swing the rings', run:"ui.useObject('obj_arena_rings','SWING')"}],
  spot_big_board:   [{label:'\u{1F4CB} Read the big board', run:"ui.hqBoard()"}],
  spot_captain_desk:[{label:'\u{1F981} Ask Captain what next', run:"ui.hqSuggest()"}],
  spot_hq_door:     [{label:'Back to the Square', run:"ui.goZone('zon_captain_square')"}],
  spot_oven_room:   [{label:'\u{1F33E} Handle the hand quern', run:"ui.hhHandle('h_quern')"},{label:'\u{1F525} Touch the clay oven', run:"ui.hhHandle('h_oven')"},{label:'\u{1F35E} Lift the loaf', run:"ui.hhHandle('h_loaf')"},{label:'\u{1F914} What do you notice?', run:"ui.hhReflect()"}],
  spot_rigging_room:[{label:'\u{1FAA2} Pull the rope', run:"ui.hhHandle('h_rope')"},{label:'\u2699 Try the pulley', run:"ui.hhHandle('h_pulley')"},{label:'\u{1F914} What do you notice?', run:"ui.hhReflect()"}],
  spot_waterclock_room:[{label:'\u{1F4A7} Watch the bowl drip', run:"ui.hhHandle('h_bowl')"},{label:'\u{1F50D} Read the scratched marks', run:"ui.hhHandle('h_marks')"},{label:'\u{1F914} What do you notice?', run:"ui.hhReflect()"}],
  spot_evidence_table:[{label:'\u{1F5C2} What is known, and how', run:"ui.hhClaims()"}],
  spot_hall_doors:  [{label:'Back to the Square', run:"ui.goZone('zon_captain_square')"}],
  spot_seats:       [{label:'\u{1F3AD} What is on tonight?', run:"ui.stShowbill()"}],
  spot_stage:       [{label:'\u{1F9CD} Step up and take a part', run:"ui.stStepUp()"},{label:'\u{1F3AC} Do your part', run:"ui.stPerform()"},{label:'Step down', run:"ui.stStepDown()"}],
  spot_wings:       [{label:'\u{1FA9D} Pull the curtain rope', run:"ui.stHouse('PULL_THE_ROPE')"}],
  spot_lightbox:    [{label:'\u{1F308} Change the gel', run:"ui.stHouse('CHANGE_THE_GEL')"}],
  spot_stage_doors: [{label:'Back to the Square', run:"ui.goZone('zon_captain_square')"}],
  spot_materials:   [{label:'\u{1F91A} Put it back', run:"ui.mkPutDown()"},{label:'\u{1FAB5} Take river clay', run:"ui.mkGather('mat_clay')"},{label:'\u{1F33E} Take dry reeds', run:"ui.mkGather('mat_reed')"},{label:'\u{1F48E} Take sea glass', run:"ui.mkGather('mat_glass')"},{label:'\u{1F36F} Take honey wax', run:"ui.mkGather('mat_wax')"}],
  spot_workbench:   [{label:'\u{1F528} Combine what you are holding', run:"ui.mkCombine()"},{label:'\u{1F3A8} Build a picture', run:"ui.gPickSeed && ui.showTab('world')"}],
  spot_kiln:        [{label:'\u{1F525} Fire the kiln', run:"ui.mkFire()"}],
  spot_gallery:     [{label:'\u{1F5BC} Your shelf', run:"ui.mkGallery()"}],
  spot_workshop_door:[{label:'Back to the Square', run:"ui.goZone('zon_captain_square')"}],
  spot_tower_hall:  [{label:'\u{1F50D} Look around', run:"ui.towerLook()"},{label:'Back to the Square', run:"ui.goZone('zon_captain_square')"}],
  spot_gears:       [{label:'\u{2699} The gears', run:"ui.towerLook()"}],
  spot_maps:        [{label:'\u{1F5FA} The old maps', run:"ui.towerLook()"}],
  spot_echoes:      [{label:'\u{1F50A} The echoes', run:"ui.towerLook()"}],
  spot_prisms:      [{label:'\u{1F308} The prisms', run:"ui.towerLook()"}],
  spot_observatory: [{label:'\u{1F52D} The orrery', run:"ui.towerLook()"}],
  spot_hidden_stair:[{label:'\u{1F573} The hidden stair', run:"ui.towerLook()"}],
  spot_arena_gate:  [{label:'Back to the Square', run:"ui.goZone('zon_captain_square')"}],
  spot_garden_gate: [],
  spot_well:        [{label:'\u{1FAA3} Draw cool water', run:"toast('You haul up a bucket of clear, cold water. A butterfly lands on the rim, approves, and leaves.')"}],
  spot_plots:       [],
  spot_tidepool:    [{label:'Look in the tide pool', run:"ui.expTidepool()"}],
  spot_stones:      [{label:'\u{1FAA8} Listen to the stones', run:"ui.expStonesOpen()", when:()=>{try{return L.expedition.state(app.store, app.session_id).status==='EXPLORING';}catch(e){return false;}},},
                     {label:'\u26F5 Sail home', run:"ui.expReturn()", when:()=>{try{return L.expedition.state(app.store, app.session_id).status==='OBJECTIVE_DISCOVERED';}catch(e){return false;}}}],
  spot_docks:       [{label:'\u{1F30A} Splash the water', run:"ui.useObject('obj_harbor_water','SPLASH')"},
                     {label:'\u{1F5FA} Expedition board', run:"ui.expBoard()", when:()=>{try{return L.expedition.state(app.store, app.session_id).status!=='INELIGIBLE';}catch(e){return false;}}}],
  spot_machine:     [{label:'Touch the machine', run:"ui.useObject('obj_wonder_machine','ACTIVATE')", when:()=>{try{return !L.adventure.currentStage(app.store, app.session_id) || L.adventure.currentStage(app.store, app.session_id).stage_id!=='stg_wonderlab';}catch(e){return true;}}}]
};

/* ---------- scenes ---------- */
const PHASE_SKY = {
  MORNING: ['#3D5A78','#C97B5A','#8FA06B'],
  DAY:     ['#3D6E8C','#5D93AC','#7BA36F'],
  EVENING: ['#1B3A4B','#2C5568','#6E8F6B'],
  NIGHT:   ['#0E1E2C','#16304A','#2E4A3F']
};
function phaseNow(){ try{ return L.worldtime.phase(Date.now()); }catch(e){ return 'EVENING'; } }
function ambientDots(zone){
  try{
    const list = L.ambient.ambientFor(zone, Date.now());
    return list.map(a=>{
      if(a.ambient_id==='amb_square_fireflies') return '<g class="fadein"><circle cx="120" cy="200" r="2.4" fill="#FFE9A8" opacity=".9"/><circle cx="160" cy="176" r="2" fill="#FFE9A8" opacity=".7"/><circle cx="262" cy="192" r="2.2" fill="#FFE9A8" opacity=".8"/></g>';
      if(a.ambient_id==='amb_square_birds') return '<g><circle cx="196" cy="272" r="3" fill="#5A3A12"/><circle cx="206" cy="276" r="3" fill="#43535F"/></g>';
      if(a.ambient_id==='amb_harbor_gulls') return '<g><path d="M120 60 q5 -6 10 0 q5 -6 10 0" stroke="#EDE7DA" stroke-width="2" fill="none"/><path d="M180 44 q4 -5 8 0 q4 -5 8 0" stroke="#EDE7DA" stroke-width="1.8" fill="none"/></g>';
      if(a.ambient_id==='amb_cafe_steam') return '<g opacity=".7"><path d="M138 222 q4 -8 0 -14 q-4 -6 0 -12" stroke="#FFF3D6" stroke-width="2" fill="none"/></g>';
      if(a.ambient_id==='amb_mountain_leaves') return '<g><circle cx="90" cy="230" r="2.4" fill="#C97B5A"/><circle cx="130" cy="248" r="2" fill="#E8A83C"/></g>';
      if(a.ambient_id==='amb_isle_breeze') return '';
      if(a.ambient_id==='amb_lab_dust') return '<g opacity=".5"><circle cx="180" cy="190" r="1.4" fill="#FFF3D6"/><circle cx="200" cy="176" r="1.2" fill="#FFF3D6"/></g>';
      return '';
    }).join('');
  }catch(e){ return ''; }
}
let SCENE_ZONE = null; // set by views so the shell knows which ambient set to draw
function sceneShell(kind, inner){
  const ph = phaseNow();
  const [a,b,c] = PHASE_SKY[ph];
  const lum = ph==='NIGHT' ? '<circle cx="368" cy="46" r="16" fill="#EDE7DA" opacity=".95"/><circle cx="360" cy="42" r="14" fill="'+a+'"/>'
    : '<circle cx="'+(ph==='MORNING'?90:ph==='DAY'?215:368)+'" cy="'+(ph==='DAY'?34:46)+'" r="20" fill="#FFC94D" opacity=".95"/>';
  const stars = (ph==='NIGHT'||ph==='EVENING') ? '<circle cx="60" cy="30" r="2" fill="#FFF3D6"/><circle cx="300" cy="24" r="2" fill="#FFF3D6"/><circle cx="180" cy="16" r="1.6" fill="#FFF3D6"/>' : '';
  const mist = (function(){ try{ return L.worldtime.weather(Date.now())==='MISTY' ? '<rect x="0" y="120" width="430" height="60" fill="#CFE0E8" opacity=".14"/>' : ''; }catch(e){ return ''; } })();
  return `<svg viewBox="0 0 430 300" aria-label="${kind}">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>
    <rect width="430" height="300" fill="url(#sky)"/>
    ${lum}${stars}
    ${inner}
    ${SCENE_ZONE? ambientDots(SCENE_ZONE) : ''}${mist}
  </svg>`;
}
function spotMarker(zone, spot){
  const [x,y] = SPOTXY[zone][spot];
  if (pos()===spot) return '';
  return `<g class="spot" role="button" tabindex="0" aria-label="Walk here"
    onclick="ui.walk('${spot}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();ui.walk('${spot}')}">
    <circle cx="${x}" cy="${y}" r="12" fill="rgba(255,201,77,.25)" stroke="#FFC94D" stroke-width="2" stroke-dasharray="3 4"/>
    <circle cx="${x}" cy="${y}" r="3" fill="#FFC94D"/>
  </g>`;
}
function lionAt(zone){
  const p = pos();
  const xy = (p && SPOTXY[zone][p]) || Object.values(SPOTXY[zone])[0];
  return lionMini(app.look, xy[0], xy[1]-16);
}
function gateScene(){
  const open = objState('obj_gate_doors')==='OPEN';
  return sceneShell('Lion Gate', `
    <ellipse cx="215" cy="292" rx="240" ry="34" fill="#6E8F6B"/>
    <rect x="140" y="96" width="20" height="176" rx="7" fill="#C4893B"/>
    <rect x="270" y="96" width="20" height="176" rx="7" fill="#C4893B"/>
    <path d="M128 102 q87 -60 174 0 l0 20 q-87 -54 -174 0 Z" fill="#E8A83C"/>
    <text x="215" y="94" text-anchor="middle" font-size="18" font-weight="800" fill="#5A3A12" font-family="inherit">LION LAND</text>
    <g style="transition:transform .9s ease" transform="translate(${open?-52:0},0)"><rect x="162" y="122" width="52" height="150" rx="6" fill="#8A5222" opacity="${open?0.35:1}"/></g>
    <g style="transition:transform .9s ease" transform="translate(${open?52:0},0)"><rect x="216" y="122" width="52" height="150" rx="6" fill="#8A5222" opacity="${open?0.35:1}"/></g>
    ${open? '<path d="M170 272 q45 -20 90 0" stroke="#FFC94D" stroke-width="4" fill="none" opacity=".7"/>':''}
    ${spotMarker('zon_lion_gate','spot_gate')}${spotMarker('zon_lion_gate','spot_arrival')}
    ${lionAt('zon_lion_gate')}
  `);
}
function squareScene(){
  return sceneShell('Captain Square', `
    <path d="M-10 150 L70 70 L150 150 Z" fill="#43535F"/>
    <path d="M56 86 L70 70 L84 86 L70 96 Z" fill="#EDE7DA"/>
    <path d="M62 118 l3 7 h8 l-6 5 2 8 -7 -5 -7 5 2 -8 -6 -5 h8 Z" fill="#FFC94D"/>
    <circle cx="368" cy="120" r="26" fill="#2C5568"/><path d="M348 120 h40 M368 100 v40 M354 106 q14 10 28 0 M354 134 q14 -10 28 0" stroke="#7BC96F" stroke-width="2.4" fill="none"/>
    <ellipse cx="215" cy="292" rx="250" ry="40" fill="#6E8F6B"/>
    <ellipse cx="215" cy="290" rx="155" ry="26" fill="#E3D5BB"/>
    <circle cx="215" cy="242" r="24" fill="#E3D5BB"/><circle cx="215" cy="242" r="15" fill="#FBEED4"/>
    <path d="M208 242 l5 -16 h4 l5 16 q-7 5 -14 0" fill="#FFC94D"/>
    <path d="M188 256 q27 11 54 0" stroke="#9FD4E8" stroke-width="4" fill="none" opacity=".8"/>
    <rect x="52" y="206" width="64" height="52" rx="10" fill="#C46A3A"/><path d="M44 210 l40 -30 l40 30 Z" fill="#8A5222"/>
    <rect x="74" y="232" width="20" height="26" rx="4" fill="#5A3A12"/>
    <rect x="316" y="212" width="52" height="48" rx="9" fill="#2C5568"/><path d="M310 214 l32 -26 l32 26 Z" fill="#1B3A4B"/><circle cx="342" cy="232" r="8" fill="#FFC94D"/>
    <g transform="translate(300,180)"><rect x="-3" y="-2" width="6" height="26" rx="3" fill="#5A6B7A"/><rect x="-14" y="-16" width="30" height="10" rx="5" transform="rotate(-30)" fill="#2C5568"/><circle cx="0" cy="26" r="4" fill="#43535F"/></g>
    ${lumenInScene('zon_captain_square')}
    ${(function(){
      try{
        const c = L.captainPresence.captainState(app.store, app.session_id);
        const xy = SPOTXY.zon_captain_square[c.spot] || [188,238];
        const aw = L.captainPresence.awareness(app.store, app.session_id);
        const flip = aw.presentation!=='ABOUT_HIS_DAY' && (SPOTXY.zon_captain_square[pos()]||[999])[0] < xy[0];
        return '<g class="walker" transform="translate('+(xy[0]+26)+','+(xy[1]-6)+')'+(flip?' scale(-1,1)':'')+'">'+captainMini(0,0).replace('<g transform="translate(0,0) scale(0.5)"','<g transform="scale(0.5)"')+'</g>';
      }catch(e){ return ''; }
    })()}
    ${Object.keys(SPOTXY.zon_captain_square).map(s=>spotMarker('zon_captain_square',s)).join('')}
    ${lionAt('zon_captain_square')}
  `);
}
function mountainScene(){
  const repaired = objState('obj_star_bridge')==='REPAIRED';
  return sceneShell('Math Mountain', `
    <path d="M20 300 L165 60 L310 300 Z" fill="#5A6B7A"/>
    <path d="M140 100 L165 60 L190 100 L165 122 Z" fill="#EDE7DA"/>
    <path d="M250 300 L340 120 L430 300 Z" fill="#43535F"/>
    <path d="M150 210 q80 ${repaired?-34:-6} 164 -14" stroke="${repaired?'#FFC94D':'#7C8B96'}" stroke-width="${repaired?7:5}" fill="none" ${repaired?'':'stroke-dasharray="10 10"'} opacity="${repaired?1:.7}"/>
    ${repaired? '<g fill="#FFC94D"><circle cx="180" cy="201" r="4"/><circle cx="232" cy="192" r="4"/><circle cx="284" cy="190" r="4"/></g>' : '<g fill="#7C8B96" opacity=".8"><circle cx="180" cy="207" r="4"/><circle cx="232" cy="203" r="4"/><circle cx="284" cy="199" r="4"/></g>'}
    <ellipse cx="215" cy="296" rx="240" ry="22" fill="#6E8F6B"/>
    ${L.collection.discovered(app.store, app.player_id, 'col_lumen')
      ? '<g transform="translate(150,96) scale(.45)"><circle cx="0" cy="0" r="30" fill="#FFE9A8"/><circle cx="0" cy="2" r="20" fill="#FFF7E8"/><circle cx="-7" cy="-2" r="3" fill="#B98A2E"/><circle cx="7" cy="-2" r="3" fill="#B98A2E"/><path d="M-6 8 q6 6 12 0" stroke="#B98A2E" stroke-width="3" fill="none"/></g>'
      : (L.discovery.activeClue(app.store, app.session_id) ? '<g class="fadein"><circle cx="150" cy="98" r="7" fill="#FFC94D" opacity=".9"/><circle cx="150" cy="98" r="13" fill="none" stroke="#FFC94D" stroke-width="2" opacity=".5"/></g>' : '')}
    ${lumenInScene('zon_math_mountain')}${spotMarker('zon_math_mountain','spot_summit')}${spotMarker('zon_math_mountain','spot_bridge')}${spotMarker('zon_math_mountain','spot_trailhead')}
    ${lionAt('zon_math_mountain')}
  `);
}
function labScene(){
  const awake = objState('obj_wonder_machine')==='AWAKE';
  return `<svg viewBox="0 0 430 300" aria-label="The Wonder Lab">
    <rect width="430" height="300" fill="#141F2E"/>
    <path d="M55 120 a160 120 0 0 1 320 0 l0 160 l-320 0 Z" fill="#1C2C40"/>
    <path d="M75 122 a140 104 0 0 1 280 0" fill="none" stroke="#3D5A78" stroke-width="4"/>
    <circle cx="120" cy="60" r="2" fill="#FFF3D6"/><circle cx="300" cy="44" r="2.4" fill="#FFF3D6"/><circle cx="215" cy="30" r="1.8" fill="#FFF3D6"/>
    <g transform="translate(110,226)"><path d="M-16 12 L0 -18 L16 12 Z" fill="#9FD4E8" opacity=".9"/><path d="M0 -18 L16 12 L8 12 Z" fill="#CFEFFB" opacity=".7"/></g>
    ${awake? '<path d="M126 216 L180 190 L260 196" stroke="#FFF7E8" stroke-width="3" opacity=".8"/><path d="M180 190 L200 170" stroke="#FFC94D" stroke-width="3"/><path d="M180 190 L206 186" stroke="#6FA8FF" stroke-width="3"/><path d="M180 190 L204 200" stroke="#FF7B6B" stroke-width="3"/>' : ''}
    <g transform="translate(290,214)">
      <rect x="-34" y="-38" width="68" height="66" rx="12" fill="#2C4258"/>
      <circle cx="0" cy="-10" r="16" fill="${awake?'#FFE9A8':'#22344A'}" stroke="#3D5A78" stroke-width="3"/>
      <circle cx="-18" cy="16" r="6" fill="${awake?'#FFC94D':'#33475F'}"/>
      <circle cx="0" cy="16" r="6" fill="${awake?'#6FA8FF':'#33475F'}"/>
      <circle cx="18" cy="16" r="6" fill="${awake?'#FF7B6B':'#33475F'}"/>
      ${awake? '<path d="M0 -26 L34 -78 L60 -66" stroke="#FFF3D6" stroke-width="2.5" stroke-dasharray="2 5" opacity=".9"/><g transform="translate(64,-74)"><path d="M-8 10 a8 10 0 0 1 16 0 Z" fill="none" stroke="#FFE9A8" stroke-width="2.5"/><path d="M0 10 v-8" stroke="#FFE9A8" stroke-width="2"/></g>' : ''}
    </g>
    <ellipse cx="215" cy="288" rx="180" ry="16" fill="#22344A"/>
    ${lumenInScene('zon_science_lab')}
    ${Object.keys(SPOTXY.zon_science_lab).map(sp=>spotMarker('zon_science_lab',sp)).join('')}
    ${lionAt('zon_science_lab')}
  </svg>`;
}
function harborScene(){
  return sceneShell('Adventure Harbor', `
    <rect x="0" y="180" width="430" height="120" fill="#2C5568"/>
    <path d="M0 180 h430" stroke="#9FD4E8" stroke-width="3" opacity=".6"/>
    <g transform="translate(300,120)"><rect x="-6" y="0" width="12" height="70" fill="#8A5222"/><path d="M6 6 q60 18 0 44 Z" fill="#FFF3D6"/><path d="M-6 12 q-44 14 0 34 Z" fill="#EDE7DA"/><rect x="-40" y="66" width="86" height="18" rx="8" fill="#C46A3A"/></g>
    <g transform="translate(120,140)"><rect x="-4" y="0" width="8" height="50" fill="#8A5222"/><path d="M4 4 q40 14 0 32 Z" fill="#FFC94D"/><rect x="-26" y="48" width="56" height="14" rx="7" fill="#8A5222"/></g>
    <rect x="250" y="216" width="150" height="10" rx="5" fill="#8A5222"/>
    <rect x="262" y="226" width="8" height="30" fill="#5A3A12"/><rect x="330" y="226" width="8" height="30" fill="#5A3A12"/><rect x="386" y="226" width="8" height="30" fill="#5A3A12"/>
    <g transform="translate(110,222)"><path d="M-12 0 a12 12 0 0 1 24 0 v6 h-24 Z" fill="#FFC94D"/><rect x="-16" y="6" width="32" height="5" rx="2" fill="#8A5222"/><rect x="-2" y="-16" width="4" height="8" fill="#8A5222"/></g>
    <ellipse cx="215" cy="292" rx="250" ry="26" fill="#E3D5BB"/>
    <circle cx="352" cy="206" r="4" fill="#9FD4E8"/><circle cx="366" cy="212" r="3" fill="#9FD4E8"/>
    ${L.collection.discovered(app.store, app.player_id, 'col_coral') ? '<g transform="translate(340,232) scale(.35)"><circle cx="0" cy="0" r="24" fill="#7FD4C4"/><circle cx="0" cy="2" r="15" fill="#CFF3EA"/><circle cx="-6" cy="-2" r="2.6" fill="#2C5568"/><circle cx="6" cy="-2" r="2.6" fill="#2C5568"/><path d="M-5 7 q5 5 10 0" stroke="#2C5568" stroke-width="2.6" fill="none"/><circle cx="0" cy="-22" r="4" fill="#FF7B6B"/></g>' : ''}
    ${(function(){try{return L.expedition.state(app.store, app.session_id).status==='PREPARING' ? '<circle cx="300" cy="176" r="16" fill="none" stroke="#FFC94D" stroke-width="2.5" stroke-dasharray="4 5" class="fadein"/>' : '';}catch(e){return '';}})()}
    ${Object.keys(SPOTXY.zon_adventure_harbor).map(sp=>spotMarker('zon_adventure_harbor',sp)).join('')}
    ${lionAt('zon_adventure_harbor')}
  `);
}
function cafeScene(){
  return sceneShell('Lion Caf\u00e9', `
    <rect x="70" y="86" width="290" height="184" rx="18" fill="#C46A3A"/>
    <path d="M58 92 l157 -52 l157 52 Z" fill="#8A5222"/>
    <text x="215" y="118" text-anchor="middle" font-size="16" font-weight="800" fill="#FFF3D6" font-family="inherit">LION CAF\u00c9</text>
    <rect x="100" y="140" width="46" height="38" rx="8" fill="#FFF3D6"/><rect x="284" y="140" width="46" height="38" rx="8" fill="#FFF3D6"/>
    <circle cx="140" cy="238" r="20" fill="#8A5222"/><ellipse cx="140" cy="234" rx="20" ry="7" fill="#A2632C"/>
    <g transform="translate(300,236)"><ellipse cx="0" cy="8" rx="16" ry="7" fill="#5A3A12"/><rect x="-14" y="-8" width="28" height="16" rx="6" fill="#FF7B6B"/><ellipse cx="0" cy="-8" rx="14" ry="5" fill="#FFF3D6"/></g>
    <ellipse cx="215" cy="292" rx="240" ry="24" fill="#6E8F6B"/>
    ${Object.keys(SPOTXY.zon_lion_cafe).map(s=>spotMarker('zon_lion_cafe',s)).join('')}
    ${lionAt('zon_lion_cafe')}
  `);
}

/* ---------- arrival ---------- */
const BEATS = {
  ATMOSPHERE:       () => `<div class="beat fadein"><div class="sub">Somewhere past the last page of the map...</div></div>`,
  WORLD_APPEARS:    () => `<div class="beat fadein"><div class="sub">a land is waking up.</div></div>`,
  IDENTITY:         () => `<div class="beat fadein"><div class="title">LION LAND</div></div>`,
  YOUR_LION_ARRIVES:() => `<div class="beat fadein">${lionSVG(app.look, 150, app.flag)}<div class="sub">${esc(app.name)} has arrived.</div></div>`,
  GATE_REVEALED:    () => `<div class="beat fadein"><div class="sub">Lion Gate stands before you.</div></div>`,
  CAPTAIN_WELCOME:  () => `<div class="beat fadein">${captainSVG(120)}<div class="sub">\u201cWelcome, ${esc(app.name)}! I am Captain Commander \u2014 and this whole land is waiting for you.\u201d</div></div>`,
  CAPTAIN_WELCOME_BACK: () => `<div class="beat fadein">${captainSVG(120)}<div class="sub">\u201cWelcome back, ${esc(app.name)}! Lion Land missed you.\u201d</div></div>`,
  GATES_OPEN:       () => `<div class="beat fadein"><div class="title" style="font-size:30px">\u2728</div><div class="sub">The gates are just ahead...</div></div>`,
  SQUARE_REVEALED:  () => `<div class="beat fadein"><div class="sub">Your adventure begins at Lion Gate.</div></div>`
};
let arrivalTimer = null;
function startArrival(seq){
  app.arrival = { steps: seq.steps, i: 0 };
  const reduced = prefersReducedMotion();
  render();
  if (reduced){ finishArrival(); return; }
  arrivalTimer = setInterval(() => {
    if (!app.arrival) return;   // the sequence was cleared under us
    app.arrival.i++;
    if (app.arrival.i >= app.arrival.steps.length) finishArrival(); else render();
  }, 1700);
}
function finishArrival(){
  if (arrivalTimer){ clearInterval(arrivalTimer); arrivalTimer=null; }
  app.arrival = null;
  try{
    L.world.enterZone(app.store, app.session_id, 'zon_lion_gate');
    L.movement.walkTo(app.store, app.session_id, 'spot_arrival');
  }catch(e){}
  app.screen='gate'; render();
}

/* ---------- ui actions (engine-first) ---------- */
const ui = {
  showTab(t){ app.tab=t; ['world','lion','parent'].forEach(x=>{ document.getElementById('tab-'+x).setAttribute('aria-selected', String(x===t)); }); render(); },
  pick(slot,val){ app.look[slot]=val; render(); },
  pickFlag(f){ app.flag = (app.flag===f? null : f); render(); },
  setAge(a){ app.age=a; render(); },
  toOpening(){ releaseChildAuthority(); app.screen='opening'; app.nameNote=null; render(); },
  newExplorer(){ releaseChildAuthority(); app.screen='studio'; app.name=''; app.nameNote=null;
    app.look={ fur:'golden', mane:'classic', outfit:'explorer', accessory:'none', expression:'happy' }; app.flag=null; app.pose='stand'; app.facing=1; render(); },
  turnLion(){ app.facing = -app.facing; render(); },
  togglePose(){ app.pose = app.pose==='sit'?'stand':'sit'; render(); },
  selectProfile(subject_id){
    // Found by hostile fuzz: an unknown or missing id walked straight into the
    // returning screen and then read prof.avatar of undefined — a dead screen
    // for the child rather than a message.
    try{
      const known = L.entry.familyProfiles(app.store, app.parent_id).some(p => p.subject_id === subject_id);
      if (!known){ toast('That lion is not here. Pick one from the list, or make a new one!'); return; }
    }catch(e){ toast(friendly(e)); return; }
    app.activeSubject = subject_id; app.screen='returning'; render();
  },
  thisIsMyLion(){
    const raw = document.getElementById('nameIn').value;
    const chk = L.naming.checkLionName(raw);
    if(!chk.ok){ app.nameNote = chk.child_message; app.name = raw; render(); return; }
    try{
      const c = L.identity.createChildSubject(app.store, { displayName:chk.name, age:app.age });
      app.subject_id=c.subject_id; app.player_id=c.player_id; app.name=chk.name; app.nameNote=null;
      L.parent.linkParent(app.store, app.parent_id, app.subject_id);
      L.avatar.saveAvatarAuthorized(app.store, app.subject_id, app.player_id, {...app.look}, app.flag);
      app.activeSubject = app.subject_id;
      ui.enterWorld();
    }catch(e){ toast(friendly(e)); }
  },
  enterWorld(){
    try{
      const e = L.entry.enterLionLand(app.store, app.parent_id, app.activeSubject);
      app.subject_id = app.activeSubject;
      app.player_id = e.player_id;
      app.session_id = e.session_id;
      const prof = L.entry.familyProfiles(app.store, app.parent_id).find(p=>p.subject_id===app.activeSubject);
      if (!prof || !prof.avatar){ toast('That lion is not here. Pick one from the list, or make a new one!'); return; }
      app.name = prof.displayName; app.look = {...prof.avatar.look}; app.flag = prof.avatar.country_flag;
      app.pose='stand'; app.facing=1;
      startArrival(e.arrival);
    }catch(e){ toast(friendly(e)); }
  },
  skipArrival(){ finishArrival(); },
  walk(spot){
    try{ L.movement.walkTo(app.store, app.session_id, spot, app.moveMode); render(); }
    catch(e){ toast(friendly(e)); }
  },
  toggleMode(){ app.moveMode = app.moveMode==='RUN'?'WALK':'RUN'; render(); },
  capTalk(){
    try{ const o = L.captainPresence.talk(app.store, app.session_id); app.capLine = o; render(); }
    catch(e){ toast(friendly(e)); }
  },
  capShowMe(){
    // GUIDANCE runs FIRST and independently: it must not depend on Captain's
    // presence engine succeeding, or a child asking where to go gets nothing.
    try{
      const g = L.captain.interact(app.store, app.session_id, 'GUIDANCE');
      if (g && g.text) toast('\u{1F981} ' + g.text);
    }catch(e){}
    try{
      const o = L.captainPresence.invite(app.store, app.session_id);
      app.capLine = o;
      render();
    }
    catch(e){ toast(friendly(e)); }
  },
  capFollow(){
    try{
      L.captainPresence.follow(app.store, app.session_id);
      app.capBusy = true; app.capLine = null; render();
      const reduced = prefersReducedMotion();
      const stepOnce = () => {
        try{
          const r = L.captainPresence.advance(app.store, app.session_id);
          render();
          if (r.arrived){ app.capBusy=false; app.capLine = r.ask; render(); return true; }
          return false;
        }catch(e){ app.capBusy=false; render(); return true; }
      };
      if (reduced){ let guard = 0; while(!stepOnce() && ++guard < 64){} if (guard >= 64){ app.capBusy=false; render(); } }
      else { const t = setInterval(()=>{ if(stepOnce()) clearInterval(t); }, 1100); }
    }catch(e){ toast(friendly(e)); }
  },
  capBye(){ app.capLine = null; toast('Captain waves: "Adventure well, little lion!"'); render(); },
  advDiscover(){
    try{
      const d = L.adventure.discover(app.store, app.session_id);
      if(d.captain) app.capLine = { text:d.captain, expression:'CONCERNED' };
      L.adventure.start(app.store, app.session_id);
      app.advNote = 'The Secret of the Starlight has begun. Follow the clues!';
      render();
    }catch(e){ toast(friendly(e)); }
  },
  advAction(action){
    try{
      const r = L.adventure.stageAction(app.store, app.session_id, action);
      app.capLine = r.reactions ? { text:r.reactions.captain, expression:'ENCOURAGING' } : null;
      app.advNote = r.reactions ? r.reactions.lumen : null;
      if(r.pattern_shown){ app.patternPeek = r.pattern_shown; }
      render();
    }catch(e){ toast(friendly(e)); }
  },
  advColor(c){
    app.advSeq.push(c);
    try{
      const need = L.adventure.hummedPattern(app.store, app.session_id).pattern.length;
      if(app.advSeq.length >= need){
        const r = L.adventure.stageAction(app.store, app.session_id, 'SOLVE_EXPERIMENT', { sequence: app.advSeq });
        app.advSeq = [];
        if(!r.correct){ app.advFizzle=true; toast(r.safe_response); render(); setTimeout(()=>{app.advFizzle=false; render();},500); return; }
        app.capLine = { text:r.reactions.captain, expression:'CELEBRATING' };
        app.advNote = r.reactions.lumen; app.patternPeek=null;
      }
      render();
    }catch(e){ app.advSeq=[]; toast(friendly(e)); }
  },
  advClearSeq(){ app.advSeq=[]; render(); },
  advHum(){
    try{ app.patternPeek = L.adventure.hummedPattern(app.store, app.session_id).pattern; render(); }
    catch(e){ toast(friendly(e)); }
  },
  useObject(id, verb, args){
    if (!ui.checkWellbeing()) return;
    try{
      const r = L.interact.interact(app.store, app.session_id, id, verb, args||{});
      if(r.world_response && r.world_response.line){
        if(id==='obj_square_telescope'){
          app.teleLine = r.world_response.line;
          try{ const react = L.captainPresence.resolveJourney(app.store, app.session_id); app.capLine = react; }catch(e){}
        }
        else toast(r.world_response.line);
      }
      if(id==='obj_star_bridge'){
        if(r.correct===false){ app.bridgeFizzle=true; render(); setTimeout(()=>{app.bridgeFizzle=false; render();},450); return; }
        if(r.correct===true){ app.celebrating=true; render(); setTimeout(()=>{app.celebrating=false; render();},1600); return; }
      }
      render();
    }catch(e){ toast(friendly(e)); }
  },
  placeStars(v){ ui.useObject('obj_star_bridge','PLACE_STARS',{value:v}); },
  openEncounter(opp){
    try{ app.discOpp = opp || 'disc_lumen'; L.discovery.encounter(app.store, app.session_id, app.discOpp); app.discPanel='encounter'; render(); }
    catch(e){ toast(friendly(e)); }
  },
  tryDiscovery(v){
    try{
      const r = L.discovery.attempt(app.store, app.session_id, app.discOpp || 'disc_lumen', v);
      if(!r.correct){ app.discFizzle=true; toast(r.feedback); render(); setTimeout(()=>{app.discFizzle=false; render();},450); return; }
      // §032 — AN INVISIBLE SUCCESSFUL TRANSITION IS AN EXPERIENCE DEFECT.
      // Discovering a lion changed authoritative state and said nothing at all;
      // the engine had captain_reaction written for exactly this moment and the
      // client discarded it.
      app.discPanel='done';
      const who = (L.collection.LIONS && L.collection.LIONS[r.grant && r.grant.lion_id]) || null;
      toast('\u2728 ' + (r.captain_reaction || 'You found someone!') + (who && who.name ? '  \u00b7  You found ' + who.name + '.' : ''));
      render();
    }catch(e){ toast(friendly(e)); }
  },
  closeDiscovery(){ app.discPanel=null; render(); },
  greetLumen(){ toast('Lumen glows warmly and hums: "2, 4, 6, 8!" \u2728'); },
  greetCoral(){ toast('Coral surfaces, balances a lost button on its nose, and winks. \u{1F30A}'); },
  gPlant(plot,seed){
    try{ const r = L.garden.plant(app.store, app.session_id, plot, seed); app.seedPick=null; app.gardenNote=r.line; render(); }
    catch(e){ toast(friendly(e)); }
  },
  gPickSeed(plot){ app.seedPick=plot; render(); },
  gWater(plot){
    try{ const r = L.garden.water(app.store, app.session_id, plot); app.gardenNote=r.line; render(); }
    catch(e){ toast(friendly(e)); }
  },
  gHarvest(plot){
    try{ const r = L.garden.harvest(app.store, app.session_id, plot); app.gardenNote=r.line; app.celebrating=true; render(); setTimeout(()=>{app.celebrating=false; render();},1400); }
    catch(e){ toast(friendly(e)); }
  },
  mkPutDown(){ try{ L.makery.putDown(app.store, app.session_id); toast('You set them back on the shelf.'); render(); }catch(e){ toast(friendly(e)); } },
  mkGather(m){ try{ const r=L.makery.gather(app.store, app.session_id, m); toast(r.hands_full? r.line : 'You take '+r.took+'.'); render(); }catch(e){ toast(friendly(e)); } },
  mkCombine(){ try{ const r=L.makery.combine(app.store, app.session_id); toast(r.name+' \u2014 '+r.line); render(); }catch(e){ toast(friendly(e)); } },
  mkFire(){ try{ const st=L.makery.state(app.store, app.session_id); const un=st.made.find(x=>!x.fired); if(!un) return toast('Nothing is waiting for the kiln.'); const r=L.makery.fire(app.store, app.session_id, un.id); toast(r.line); render(); }catch(e){ toast(friendly(e)); } },
  mkGallery(){ try{ const st=L.makery.state(app.store, app.session_id); const un=st.made.filter(m=>!st.gallery.includes(m.id) && (!m.needs_kiln||m.fired)); if(un.length) L.makery.display(app.store, app.session_id, un[0].id); const g=L.makery.gallery(app.store, app.session_id); toast(g.shelf.length? 'On your shelf: '+g.shelf.join(', ') : 'Your shelf is waiting.'); render(); }catch(e){ toast(friendly(e)); } },
  openHelp(){
    try{
      const h = L.safety.help();
      app.helpPanel = h.topics;
      toast('Captain: \u201cAsk me anything. Nothing here can be broken by asking.\u201d');
      render();
    }catch(e){ toast(friendly(e)); }
  },
  helpTopic(id){
    try{
      const t = (L.safety.help().topics || []).find(x => x.topic_id === id);
      if (!t) return toast('That help is not here.');
      toast(t.title + ' \u2014 ' + t.body);
      app.helpAction = t.action;
      render();
    }catch(e){ toast(friendly(e)); }
  },
  whyCantI(what){
    try{
      const r = L.safety.whyCantI(app.store, app.session_id, what);
      toast((r.why || 'Here is why.') + (r.what_can_i_do_instead ? ' ' + r.what_can_i_do_instead : ''));
    }catch(e){ toast(friendly(e)); }
  },
  reportSomething(category){
    try{
      const r = L.safety.report(app.store, app.session_id, { category, about_participant:null });
      toast(r.child_message || 'Thank you for telling us. A grown-up you trust is always a good person to tell too.');
      render();
    }catch(e){ toast(friendly(e)); }
  },
  myReports(){
    try{ const r = L.safety.myReports(app.store, app.player_id); toast(r.length ? 'You have told us about '+r.length+' thing'+(r.length===1?'':'s')+'.' : 'You have not told us about anything yet.'); }
    catch(e){ toast(friendly(e)); }
  },
  friendsHere(){
    // LL-SUPERBUILD §014 — governed local relationships with SYNTHETIC guests.
    // A child cannot befriend anyone without a grown-up; a child CAN block
    // without asking anyone. That asymmetry is the whole design.
    try{
      const cafe = L.cafe.SYNTHETIC_GUESTS || [];
      const lines = cafe.map(g=>{
        const st = L.social.relationship(app.store, app.player_id, g.player_id);
        if (st === 'APPROVED') return g.displayName + ' \u2014 your friend';
        if (st === 'REQUEST_PENDING') return g.displayName + ' \u2014 would like to be friends (a grown-up must say yes)';
        if (st === 'BLOCKED') return g.displayName + ' \u2014 blocked';
        return g.displayName + ' \u2014 a pretend friend';
      });
      toast('\u{1F91D} ' + lines.join('  \u00b7  '));
      render();
    }catch(e){ toast(friendly(e)); }
  },
  askToBeFriends(id){
    try{
      const st = L.social.requestFriend(app.store, id, app.player_id);
      const g = (L.cafe.SYNTHETIC_GUESTS||[]).find(x=>x.player_id===id) || { displayName:'They' };
      toast(st === 'APPROVED'
        ? '\u{1F91D} ' + g.displayName + ' is already your friend.'
        : '\u{1F91D} ' + g.displayName + ' would like to be friends! A grown-up needs to say yes.');
      render();
    }catch(e){
      if (String(e.message).includes('BLOCKED_RELATIONSHIP')) { toast('You blocked them, so they cannot ask again.'); return; }
      toast(friendly(e));
    }
  },
  blockFriend(id){
    try{
      L.social.block(app.store, app.player_id, id);
      const g = (L.cafe.SYNTHETIC_GUESTS||[]).find(x=>x.player_id===id) || { displayName:'They' };
      toast('\u{1F91A} ' + g.displayName + ' is blocked. You do not have to say why, and they are not told.');
      render();
    }catch(e){ toast(friendly(e)); }
  },
  approveFriendAsGrownUp(id){
    try{
      L.social.approveFriend(app.store, app.parent_id, app.player_id, id);
      const g = (L.cafe.SYNTHETIC_GUESTS||[]).find(x=>x.player_id===id) || { displayName:'They' };
      toast('\u{1F91D} A grown-up said yes \u2014 ' + g.displayName + ' is your friend now.');
      render();
    }catch(e){
      if (String(e.message).includes('NO_PENDING_REQUEST')) { toast('Nobody is waiting for an answer.'); return; }
      if (String(e.message).includes('UNAUTHORIZED')) { toast('Only a grown-up can say yes to a new friend.'); return; }
      toast(friendly(e));
    }
  },
  makeStart(){
    // LL-SUPERBUILD §012 — creation from CLOSED vocabularies: six shapes and
    // sixteen title words. No free text can enter a child's creation, which is
    // a safety property, not a limitation.
    try{
      L.workshop.mine(app.store, app.player_id);
      app.making = { pieces:[], words:[] };
      toast('\u{1F528} A clean workbench. Pick some shapes, then name it.');
      render();
    }catch(e){ toast(friendly(e)); }
  },
  addPiece(cmp){
    if (!app.making){ toast('Start something at the workbench first!'); return; }
    // The closed set is checked HERE, not only at save. A junk id used to be
    // pushed onto the creation and announced as "undefined added" — the hostile
    // battery caught it before release.
    const comp = L.workshop.COMPONENTS[cmp];
    if (!comp){ toast('That is not one of our shapes. Pick one from the bench!'); return; }
    const g = L.workshop.GRID, n = app.making.pieces.length;
    if (n >= g.max_pieces){ toast('That is as many pieces as it will hold.'); return; }
    app.making.pieces.push({ component_id:cmp, x:n % g.w, y:Math.floor(n / g.w) });
    const label = comp.name || String(cmp).replace('cmp_','');
    toast('\u{1F528} ' + label + ' added. ' + app.making.pieces.length + ' piece' + (app.making.pieces.length===1?'':'s') + ' so far.');
    render();
  },
  addWord(word){
    if (!app.making){ toast('Start something at the workbench first!'); return; }
    if (!L.workshop.TITLE_WORDS.includes(word)){ toast('That is not one of our words. Pick from the list!'); return; }
    if (app.making.words.length >= 3){ toast('Three words is plenty for a name!'); return; }
    app.making.words.push(word);
    toast('\u{1F528} "' + app.making.words.join(' ') + '"');
    render();
  },
  saveMake(){
    if (!app.making){ toast('Start something at the workbench first!'); return; }
    try{
      const r = L.workshop.save(app.store, app.session_id, { pieces:app.making.pieces, title_words:app.making.words });
      const named = r.title || app.making.words.join(' ') || 'something';
      app.making = null;
      toast('\u{1F528} You made "' + named + '". It is yours.');
      render();
    }catch(e){
      if (String(e.message).includes('EMPTY_CREATION')) { toast('Add a shape or two first!'); return; }
      if (String(e.message).includes('BAD_TITLE_LENGTH')) { toast('Give it one to three words for a name.'); return; }
      if (String(e.message).includes('UNKNOWN_TITLE_WORD')) { toast('That is not one of our words. Pick from the list!'); return; }
      if (String(e.message).includes('UNKNOWN_COMPONENT')) { toast('That is not one of our shapes.'); return; }
      if (String(e.message).includes('TOO_FAR_AWAY')) { toast('Stand at the workbench first!'); return; }
      toast(friendly(e));
    }
  },
  myMakes(){
    try{
      const mine = L.workshop.mine(app.store, app.player_id);
      toast(mine.length ? '\u{1F528} You have made: ' + mine.map(m=>'"'+m.title+'"').join(', ')
                        : '\u{1F528} You have not made anything yet. The workbench is waiting!');
      render();
    }catch(e){ toast(friendly(e)); }
  },
  joinBand(){
    // LL-SUPERBUILD §015 — the cafe is a DECLARED social venue. A child joins
    // the venue first (which names its companions as pretend friends), then the
    // shared activity. Contribution parts are a governed enum: no text rides here.
    try{
      if (!L.presence.isPresent(app.store, app.session_id)){
        const j = L.presence.joinVenue(app.store, app.session_id, zoneNow());
        toast('\u{1F3B5} ' + j.notice);
      }
      const s = L.coop.start(app.store, app.session_id);
      app.band = true;
      toast('\u{1F3B5} ' + s.started + ' \u2014 ' + s.participants + ' playing. ' + s.captain);
      render();
    }catch(e){
      if (String(e.message).includes('NOT_A_SOCIAL_VENUE')) { toast('This is not a place for playing together. Try the Lion Caf\u00e9!'); return; }
      if (String(e.message).includes('SOCIAL_OFF')) { toast('Your grown-up has playing-together switched off for now.'); return; }
      toast(friendly(e));
    }
  },
  playPart(part){
    try{
      const r = L.coop.contribute(app.store, app.session_id, part);
      toast('\u{1F3B5} You play ' + String(r.contributed).replaceAll('_',' ').toLowerCase() + '!');
      const t2 = L.coop.syntheticTurn(app.store, app.session_id);
      if (t2 && t2.by) toast('\u{1F3B5} ' + t2.by + ' answers with ' + String(t2.contributed).replaceAll('_',' ').toLowerCase() + '.');
      render();
    }catch(e){
      if (String(e.message).includes('UNKNOWN_PART')) { toast('That is not one of the sounds. Pick one of ours!'); return; }
      toast(friendly(e));
    }
  },
  finishBand(){
    try{
      const f = L.coop.finish(app.store, app.session_id);
      app.band = false;
      toast('\u{1F3B5} ' + f.captain);
      render();
    }catch(e){ toast(friendly(e)); }
  },
  myThings(){
    // LL-WORLD-FINAL-001 §008 — possession, not a list. Items are EARNED: the
    // engine derives ownership from badges a child actually earned, so nothing
    // here can be minted by the client.
    try{
      const own = L.inventory.owned(app.store, app.player_id);
      const raw = L.inventory.held(app.store, app.session_id);
      const heldId = raw && (raw.item_id || raw.holding || (typeof raw === 'string' ? raw : null));
      const heldItem = heldId ? own.find(i=>i.item_id === heldId) : null;
      app.things = own;
      if (!own.length){ toast('Your paws are empty for now. Things come from what you do!'); render(); return; }
      toast('\u{1F9FA} You have: ' + own.map(i=>i.name).join(', ')
        + (heldItem ? '  \u00b7  carrying the ' + heldItem.name : ''));
      render();
    }catch(e){ toast(friendly(e)); }
  },
  holdThing(id){
    try{
      const h = L.inventory.hold(app.store, app.session_id, id);
      toast('\u{1F43E} ' + (h.line || 'You pick it up.'));
      render();
    }catch(e){
      if (String(e.message).includes('ITEM_NOT_OWNED')) { toast('That is not yours to carry yet.'); return; }
      if (String(e.message).includes('ITEM_NOT_HOLDABLE')) { toast('That one stays safe at home.'); return; }
      toast(friendly(e));
    }
  },
  dropThing(){
    try{ const d = L.inventory.drop(app.store, app.session_id); toast(d.line || 'You set it down.'); render(); }
    catch(e){ toast(friendly(e)); }
  },
  showTravel(){
    // LL-WORLD-002 §013 — the kingdom is connected space. Departures come from
    // the authoritative transport graph: WALK for neighbouring places, the TRAM
    // for the halls. The client never invents an edge.
    try{
      const d = L.transport.departures(app.store, app.session_id);
      app.travel = d.filter(x=>x.boardable);
      const shut = d.filter(x=>!x.boardable).length;
      toast(app.travel.length
        ? 'From here you can go ' + app.travel.length + ' ways' + (shut ? ' (and ' + shut + ' place' + (shut===1?' is':'s are') + ' not open yet)' : '') + '.'
        : 'Nowhere to travel from here just now.');
      render();
    }catch(e){ toast(friendly(e)); }
  },
  travelTo(service, to){
    try{
      const r = L.transport.ride(app.store, app.session_id, service, to);
      app.travel = null;
      toast((r.mode === 'TRAM' || r.rode === 'TRAM' ? '\u{1F68B} ' : '\u{1F6B6} ') + (r.line || 'You travel.') + ' You arrive at ' + r.name + '.');
      render();
    }catch(e){
      if (String(e.message).includes('NO_SUCH_LEG')) { toast('You cannot get there from here. Try another way!'); return; }
      toast(friendly(e));
    }
  },
  joinEvent(id){
    // LL-WORLD-002 §011 — The Lion Lantern Moment is ALWAYS_AVAILABLE_NO_FOMO:
    // no clock window, no countdown, no last chance. Missing it is impossible,
    // and that is the design. The client must never imply scarcity.
    try{
      const j = L.worldevents.join(app.store, app.session_id, id);
      app.eventJoined = id;
      toast('\u{1F3EE} ' + j.invite);
      render();
    }catch(e){
      if (String(e.message).includes('EVENTS_NOT_PERMITTED')) { toast('Your grown-up has gatherings switched off for now.'); return; }
      if (String(e.message).includes('WRONG_ZONE_FOR_EVENT')) { toast('That is happening somewhere else. Have a look around the kingdom!'); return; }
      if (String(e.message).includes('TOO_FAR_AWAY')) { toast('Walk a little closer first!'); return; }
      toast(friendly(e));
    }
  },
  joinInEvent(){
    try{
      const b = L.worldevents.participate(app.store, app.session_id);
      toast('\u{1F3EE} ' + b.beat);
      render();
    }catch(e){ toast(friendly(e)); }
  },
  leaveEvent(){
    try{
      const l = L.worldevents.leave(app.store, app.session_id);
      app.eventJoined = null;
      toast(l.close || 'You slip away quietly.');
      render();
    }catch(e){ toast(friendly(e)); }
  },
  myJourney(){
    // LL-WORLD-001 §6 — a child can see the journey they are on. The quest
    // engine PROJECTS The Secret of the Starlight; authority stays in the
    // adventure engine and nothing is started from here. Fixture quests carry
    // availability TEST_FIXTURE_ONLY and are never offered to a child.
    try{
      const cat = L.quest.catalogue(app.store, app.session_id);
      if (!cat.length){ toast('No journeys yet. Explore and one will find you!'); return; }
      const lines = cat.map(q=>{
        const st = L.quest.state(app.store, app.session_id, q.quest_id);
        if (st.status === 'INELIGIBLE') return q.title + ' \u2014 not yet. Something must happen first.';
        if (st.status === 'AVAILABLE')  return q.title + ' \u2014 ready to begin!';
        if (st.status === 'STARTED')    return q.title + ' \u2014 you are at: ' + String(st.stage||'').replace('stg_','').replaceAll('_',' ');
        if (st.status === 'COMPLETED')  return q.title + ' \u2014 finished. Well done!';
        return q.title;
      });
      toast('\u2728 ' + lines.join('  \u00b7  '));
      render();
    }catch(e){ toast(friendly(e)); }
  },
  greetNpc(id){
    try{
      const g = L.npcs.talk(app.store, app.session_id, id);
      const mem = (g.remembers && g.remembers.length)
        ? ' \u2014 ' + g.name + ' remembers: ' + g.remembers.map(r=>r.replaceAll('_',' ')).join(', ')
        : '';
      toast(g.name + ': \u201c' + g.says + '\u201d' + mem);
      render();
    }catch(e){
      if (String(e.message).includes('NOT_HERE_RIGHT_NOW')){ toast('They are not here just now. Come back later!'); return; }
      toast(friendly(e));
    }
  },
  arenaOffer(){
    try{
      const st = L.arena.state(app.store, app.session_id);
      if (st && !st.done){
        const r = L.arena.perform(app.store, app.session_id, st.moves[st.step]);
        toast(r.routine_complete ? r.captain+' '+r.note : (r.matched ? 'Now: '+r.next_word : r.captain));
      } else {
        const offers = L.arena.offer(app.store, app.session_id);
        const r = L.arena.start(app.store, app.session_id, offers[0].routine_id);
        toast(r.captain+' First: '+r.first+'. '+r.note);
      }
      render();
    }catch(e){ toast(friendly(e)); }
  },
  stShowbill(){ try{ const b=L.stage.showbill(app.store, app.session_id); const w=L.stage.watch(app.store, app.session_id, b[0].show_id); toast(w.watching+' \u2014 '+w.about+' '+w.note); render(); }catch(e){ toast(friendly(e)); } },
  stStepUp(){ try{ const b=L.stage.showbill(app.store, app.session_id); const sh=L.stage.SHOWS[b[0].show_id]; const r=L.stage.stepUp(app.store, app.session_id, sh.show_id, sh.parts[0]); toast('You '+r.doing+'. '+r.note); render(); }catch(e){ toast(friendly(e)); } },
  stPerform(){ try{ const r=L.stage.perform(app.store, app.session_id); toast(r.audience+' '+r.captain); render(); }catch(e){ toast(friendly(e)); } },
  stStepDown(){ try{ const r=L.stage.stepDown(app.store, app.session_id); toast(r.captain || 'You are back in your seat.'); render(); }catch(e){ toast(friendly(e)); } },
  stHouse(a){ try{ toast(L.stage.houseAction(app.store, app.session_id, a).line); }catch(e){ toast(friendly(e)); } },
  hqBoard(){ try{ const g=L.hq.byStrand(app.store, app.session_id).flatMap(x=>x.missions); const done=g.filter(m=>m.status==='COMPLETED').length; toast('The board: '+done+' of '+g.length+' done or under way. Nothing here is a deadline.'); render(); }catch(e){ toast(friendly(e)); } },
  hqSuggest(){ try{ toast(L.hq.suggest(app.store, app.session_id).captain); }catch(e){ toast(friendly(e)); } },
  hhHandle(id){ try{ const r=L.history.handle(app.store, app.session_id, id); toast(r.says+' ['+r.provenance.replace(/_/g,' ').toLowerCase()+'] '+r.claim); render(); }catch(e){ toast(friendly(e)); } },
  hhReflect(){ try{ const r=L.history.reflect(app.store, app.session_id); toast(r.understood ? r.line : r.captain); render(); }catch(e){ toast(friendly(e)); } },
  hhClaims(){ try{ const c=L.history.claims(); const by={}; c.forEach(x=>by[x.provenance]=(by[x.provenance]||0)+1); toast('In this hall: '+Object.entries(by).map(([k,v])=>v+' '+k.replace(/_/g,' ').toLowerCase()).join(', ')+'. Nothing here is unlabelled.'); }catch(e){ toast(friendly(e)); } },
  towerLook(){
    try{ const v = L.tower.look(app.store, app.session_id); app.towerView = v; render(); toast(v.line || v.captain || v.floor); }
    catch(e){ toast(friendly(e)); }
  },
  towerTurn(c){ try{ const r = L.tower.turn(app.store, app.session_id, c); toast(r.line); render(); }catch(e){ toast(friendly(e)); } },
  towerSearch(){ try{ const r = L.tower.search(app.store, app.session_id); toast('You find '+r.found+'.'); render(); }catch(e){ toast(friendly(e)); } },
  towerTake(){ try{ const r = L.tower.take(app.store, app.session_id); toast(r.already? 'Already yours.' : r.name+' \u2014 '+r.line); render(); }catch(e){ toast(friendly(e)); } },
  ringBell(){ toast('DONNNG! Gulls scatter, sailors wave, and somewhere a ship answers. \u{1F6A2}'); },
  expBoard(){
    try{
      const p = L.expedition.prepare(app.store, app.session_id);
      if(p.brief){ app.capLine = { text:p.brief, expression:'CURIOUS' }; }
      app.expNote = 'Walk to the ship berth when you are ready to sail!';
      render();
    }catch(e){ toast(friendly(e)); }
  },
  expBoardShip(){
    try{
      L.expedition.boardShip(app.store, app.session_id);
      L.travel.depart(app.store, app.session_id);
      app.screen='voyage'; app.capLine=null; app.expNote=null; render();
    }catch(e){ toast(friendly(e)); }
  },
  expBearing(b){
    try{
      const r = L.travel.setBearing(app.store, app.session_id, b);
      const line = L.companions.line('col_coral', r.companion_line_key);
      if(!r.correct){ app.expFizzle=true; toast(line); render(); setTimeout(()=>{app.expFizzle=false; render();},500); return; }
      app.expNote = line; render();
    }catch(e){ toast(friendly(e)); }
  },
  expArrive(){
    try{
      L.expedition.arriveIsland(app.store, app.session_id);
      L.world.enterZone(app.store, app.session_id, 'zon_isle_whispers');
      L.movement.walkTo(app.store, app.session_id, 'spot_shore');
      app.screen='island'; app.expNote=null; render();
    }catch(e){ toast(friendly(e)); }
  },
  expTidepool(){
    try{ const r = L.expedition.findOptional(app.store, app.session_id); toast(r.line); render(); }
    catch(e){ toast(friendly(e)); }
  },
  expStonesOpen(){ app.discPanel='stones'; render(); },
  expStones(dir){
    try{
      const r = L.expedition.listenToStones(app.store, app.session_id, dir);
      if(!r.correct){ app.expFizzle=true; toast(r.feedback); render(); setTimeout(()=>{app.expFizzle=false; render();},500); return; }
      app.discPanel=null; app.expNote = r.whisper; app.capLine = { text:r.coral_reaction, expression:'SURPRISED' };
      render();
    }catch(e){ toast(friendly(e)); }
  },
  expReturn(){
    try{
      const r = L.expedition.returnHome(app.store, app.session_id);
      toast('\u26F5 The Wavesong carries you home. Coral swims alongside the whole way.');
      L.world.enterZone(app.store, app.session_id, 'zon_adventure_harbor');
      L.movement.walkTo(app.store, app.session_id, 'spot_docks');
      app.screen='harbor'; app.discPanel=null; app.expNote=null;
      app.capLine = { text:r.captain, expression:'CELEBRATING' };
      render();
    }catch(e){
      // §032 — "That did not work this time" tells a child nothing. The engine
      // knows exactly why: they have not finished what they came for.
      if (String(e.message).includes('OBJECTIVE_NOT_DONE')) { toast('Not yet \u2014 the stones still have something to say. Listen first!'); return; }
      toast(friendly(e));
    }
  },
  greetCaptain(){
    try{
      const mem = L.captainMemory.memoryLine(app.store, app.session_id);
      const g = L.captain.interact(app.store, app.session_id, 'GREETING');
      // WAVE 4 — the band policy declares captainLanguage for each age band, and
      // captain.interact honours it: a five-year-old gets "Hello, little lion!"
      // where an eleven-year-old gets "Big adventures are waiting for you."
      // A memory line that is NOT age-aware was masking that entirely. Where the
      // band asks for simple language, the band's own words win.
      let simple = false;
      try {
        const band = L.agebands.bandForAge(app.age);
        simple = (L.agebands.BANDS[band] || {}).captainLanguage === 'simple';
      } catch(e){}
      toast(simple ? g.text : (mem || g.text));
    }catch(e){ toast(friendly(e)); }
  },
  wish(){ toast('You toss a pebble... the fountain sparkles! \u2728'); },
  checkWellbeing(){
    try{
      const r = L.wellbeing.checkTimePolicy(app.store, app.session_id);

      // FINDING 20 (adjacent): a non-ACTIVE session is not playable. This check
      // must come AFTER the ending branch — placing it first swallowed the calm
      // message on the very call that ends a child's time, which is the one
      // moment the message matters most.
      if (r.action !== 'ENDED_BY_TIME_POLICY' && r.state && r.state !== 'ACTIVE') return false;
      if (r.action === 'ENDED_BY_TIME_POLICY'){
        toast('That is today\u2019s time used up. The kingdom will be here tomorrow, exactly as you left it.');
        render();
        return false;
      }
      return true;
    }catch(e){ return true; }
  },
  goZone(zid){
    if (!ui.checkWellbeing()) return;
    try{ L.presence.leaveVenue(app.store, app.session_id); }catch(e){}
    try{
      L.world.enterZone(app.store, app.session_id, zid);
      app.screen = zid==='zon_captain_square'?'square': zid==='zon_math_mountain'?'mountain': zid==='zon_world_explorer'?'explorer': zid==='zon_lion_cafe'?'cafe': zid==='zon_lion_gate'?'gate': zid==='zon_science_lab'?'lab': zid==='zon_adventure_harbor'?'harbor': zid==='zon_health_garden'?'garden':'square';
      const first = Object.keys(SPOTXY[zid]||{})[0];
      if(first){ try{ L.movement.walkTo(app.store, app.session_id, first); }catch(e){} }
      if(zid==='zon_world_explorer'){ app.expState='pick'; }
      if(zid==='zon_lion_cafe'){ app.cafeGuest=null; app.lastBubble=null; }
      if(zid==='zon_captain_square'){ app.teleLine=null; }
      render();
    }catch(e){ toast(friendly(e)); }
  },
  tryLocked(name,status){
    // Found by hostile fuzz: a missing name produced 'undefined is locked right
    // now.' A child must never be shown the word undefined.
    // Found by hostile fuzz: an arbitrary string was echoed straight back into
    // the message. Names come from the world, so anything that does not look
    // like a place name is simply not one.
    const raw = (typeof name === 'string') ? name.trim() : '';
    const place = (raw && raw.length <= 40 && /^[\p{L}\p{N} '\u2019-]+$/u.test(raw)) ? raw : 'That place';
    toast(status==='COMING_SOON' ? place+' is still being built \u2014 coming soon!' : place+' is locked right now.');
  },
  // FINDING 22 — the client used to decide admission itself, comparing a
  // UI-supplied status string against 'OPEN'/'DISCOVERED'. worldMap() emits
  // 'AVAILABLE', so seven canonically OPEN zones were refused with locked.
  // THE CLIENT MUST NOT RE-IMPLEMENT ADMISSION. It asks the engine, which owns
  // the decision and throws ZONE_NOT_OPEN when a zone really is closed. This
  // kills the class: any zone that is OPEN in canon becomes navigable, and any
  // zone that is not is refused by the authority that owns that fact.
  mapGo(zid,status,name){
    if (!childAuthorityCoherent()){ toast('Let us make your lion first!'); return; }
    try {
      L.world.enterZone(app.store, app.session_id, zid);
      ui.goZone(zid);
    } catch(e) {
      if (String(e.message).includes('ZONE_NOT_OPEN')) { ui.tryLocked(name, status); return; }
      toast(friendly(e));
    }
  },
  setSquareView(v){ app.squareView=v; render(); },
  startCountry(cc){
    try{
      const m = L.mission.startMission(app.store, app.session_id, 'msn_explorer_'+cc);
      try{
        const b = L.captain.interact(app.store, app.session_id, 'MISSION_BRIEF');
        if (b && b.text) app.capLine = { text:b.text, expression:'CURIOUS' };
      }catch(e){}
      if(m.already){ toast('You already explored this country!'); return; }
      app.expCC = cc; app.expBrief = m.brief; app.expState='question'; render();
    }catch(e){ toast(friendly(e)); }
  },
  answerContinent(c){
    try{
      const r = L.mission.answer(app.store, app.session_id, 'msn_explorer_'+app.expCC, c);
      if(r.correct){ app.expState='done'; render(); } else toast(r.feedback);
    }catch(e){ toast(friendly(e)); }
  },
  moreExplore(){ app.expState='pick'; render(); },
  pickGuest(id){ app.cafeGuest=id; app.lastBubble=null; render(); },
  say(presetId){
    if(!app.cafeGuest){ toast('Tap a friend first!'); return; }
    try{
      const r = L.cafe.sendPreset(app.store, app.session_id, presetId, app.cafeGuest);
      app.lastBubble = r;
      // §013 — the language bridge was already working and completely invisible.
      // The cafe renders a preset into the LISTENER'S language through the
      // governed phrasebook; the child was never told. Being understood in
      // someone else's language is the whole point of the moment.
      const LANGNAME = { en:'English', sv:'Swedish', ar:'Arabic', es:'Spanish', fr:'French', de:'German' };
      const lang = r.receiver_language;
      const mine = (L.policy && L.policy.communication && L.policy.communication.renderPreset)
        ? (L.policy.communication.renderPreset(presetId, 'en').text || '') : '';
      if (lang && lang !== 'en' && r.rendered_text)
        toast('\u{1F4AC} You said it \u2014 ' + r.delivered_to + ' heard \u201c' + r.rendered_text + '\u201d in ' + (LANGNAME[lang] || lang) + '.');
      else if (r.rendered_text)
        toast('\u{1F4AC} ' + r.delivered_to + ' heard \u201c' + r.rendered_text + '\u201d.');
      render();
    }catch(e){ toast(friendly(e)); }
  },
  emote(){
    try{
      const mode = policy().communication;
      if (mode === 'OFF'){ toast('You wave to the quiet square. \u{1F44B}'); return; }
      const others = L.presence.roster(app.store, app.session_id).filter(r=>!r.is_self).length;
      toast(others ? 'You wave! \u{1F44B} ' + others + ' pretend friend' + (others===1?'':'s') + ' wave back.'
                   : 'You wave! \u{1F44B} Nobody is here just now.');
    }catch(e){ toast('You wave! \u{1F44B}'); }
  },
  paw(){
    try{
      const r = L.moderation.fileReport(app.store, app.session_id, app.player_id, { category:'CHILD_HELP_REQUEST' });
      toast(r.child_message);
      // WAVE 4 — SAFETY_COMPANION is band-aware and the client had never asked
      // for it. The authoritative report is filed FIRST and unconditionally;
      // Captain's reassurance is added after, and can never replace it.
      try{
        const s = L.captain.interact(app.store, app.session_id, 'SAFETY_COMPANION');
        if (s && s.text) toast('\u{1F981} ' + s.text);
      }catch(e){}
    }catch(e){ toast(friendly(e)); }
  },
  togglePolicy(key){
    // FINDING 31 — these controls existed in the engine with no widget at all.
    try{
      const cur = (app.store.state.links[app.subject_id]||{}).policy?.[key];
      // setPolicy takes a PATCH OBJECT, not (key, value)
      L.parent.setPolicy(app.store, app.parent_id, app.subject_id, { [key]: cur === false });
      toast('Saved: ' + key + ' ' + (cur === false ? 'on' : 'off'));
      render();
    }catch(e){ toast(friendly(e)); }
  },
  setPolicy(key, value){
    try{
      L.parent.setPolicy(app.store, app.parent_id, app.subject_id, { [key]: value });
      toast('Saved: ' + key + ' \u2014 ' + String(value).replaceAll('_',' ').toLowerCase());
      render();
    }catch(e){ toast(friendly(e)); }
  },
  setComm(v){
    try{ L.parent.setPolicy(app.store, app.parent_id, app.subject_id, { communication:v }); toast('Saved: '+String(v).replaceAll('_',' ').toLowerCase()); render(); }
    catch(e){ toast(friendly(e)); }
  },
  togglePlay(){
    try{ const p=policy(); L.parent.setPolicy(app.store, app.parent_id, app.subject_id, { play:!p.play }); render(); }
    catch(e){ toast(friendly(e)); }
  },
  endSession(){
    try{ L.session.parentTerminate(app.store, app.parent_id, app.session_id); toast('Session ended. Enforced by the engine, not the screen.'); render(); }
    catch(e){ toast(friendly(e)); }
  },
  restart(){
    try{ app.activeSubject = app.subject_id; ui.enterWorld(); }
    catch(e){ toast(friendly(e)); }
  },
  equipGear(asset_id){
    try{ L.wardrobe.equip(app.store, app.subject_id, app.player_id, asset_id); toast('Equipped! Your lion wears it proudly.'); render(); }
    catch(e){ toast(e.message.includes('NOT_UNLOCKED')? 'Earn this at the Star Bridge first!' : friendly(e)); }
  },
  switchExplorer(){
    // CROSS-CHILD ISOLATION AT THE SCREEN: clearing the session is not enough.
    // A sibling sitting down must not see the previous child's name, lion,
    // country flag, chosen friend or open panels.
    // stop anything still ticking for the previous child: the arrival callback
    // guards on app.arrival and would otherwise return early FOREVER while the
    // interval kept running, one live timer per switch.
    if (arrivalTimer){ clearInterval(arrivalTimer); arrivalTimer = null; }
    Object.assign(app, JSON.parse(JSON.stringify(CHILD_SCOPED_DEFAULTS)));
    app.subject_id=null; app.player_id=null; app.session_id=null; app.activeSubject=null; app.tab='world'; app.screen='opening';
    ['world','lion','parent'].forEach(x=>{ const el=document.getElementById('tab-'+x); if(el) el.setAttribute('aria-selected', String(x==='world')); });
    render();
  }
};

/* FINDING 17 GUARD — applied once, at the boundary. Any action that reaches a
   child's world refuses unless the client's identity and canon's session agree.
   This is deliberately structural: a future transition that forgets to release
   authority still cannot turn a stale session into a capability tunnel. */
const CHILD_WORLD_ACTIONS = ['goZone','walk','useObject','placeStars','emote','say','pickGuest',
  'openHelp','helpTopic','whyCantI','reportSomething','myReports','towerLook','towerTurn','towerSearch',
  'towerTake','hhHandle','hhReflect','hhClaims','hqBoard','hqSuggest','stShowbill','stStepUp','stPerform',
  'stStepDown','stHouse','arenaOffer','mkGather','mkPutDown','mkCombine','mkFire','mkGallery',
  'gPlant','gWater','gHarvest','gPickSeed','capTalk','capShowMe','capFollow','capBye','paw','wish',
  'advDiscover','advAction','advColor','advHum','advClearSeq','tryDiscovery','openEncounter',
  'closeDiscovery','startCountry','answerContinent','expBoard','expBoardShip','expBearing','expArrive',
  'expStones','expStonesOpen','expTidepool','expReturn','ringBell','equipGear','greetLumen','greetCoral',
  'mapGo','moreExplore','tryLocked','toggleMode','checkWellbeing','setSquareView','emoteWheel'];
for (const __fn of CHILD_WORLD_ACTIONS){
  const __orig = ui[__fn];
  if (typeof __orig !== 'function') continue;
  ui[__fn] = function(...__a){
    if (!childAuthorityCoherent()){ toast('Let us make your lion first!'); return; }
    return __orig.apply(ui, __a);
  };
}

/* ---------- context bar: what can I do where I stand? ---------- */
const WHEEL_LABELS = { TALK:'\u{1F4AC} Talk', HELP:'\u{1F43E} Help', SHOW_ME:'\u2728 Show me something', FOLLOW:'\u{1F463} Follow Captain', GOODBYE:'\u{1F44B} Goodbye' };
const WHEEL_RUNS = { TALK:"ui.capTalk()", HELP:"ui.paw()", SHOW_ME:"ui.capShowMe()", FOLLOW:"ui.capFollow()", GOODBYE:"ui.capBye()" };
function zoneName(z){ try{ return (L.world.zones().find(x=>x.zone_id===z)||{}).name || z; }catch(e){ return z; } }
function zoneNow(){ try{ return app.store.state.sessions[app.session_id].zone_id; }catch(e){ return null; } }
function contextBar(){
  const here = pos();
  let acts = (SPOTACTIONS[here]||[]).filter(a=>!a.when || a.when());
  let wheelBtns = '';
  try{
    const wheel = L.captainPresence.interactionWheel(app.store, app.session_id);
    if (wheel.available) wheelBtns = wheel.actions.map(a=>`<button class="chip" onclick="${WHEEL_RUNS[a]}">${WHEEL_LABELS[a]}</button>`).join('');
  }catch(e){}
  // LL-WORLD-001 §5 — the kingdom is inhabited. Who is standing here belongs in
  // the context bar alongside everything else a child can do where they stand,
  // not behind a menu called "NPCs". Tapping a neighbour greets them.
  const journeyBtn = '<button class="chip" onclick="ui.myJourney()" aria-label="Your journey">\u2728 My journey</button>';
  let friendBtns = '';
  try{
    if (L.presence.VENUES && L.presence.VENUES[zoneNow()]){
      friendBtns = '<button class="chip" onclick="ui.friendsHere()" aria-label="Who is friendly here">\u{1F91D} Friends here</button>';
      const pend = (L.cafe.SYNTHETIC_GUESTS||[]).filter(g=>L.social.relationship(app.store, app.player_id, g.player_id)==='REQUEST_PENDING');
      friendBtns += pend.map(g=>`<button class="chip" onclick="ui.approveFriendAsGrownUp('${g.player_id}')">\u{1F46A} Grown-up: yes to ${esc(g.displayName)}</button>`).join('');
      if (app.cafeGuest) friendBtns += `<button class="chip" onclick="ui.blockFriend('${app.cafeGuest}')">\u{1F91A} Block</button>`;
    }
  }catch(e){}
  let makeBtns = '';
  try{
    // BENCHES is a list of {zone, spot} — matching on spot alone would render
    // the workbench in the wrong place.
    const atBench = (L.workshop.BENCHES||[]).some(b => b.zone === zoneNow() && b.spot === here);
    if (atBench){
      if (!app.making){
        makeBtns = '<button class="chip" onclick="ui.makeStart()">\u{1F528} Make something</button>'
                 + '<button class="chip" onclick="ui.myMakes()">\u{1F528} What I have made</button>';
      } else {
        makeBtns = Object.keys(L.workshop.COMPONENTS).map(k=>
          `<button class="chip" onclick="ui.addPiece('${k}')">\u{1F528} ${esc((L.workshop.COMPONENTS[k]||{}).name||k.replace('cmp_',''))}</button>`).join('')
          + L.workshop.TITLE_WORDS.slice(0,6).map(w=>
          `<button class="chip" onclick="ui.addWord('${w}')">\u{1F524} ${esc(w)}</button>`).join('')
          + '<button class="chip" onclick="ui.saveMake()">\u2714 Keep it</button>';
      }
    }
  }catch(e){}
  let bandBtns = '';
  try{
    const bs = L.coop.state(app.store, app.session_id);
    if (bs && bs.activity_id){
      bandBtns = L.coop.PARTS.map(p=>`<button class="chip" onclick="ui.playPart('${p}')">\u{1F3B5} ${esc(String(p).replaceAll('_',' ').toLowerCase())}</button>`).join('')
        + '<button class="chip" onclick="ui.finishBand()">\u{1F44F} Finish together</button>';
    } else if (L.presence.VENUES && L.presence.VENUES[zoneNow()]) {
      bandBtns = '<button class="chip" onclick="ui.joinBand()" aria-label="Play together">\u{1F3B5} Play together</button>';
    }
  }catch(e){}
  let thingBtns = '<button class="chip" onclick="ui.myThings()" aria-label="Things you have">\u{1F9FA} My things</button>';
  try{
    if (Array.isArray(app.things) && app.things.length){
      const rawHeld = L.inventory.held(app.store, app.session_id);
      const holding = rawHeld && (rawHeld.item_id || rawHeld.holding || (typeof rawHeld === 'string' ? rawHeld : null));
      thingBtns += app.things.filter(i=>i.holdable).map(i=>
        `<button class="chip" onclick="ui.holdThing('${i.item_id}')">\u{1F43E} Carry the ${esc(i.name)}</button>`).join('');
      if (holding) thingBtns += '<button class="chip" onclick="ui.dropThing()">\u{1F44B} Put it down</button>';
    }
  }catch(e){}
  let travelBtns = '<button class="chip" onclick="ui.showTravel()" aria-label="Ways to travel">\u{1F68B} Travel</button>';
  try{
    if (Array.isArray(app.travel) && app.travel.length)
      travelBtns += app.travel.map(x=>`<button class="chip" onclick="ui.travelTo('${x.service}','${x.to}')">${x.mode==='TRAM'?'\u{1F68B}':'\u{1F6B6}'} ${esc(zoneName(x.to))}</button>`).join('');
  }catch(e){}
  let eventBtns = '';
  try{
    const st = L.worldevents.state(app.store, app.session_id);
    if (st && st.stage === 'JOINED')
      eventBtns = '<button class="chip" onclick="ui.joinInEvent()">\u{1F3EE} Lift your lantern</button>'
                + '<button class="chip" onclick="ui.leaveEvent()">\u{1F44B} Slip away</button>';
    else if (st && st.stage === 'PARTICIPATED')
      eventBtns = '<button class="chip" onclick="ui.leaveEvent()">\u{1F44B} Head home</button>';
    else
      eventBtns = L.worldevents.available(app.store, app.session_id)
        .filter(e => L.worldevents.EVENTS[e.event_id] && L.worldevents.EVENTS[e.event_id].zone_id === zoneNow())
        .map(e=>`<button class="chip" onclick="ui.joinEvent('${e.event_id}')">\u{1F3EE} ${esc(e.title)}</button>`).join('');
  }catch(e){}
  let folkBtns = '';
  try{
    const folk = L.npcs.here(app.store, app.session_id);
    folkBtns = folk.map(f=>`<button class="chip" onclick="ui.greetNpc('${f.npc_id}')" aria-label="Say hello to ${esc(f.name)}">\u{1F44B} ${esc(f.name)}</button>`).join('');
  }catch(e){}
  const nice = here ? here.replace('spot_','').replaceAll('_',' ') : '...';
  const modeChip = `<button class="chip" onclick="ui.toggleMode()" aria-label="movement mode">${app.moveMode==='RUN'?'\u{1F3C3} Running':'\u{1F6B6} Walking'}</button>`;
  return `<div class="ctx"><span class="where">You are at: ${esc(nice)}</span>${modeChip}
    ${friendBtns}${makeBtns}${bandBtns}${thingBtns}${travelBtns}${eventBtns}${journeyBtn}${folkBtns}${wheelBtns || acts.map(a=>`<button class="chip" onclick="${a.run}">${a.label}</button>`).join('') || '<span class="soft">Tap a glowing circle to walk.</span>'}
  </div>`;
}

/* ---------- views ---------- */
function render(){
  const el = document.getElementById('app');
  if(app.arrival){
    const step = app.arrival.steps[app.arrival.i];
    el.innerHTML = `<div class="arrival" role="dialog" aria-label="Arriving in Lion Land">
      <button class="skip" onclick="ui.skipArrival()">Skip \u2728</button>
      ${BEATS[step] ? BEATS[step]() : ''}
      <div class="devnote">development art \u2014 not the approved Captain Commander assets</div>
    </div>`;
    return;
  }
  if(app.tab==='parent'){ el.innerHTML = viewParent(); return; }
  if(app.tab==='lion'){ el.innerHTML = viewLion(); return; }
  if(app.screen==='opening'){ el.innerHTML = viewOpening(); return; }
  if(app.screen==='studio'){ el.innerHTML = viewStudio(); return; }
  if(app.screen==='returning'){ el.innerHTML = viewReturning(); return; }
  if(!app.subject_id){ el.innerHTML = viewOpening(); return; }
  if(sessionState()!=='ACTIVE'){ el.innerHTML = viewPaused(); return; }
  el.innerHTML = ({gate:viewGate, square:viewSquare, mountain:viewMountain, explorer:viewExplorer, cafe:viewCafe, lab:viewLab, harbor:viewHarbor, voyage:viewVoyage, island:viewIsland, garden:viewGarden})[app.screen]();
}
function chiprow(slot, options){
  return `<div class="row" role="group" aria-label="${slot}">`+options.map(o=>`<button class="chip" aria-pressed="${app.look[slot]===o}" onclick="ui.pick('${slot}','${o}')">${o.replaceAll('_',' ')}</button>`).join('')+`</div>`;
}
function viewOpening(){
  const profiles = app.subject_id||true ? L.entry.familyProfiles(app.store, app.parent_id) : [];
  const cards = profiles.filter(p=>p.hasAvatar).map(p=>`
    <button class="guest" onclick="ui.selectProfile('${p.subject_id}')">
      ${lionSVG(p.avatar.look, 56, p.avatar.country_flag)}
      <span><span class="gname">${esc(p.displayName)}</span><br><span class="gsub">tap to return</span></span>
    </button>`).join('');
  return `<div class="stage">${sceneShell('Lion Land at dusk', `<ellipse cx="215" cy="292" rx="240" ry="34" fill="#6E8F6B"/>
    <path d="M128 122 q87 -60 174 0 l0 20 q-87 -54 -174 0 Z" fill="#E8A83C"/>
    <rect x="140" y="116" width="18" height="156" rx="7" fill="#C4893B"/><rect x="272" y="116" width="18" height="156" rx="7" fill="#C4893B"/>
    <text x="215" y="112" text-anchor="middle" font-size="18" font-weight="800" fill="#5A3A12" font-family="inherit">LION LAND</text>
    ${captainMini(215,248)}`)}</div>
  <h1>Who is entering Lion Land?</h1>
  <div class="panel">
    ${cards || '<p class="soft">No lions yet. The land is waiting for its first explorer!</p>'}
    <div class="row"><button class="grow" onclick="ui.newExplorer()">✨ New explorer — create your lion</button></div>
    <span class="notice">Demo family · the grown-up authority is synthetic · no accounts, no passwords</span>
  </div>`;
}
function viewReturning(){
  const prof = L.entry.familyProfiles(app.store, app.parent_id).find(p=>p.subject_id===app.activeSubject);
  const sum = L.entry.returningSummary(app.store, app.activeSubject);
  const nextLine = sum.unfinished_mission ? 'An adventure is waiting where you left it.'
    : sum.missions_completed===0 ? 'Your first adventure is waiting at Math Mountain.'
    : 'New countries are waiting on the great globe.';
  return `<div class="stage"><div class="row center" style="padding:26px 0">${lionSVG(prof.avatar.look, 150, prof.avatar.country_flag)}</div></div>
  <h1>Welcome back, ${esc(prof.displayName)}!</h1>
  ${captainSays("You're back! " + nextLine)}
  <div class="panel">
    <p class="soft">⭐ ${sum.badges.length? 'Badges: '+sum.badges.join(', ').replaceAll('_',' ') : 'No badges yet — adventure awaits!'} · ${sum.missions_completed} missions done</p>
    <div class="row"><button class="grow" onclick="ui.enterWorld()">Enter Lion Land</button>
    <button class="quiet" onclick="ui.toOpening()">Not my lion</button></div>
  </div>`;
}
function viewStudio(){
  const C = L.avatar.CATALOG;
  const cat = L.wardrobe.assetCatalog(app.store, app.player_id || '');
  const note = app.nameNote ? `<p class="soft" role="alert">${esc(app.nameNote)}</p>` : '';
  return `<div class="stage scenewrap">${sceneShell('Avatar Studio', `
    <ellipse cx="215" cy="270" rx="120" ry="20" fill="#E3D5BB"/>
    <circle cx="90" cy="80" r="3" fill="#FFF3D6"/><circle cx="340" cy="60" r="2.4" fill="#FFF3D6"/>
    <foreignObject x="130" y="60" width="170" height="200"><div xmlns="http://www.w3.org/1999/xhtml" style="display:flex;justify-content:center">${lionSVG(app.look, 168, app.flag)}</div></foreignObject>
  `)}</div>
  <div class="ctx"><span class="where">Your lion, center stage</span>
    <button class="chip" onclick="ui.turnLion()">⇄ Turn</button>
    <button class="chip" aria-pressed="${app.pose==='sit'}" onclick="ui.togglePose()">${app.pose==='sit'?'Stand up':'Sit'}</button>
  </div>
  <h1>Create your lion</h1>
  <div class="panel">
    <div class="pick">
      <label>Fur</label>${chiprow('fur', C.fur)}
      <label>Mane</label>${chiprow('mane', C.mane)}
      <label>Mood</label>${chiprow('expression', C.expression)}
      <label>Outfit</label>${chiprow('outfit', C.outfit)}
      <label>Something extra</label>${chiprow('accessory', C.accessory)}
      <label>Adventure gear — earned in the world</label>
      <div class="row">${cat.filter(a=>a.asset_type==='accessory'||a.status==='CONCEPT').map(a=>`<button class="chip" disabled style="opacity:.55">${a.asset_id.replace('acc_','').replace('out_','').replaceAll('_',' ')} · ${a.availability!=='AVAILABLE'?'coming soon':'🔒 earn it'}</button>`).join('')}</div>
      <label>Show a country flag? (you choose — it is not your location)</label>
      <div class="row" role="group" aria-label="flag">${Object.keys(FLAGEMOJI).map(f=>`<button class="chip" aria-pressed="${app.flag===f}" onclick="ui.pickFlag('${f}')">${FLAGEMOJI[f]}</button>`).join('')}</div>
      <label>Name your lion</label>
      <input id="nameIn" type="text" maxlength="20" placeholder="Nora the Brave" value="${esc(app.name)}">
      ${note}
      <label>How old are you?</label>
      <div class="row" role="group" aria-label="age">${[4,5,6,7,8,9,10,11,12].map(a=>`<button class="chip" aria-pressed="${app.age===a}" onclick="ui.setAge(${a})">${a}</button>`).join('')}</div>
    </div>
    <div class="row"><button class="grow" onclick="ui.thisIsMyLion()">🦁 This is my lion</button>
    <button class="quiet" onclick="ui.toOpening()">Back</button></div>
    <span class="notice">Lion name ≠ real name · other lions only ever meet your lion</span>
  </div>`;
}
function viewGate(){
  SCENE_ZONE = 'zon_lion_gate';
  return `<div class="stage scenewrap">${gateScene()}</div>
  ${contextBar()}
  <h1>Lion Gate</h1>
  ${captainSays(objState('obj_gate_doors')==='OPEN' ? 'The gates are open! Captain Square is waiting just beyond.' : 'Walk up to the great doors and open them, brave lion!')}
  <div class="panel"><div class="row"><button class="paw" onclick="ui.paw()">\u{1F43E} Help</button></div></div>`;
}
function viewSquare(){
  SCENE_ZONE = 'zon_captain_square';
  const sp = L.worldspace.spatialMap(app.store, app.session_id);
  const mem = L.captainMemory.memoryLine(app.store, app.session_id);
  const clue = L.discovery.activeClue(app.store, app.session_id);
  let recLine = 'Where shall we go? Walk to a glowing circle!';
  if(clue) recLine = clue.clue;
  let advBtn = '';
  try{
    const ast = L.adventure.state(app.store, app.session_id);
    if(ast.status==='AVAILABLE') { recLine = 'Lumen keeps flickering by the fountain... something is not right.'; advBtn = `<div class="row"><button class="grow" onclick="ui.advDiscover()">\u{1F31F} "What's wrong with Lumen?"</button></div>`; }
    else if(ast.status==='STARTED'){ const stg=L.adventure.currentStage(app.store, app.session_id); if(stg) recLine = stg.clue; }
  }catch(e){}
  try{
    const rec = L.recommend.recommendNext(app.store, app.session_id);
    if(rec && rec.domain==='GEOGRAPHY') recLine = 'How about the great globe? New countries are waiting!';
    else if(rec && rec.domain==='MATHEMATICS') recLine = 'The Star Bridge on Math Mountain needs you!';
  }catch(e){}
  const p = progress();
  const mapView = (function(){
    const dot = pl => `<g class="spot" role="button" tabindex="0" aria-label="${pl.name} \u2014 ${pl.status.toLowerCase().replaceAll('_',' ')}"
        onclick="ui.mapGo('${pl.zone_id}','${pl.status}','${esc(pl.name)}')" onkeydown="if(event.key==='Enter'){ui.mapGo('${pl.zone_id}','${pl.status}','${esc(pl.name)}')}">
      <circle cx="${pl.coords[0]*4.3}" cy="${40+pl.coords[1]*2.1}" r="9" fill="${pl.status==='DISCOVERED'?'#7BC96F':pl.status==='OPEN'?'#FFC94D':'#7C8B96'}" stroke="${pl.here?'#FF7B6B':'none'}" stroke-width="3"/>
      <text x="${pl.coords[0]*4.3}" y="${40+pl.coords[1]*2.1+20}" text-anchor="middle" font-size="9.5" fill="var(--text)" font-weight="700" font-family="inherit">${pl.name}</text></g>`;
    const path = ([a,b]) => { const A=sp.places.find(p=>p.zone_id===a), B=sp.places.find(p=>p.zone_id===b);
      return `<line x1="${A.coords[0]*4.3}" y1="${40+A.coords[1]*2.1}" x2="${B.coords[0]*4.3}" y2="${40+B.coords[1]*2.1}" stroke="var(--line)" stroke-width="2.5" stroke-dasharray="1 6" stroke-linecap="round"/>`; };
    const mists = sp.horizon.map((h,i)=>`<text x="${72+i*143}" y="24" text-anchor="middle" font-size="10.5" fill="var(--text-soft)" font-weight="700" font-family="inherit">${h.name} \u00b7 just a story for now</text>`).join('');
    return `<div class="panel" style="padding:8px"><svg viewBox="0 0 430 268" aria-label="Map of Lion Land">
      <rect x="0" y="0" width="430" height="32" fill="var(--surface-2)" rx="10" opacity=".85"/>${mists}
      ${sp.paths.map(path).join('')}${sp.places.map(dot).join('')}
      ${(sp.secrets||[]).map(x=>`<g><text x="330" y="248" font-size="14">\u2728</text><text x="330" y="262" text-anchor="middle" font-size="9" fill="var(--gold)" font-weight="800" font-family="inherit">${x.name}</text></g>`).join('')}
    </svg><div class="legend"><span class="leg-disc">discovered</span><span class="leg-open">open</span><span class="leg-soon">locked / coming soon</span></div></div>`;
  })();
  return `${app.squareView==='plaza' ? `<div class="stage scenewrap">${squareScene()}</div>${contextBar()}` : mapView}
  <h1>Captain Square</h1>
  ${captainSays((mem? mem+' ' : '') + recLine)}
  ${app.capLine? `<div class="bubble">${esc(app.capLine.text)}<span class="prov">Captain \u00b7 ${esc((app.capLine.expression||'').toLowerCase())}</span></div>`:''}
  ${app.teleLine? `<div class="bubble">\u{1F52D} ${esc(app.teleLine)}</div>`:''}
  ${(function(){try{const c=L.companions.idleCue(app.store, app.session_id, 'col_lumen'); return c? `<div class="bubble" style="opacity:.85">${esc(c.cue)}</div>`:'';}catch(e){return '';}})()}
  <div class="panel">
    ${advBtn}
    <div class="row">
      <button class="chip" aria-pressed="${app.squareView==='plaza'}" onclick="ui.setSquareView('plaza')">The Square</button>
      <button class="chip" aria-pressed="${app.squareView==='map'}" onclick="ui.setSquareView('map')">World Map</button>
    </div>
    <p class="soft" style="margin-top:10px">\u2b50 ${p.stars} stars${p.badges.length? ' \u00b7 badge: '+p.badges.join(', ').replaceAll('_',' '):''}</p>
    <div class="row"><button class="paw" onclick="ui.paw()">\u{1F43E} Help</button></div>
  </div>`;
}
function viewMountain(){
  SCENE_ZONE = 'zon_math_mountain';
  const clue = L.discovery.activeClue(app.store, app.session_id);
  const repaired = objState('obj_star_bridge')==='REPAIRED';
  const band = app.store.state.subjects[app.subject_id].band;
  const answers = band==='OLDER'? [10,12,14,16] : [2,3,4,5];
  const atBridge = pos()==='spot_bridge';
  let panel;
  if(app.discPanel==='encounter'){
    const enc = L.discovery.encounter(app.store, app.session_id, 'disc_lumen');
    panel = `${captainSays(enc.encounter)}
    <div class="panel ${app.discFizzle?'shake':''}">
      <h2>${esc(enc.challenge.prompt)}</h2>
      <div class="row">${[5,7,8,10].map(n=>`<button onclick="ui.tryDiscovery(${n})">${n}</button>`).join('')}</div>
      <div class="row"><button class="quiet" onclick="ui.closeDiscovery()">Step back</button><button class="paw" onclick="ui.paw()">\u{1F43E} Help</button></div>
    </div>`;
    return `<div class="stage scenewrap">${mountainScene()}</div>${contextBar()}<h1>Something glitters...</h1>${panel}`;
  }
  if(app.discPanel==='done'){
    panel = `<div class="panel pop">
      <div class="row center">${starLionSVG(110)}</div>
      <h2 style="text-align:center">You discovered Lumen!</h2>
      <p class="soft" style="text-align:center">The Star Lion joins your Liondex.</p>
      ${captainSays('LUMEN! I have not seen a Star Lion since I was a cub! It likes you.')}
      <div class="row"><button class="grow" onclick="ui.showTab('lion')">See my Liondex</button>
      <button class="quiet" onclick="ui.closeDiscovery()">Keep exploring</button></div>
    </div>`;
    return `<div class="stage scenewrap">${mountainScene()}</div><h1>A new friend!</h1>${panel}`;
  }
  if(app.celebrating || repaired){
    const p = progress();
    panel = `<div class="panel ${app.celebrating?'pop':''}">
      <h2>The bridge blazes to life! \u{1F31F}</h2>
      <div class="stars">${'\u2b50'.repeat(Math.min(p.stars,5))}</div>
      <p class="soft">Badge earned: first explorer</p>
      ${captainSays(L.captain.interact(app.store, app.session_id, 'ENCOURAGEMENT').text)}
      <div class="row"><button class="grow" onclick="ui.goZone('zon_lion_cafe')">Celebrate at Lion Caf\u00e9</button>
      <button class="quiet" onclick="ui.goZone('zon_captain_square')">Back to Square</button></div>
    </div>`;
  } else if(atBridge){
    let brief = 'Place the right number of stars!';
    try{ const m = L.mission.startMission(app.store, app.session_id, 'msn_first_adventure'); if(m.brief) brief = m.brief; }catch(e){}
    panel = `${captainSays(brief)}
    <div class="panel ${app.bridgeFizzle?'shake':''}">
      <h2>Place the stars</h2>
      <div class="row">${answers.map(a=>`<button onclick="ui.placeStars(${a})">${'\u2b50'.repeat(Math.min(a,4))}${a>4?' '+a:''}</button>`).join('')}</div>
      <div class="row"><button class="quiet" onclick="ui.goZone('zon_captain_square')">Back to Square</button><button class="paw" onclick="ui.paw()">\u{1F43E} Help</button></div>
    </div>`;
  } else {
    panel = `${captainSays('The Star Bridge is broken! Walk up to it and we will fix it together.')}
    <div class="panel"><div class="row"><button class="quiet" onclick="ui.goZone('zon_captain_square')">Back to Square</button><button class="paw" onclick="ui.paw()">\u{1F43E} Help</button></div></div>`;
  }
  const COLORHEX2 = { GOLD:'#FFC94D', BLUE:'#6FA8FF', RED:'#FF7B6B' };
  const patternShow = app.patternPeek && (function(){try{const st=L.adventure.currentStage(app.store, app.session_id); return st && st.stage_id==='stg_wonderlab';}catch(e){return false;}})()
    ? `<div class="bubble">The stars answered: ${app.patternPeek.map(c=>`<span role="img" aria-label="${c.toLowerCase()}" title="${c.toLowerCase()}" style="display:inline-block;width:18px;height:18px;border-radius:50%;background:${COLORHEX2[c]};margin:0 2px;vertical-align:middle"></span><span class="prov" style="margin-right:6px">${c.toLowerCase()}</span>`).join('')}<span class="prov">remember the order \u00b7 Lumen can hum it again at the lab</span></div>` : '';
  return `<div class="stage scenewrap">${mountainScene()}</div>
  ${contextBar()}
  <h1>The Star Bridge</h1>
  ${app.capLine? `<div class="bubble">${esc(app.capLine.text)}<span class="prov">Captain</span></div>`:''}
  ${app.advNote? `<div class="bubble">\u2728 ${esc(app.advNote)}</div>`:''}
  ${patternShow}
  ${panel}`;
}
function viewExplorer(){
  SCENE_ZONE = 'zon_world_explorer';
  const COUNTRIES = [
    {id:'JP',flag:'\u{1F1EF}\u{1F1F5}',name:'Japan'},{id:'KE',flag:'\u{1F1F0}\u{1F1EA}',name:'Kenya'},{id:'BR',flag:'\u{1F1E7}\u{1F1F7}',name:'Brazil'},
    {id:'SE',flag:'\u{1F1F8}\u{1F1EA}',name:'Sweden'},{id:'EG',flag:'\u{1F1EA}\u{1F1EC}',name:'Egypt'},{id:'MX',flag:'\u{1F1F2}\u{1F1FD}',name:'Mexico'}];
  const CONTINENTS = ['Africa','Asia','Europe','North America','South America','Oceania'];
  const doneSet = new Set(Object.entries(app.store.state.missions)
    .filter(([k,v])=>k.startsWith(app.player_id+':') && v.status==='COMPLETED' && k.includes('msn_explorer_'))
    .map(([k])=>k.split('msn_explorer_')[1]));
  const globeScene = `<div class="stage">${sceneShell('World Explorer', `
    <circle cx="215" cy="180" r="86" fill="#2C5568"/>
    <path d="M160 150 q22 -26 55 -18 q30 -20 60 -2 q24 -4 34 16 l-8 14 q-66 -20 -134 2 Z" fill="#7BC96F"/>
    <path d="M150 196 q34 -12 64 -4 q44 -10 84 6 l-6 12 q-70 -14 -136 2 Z" fill="#E8A83C"/>
    <ellipse cx="215" cy="292" rx="240" ry="24" fill="#6E8F6B"/>
    ${lionAt('zon_world_explorer')}
  `)}</div>`;
  if(app.expState==='question'){
    return `${globeScene}<h1>World Explorer</h1>
    ${captainSays(app.expBrief)}
    <div class="panel">
      <h2>Which continent?</h2>
      <div class="row">${CONTINENTS.map(c=>`<button class="chip" onclick="ui.answerContinent('${c}')">${c}</button>`).join('')}</div>
      <div class="row"><button class="quiet" onclick="ui.moreExplore()">Pick another country</button></div>
    </div>`;
  }
  if(app.expState==='done'){
    const p = progress();
    return `${globeScene}<h1>World Explorer</h1>
    <div class="panel pop">
      <h2>You found it! \u{1F30D}</h2>
      <div class="stars">\u2b50</div>
      <p class="soft">${doneSet.size} of ${COUNTRIES.length} countries explored \u00b7 ${p.stars} stars total</p>
      ${captainSays('Wonderful exploring! Every country has new friends and new words.')}
      <div class="row"><button class="grow" onclick="ui.moreExplore()">Explore another country</button>
      <button class="quiet" onclick="ui.goZone('zon_captain_square')">Back to Square</button></div>
    </div>`;
  }
  return `${globeScene}<h1>World Explorer</h1>
  ${captainSays('Spin the great globe! Pick a country and I will introduce you.')}
  <div class="panel">
    <h2>Choose a country</h2>
    <div class="mapgrid">${COUNTRIES.map(c=>`<button class="zone ${doneSet.has(c.id)?'blocked':'available'}" onclick="ui.startCountry('${c.id}')">
      <span class="zname">${c.flag} ${c.name}</span><span class="zstat">${doneSet.has(c.id)?'Explored \u2b50':'New!'}</span></button>`).join('')}</div>
    <p class="soft" style="margin-top:8px">Facts written by the builder \u2014 not yet checked by outside teachers.</p>
    <div class="row"><button class="quiet" onclick="ui.goZone('zon_captain_square')">Back to Square</button><button class="paw" onclick="ui.paw()">\u{1F43E} Help</button></div>
  </div>`;
}
function viewLab(){
  SCENE_ZONE = 'zon_science_lab';
  const stg = (function(){ try{ return L.adventure.currentStage(app.store, app.session_id); }catch(e){ return null; } })();
  const inExperiment = stg && stg.stage_id==='stg_wonderlab' && pos()==='spot_machine';
  const awake = objState('obj_wonder_machine')==='AWAKE';
  const COLORHEX = { GOLD:'#FFC94D', BLUE:'#6FA8FF', RED:'#FF7B6B' };
  let panel;
  if(inExperiment){
    const dots = app.advSeq.map(c=>`<span role="img" aria-label="${c.toLowerCase()}" title="${c.toLowerCase()}" style="display:inline-block;width:22px;height:22px;border-radius:50%;background:${COLORHEX[c]};margin:0 3px"></span><span class="prov" style="margin-right:8px">${c.toLowerCase()}</span>`).join('') || '<span class="soft">Tap the colors in Lumen\u2019s order...</span>';
    const peek = app.patternPeek? `<div class="row" style="margin-top:6px">${app.patternPeek.map(c=>`<span role="img" aria-label="${c.toLowerCase()}" title="${c.toLowerCase()}" style="display:inline-block;width:16px;height:16px;border-radius:50%;background:${COLORHEX[c]};margin:0 2px;opacity:.85"></span><span class="prov" style="margin-right:6px">${c.toLowerCase()}</span>`).join('')}<span class="soft" style="margin-left:6px">Lumen hums it again</span></div>` : '';
    panel = `${captainSays('The machine wants the starlight pattern. What did the stars answer at the bridge?')}
    <div class="panel ${app.advFizzle?'shake':''}">
      <h2>Sing the pattern to the machine</h2>
      <div class="row">${['GOLD','BLUE','RED'].map(c=>`<button style="background:${COLORHEX[c]};min-width:64px" aria-label="${c.toLowerCase()}" onclick="ui.advColor('${c}')">\u25CF</button>`).join('')}</div>
      <div style="margin:8px 0">${dots}</div>
      ${peek}
      <div class="row"><button class="chip" onclick="ui.advHum()">\u{1F3B5} Ask Lumen to hum it again</button><button class="chip" onclick="ui.advClearSeq()">Start over</button></div>
      <div class="row"><button class="quiet" onclick="ui.goZone('zon_math_mountain')">Back to the mountain</button><button class="paw" onclick="ui.paw()">\u{1F43E} Help</button></div>
    </div>`;
  } else {
    panel = `${captainSays(awake ? 'The starlight machine hums happily \u2014 and keeps pointing past the mist. A door of starlight... one day we will find it.' : 'Welcome to The Wonder Lab! Old machines, sleeping light. Walk around \u2014 touch things. That is what a lab is for!')}
    ${app.advNote? `<div class="bubble">\u2728 ${esc(app.advNote)}</div>`:''}
    <div class="panel">
      <p class="soft">Turning the prism splits light into colors \u2014 a simplified picture of real science, made for young explorers.</p>
      <div class="row"><button class="quiet" onclick="ui.goZone('zon_math_mountain')">Back to the mountain</button><button class="paw" onclick="ui.paw()">\u{1F43E} Help</button></div>
    </div>`;
  }
  return `<div class="stage scenewrap">${labScene()}</div>
  ${contextBar()}
  <h1>The Wonder Lab</h1>
  ${app.capLine? `<div class="bubble">${esc(app.capLine.text)}<span class="prov">Captain \u00b7 ${esc((app.capLine.expression||'').toLowerCase())}</span></div>`:''}
  ${panel}`;
}
function viewHarbor(){
  SCENE_ZONE = 'zon_adventure_harbor';
  const clue = (function(){try{const c=L.discovery.activeClue(app.store, app.session_id); return c && c.opportunity_id==='disc_coral' ? c.clue : null;}catch(e){return null;}})();
  const hasCoral = L.collection.discovered(app.store, app.player_id, 'col_coral');
  if(app.discPanel==='encounter' && app.discOpp==='disc_coral'){
    const enc = L.discovery.encounter(app.store, app.session_id, 'disc_coral');
    const CONTINENTS = ['Africa','Asia','Europe','South America'];
    return `<div class="stage scenewrap">${harborScene()}</div>${contextBar()}
    <h1>Something splashes!</h1>
    ${captainSays(enc.encounter)}
    <div class="panel ${app.discFizzle?'shake':''}">
      <h2>${esc(enc.challenge.prompt)}</h2>
      <div class="row">${CONTINENTS.map(c=>`<button class="chip" onclick="ui.tryDiscovery('${c}')">${c}</button>`).join('')}</div>
      <div class="row"><button class="quiet" onclick="ui.closeDiscovery()">Step back</button><button class="paw" onclick="ui.paw()">\u{1F43E} Help</button></div>
    </div>`;
  }
  if(app.discPanel==='done' && app.discOpp==='disc_coral'){
    return `<div class="stage scenewrap">${harborScene()}</div>
    <h1>A new friend!</h1>
    <div class="panel pop">
      <h2 style="text-align:center">You discovered Coral! \u{1F30A}</h2>
      <p class="soft" style="text-align:center">The harbor lion joins your Liondex.</p>
      ${captainSays('CORAL! The harbor lion of a hundred voyages! It only surfaces for true explorers.')}
      <div class="row"><button class="grow" onclick="ui.showTab('lion')">See my Liondex</button>
      <button class="quiet" onclick="ui.closeDiscovery()">Keep exploring</button></div>
    </div>`;
  }
  const line = hasCoral ? 'Coral bobs happily by the pier. The ships are singing today!'
    : clue ? clue
    : 'Welcome to Adventure Harbor! Tall ships, salt wind \u2014 and sailors\u2019 tales. Explore a country on the great globe, then come listen under the pier...';
  return `<div class="stage scenewrap">${harborScene()}</div>
  ${contextBar()}
  <h1>Adventure Harbor</h1>
  ${(function(){try{const c=L.companions.idleCue(app.store, app.session_id, 'col_coral'); return c? `<div class="bubble" style="opacity:.85">${esc(c.cue)}</div>`:'';}catch(e){return '';}})()}
  ${app.capLine? `<div class="bubble">${esc(app.capLine.text)}<span class="prov">Captain</span></div>`:''}
  ${app.expNote? `<div class="bubble">\u26F5 ${esc(app.expNote)}</div>`:''}
  ${captainSays(line)}
  <div class="panel"><div class="row"><button class="quiet" onclick="ui.goZone('zon_captain_square')">Back to Square</button><button class="paw" onclick="ui.paw()">\u{1F43E} Help</button></div></div>`;
}
function voyageScene(){
  return `<svg viewBox="0 0 430 300" aria-label="At sea aboard The Wavesong">
    <defs><linearGradient id="seasky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B3A4B"/><stop offset=".5" stop-color="#2C5568"/><stop offset="1" stop-color="#173447"/></linearGradient></defs>
    <rect width="430" height="300" fill="url(#seasky)"/>
    <circle cx="368" cy="46" r="18" fill="#FFC94D" opacity=".9"/>
    <path d="M40 132 l22 -14 l22 14 Z" fill="#3D5A78" opacity=".8"/>
    <path d="M96 136 l14 -9 l14 9 Z" fill="#3D5A78" opacity=".6"/>
    <g transform="translate(365,120)"><rect x="-3" y="0" width="6" height="22" fill="#8A9BAA"/><circle cx="0" cy="-4" r="6" fill="#FFE9A8" opacity=".9"/></g>
    <text x="70" y="118" font-size="9" fill="#8FA6B2" font-weight="700" font-family="inherit">far lands \u00b7 not yet reachable</text>
    <path d="M0 168 q107 -10 215 0 q108 10 215 0 l0 132 l-430 0 Z" fill="#204A5E"/>
    <path d="M0 176 q71 -7 143 0 q72 7 144 0 q72 -7 143 0" stroke="#9FD4E8" stroke-width="2" fill="none" opacity=".5"/>
    <path d="M30 260 q185 -40 370 0 l0 40 l-370 0 Z" fill="#8A5222"/>
    <rect x="205" y="120" width="10" height="120" fill="#6E3D18"/>
    <path d="M215 128 q92 26 0 62 Z" fill="#FFF3D6"/>
    <g transform="translate(90,232)"><path d="M-12 0 a12 12 0 0 1 24 0 v5 h-24 Z" fill="#FFC94D"/><rect x="-15" y="5" width="30" height="4" rx="2" fill="#5A3A12"/></g>
    <g transform="translate(330,236)"><rect x="-3" y="-18" width="6" height="18" fill="#5A3A12"/><rect x="-12" y="-30" width="24" height="12" rx="5" fill="#2C5568"/></g>
    <g transform="translate(48,214) scale(.32)"><circle cx="0" cy="0" r="24" fill="#7FD4C4"/><circle cx="0" cy="2" r="15" fill="#CFF3EA"/><circle cx="-6" cy="-2" r="2.6" fill="#2C5568"/><circle cx="6" cy="-2" r="2.6" fill="#2C5568"/><path d="M-5 7 q5 5 10 0" stroke="#2C5568" stroke-width="2.6" fill="none"/></g>
    ${lionMini(app.look, 160, 236)}
    ${captainMini(255,232)}
  </svg>`;
}
function islandScene(){
  return sceneShell('The Island of Whispers', `
    <rect x="0" y="196" width="430" height="104" fill="#2C5568"/>
    <path d="M0 300 q40 -110 130 -96 q80 -26 180 -8 q90 -8 120 40 l0 64 Z" fill="#C9B98A"/>
    <path d="M60 216 q30 -34 78 -28" stroke="#6E8F6B" stroke-width="14" fill="none" stroke-linecap="round"/>
    <path d="M300 176 l16 -30 l16 30 Z" fill="#7C8B96"/><path d="M322 182 l12 -22 l12 22 Z" fill="#5A6B7A"/>
    <g transform="translate(318,196)"><rect x="-22" y="-8" width="10" height="26" rx="4" fill="#5A6B7A"/><rect x="-4" y="-16" width="10" height="34" rx="4" fill="#7C8B96"/><rect x="14" y="-6" width="10" height="24" rx="4" fill="#5A6B7A"/><path d="M-19 0 h8 M1 -6 h8 M17 2 h6" stroke="#FFC94D" stroke-width="2" opacity=".8"/></g>
    <ellipse cx="110" cy="244" rx="30" ry="12" fill="#9FD4E8" opacity=".85"/>
    <circle cx="102" cy="242" r="4" fill="#FF7B6B"/><circle cx="118" cy="246" r="3" fill="#FFC94D"/>
    <path d="M30 160 q10 -18 20 0 M46 150 q10 -18 20 0" stroke="#6E8F6B" stroke-width="4" fill="none"/>
    ${lumenInScene('zon_isle_whispers')}
    ${(function(){try{const p=L.companions.present(app.store, app.session_id).find(x=>x.lion_id==='col_coral'); if(p&&p.at!=='aboard'){const xy=SPOTXY.zon_isle_whispers[p.at]; return '<g transform="translate('+(xy[0]-28)+','+(xy[1]-22)+') scale(.32)"><circle cx="0" cy="0" r="24" fill="#7FD4C4"/><circle cx="0" cy="2" r="15" fill="#CFF3EA"/><circle cx="-6" cy="-2" r="2.6" fill="#2C5568"/><circle cx="6" cy="-2" r="2.6" fill="#2C5568"/><path d="M-5 7 q5 5 10 0" stroke="#2C5568" stroke-width="2.6" fill="none"/></g>';} return '';}catch(e){return '';}})()}
    ${Object.keys(SPOTXY.zon_isle_whispers).map(sp=>spotMarker('zon_isle_whispers',sp)).join('')}
    ${lionAt('zon_isle_whispers')}
  `);
}
function viewVoyage(){
  const t = L.travel.travelState(app.store, app.session_id);
  const bearingSet = t && t.bearing_set;
  return `<div class="stage scenewrap ${app.expFizzle?'shake':''}">${voyageScene()}</div>
  <h1>Aboard The Wavesong</h1>
  ${captainSays(bearingSet ? 'Coral found our heading! Land ho when you are ready, sailor.' : 'The sea is wide, little lion. Which way does Coral\u2019s song point? Watch how it swims!')}
  ${app.expNote? `<div class="bubble">\u{1F30A} ${esc(app.expNote)}</div>`:''}
  <div class="panel">
    ${bearingSet
      ? `<div class="row"><button class="grow" onclick="ui.expArrive()">\u{1F3DD} Land ho!</button></div>`
      : `<h2>Set the bearing</h2><div class="row">${['NORTH','EAST','SOUTH','WEST'].map(b=>`<button class="chip" onclick="ui.expBearing('${b}')">${b[0]+b.slice(1).toLowerCase()}</button>`).join('')}</div>`}
    <div class="row"><button class="chip" onclick="ui.ringBell()">\u{1F514} Ring the bell</button>
    <button class="chip" onclick="toast('Far off: islands, a lighthouse, an unknown coast. Visible \u2014 not yet reachable.')">\u{1F52D} Look at the horizon</button></div>
    <p class="soft">The far lands on the horizon are visible, not reachable \u2014 the world is bigger than this voyage.</p>
  </div>`;
}
function viewIsland(){
  SCENE_ZONE = 'zon_isle_whispers';
  const st = (function(){try{return L.expedition.state(app.store, app.session_id).status;}catch(e){return null;}})();
  if(app.discPanel==='stones'){
    const band = app.store.state.subjects[app.subject_id].band;
    const riddle = L.expedition.EXPEDITIONS.exp_isle_whispers.stones_riddle[band==='OLDER'?'OLDER':'YOUNG'];
    return `<div class="stage scenewrap ${app.expFizzle?'shake':''}">${islandScene()}</div>${contextBar()}
    <h1>The stones are whispering...</h1>
    ${captainSays(riddle)}
    <div class="panel">
      <div class="row">${['NORTH','EAST','SOUTH','WEST'].map(b=>`<button class="chip" onclick="ui.expStones('${b}')">${b[0]+b.slice(1).toLowerCase()}</button>`).join('')}</div>
      <div class="row"><button class="quiet" onclick="ui.closeDiscovery()">Step back</button><button class="paw" onclick="ui.paw()">\u{1F43E} Help</button></div>
      <p class="soft">The whisper stones are Lion Land make-believe \u2014 real rocks keep their secrets.</p>
    </div>`;
  }
  const line = st==='OBJECTIVE_DISCOVERED' ? 'What a secret! When you are ready, The Wavesong will carry us home.'
    : 'An island where the rocks whisper! Explore, little lion \u2014 Coral and I are right here.';
  return `<div class="stage scenewrap">${islandScene()}</div>
  ${contextBar()}
  <h1>The Island of Whispers</h1>
  ${app.capLine? `<div class="bubble">${esc(app.capLine.text)}<span class="prov">Coral</span></div>`:''}
  ${app.expNote? `<div class="bubble">\u{1FAA8} ${esc(app.expNote)}</div>`:''}
  ${captainSays(line)}
  <div class="panel"><div class="row"><button class="paw" onclick="ui.paw()">\u{1F43E} Help</button></div></div>`;
}
function plantSVG(rec, x, y){
  if(!rec || rec.empty) return `<ellipse cx="${x}" cy="${y}" rx="20" ry="8" fill="#8A5222"/>`;
  const st = rec.stage;
  const col = rec.seed_id==='seed_sunfruit'?'#FFC94D':rec.seed_id==='seed_moonmelon'?'#CFE0E8':'#FF7B6B';
  if(st===0) return `<ellipse cx="${x}" cy="${y}" rx="20" ry="8" fill="#6E3D18"/><circle cx="${x}" cy="${y-2}" r="3" fill="#EDE7DA"/>`;
  if(st===1) return `<ellipse cx="${x}" cy="${y}" rx="20" ry="8" fill="#6E3D18"/><path d="M${x} ${y} v-14 M${x} ${y-8} q-6 -4 -9 1 M${x} ${y-11} q6 -4 9 1" stroke="#7BC96F" stroke-width="3" fill="none"/>`;
  if(st===2) return `<ellipse cx="${x}" cy="${y}" rx="20" ry="8" fill="#6E3D18"/><path d="M${x} ${y} v-24" stroke="#5E9E54" stroke-width="3.5"/><circle cx="${x}" cy="${y-28}" r="6" fill="#7BC96F"/><circle cx="${x}" cy="${y-28}" r="3" fill="${col}"/>`;
  return `<ellipse cx="${x}" cy="${y}" rx="20" ry="8" fill="#6E3D18"/><path d="M${x} ${y} v-26" stroke="#5E9E54" stroke-width="3.5"/><circle cx="${x}" cy="${y-34}" r="10" fill="${col}"/><circle cx="${x-8}" cy="${y-28}" r="5" fill="${col}" opacity=".85"/><circle cx="${x+8}" cy="${y-28}" r="5" fill="${col}" opacity=".85"/><circle cx="${x}" cy="${y-34}" r="4" fill="#FFF7E8"/>`;
}
function gardenScene(){
  const ps = L.garden.plots(app.store, app.player_id);
  return sceneShell('The Health Garden', `
    <ellipse cx="215" cy="300" rx="260" ry="70" fill="#6E8F6B"/>
    <ellipse cx="215" cy="292" rx="200" ry="46" fill="#7DA271"/>
    <path d="M45 250 a170 60 0 0 1 340 0" fill="none" stroke="#C9B98A" stroke-width="6" opacity=".7"/>
    <path d="M85 262 a130 44 0 0 1 260 0" fill="none" stroke="#C9B98A" stroke-width="5" opacity=".55"/>
    <g transform="translate(96,222)"><rect x="-14" y="0" width="28" height="18" rx="4" fill="#8A9BAA"/><path d="M-18 -4 h36 l-6 -10 h-24 Z" fill="#C46A3A"/><rect x="-3" y="-26" width="6" height="14" fill="#5A3A12"/></g>
    <g transform="translate(340,206)"><rect x="-5" y="0" width="10" height="46" fill="#8A5222"/><circle cx="0" cy="-12" r="24" fill="#5E9E54"/><circle cx="-14" cy="-2" r="14" fill="#6EAD62"/><circle cx="14" cy="-2" r="14" fill="#6EAD62"/><circle cx="6" cy="-18" r="5" fill="#FF7B6B"/><circle cx="-9" cy="-8" r="4" fill="#FFC94D"/></g>
    ${plantSVG(ps[0], 158, 214)}${plantSVG(ps[1], 215, 208)}${plantSVG(ps[2], 272, 214)}
    ${Object.keys(SPOTXY.zon_health_garden).map(sp=>spotMarker('zon_health_garden',sp)).join('')}
    ${lionAt('zon_health_garden')}
  `);
}
function viewGarden(){
  SCENE_ZONE = 'zon_health_garden';
  const atPlots = pos()==='spot_plots';
  const ps = L.garden.plots(app.store, app.player_id);
  let panel = '';
  if(app.seedPick){
    panel = `<div class="panel"><h2>Which seed for this plot?</h2>
      <div class="row">${Object.values(L.garden.SEEDS).map(x=>`<button class="chip" onclick="ui.gPlant('${app.seedPick}','${x.seed_id}')">${x.name}</button>`).join('')}</div>
      <div class="row"><button class="quiet" onclick="app.seedPick=null; render()">Not yet</button></div></div>`;
  } else if(atPlots){
    panel = `<div class="panel ${app.celebrating?'pop':''}">
      <h2>Your three plots</h2>
      ${ps.map((p,i)=>`<div class="parentrow"><span><span class="pl">Plot ${i+1}</span><br><span class="ps">${p.empty?'soft, waiting earth':(L.garden.SEEDS[p.seed_id].name+' \u00b7 '+p.stage_name.toLowerCase())}</span></span>
        ${p.empty? `<button class="quiet" onclick="ui.gPickSeed('${p.plot}')">\u{1F331} Plant</button>`
          : p.stage===3? `<button class="quiet" onclick="ui.gHarvest('${p.plot}')">\u{1F9FA} Pick it!</button>`
          : `<button class="quiet" onclick="ui.gWater('${p.plot}')">\u{1F4A7} Water</button>`}</div>`).join('')}
      <p class="soft">Plants grow one step for each visit you water them. Come back and see!</p>
    </div>`;
  } else {
    panel = `<div class="panel"><p class="soft">Walk to the plots to garden, or draw water at the well.</p></div>`;
  }
  return `<div class="stage scenewrap">${gardenScene()}</div>
  ${contextBar()}
  <h1>The Health Garden</h1>
  ${captainSays('Gardens teach the best secret: good things grow a little at a time. Water something \u2014 then come back tomorrow!')}
  ${app.gardenNote? `<div class="bubble">\u{1F33F} ${esc(app.gardenNote)}</div>`:''}
  ${panel}
  <div class="panel"><p class="soft">Plant facts are gentle nature notes written by the builder \u2014 not medical advice.</p>
  <div class="row"><button class="quiet" onclick="ui.goZone('zon_captain_square')">Back to Square</button><button class="paw" onclick="ui.paw()">\u{1F43E} Help</button></div></div>`;
}
function viewCafe(){
  SCENE_ZONE = 'zon_lion_cafe';
  const atTable = pos()==='spot_table';
  const modes = L.policy.communication.allowedModes(
    app.store.state.subjects[app.subject_id].band, 'GOVERNED_COMMUNICATION',
    policy(), app.store.state.safety[app.subject_id]?.state ?? 'NORMAL');
  const canPreset = modes.includes('presets');
  const guests = L.cafe.SYNTHETIC_GUESTS.map(g=>`
    <button class="guest" aria-pressed="${app.cafeGuest===g.player_id}" onclick="ui.pickGuest('${g.player_id}')">
      ${lionSVG({fur: g.displayName==='Leo'?'sand':g.displayName==='Amira'?'copper':'snow', mane:'classic', outfit:'explorer', accessory:'none', expression:'happy'}, 44)}
      <span><span class="gname">${g.displayName}</span><br><span class="gsub">pretend friend \u00b7 speaks ${g.lang==='ar'?'Arabic':g.lang==='sv'?'Swedish':'English'}</span></span>
    </button>`).join('');
  const presets = L.policy.communication.PRESETS.map(p=>`<button class="chip" onclick="ui.say('${p.id}')">${esc(p.text.en)}</button>`).join('');
  const tablePanel = atTable ? `
    <span class="notice">Pretend friends \u2014 not real children</span>
    ${guests}
    <h2 style="margin-top:14px">Say something</h2>
    ${canPreset? `<div class="row">${presets}</div>` : `<p class="soft">Your grown-up chose emotes only for now.</p>`}
    <div class="row"><button class="chip" onclick="ui.emote()">\u{1F44B} Wave</button></div>
    ${app.lastBubble? `<div class="bubble">${esc(app.lastBubble.delivered_to)} hears: <span lang="${esc(app.lastBubble.receiver_language)}" dir="${app.lastBubble.receiver_language==='ar'?'rtl':'ltr'}">\u201c${esc(app.lastBubble.rendered_text)}\u201d</span><span class="prov">translated preset \u00b7 ${esc(app.lastBubble.receiver_language)} \u00b7 from the phrase book</span></div>`:''}`
    : `<p class="soft">Walk to the table to sit with friends, or try the drum!</p>`;
  return `<div class="stage scenewrap">${cafeScene()}</div>
  ${contextBar()}
  <h1>Lion Caf\u00e9</h1>
  ${captainSays('Welcome in! Find a table, tap the drum, say hello \u2014 I will help words travel between languages.')}
  <div class="panel">
    ${tablePanel}
    <div class="row"><button class="quiet" onclick="ui.goZone('zon_captain_square')">Back to Square</button><button class="paw" onclick="ui.paw()">\u{1F43E} Help</button></div>
  </div>`;
}
function viewLion(){
  if(!app.player_id) return `<h1>My Lion</h1><div class="panel"><p class="soft">Create your lion on the World tab first.</p></div>`;
  const p = progress();
  const av = app.store.state.avatars[app.player_id];
  return `<h1>My Lion</h1>
  <div class="panel">
    <div class="row center">${lionSVG(av.look, 150, av.country_flag)}</div>
    <h2 style="text-align:center">${esc(app.store.state.players[app.player_id].displayName)}</h2>
    <div class="stars" style="text-align:center">${'\u2b50'.repeat(Math.min(p.stars,5))||'\u2014'}</div>
    <p class="soft" style="text-align:center">${p.badges.length? 'Badges: '+p.badges.join(', ').replaceAll('_',' ') : 'Complete a mission to earn your first badge.'}</p>
    <h2>Liondex</h2>
    <div class="mapgrid">${L.collection.liondex(app.store, app.player_id).map(l=>{
      if(l.state==='DISCOVERED') return `<div class="zone available" style="text-align:center">${starLionSVG(64)}<span class="zname">${esc(l.name)}</span><span class="zstat">${esc(l.archetype.replaceAll('_',' ').toLowerCase())} \u00b7 discovered</span></div>`;
      return `<div class="zone blocked" style="text-align:center">${silhouetteSVG(64)}<span class="zname">???</span><span class="zstat">${esc(l.hint)}</span></div>`;
    }).join('')}</div>
    ${L.collection.liondex(app.store, app.player_id).filter(l=>l.state==='DISCOVERED').map(l=>`<p class="soft">${esc(l.name)}: ${esc(l.story)}</p>`).join('')}
    <h2>Adventure gear</h2>
    <div class="row">${L.wardrobe.assetCatalog(app.store, app.player_id).filter(a=>a.asset_type==='accessory'||a.status==='CONCEPT').map(a=>{
      const nm = a.asset_id.replace('acc_','').replace('out_','').replaceAll('_',' ');
      const worn = av.equipped && Object.values(av.equipped).includes(a.asset_id);
      if(worn) return `<button class="chip" aria-pressed="true">${nm} \u2713 worn</button>`;
      if(a.equippable) return `<button class="chip" onclick="ui.equipGear('${a.asset_id}')">Equip ${nm}</button>`;
      return `<button class="chip" disabled style="opacity:.55">${nm} \u00b7 ${a.availability!=='AVAILABLE'?'coming soon':'\u{1F512} earn it'}</button>`;
    }).join('')}</div>
  </div>`;
}
function viewPaused(){
  return `<div class="stage">${sceneShell('Lion Gate at rest', `<ellipse cx="215" cy="292" rx="240" ry="34" fill="#6E8F6B"/>
    <path d="M128 122 q87 -60 174 0 l0 20 q-87 -54 -174 0 Z" fill="#E8A83C"/>
    <rect x="140" y="116" width="18" height="156" rx="7" fill="#C4893B"/><rect x="272" y="116" width="18" height="156" rx="7" fill="#C4893B"/>`)}</div>
  <h1>Playtime is paused</h1>
  ${captainSays('See you soon, brave lion! Ask your grown-up when it is time to play again.')}
  <div class="panel"><p class="soft">A grown-up ended this session from the Parents tab. The engine enforced it \u2014 the world stops answering, not just the screen.</p>
  <div class="row"><button class="quiet" onclick="ui.switchExplorer()">Back to the gate \u00b7 switch explorer</button></div></div>`;
}
function viewParent(){
  if(!app.subject_id) return `<h1>Parents</h1><div class="panel"><p class="soft">Controls appear once a lion is created. This demo links you as the guardian automatically.</p>${truthbox()}</div>`;
  const p = policy(); const st = sessionState();
  const assets = L.captainAsset.assetTruthReport().map(a=>`<li>${esc(a.slot)}: ${esc(a.truth)}</li>`).join('');
  return `<h1>Parents</h1>
  <div class="panel">
    <div class="parentrow"><span><span class="pl">Playtime</span><br><span class="ps">Applies at the engine, not the screen</span></span>
      <button class="quiet" onclick="ui.togglePlay()">${p.play?'On \u2014 turn off':'Off \u2014 turn on'}</button></div>
    <div class="parentrow"><span><span class="pl">Chat in Lion Caf\u00e9</span><br><span class="ps">What ${esc(app.name)} may send</span></span>
      <select onchange="ui.setComm(this.value)" aria-label="Chat level">
        ${L.parent.POLICY_VALUES.communication.map(v=>`<option value="${v}" ${p.communication===v?'selected':''}>${v==='OFF'?'off \u2014 no chatting':v.replaceAll('_',' ').toLowerCase()}</option>`).join('')}
      </select></div>
    <div class="parentrow"><span><span class="pl">Playing with others</span><br><span class="ps">Bands and shared activities</span></span>
      <button class="quiet" onclick="ui.togglePolicy('social')">${p.social===false?'Off \u2014 turn on':'On \u2014 turn off'}</button></div>
    <div class="parentrow"><span><span class="pl">Gatherings</span><br><span class="ps">Lantern moments and world events</span></span>
      <button class="quiet" onclick="ui.togglePolicy('events')">${p.events===false?'Off \u2014 turn on':'On \u2014 turn off'}</button></div>
    <div class="parentrow"><span><span class="pl">Friends</span><br><span class="ps">Who may say yes to a new friend</span></span>
      <select onchange="ui.setPolicy('friends', this.value)" aria-label="Friends">
        ${L.parent.POLICY_VALUES.friends.map(v=>`<option value="${v}" ${(p.friends??'PARENT_APPROVAL')===v?'selected':''}>${v==='NONE'?'none \u2014 no friends':v==='PARENT_APPROVAL'?'a grown-up says yes':'open'}</option>`).join('')}
      </select></div>
    <div class="parentrow"><span><span class="pl">Session</span><br><span class="ps">Now: ${st||'none'}</span></span>
      ${st==='ACTIVE'? `<button class="quiet" onclick="ui.endSession()">End now</button>` : `<button class="quiet" onclick="ui.restart()">Start play</button>`}</div>
  </div>
  ${truthbox(assets)}`;
}
function truthbox(assets){
  return `<div class="truthbox">
    <strong>What this demo truthfully is</strong>
    <ul>
      <li>The real Lion Land engine running locally on this page \u2014 one player, in-memory world.</li>
      <li>Caf\u00e9 friends are synthetic. No real children, no real multiplayer, no network.</li>
      <li>Zones marked coming soon are genuinely not built; the engine refuses entry.</li>
      <li>Not production ready, not certified, not independently audited.</li>
      ${assets? '<li><strong>Captain asset truth:</strong><ul>'+assets+'</ul></li>' : '<li>All art is placeholder \u2014 not approved Captain Commander production assets.</li>'}
      <li><strong>Reality bridge:</strong> AR and VR adapters DEFERRED \u00b7 location and camera OFF (never requested) \u00b7 real multiplayer BLOCKED. One child must never receive another child\u2019s precise live location \u2014 this invariant is frozen in the engine.</li>
    </ul>
  </div>`;
}
render();
globalThis.ui = ui; globalThis.app = app; globalThis.render = render;
