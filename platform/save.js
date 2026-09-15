// LL-CONSOLE-001 §9/§48 — SAVE GAME ARCHITECTURE. The event log is the world;
// a save is a versioned, checksummed envelope around it, bound to ONE platform
// user. Corruption is refused, never "repaired" into a plausible world.
// Loading a save NEVER re-grants a reward: progression lives in the log's own
// idempotent grant keys, so replay is safe by construction.
'use strict';
const crypto = require('node:crypto');
const SAVE_VERSION = 2;
const STORY_BINDING_VERSION = 1;
const MIN_SUPPORTED = 1;
const FAILURES = ['STORAGE_FULL','PERMISSION_DENIED','PARTIAL_WRITE','CORRUPT_CHECKSUM',
  'VERSION_TOO_OLD','VERSION_FROM_FUTURE','WRONG_USER','CLOUD_CONFLICT','INTERRUPTED'];
function checksum(body){ return crypto.createHash('sha256').update(body).digest('hex'); }
// A console saves mid-play, but a SAVED world is a world AT REST. If we stored
// a live session verbatim, loading would replay it back into existence and the
// child would be "present" in a cafe they left months ago — fabricated presence.
// So writing SEALS the save: every still-open session is ended at save time.
// (The transient-death reducer then clears travel/presence/coop/expressions on
// load, exactly as it does when a parent ends a session.)
function seal(events){
  const open = new Map();
  for (const line of events){
    let ev; try { ev = JSON.parse(line); } catch(e){ continue; }
    if (ev.type !== 'SESSION_EVENT') continue;
    const p = ev.payload ?? {};
    if (!p.session_id) continue;
    if (p.state === 'ACTIVE') open.set(p.session_id, ev);
    else if (p.state) open.delete(p.session_id); // a partial update with no state closes nothing
  }
  const sealed = [...events];
  for (const [session_id, ev] of open){
    sealed.push(JSON.stringify({ event_id:`evt_seal_${session_id}`, type:'SESSION_EVENT',
      subject:session_id, actor:'save_system', timestamp:Date.now(), source:'save_seal', version:1,
      payload:{ ...ev.payload, session_id, state:'ENDED_AT_SAVE' } }));
  }
  return { sealed, sealed_sessions:[...open.keys()] };
}
// §44: a save that carries story state must name the graph version it was told
// under. A newer graph may not silently reinterpret an old choice id.
function bindStory(save, { work_id, graph_version, timeline_id }){
  if (!work_id || graph_version == null || !timeline_id) throw new Error('INCOMPLETE_STORY_BINDING');
  return { ...save, story:{ binding_version:STORY_BINDING_VERSION, work_id, graph_version, timeline_id } };
}
function checkStoryBinding(save, currentGraphVersion){
  if (!save.story) return { ok:true, story:null };
  if (save.story.graph_version !== currentGraphVersion)
    return { ok:false, failure:'STORY_GRAPH_VERSION_MISMATCH',
      message:'This telling was saved under a different version of the story. Lion Land will not reinterpret your choices.' };
  return { ok:true, story:save.story };
}
function write(events, { platform_user, slot = 'auto', version = SAVE_VERSION }){
  if (!platform_user) throw new Error('WRONG_USER');
  const { sealed, sealed_sessions } = seal(events);
  events = sealed;
  const body = JSON.stringify({ events });
  return { magic:'LIONLAND_SAVE', version, slot, platform_user, sealed_sessions,
    written_at:new Date().toISOString(), checksum:checksum(body), body };
}
// Migration framework: forward-only, explicit, and failing safe.
const MIGRATIONS = {
  1: (save) => ({ ...save, version:2, body:save.body }) // v1 -> v2: envelope-only change; world data unchanged
};
function read(save, { platform_user }){
  if (!save || save.magic !== 'LIONLAND_SAVE') return { ok:false, failure:'CORRUPT_CHECKSUM', events:null };
  if (save.platform_user !== platform_user) return { ok:false, failure:'WRONG_USER', events:null }; // §10 one user's save is never another's
  if (save.version > SAVE_VERSION) return { ok:false, failure:'VERSION_FROM_FUTURE', events:null,
    message:'This world was saved by a newer version of Lion Land. Update the game to open it.' };
  let s = save;
  while (s.version < SAVE_VERSION){
    const m = MIGRATIONS[s.version];
    if (!m) return { ok:false, failure:'VERSION_TOO_OLD', events:null, message:'This save is too old to open safely.' };
    s = m(s);
  }
  if (checksum(s.body) !== s.checksum) return { ok:false, failure:'CORRUPT_CHECKSUM', events:null,
    message:'This save file is damaged. Lion Land will not guess what it contained.' };
  let parsed; try { parsed = JSON.parse(s.body); } catch(e){ return { ok:false, failure:'CORRUPT_CHECKSUM', events:null }; }
  if (!parsed || !Array.isArray(parsed.events)) return { ok:false, failure:'CORRUPT_CHECKSUM', events:null };
  return { ok:true, events:parsed.events, version:s.version, migrated: s !== save };
}
// §29 cross-save: a conflict is surfaced, never silently resolved by recency.
function resolveConflict(local, cloud){
  if (!local) return { choice:'CLOUD', reason:'no local save' };
  if (!cloud) return { choice:'LOCAL', reason:'no cloud save' };
  return { choice:'ASK_PLAYER', reason:'two different worlds exist',
    local:{ written_at:local.written_at }, cloud:{ written_at:cloud.written_at },
    note:'Lion Land never overwrites one world with another on its own.' };
}
module.exports = { SAVE_VERSION, STORY_BINDING_VERSION, MIN_SUPPORTED, FAILURES, write, read, resolveConflict, checksum, seal, bindStory, checkStoryBinding, MIGRATIONS };
