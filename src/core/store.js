// Canonical state (§005): global world / player / session separated; UI never source of truth.
// D-002: append-only event log via injected persistence driver + in-memory state,
// replay/restore for §055. Drivers: FsDriver (Node), MemoryDriver (demo/browser).
'use strict';
const crypto = require('node:crypto');

class Store {
  constructor(driverOrDir, clock = () => Date.now()) {
    this.driver = (typeof driverOrDir === 'string')
      ? new (require('./driver-fs').FsDriver)(driverOrDir)
      : driverOrDir;
    this.clock = clock;
    // §082 single-writer discipline
    this.writerId = `writer_${crypto.randomUUID()}`;
    this.driver.acquireLock(this.writerId);
    this.state = { subjects:{}, players:{}, parents:{}, links:{}, sessions:{}, avatars:{},
                   social:{}, missions:{}, progress:{}, reports:{}, safety:{}, objects:{}, collections:{}, captain:{}, adventures:{}, zoneOverrides:{}, travel:{}, destinations:{}, expeditions:{}, garden:{}, expressions:{}, presence:{}, coop:{}, held:{}, creations:{}, events2:{}, safetyReports:{}, quests:{}, predictions:{}, timelines:{}, arena:{}, tower:{}, makery:{}, stage:{}, history:{}, npcs:{}, ocean:{}, worldEvents:[] };
    // W29b hardening: a replay failure must not strand the writer lock. If the
    // log is corrupt we release ownership and rethrow, so the store stays
    // openable for inspection/repair instead of becoming permanently locked.
    try {
      for (const line of this.driver.init()) this._apply(JSON.parse(line), false);
    } catch (e) {
      this.driver.releaseLock();
      throw e;
    }
  }
  emit(type, subject, actor, payload, version = 1) { // §047 canonical events
    const ev = { event_id:`evt_${crypto.randomUUID()}`, type, subject, actor,
                 timestamp:this.clock(), source:this.writerId, version, payload };
    this._apply(ev, true);
    return ev;
  }
  // FINDING 21 REPAIR — A STATE TRANSITION THAT IS CORRECT ONLY UNDER A LUCKY
  // WRITE ORDER IS NOT CORRECT.
  //
  // The reducer ran BEFORE the append, so a failed write was applied in memory
  // and absent from the log: the process believed something a restart would not
  // reproduce. The contract this repository actually needs is the simplest one —
  // THE LOG IS AUTHORITATIVE — so the event is durable BEFORE it is believed.
  //
  // Ordering now: validate, serialise, PERSIST, then apply. A failed write
  // changes nothing at all. The opposite direction (persisted but not applied)
  // is recoverable by replay, because the log leads; memory leading was not.
  _apply(ev, persist) {
    const reducer = REDUCERS[ev.type];
    if (!reducer) throw new Error(`UNKNOWN_EVENT_TYPE: ${ev.type}`);
    if (persist) {
      const line = JSON.stringify(ev);
      this.driver.append(line);     // durable first; a throw here applies nothing
    }
    reducer(this.state, ev);
  }
  close() { this.driver.releaseLock(); }
}

const REDUCERS = {
  SUBJECT_CREATED: (s,e)=>{ s.subjects[e.payload.subject_id]=e.payload; },
  PARENT_CREATED:  (s,e)=>{ s.parents[e.payload.parent_id]=e.payload; },
  PARENT_LINKED:   (s,e)=>{ s.links[e.payload.subject_id]=e.payload; },
  PARENT_POLICY_SET:(s,e)=>{ const l=s.links[e.payload.subject_id]; if(l) l.policy=e.payload.policy; },
  PLAYER_CREATED:  (s,e)=>{ s.players[e.payload.player_id]=e.payload; },
  AVATAR_SAVED:    (s,e)=>{ if(e.payload.equip){ const av=s.avatars[e.payload.player_id]; if(av){ av.equipped=av.equipped||{}; av.equipped[e.payload.equip.slot]=e.payload.equip.asset_id; } return; } const prev=s.avatars[e.payload.player_id]; s.avatars[e.payload.player_id]={...e.payload, equipped: prev?.equipped ?? {}}; },
  SESSION_EVENT:   (s,e)=>{ const p=e.payload; const cur=s.sessions[p.session_id]||{}; s.sessions[p.session_id]={...cur,...p};
    // 002I invariant: transient state dies WITH its session — canonically, in replay too.
    if (p.state && p.state !== 'ACTIVE'){ delete s.travel[p.session_id]; delete s.captain[p.session_id]; delete s.expressions[p.session_id]; delete s.presence[p.session_id]; delete s.coop[p.session_id]; delete s.held[p.session_id]; delete s.events2[p.session_id]; delete s.predictions[p.session_id]; delete s.ocean[p.session_id]; } },
  ZONE_ENTERED:    (s,e)=>{ const ses=s.sessions[e.payload.session_id]; if(ses){ ses.zone_id=e.payload.zone_id; ses.zone_history=[...(ses.zone_history||[]),e.payload.zone_id]; } },
  SOCIAL_EVENT:    (s,e)=>{ const k=e.payload.pair_key; s.social[k]={state:e.payload.state, updated:e.timestamp}; },
  MISSION_EVENT:   (s,e)=>{ const k=`${e.payload.player_id}:${e.payload.mission_id}`; const cur=s.missions[k]||{steps_done:[]}; s.missions[k]={...cur,...e.payload}; },
  PROGRESS_GRANTED:(s,e)=>{ const p=s.progress[e.payload.player_id]||{stars:0,badges:[],grants:{}};
    if(p.grants[e.payload.grant_id]) return; // §057 idempotency
    p.grants[e.payload.grant_id]=true; p.stars+=e.payload.stars||0;
    if(e.payload.badge && !p.badges.includes(e.payload.badge)) p.badges.push(e.payload.badge);
    s.progress[e.payload.player_id]=p; },
  SAFETY_STATE_SET:(s,e)=>{ s.safety[e.payload.subject_id]={state:e.payload.state,reason_class:e.payload.reason_class,at:e.timestamp}; },
  REPORT_FILED:    (s,e)=>{ s.reports[e.payload.report_id]=e.payload; },
  CAPTAIN_INTERACTION:(s,e)=>{ /* evidence only (§048) — minimized payload */ },
  COMM_EVENT:      (s,e)=>{ /* evidence only — intent id + decision, no dossier (§075) */ },
  OBJECT_EVENT:    (s,e)=>{ const prev=s.objects[e.payload.key]||{}; s.objects[e.payload.key]={...prev, ...e.payload, at:e.timestamp}; delete s.objects[e.payload.key].key; },
  COLLECTION_EVENT:(s,e)=>{ (s.collections[e.payload.player_id]=s.collections[e.payload.player_id]||{})[e.payload.lion_id]={state:e.payload.state, at:e.timestamp}; },
  CAPTAIN_EVENT:   (s,e)=>{ s.captain[e.payload.session_id]=e.payload.state; },
  ADVENTURE_EVENT: (s,e)=>{ s.adventures[e.payload.key]={status:e.payload.status, stage:e.payload.stage, at:e.timestamp}; },
  ZONE_OVERRIDE:   (s,e)=>{ s.zoneOverrides[e.payload.zone_id]={state:e.payload.state, provenance:e.payload.provenance, at:e.timestamp}; },
  TRAVEL_EVENT:    (s,e)=>{ if(e.payload.travel===null){ delete s.travel[e.payload.session_id]; } else { s.travel[e.payload.session_id]=e.payload.travel; } },
  DESTINATION_EVENT:(s,e)=>{ s.destinations[`${e.payload.player_id}:${e.payload.destination}`]={status:e.payload.status, at:e.timestamp}; },
  EXPEDITION_EVENT:(s,e)=>{ s.expeditions[e.payload.key]={status:e.payload.status, at:e.timestamp}; },
  GARDEN_EVENT:    (s,e)=>{ if(e.payload.rec===null){ delete s.garden[e.payload.key]; } else { s.garden[e.payload.key]=e.payload.rec; } },
  EXPRESSION_EVENT:(s,e)=>{ s.expressions[e.payload.session_id]=e.payload.rec; },
  PRESENCE_EVENT:  (s,e)=>{ if(e.payload.rec===null){ delete s.presence[e.payload.session_id]; } else { s.presence[e.payload.session_id]=e.payload.rec; } },
  COOP_EVENT:      (s,e)=>{ s.coop[e.payload.session_id]=e.payload.rec; },
  HELD_EVENT:      (s,e)=>{ if(e.payload.item_id===null){ delete s.held[e.payload.session_id]; } else { s.held[e.payload.session_id]=e.payload.item_id; } },
  CREATION_EVENT:  (s,e)=>{ if(e.payload.rec===null){ delete s.creations[e.payload.key]; } else { s.creations[e.payload.key]=e.payload.rec; } },
  WORLD_EVENT2:    (s,e)=>{ if(e.payload.rec===null){ delete s.events2[e.payload.session_id]; } else { s.events2[e.payload.session_id]=e.payload.rec; } },
  SAFETY_REPORT:   (s,e)=>{ s.safetyReports[e.payload.report_id]=e.payload; },
  QUEST_EVENT:     (s,e)=>{ if(e.payload.rec===null){ delete s.quests[e.payload.key]; } else { s.quests[e.payload.key]=e.payload.rec; } },
  PREDICTION_EVENT:(s,e)=>{ s.predictions[e.payload.session_id]=e.payload.rec; },
  TIMELINE_EVENT:  (s,e)=>{ s.timelines[e.payload.key]=e.payload.rec; },
  ARENA_EVENT:     (s,e)=>{ s.arena[e.payload.key]=e.payload.rec; },
  TOWER_EVENT:     (s,e)=>{ s.tower[e.payload.key]=e.payload.rec; },
  MAKERY_EVENT:    (s,e)=>{ s.makery[e.payload.key]=e.payload.rec; },
  STAGE_EVENT:     (s,e)=>{ s.stage[e.payload.key]=e.payload.rec; },
  HISTORY_EVENT:   (s,e)=>{ s.history[e.payload.key]=e.payload.rec; },
  NPC_EVENT:       (s,e)=>{ s.npcs[e.payload.key]=e.payload.rec; },
  OCEAN_EVENT:     (s,e)=>{ s.ocean[e.payload.key]=e.payload.rec; }
};

module.exports = { Store };
