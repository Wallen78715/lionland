// LL-OMEGA-002 §6 — THE AUTONOMOUS EXPANSION ENGINE.
//
// THE PERMANENT LAW: THE EXPANSION ENGINE OPTIMIZES THE WORLD. IT DOES NOT
// OPTIMIZE THE CHILD.
//
// This is enforced at the INPUT boundary, which is the only place it can be
// enforced honestly: the engine reads world structure — thin zones, dangling
// routes, undrawn spots, interaction ratios, unreachable endings — and it is
// architecturally unable to read anything about a child. Any signal about
// sessions, retention, frequency, time-of-play or behaviour is REFUSED as an
// input, loudly, rather than quietly weighted at zero.
'use strict';
const depth = require('../openworld/depth');
const graphcheck = require('../openworld/graphcheck');
const story = require('../story/graph');

// Signals that may never inform a world opportunity. Named so the refusal is
// specific rather than a vague promise in a comment.
const FORBIDDEN_SIGNALS = ['session_count','session_length','retention','daily_active','return_rate',
  'time_of_day_played','screen_time','streak','churn_risk','engagement_score','child_behaviour',
  'last_seen','play_frequency','conversion','revenue'];
const OPPORTUNITY_KINDS = ['THIN_ZONE','LOW_INTERACTION','FALSE_AFFORDANCE','UNDRAWN_CONTENT',
  'DANGLING_ROUTE','UNREACHABLE_ENDING','UNPLACED_ZONE','AWAITING_SOURCE'];

function assertWorldOnly(signals = {}){
  const offending = Object.keys(signals).filter(k=>FORBIDDEN_SIGNALS.includes(k));
  if (offending.length)
    throw new Error(`CHILD_SIGNAL_REFUSED: the expansion engine optimizes the world, not the child (${offending.join(', ')})`);
  return true;
}
// Scan the real registries and report what the WORLD is missing.
function scan(signals = {}){
  assertWorldOnly(signals);
  const out = [];
  const den = depth.densityAudit();
  for (const z of den.filter(d=>d.thin))
    out.push({ kind:'THIN_ZONE', where:z.zone, evidence:{ spots:z.spots, interactive:z.interactive },
      request:'this place is a corridor; it needs somewhere to go and something to touch' });
  for (const z of den.filter(d=>!d.thin && d.interaction_ratio < 0.5))
    out.push({ kind:'LOW_INTERACTION', where:z.zone, evidence:{ ratio:z.interaction_ratio },
      request:'more of what is visible here should be touchable' });
  const aff = depth.affordanceAudit();
  for (const f of aff.false_affordances)
    out.push({ kind:'FALSE_AFFORDANCE', where:f.zone, evidence:{ item:f.item },
      request:'this looks usable and does nothing: make it work or make it plainly scenery' });
  const g = graphcheck.report();
  for (const u of (g.presentation?.undrawn ?? []))
    out.push({ kind:'UNDRAWN_CONTENT', where:u.zone, evidence:{ spot:u.spot },
      request:'the engine has this and no child can see it; created is not playable' });
  for (const d of g.ghost_edges)
    out.push({ kind:'DANGLING_ROUTE', where:d.zone, evidence:d, request:'this route leads nowhere' });
  for (const z of g.placement.unplaced)
    out.push({ kind:'UNPLACED_ZONE', where:z, evidence:{}, request:'this place has no address in the atlas' });
  for (const w of Object.values(story.WORKS))
    if (w.content_status === 'AWAITING_FOUNDER_SOURCE')
      out.push({ kind:'AWAITING_SOURCE', where:w.work_id, evidence:{ title:w.title },
        request:'this needs Founder source material; the engine will not invent it', founder_gate:true });
  return out;
}
// An opportunity becomes a creation request — which then has to survive the
// whole fabric like anything else. Discovering a gap grants nothing.
function toCreationRequest(opportunity){
  if (!OPPORTUNITY_KINDS.includes(opportunity.kind)) throw new Error('UNKNOWN_OPPORTUNITY_KIND');
  if (opportunity.founder_gate)
    return { request:null, escalate:'FOUNDER', reason:opportunity.request,
      note:'The engine stops here. It does not write what it has not been given.' };
  return { request:{ request_id:`req_${opportunity.kind.toLowerCase()}_${opportunity.where}`,
      kind:opportunity.kind, where:opportunity.where, evidence:opportunity.evidence,
      brief:opportunity.request, optimizes:'WORLD' },
    escalate:null, grants:null, authority:null,
    note:'A request, not a change. It must pass the creation fabric like any other candidate.' };
}
function report(signals = {}){
  const found = scan(signals);
  const byKind = {};
  for (const o of found) byKind[o.kind] = (byKind[o.kind] ?? 0) + 1;
  return { opportunities:found.length, by_kind:byKind,
    founder_gated:found.filter(o=>o.founder_gate).length,
    optimizes:'WORLD', never_optimizes:'CHILD',
    refused_signal_classes:FORBIDDEN_SIGNALS.length };
}
module.exports = { FORBIDDEN_SIGNALS, OPPORTUNITY_KINDS, assertWorldOnly, scan, toCreationRequest, report };
