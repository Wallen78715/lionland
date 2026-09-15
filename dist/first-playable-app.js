'use strict';
/* Lion Land — First Playable UI. Every action calls the real engine; every
   refusal shown is the engine refusing. LOCAL DEMO RUNTIME: single player,
   synthetic guests, placeholder art (F-001). */
const L = globalThis.LionLand;
globalThis.LionLandRecommend = L.recommend;
const FURS  = { golden:'#E8A83C', sand:'#D9B98A', copper:'#C46A3A', snow:'#EDE7DA', night:'#5A6B7A' };
const MANES = { classic:'#8A5222', wild:'#6E3D18', braided:'#A2632C', short:'#8A5222', star:'#4E3A6B' };
const FLAGEMOJI = { SE:'🇸🇪', US:'🇺🇸', FR:'🇫🇷', EG:'🇪🇬', JP:'🇯🇵', BR:'🇧🇷', IN:'🇮🇳', KE:'🇰🇪', DE:'🇩🇪', MX:'🇲🇽' };

const app = {
  store: new L.Store(new L.MemoryDriver()),
  parent_id: null, subject_id: null, player_id: null, session_id: null,
  look: { fur:'golden', mane:'classic', outfit:'explorer', accessory:'none', expression:'happy' },
  flag: null, name:'', age:7, tab:'world', screen:'welcome',
  cafeGuest:null, celebrating:false
};
app.parent_id = L.parent.createParent(app.store);

function esc(s){ return String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function toast(msg){ const t=document.getElementById('toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove('show'),2600); }

/* ---------- SVG lion (placeholder art, catalog-driven) ---------- */
function lionSVG(look, size=120, flag=null){
  const fur=FURS[look.fur], mane=MANES[look.mane];
  const maneShape = look.mane==='wild'
    ? '<path d="M60 12 L72 26 L88 20 L86 38 L104 40 L92 54 L106 66 L88 70 L92 88 L74 82 L66 100 L54 84 L38 94 L40 74 L22 70 L34 58 L18 44 L38 40 L32 22 L50 28 Z"/>'
    : look.mane==='star'
    ? '<path d="M60 8 L68 34 L96 34 L74 50 L82 78 L60 62 L38 78 L46 50 L24 34 L52 34 Z" transform="translate(0,6) scale(1.08) translate(-5,-4)"/>'
    : look.mane==='short'
    ? '<circle cx="60" cy="56" r="34"/>'
    : look.mane==='braided'
    ? '<circle cx="60" cy="56" r="40"/><circle cx="26" cy="76" r="7"/><circle cx="94" cy="76" r="7"/><circle cx="30" cy="90" r="6"/><circle cx="90" cy="90" r="6"/>'
    : '<circle cx="60" cy="56" r="40"/>';
  const eyes = look.expression==='curious'
    ? '<circle cx="49" cy="52" r="4.6"/><circle cx="71" cy="50" r="5.4"/>'
    : look.expression==='brave'
    ? '<path d="M43 49 l12 4" stroke-width="4" stroke-linecap="round" fill="none" stroke="#26323C"/><path d="M77 49 l-12 4" stroke-width="4" stroke-linecap="round" fill="none" stroke="#26323C"/><circle cx="50" cy="55" r="4"/><circle cx="70" cy="55" r="4"/>'
    : look.expression==='calm'
    ? '<path d="M44 53 q5 4 10 0" stroke-width="3.6" stroke-linecap="round" fill="none" stroke="#26323C"/><path d="M66 53 q5 4 10 0" stroke-width="3.6" stroke-linecap="round" fill="none" stroke="#26323C"/>'
    : '<circle cx="49" cy="52" r="4.6"/><circle cx="71" cy="52" r="4.6"/>';
  const mouth = look.expression==='happy'
    ? '<path d="M52 70 q8 8 16 0" stroke="#26323C" stroke-width="3.4" fill="none" stroke-linecap="round"/>'
    : '<path d="M53 71 q7 5 14 0" stroke="#26323C" stroke-width="3.2" fill="none" stroke-linecap="round"/>';
  const outfit = look.outfit==='captain_cadet'
    ? '<rect x="42" y="92" width="36" height="22" rx="8" fill="#2C5568"/><circle cx="60" cy="102" r="5" fill="#FFC94D"/>'
    : look.outfit==='scientist'
    ? '<rect x="42" y="92" width="36" height="22" rx="8" fill="#EDE7DA"/><line x1="60" y1="92" x2="60" y2="114" stroke="#B9AA8F" stroke-width="2"/>'
    : look.outfit==='artist'
    ? '<rect x="42" y="92" width="36" height="22" rx="8" fill="#FF7B6B"/><circle cx="52" cy="102" r="3.4" fill="#FFC94D"/><circle cx="68" cy="102" r="3.4" fill="#7BC96F"/>'
    : look.outfit==='athlete'
    ? '<rect x="42" y="92" width="36" height="22" rx="8" fill="#7BC96F"/><path d="M46 100 h28" stroke="#FFF7E8" stroke-width="3.4"/>'
    : '<rect x="42" y="92" width="36" height="22" rx="8" fill="#C4893B"/><rect x="53" y="92" width="14" height="8" rx="3" fill="#8A5222"/>';
  const acc = look.accessory==='scarf'
    ? '<path d="M44 88 q16 10 32 0 l-3 9 q-13 8 -26 0 Z" fill="#FF7B6B"/>'
    : look.accessory==='goggles'
    ? '<circle cx="49" cy="52" r="9.5" fill="none" stroke="#2C5568" stroke-width="3.4"/><circle cx="71" cy="52" r="9.5" fill="none" stroke="#2C5568" stroke-width="3.4"/><line x1="58" y1="52" x2="62" y2="52" stroke="#2C5568" stroke-width="3.4"/>'
    : look.accessory==='backpack'
    ? '<rect x="30" y="94" width="11" height="17" rx="4" fill="#7BC96F"/>'
    : look.accessory==='flower'
    ? '<circle cx="88" cy="30" r="4.4" fill="#FF7B6B"/><circle cx="94" cy="35" r="4.4" fill="#FF7B6B"/><circle cx="88" cy="40" r="4.4" fill="#FF7B6B"/><circle cx="82" cy="35" r="4.4" fill="#FF7B6B"/><circle cx="88" cy="35" r="3.2" fill="#FFC94D"/>'
    : '';
  const flagB = flag ? `<text x="103" y="115" font-size="15" text-anchor="middle">${FLAGEMOJI[flag]||''}</text>` : '';
  return `<svg viewBox="0 0 120 122" width="${size}" height="${size*1.016}" role="img" aria-label="Your lion">
    <g fill="${mane}">${maneShape}</g>
    ${outfit}
    <circle cx="60" cy="58" r="27" fill="${fur}"/>
    <circle cx="41" cy="35" r="7.6" fill="${fur}"/><circle cx="79" cy="35" r="7.6" fill="${fur}"/>
    <circle cx="41" cy="36.5" r="3.6" fill="#F7C8A8"/><circle cx="79" cy="36.5" r="3.6" fill="#F7C8A8"/>
    <ellipse cx="60" cy="66" rx="9.5" ry="7.5" fill="#F2DEC4"/>
    <path d="M56 61 q4 -4 8 0 q-1 4 -4 4 q-3 0 -4 -4" fill="#26323C"/>
    <g fill="#26323C">${eyes}</g>
    ${mouth}${acc}${flagB}
  </svg>`;
}
function captainSVG(size=104){
  return `<svg viewBox="0 0 120 130" width="${size}" height="${size*1.08}" role="img" aria-label="Captain Commander (placeholder art)">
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
function scene(kind){
  const stars = '<circle cx="40" cy="26" r="2" fill="#FFF3D6"/><circle cx="330" cy="18" r="2.4" fill="#FFF3D6"/><circle cx="250" cy="34" r="1.8" fill="#FFF3D6"/><circle cx="120" cy="14" r="1.8" fill="#FFF3D6"/><circle cx="395" cy="42" r="2" fill="#FFF3D6"/>';
  const sun = '<circle cx="368" cy="52" r="22" fill="#FFC94D" opacity=".95"/>';
  if(kind==='gate') return `<svg viewBox="0 0 430 190">${stars}${sun}
    <rect x="150" y="60" width="18" height="110" rx="6" fill="#C4893B"/><rect x="262" y="60" width="18" height="110" rx="6" fill="#C4893B"/>
    <path d="M140 66 q75 -52 150 0 l0 18 q-75 -46 -150 0 Z" fill="#E8A83C"/>
    <text x="215" y="60" text-anchor="middle" font-size="17" font-weight="800" fill="#5A3A12" font-family="inherit">LION LAND</text>
    <ellipse cx="215" cy="182" rx="200" ry="22" fill="#6E8F6B"/></svg>`;
  if(kind==='square') return `<svg viewBox="0 0 430 190">${stars}${sun}
    <ellipse cx="215" cy="184" rx="210" ry="26" fill="#6E8F6B"/>
    <circle cx="215" cy="150" r="34" fill="#E3D5BB"/><circle cx="215" cy="150" r="22" fill="#FBEED4"/>
    <path d="M205 150 l7 -22 h6 l7 22 q-10 6 -20 0" fill="#FFC94D"/>
    <rect x="66" y="96" width="52" height="58" rx="9" fill="#C46A3A"/><path d="M60 100 l32 -26 l32 26 Z" fill="#8A5222"/>
    <rect x="312" y="96" width="52" height="58" rx="9" fill="#2C5568"/><path d="M306 100 l32 -26 l32 26 Z" fill="#1B3A4B"/></svg>`;
  if(kind==='mountain') return `<svg viewBox="0 0 430 190">${stars}
    <path d="M40 190 L165 44 L290 190 Z" fill="#5A6B7A"/><path d="M138 76 L165 44 L192 76 L165 96 Z" fill="#EDE7DA"/>
    <path d="M240 190 L330 84 L420 190 Z" fill="#43535F"/>
    <g fill="#FFC94D"><path d="M164 118 l4 10 h10 l-8 7 3 10 -9 -6 -9 6 3 -10 -8 -7 h10 Z"/><path d="M300 132 l3 8 h9 l-7 6 3 9 -8 -5 -8 5 3 -9 -7 -6 h9 Z"/></g>
    <ellipse cx="215" cy="186" rx="210" ry="18" fill="#6E8F6B"/></svg>`;
  if(kind==='explorer') return `<svg viewBox="0 0 430 190">${stars}
    <circle cx="215" cy="210" r="130" fill="#2C5568"/>
    <path d="M150 120 q20 -28 55 -20 q30 -22 60 -2 q28 -6 40 18 l-8 16 q-70 -22 -140 0 Z" fill="#7BC96F"/>
    <path d="M120 158 q30 -14 60 -6 q40 -12 90 4 l-6 14 q-70 -16 -138 2 Z" fill="#E8A83C"/>
    <circle cx="340" cy="52" r="16" fill="#FFF3D6"/>
    <path d="M60 60 l10 6 -10 6 -3 -6 Z" fill="#FFF3D6"/>
    <text x="215" y="52" text-anchor="middle" font-size="15" font-weight="800" fill="#FFF3D6" font-family="inherit">WORLD EXPLORER</text>
    <ellipse cx="215" cy="186" rx="212" ry="14" fill="#6E8F6B"/></svg>`;
  if(kind==='cafe') return `<svg viewBox="0 0 430 190">${stars}
    <rect x="90" y="66" width="250" height="112" rx="16" fill="#C46A3A"/>
    <path d="M78 72 l137 -44 l137 44 Z" fill="#8A5222"/>
    <rect x="196" y="118" width="38" height="60" rx="7" fill="#5A3A12"/>
    <rect x="116" y="96" width="40" height="34" rx="7" fill="#FFF3D6"/><rect x="274" y="96" width="40" height="34" rx="7" fill="#FFF3D6"/>
    <text x="215" y="96" text-anchor="middle" font-size="15" font-weight="800" fill="#FFF3D6" font-family="inherit">LION CAFÉ</text>
    <circle cx="66" cy="150" r="14" fill="#FFC94D"/><rect x="62" y="150" width="8" height="30" fill="#8A5222"/>
    <ellipse cx="215" cy="186" rx="212" ry="16" fill="#6E8F6B"/></svg>`;
  return `<svg viewBox="0 0 430 190">${stars}${sun}<ellipse cx="215" cy="184" rx="212" ry="26" fill="#6E8F6B"/></svg>`;
}

/* ---------- engine helpers ---------- */
function policy(){ return L.parent.getPolicy(app.store, app.subject_id); }
function sessionState(){ const s=app.session_id && app.store.state.sessions[app.session_id]; return s? s.state : null; }
function progress(){ return app.store.state.progress[app.player_id] || { stars:0, badges:[] }; }
function friendly(err){
  const m = err.message||'';
  if(m.includes('ZONE_NOT_OPEN')) return 'This place is still being built. Coming soon means coming soon!';
  if(m.includes('ACCESS_REQUIREMENT')) return 'Walk through Lion Gate first!';
  if(m.includes('SESSION_NOT_ACTIVE')) return 'Playtime is paused. A grown-up can start it again.';
  if(m.includes('COMMUNICATION_MODE')) return 'Your grown-up chose emotes only for now. Try a wave!';
  if(m.includes('PLAY_NOT_PERMITTED')) return 'Playtime is switched off right now.';
  if(m.includes('BLOCKED_BY_SAFETY')) return 'A grown-up needs to check in before we play.';
  return 'Hmm, that did not work: '+m;
}

/* ---------- UI ---------- */
const ui = {
  showTab(t){ app.tab=t; ['world','lion','parent'].forEach(x=>{ document.getElementById('tab-'+x).setAttribute('aria-selected', String(x===t)); }); render(); },
  pick(slot,val){ app.look[slot]=val; render(); },
  pickFlag(f){ app.flag = (app.flag===f? null : f); render(); },
  setAge(a){ app.age=a; render(); },
  begin(){
    const name = document.getElementById('nameIn').value.trim();
    if(!name){ toast('What is your lion called?'); return; }
    try{
      const c = L.identity.createChildSubject(app.store, { displayName:name, age:app.age });
      app.subject_id=c.subject_id; app.player_id=c.player_id; app.name=name;
      L.parent.linkParent(app.store, app.parent_id, app.subject_id);
      L.avatar.saveAvatar(app.store, app.player_id, {...app.look}, app.flag);
      app.session_id = L.session.startSession(app.store, app.subject_id, app.player_id);
      L.world.enterZone(app.store, app.session_id, 'zon_lion_gate');
      app.screen='gate'; render();
    }catch(e){ toast(friendly(e)); }
  },
  goZone(zid){
    try{
      const z = L.world.enterZone(app.store, app.session_id, zid);
      app.screen = zid==='zon_captain_square'?'square': zid==='zon_math_mountain'?'mountain': zid==='zon_world_explorer'?'explorer': zid==='zon_lion_cafe'?'cafe':'square';
      if(zid==='zon_math_mountain'){
        const m = L.mission.startMission(app.store, app.session_id, 'msn_first_adventure');
        app.missionBrief = m.already? null : m.brief; app.missionDone = !!m.already;
      }
      if(zid==='zon_world_explorer'){ app.expIdx = app.expIdx||0; app.expState='pick'; }
      if(zid==='zon_lion_cafe'){ app.cafeGuest=null; app.lastBubble=null; }
      render();
    }catch(e){ toast(friendly(e)); }
  },
  tryLocked(name,status){ toast(status==='COMING_SOON' ? name+' is still being built — coming soon!' : name+' is locked right now.'); },
  answer(v){
    try{
      const r = L.mission.answer(app.store, app.session_id, 'msn_first_adventure', v);
      if(r.correct){ app.missionDone=true; app.celebrating=true; render(); setTimeout(()=>{app.celebrating=false; render();}, 1600); }
      else toast(r.feedback);
    }catch(e){ toast(friendly(e)); }
  },
  startCountry(cc){
    try{
      const m = L.mission.startMission(app.store, app.session_id, 'msn_explorer_'+cc);
      if(m.already){ toast('You already explored this country!'); return; }
      app.expCC = cc; app.expBrief = m.brief; app.expState='question'; render();
    }catch(e){ toast(friendly(e)); }
  },
  answerContinent(c){
    try{
      const r = L.mission.answer(app.store, app.session_id, 'msn_explorer_'+app.expCC, c);
      if(r.correct){ app.expState='done'; render(); }
      else toast(r.feedback);
    }catch(e){ toast(friendly(e)); }
  },
  moreExplore(){ app.expState='pick'; render(); },
  pickGuest(id){ app.cafeGuest=id; app.lastBubble=null; render(); },
  say(presetId){
    if(!app.cafeGuest){ toast('Tap a friend first!'); return; }
    try{
      const r = L.cafe.sendPreset(app.store, app.session_id, presetId, app.cafeGuest);
      app.lastBubble = r; render();
    }catch(e){ toast(friendly(e)); }
  },
  emote(){ toast('You wave! 👋 Everyone waves back.'); },
  paw(){
    try{
      const r = L.moderation.fileReport(app.store, app.session_id, app.player_id, { category:'CHILD_HELP_REQUEST' });
      toast(r.child_message);
    }catch(e){ toast(friendly(e)); }
  },
  setComm(v){
    try{ L.parent.setPolicy(app.store, app.parent_id, app.subject_id, { communication:v }); toast('Saved: '+v.replaceAll('_',' ').toLowerCase()); render(); }
    catch(e){ toast(e.message); }
  },
  togglePlay(){
    try{ const p=policy(); L.parent.setPolicy(app.store, app.parent_id, app.subject_id, { play:!p.play }); render(); }
    catch(e){ toast(e.message); }
  },
  endSession(){
    try{ L.session.parentTerminate(app.store, app.parent_id, app.session_id); toast('Session ended. Enforced by the engine, not the screen.'); render(); }
    catch(e){ toast(e.message); }
  },
  restart(){
    try{
      app.session_id = L.session.startSession(app.store, app.subject_id, app.player_id);
      L.world.enterZone(app.store, app.session_id, 'zon_lion_gate');
      app.screen='gate'; toast('A new adventure begins!'); render();
    }catch(e){ toast(friendly(e)); }
  }
};

function render(){
  const el = document.getElementById('app');
  if(app.tab==='parent'){ el.innerHTML = viewParent(); return; }
  if(app.tab==='lion'){ el.innerHTML = viewLion(); return; }
  if(!app.subject_id || app.screen==='welcome'){ el.innerHTML = viewWelcome(); return; }
  if(sessionState()!=='ACTIVE'){ el.innerHTML = viewPaused(); return; }
  el.innerHTML = ({gate:viewGate, square:viewSquare, mountain:viewMountain, explorer:viewExplorer, cafe:viewCafe})[app.screen]();
}

function captainSays(text){
  return `<div class="captain-says">${captainSVG(56)}<div><span class="who">Captain Commander</span><div class="words">${esc(text)}</div></div></div>`;
}
function chiprow(slot, options){
  return `<div class="row" role="group" aria-label="${slot}">`+options.map(o=>`<button class="chip" aria-pressed="${app.look[slot]===o}" onclick="ui.pick('${slot}','${o}')">${o.replaceAll('_',' ')}</button>`).join('')+`</div>`;
}
function viewWelcome(){
  const C = L.avatar.CATALOG;
  return `<div class="stage">${scene('gate')}</div>
  <h1>Welcome to Lion Land</h1>
  <p class="soft">Create your lion, then walk through the gate.</p>
  <div class="panel">
    <div class="row center">${lionSVG(app.look, 132, app.flag)}</div>
    <div class="pick">
      <label>Name your lion</label>
      <input id="nameIn" type="text" maxlength="20" placeholder="Nora the Brave" value="${esc(app.name)}">
      <label>How old are you?</label>
      <div class="row">${[4,5,6,7,8,9,10,11,12].map(a=>`<button class="chip" aria-pressed="${app.age===a}" onclick="ui.setAge(${a})">${a}</button>`).join('')}</div>
      <label>Fur</label>${chiprow('fur', C.fur)}
      <label>Mane</label>${chiprow('mane', C.mane)}
      <label>Outfit</label>${chiprow('outfit', C.outfit)}
      <label>Something extra</label>${chiprow('accessory', C.accessory)}
      <label>Mood</label>${chiprow('expression', C.expression)}
      <label>Show a country flag? (you choose)</label>
      <div class="row">${Object.keys(FLAGEMOJI).map(f=>`<button class="chip" aria-pressed="${app.flag===f}" onclick="ui.pickFlag('${f}')">${FLAGEMOJI[f]}</button>`).join('')}</div>
    </div>
    <div class="row"><button class="grow" onclick="ui.begin()">Walk through Lion Gate</button></div>
    <span class="notice">Demo world · one player · pretend friends</span>
  </div>`;
}
function viewGate(){
  const g = L.captain.interact(app.store, app.session_id, 'GREETING');
  const s = L.captain.interact(app.store, app.session_id, 'SAFETY_COMPANION');
  return `<div class="stage">${scene('gate')}</div>
  <h1>Lion Gate</h1>
  ${captainSays(g.text)}
  ${captainSays(s.text)}
  <div class="panel">
    <div class="row">
      <button class="grow" onclick="ui.goZone('zon_captain_square')">Go to Captain Square</button>
      <button class="paw" onclick="ui.paw()" aria-label="Get help">🐾 Help</button>
    </div>
  </div>`;
}
function viewSquare(){
  const map = L.world.worldMap(app.store, app.session_id);
  const zones = map.map(z=>{
    const open = z.status==='AVAILABLE';
    const label = z.status==='AVAILABLE'?'Open today': z.status==='COMING_SOON'?'Coming soon':'Locked';
    const go = z.zone_id==='zon_math_mountain'?"ui.goZone('zon_math_mountain')": z.zone_id==='zon_lion_cafe'?"ui.goZone('zon_lion_cafe')": z.zone_id==='zon_captain_square'?"": z.zone_id==='zon_lion_gate'?"": `ui.tryLocked('${esc(z.name)}','${z.status}')`;
    if(z.zone_id==='zon_captain_square'||z.zone_id==='zon_lion_gate') return '';
    return `<button class="zone ${open?'available':'blocked'}" onclick="${go || `ui.tryLocked('${esc(z.name)}','${z.status}')`}">
      <span class="zname">${esc(z.name)}</span><span class="zstat">${label}</span></button>`;
  }).join('');
  const p = progress();
  let recLine = 'Math Mountain has a star puzzle waiting for you!';
  try{
    const rec = globalThis.LionLandRecommend ? LionLandRecommend.recommendNext(app.store, app.session_id) : null;
    if(rec && rec.domain==='GEOGRAPHY') recLine = 'How about World Explorer next? New countries are waiting!';
    else if(rec && rec.domain==='MATHEMATICS') recLine = 'Math Mountain has a star puzzle waiting for you!';
  }catch(e){}
  return `<div class="stage">${scene('square')}</div>
  <h1>Captain Square</h1>
  ${captainSays(app.missionDone && app.screen!=='explorer' ? recLine : recLine)}
  <div class="panel">
    <h2>Where to next?</h2>
    <div class="mapgrid">${zones}</div>
    <p class="soft" style="margin-top:10px">⭐ ${p.stars} stars${p.badges.length? ' · badge: '+p.badges.join(', ').replaceAll('_',' '):''}</p>
    <div class="row"><button class="paw" onclick="ui.paw()">🐾 Help</button></div>
  </div>`;
}
function viewMountain(){
  const band = app.store.state.subjects[app.subject_id].band;
  const answers = band==='OLDER'? [10,12,14,16] : [2,3,4,5];
  if(app.celebrating || app.missionDone){
    const enc = L.captain.interact(app.store, app.session_id, 'ENCOURAGEMENT');
    const p = progress();
    return `<div class="stage">${scene('mountain')}</div>
    <h1>The Star Bridge</h1>
    <div class="panel ${app.celebrating?'pop':''}">
      <h2>You lit the bridge! 🌟</h2>
      <div class="stars">${'⭐'.repeat(Math.min(p.stars,5))}</div>
      <p class="soft">Badge earned: first explorer</p>
      ${captainSays(enc.text)}
      <div class="row"><button class="grow" onclick="ui.goZone('zon_lion_cafe')">Celebrate at Lion Café</button>
      <button class="quiet" onclick="ui.goZone('zon_captain_square')">Back to Square</button></div>
    </div>`;
  }
  return `<div class="stage">${scene('mountain')}</div>
  <h1>The Star Bridge</h1>
  ${captainSays(app.missionBrief || 'Ready for the star puzzle?')}
  <div class="panel">
    <h2>Your answer</h2>
    <div class="row">${answers.map(a=>`<button onclick="ui.answer(${a})">${a}</button>`).join('')}</div>
    <div class="row"><button class="quiet" onclick="ui.goZone('zon_captain_square')">Back to Square</button><button class="paw" onclick="ui.paw()">🐾 Help</button></div>
  </div>`;
}
function viewExplorer(){
  const cat = (function(){ try { return app.store; } catch(e){ return null; } })();
  const COUNTRIES = [
    {id:'JP',flag:'🇯🇵',name:'Japan'},{id:'KE',flag:'🇰🇪',name:'Kenya'},{id:'BR',flag:'🇧🇷',name:'Brazil'},
    {id:'SE',flag:'🇸🇪',name:'Sweden'},{id:'EG',flag:'🇪🇬',name:'Egypt'},{id:'MX',flag:'🇲🇽',name:'Mexico'}];
  const CONTINENTS = ['Africa','Asia','Europe','North America','South America','Oceania'];
  const doneSet = new Set(Object.entries(app.store.state.missions)
    .filter(([k,v])=>k.startsWith(app.player_id+':') && v.status==='COMPLETED' && k.includes('msn_explorer_'))
    .map(([k])=>k.split('msn_explorer_')[1]));
  if(app.expState==='question'){
    return `<div class="stage">${scene('explorer')}</div>
    <h1>World Explorer</h1>
    ${captainSays(app.expBrief)}
    <div class="panel">
      <h2>Which continent?</h2>
      <div class="row">${CONTINENTS.map(c=>`<button class="chip" onclick="ui.answerContinent('${c}')">${c}</button>`).join('')}</div>
      <div class="row"><button class="quiet" onclick="ui.moreExplore()">Pick another country</button></div>
    </div>`;
  }
  if(app.expState==='done'){
    const p = progress();
    return `<div class="stage">${scene('explorer')}</div>
    <h1>World Explorer</h1>
    <div class="panel pop">
      <h2>You found it! 🌍</h2>
      <div class="stars">⭐</div>
      <p class="soft">${doneSet.size} of ${COUNTRIES.length} countries explored · ${p.stars} stars total</p>
      ${captainSays('Wonderful exploring! Every country has new friends and new words.')}
      <div class="row"><button class="grow" onclick="ui.moreExplore()">Explore another country</button>
      <button class="quiet" onclick="ui.goZone('zon_captain_square')">Back to Square</button></div>
    </div>`;
  }
  return `<div class="stage">${scene('explorer')}</div>
  <h1>World Explorer</h1>
  ${captainSays('Pick a country and I will introduce you! Can you find its continent?')}
  <div class="panel">
    <h2>Choose a country</h2>
    <div class="mapgrid">${COUNTRIES.map(c=>`<button class="zone ${doneSet.has(c.id)?'blocked':'available'}" onclick="ui.startCountry('${c.id}')">
      <span class="zname">${c.flag} ${c.name}</span><span class="zstat">${doneSet.has(c.id)?'Explored ⭐':'New!'}</span></button>`).join('')}</div>
    <p class="soft" style="margin-top:8px">Facts written by the builder — not yet checked by outside teachers.</p>
    <div class="row"><button class="quiet" onclick="ui.goZone('zon_captain_square')">Back to Square</button><button class="paw" onclick="ui.paw()">🐾 Help</button></div>
  </div>`;
}
function viewCafe(){
  const room = L.cafe.enterCafe(app.store, app.session_id);
  const modes = L.policy.communication.allowedModes(
    app.store.state.subjects[app.subject_id].band, 'GOVERNED_COMMUNICATION',
    policy(), app.store.state.safety[app.subject_id]?.state ?? 'NORMAL');
  const canPreset = modes.includes('presets');
  const guests = L.cafe.SYNTHETIC_GUESTS.map(g=>`
    <button class="guest" aria-pressed="${app.cafeGuest===g.player_id}" onclick="ui.pickGuest('${g.player_id}')">
      ${lionSVG({fur: g.displayName==='Leo'?'sand':g.displayName==='Amira'?'copper':'snow', mane:'classic', outfit:'explorer', accessory:'none', expression:'happy'}, 44)}
      <span><span class="gname">${g.displayName}</span><br><span class="gsub">pretend friend · speaks ${g.lang==='ar'?'Arabic':g.lang==='sv'?'Swedish':'English'}</span></span>
    </button>`).join('');
  const presets = L.policy.communication.PRESETS.map(p=>`<button class="chip" onclick="ui.say('${p.id}')">${esc(p.text.en)}</button>`).join('');
  return `<div class="stage">${scene('cafe')}</div>
  <h1>Lion Café</h1>
  ${captainSays('Welcome in! Tap a friend, then choose something kind to say. I will help it travel between languages.')}
  <div class="panel">
    <span class="notice">Pretend friends — not real children</span>
    ${guests}
    <h2 style="margin-top:14px">Say something</h2>
    ${canPreset? `<div class="row">${presets}</div>` : `<p class="soft">Your grown-up chose emotes only for now.</p>`}
    <div class="row"><button class="chip" onclick="ui.emote()">👋 Wave</button></div>
    ${app.lastBubble? `<div class="bubble">${esc(app.lastBubble.delivered_to)} hears: <span lang="${esc(app.lastBubble.receiver_language)}" dir="${app.lastBubble.receiver_language==='ar'?'rtl':'ltr'}">“${esc(app.lastBubble.rendered_text)}”</span><span class="prov">translated preset · ${esc(app.lastBubble.receiver_language)} · from the phrase book</span></div>`:''}
    <div class="row"><button class="quiet" onclick="ui.goZone('zon_captain_square')">Back to Square</button><button class="paw" onclick="ui.paw()">🐾 Help</button></div>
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
    <div class="stars" style="text-align:center">${'⭐'.repeat(Math.min(p.stars,5))||'—'}</div>
    <p class="soft" style="text-align:center">${p.badges.length? 'Badges: '+p.badges.join(', ').replaceAll('_',' ') : 'Complete a mission to earn your first badge.'}</p>
  </div>`;
}
function viewPaused(){
  return `<div class="stage">${scene('gate')}</div>
  <h1>Playtime is paused</h1>
  ${captainSays('See you soon, brave lion! Ask your grown-up when it is time to play again.')}
  <div class="panel"><p class="soft">A grown-up ended this session from the Parents tab. The engine enforced it — the world stops answering, not just the screen.</p></div>`;
}
function viewParent(){
  if(!app.subject_id) return `<h1>Parents</h1><div class="panel"><p class="soft">Controls appear once a lion is created. This demo links you as the guardian automatically.</p>${truthbox()}</div>`;
  const p = policy(); const st = sessionState();
  return `<h1>Parents</h1>
  <div class="panel">
    <div class="parentrow"><span><span class="pl">Playtime</span><br><span class="ps">Applies at the engine, not the screen</span></span>
      <button class="quiet" onclick="ui.togglePlay()">${p.play?'On — turn off':'Off — turn on'}</button></div>
    <div class="parentrow"><span><span class="pl">Chat in Lion Café</span><br><span class="ps">What ${esc(app.name)} may send</span></span>
      <select onchange="ui.setComm(this.value)">
        ${['EMOTES_ONLY','PRESETS_ONLY','STRUCTURED_MESSAGES'].map(v=>`<option value="${v}" ${p.communication===v?'selected':''}>${v.replaceAll('_',' ').toLowerCase()}</option>`).join('')}
      </select></div>
    <div class="parentrow"><span><span class="pl">Session</span><br><span class="ps">Now: ${st||'none'}</span></span>
      ${st==='ACTIVE'? `<button class="quiet" onclick="ui.endSession()">End now</button>` : `<button class="quiet" onclick="ui.restart()">Start play</button>`}</div>
  </div>
  ${truthbox()}`;
}
function truthbox(){
  return `<div class="truthbox">
    <strong>What this demo truthfully is</strong>
    <ul>
      <li>The real Lion Land engine (LL-M0, builder-verified) running locally on this page — one player, in-memory world.</li>
      <li>Café friends are synthetic. No real children, no real multiplayer, no network.</li>
      <li>All art is placeholder — not approved Captain Commander production assets.</li>
      <li>Zones marked coming soon are genuinely not built; the engine refuses entry.</li>
      <li>Not production ready, not certified, not independently audited.</li>
    </ul>
  </div>`;
}
render();
/* expose for inline handlers regardless of script scope */
globalThis.ui = ui; globalThis.app = app; globalThis.render = render;
