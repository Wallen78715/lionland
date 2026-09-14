// Canonical state (§005): global world / player / session separated; UI never source of truth.
// D-002: append-only JSONL event log + in-memory state, snapshot/restore for §055.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

class Store {
  constructor(dataDir, clock = () => Date.now()) {
    this.dataDir = dataDir;
    this.clock = clock;
    this.logPath = path.join(dataDir, 'events.jsonl');
    fs.mkdirSync(dataDir, { recursive: true });
    // §082 single-writer discipline
    this.lockPath = path.join(dataDir, 'WRITER.lock');
    if (fs.existsSync(this.lockPath)) {
      const owner = fs.readFileSync(this.lockPath, 'utf8');
      throw new Error(`OWNERSHIP_CONFLICT: another writer holds this store (${owner})`);
    }
    this.writerId = `writer_${crypto.randomUUID()}`;
    fs.writeFileSync(this.lockPath, this.writerId);
    this.state = { subjects:{}, players:{}, parents:{}, links:{}, sessions:{}, avatars:{},
                   social:{}, missions:{}, progress:{}, reports:{}, safety:{}, worldEvents:[] };
    this._replay();
  }
  _replay() {
    if (!fs.existsSync(this.logPath)) return;
    for (const line of fs.readFileSync(this.logPath,'utf8').split('\n')) {
      if (!line.trim()) continue;
      this._apply(JSON.parse(line), false);
    }
  }
  emit(type, subject, actor, payload, version = 1) { // §047 canonical events
    const ev = { event_id:`evt_${crypto.randomUUID()}`, type, subject, actor,
                 timestamp:this.clock(), source:this.writerId, version, payload };
    this._apply(ev, true);
    return ev;
  }
  _apply(ev, persist) {
    const reducer = REDUCERS[ev.type];
    if (!reducer) throw new Error(`UNKNOWN_EVENT_TYPE: ${ev.type}`);
    reducer(this.state, ev);
    if (persist) fs.appendFileSync(this.logPath, JSON.stringify(ev)+'\n');
  }
  close() { try { fs.unlinkSync(this.lockPath); } catch {} }
}

const REDUCERS = {
  SUBJECT_CREATED: (s,e)=>{ s.subjects[e.payload.subject_id]=e.payload; },
  PARENT_CREATED:  (s,e)=>{ s.parents[e.payload.parent_id]=e.payload; },
  PARENT_LINKED:   (s,e)=>{ s.links[e.payload.subject_id]=e.payload; },
  PARENT_POLICY_SET:(s,e)=>{ const l=s.links[e.payload.subject_id]; if(l) l.policy=e.payload.policy; },
  PLAYER_CREATED:  (s,e)=>{ s.players[e.payload.player_id]=e.payload; },
  AVATAR_SAVED:    (s,e)=>{ s.avatars[e.payload.player_id]=e.payload; },
  SESSION_EVENT:   (s,e)=>{ const p=e.payload; const cur=s.sessions[p.session_id]||{}; s.sessions[p.session_id]={...cur,...p}; },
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
  COMM_EVENT:      (s,e)=>{ /* evidence only — intent id + decision, no dossier (§075) */ }
};

module.exports = { Store };
