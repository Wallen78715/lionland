// §039 — event engine foundations. Existence ≠ attendance. Scheduled ≠ started ≠ completed.
'use strict';
const crypto = require('node:crypto');
const EVENT_STATES = ['DRAFT','SCHEDULED','STARTED','COMPLETED','CANCELLED'];
const LEGAL = { DRAFT:['SCHEDULED','CANCELLED'], SCHEDULED:['STARTED','CANCELLED'], STARTED:['COMPLETED','CANCELLED'], COMPLETED:[], CANCELLED:[] };
const _events = new Map(); // world-level registry, replayable later via store when events go persistent

function scheduleEvent(store, { title, zone_id, kind, starts_at, ends_at }){
  if (!(starts_at < ends_at)) throw new Error('INVALID_TIME_RANGE');
  const event_id = `wev_${crypto.randomUUID()}`;
  const ev = { event_id, title, zone_id, kind, starts_at, ends_at, state:'SCHEDULED', attendees:[] };
  _events.set(event_id, ev);
  return { ...ev };
}
function transitionEvent(event_id, next, now){
  const ev = _events.get(event_id); if(!ev) throw new Error('UNKNOWN_EVENT');
  if (!LEGAL[ev.state].includes(next)) throw new Error(`ILLEGAL_EVENT_TRANSITION: ${ev.state}→${next}`);
  if (next==='STARTED' && now < ev.starts_at) throw new Error('CANNOT_START_BEFORE_SCHEDULE');
  ev.state = next; return { ...ev };
}
function attend(store, session_id, event_id){
  const ses = store.state.sessions[session_id];
  if (!ses || ses.state!=='ACTIVE') throw new Error('SESSION_NOT_ACTIVE');
  const ev = _events.get(event_id); if(!ev) throw new Error('UNKNOWN_EVENT');
  if (ev.state!=='STARTED') throw new Error(`EVENT_NOT_STARTED: ${ev.state}`); // attendance only while live
  if (!ev.attendees.includes(ses.player_id)) ev.attendees.push(ses.player_id); // §057
  return { event_id, attending:true };
}
function getEvent(id){ const e=_events.get(id); return e? {...e}:null; }
function _resetForTest(){ _events.clear(); }
module.exports = { EVENT_STATES, scheduleEvent, transitionEvent, attend, getEvent, _resetForTest };
