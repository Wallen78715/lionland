# CROSS-SYSTEM CONSISTENCY AUDIT (LL-F-002I §3)
Method: machine census of error taxonomy, event payloads, provenance flags.

## Error taxonomy — CONSISTENT
- Uniform SCREAMING_SNAKE codes, optionally ": human hint" suffixed. The code
  prefix is the contract (batteries match /^CODE/); hints vary freely.
- Authority-first ordering everywhere: SESSION_NOT_ACTIVE > PLAY_NOT_PERMITTED >
  zone/context > proximity (TOO_FAR_AWAY) > capability > content. Verified by
  the hostile-session battery.
- One duplicate meaning found and ACCEPTED as-is: WRONG_ZONE (expedition) vs
  WRONG_ZONE_FOR_STAGE (adventure) vs WRONG_ZONE_FOR_MISSION (mission). Distinct
  engines, distinct codes: intentional, aids evidence attribution.

## Event payload conventions — CONSISTENT
- Player-durable stores keyed `${player_id}:${entity_id}` (objects, missions,
  adventures, expeditions, collections, destinations, grants).
- Session-transient stores keyed `${session_id}` (travel, captain) and — as of
  002I — CLEARED BY THE REDUCER when the session leaves ACTIVE (hostile-session
  battery exposed orphaned dead-session records; fixed at the reducer, so the
  invariant holds under replay).
- Rewards flow ONLY through PROGRESS_GRANTED with deterministic grant_id
  (§057 idempotency map). Census: no other event mutates stars/badges.

## Provenance/status flags — CONSISTENT
- FOUNDER_APPROVED_CANON / FOUNDER_APPROVED_CONCEPT / CREATIVE_PROPOSAL /
  PROPOSED_NOT_FOUNDER_RULED (retired at F-007 closure) / LION_LAND_FICTION /
  SIMPLIFIED_MODEL / PLACEHOLDER_LABEL / builder_dev_art. All content claims
  carry one; the Parents truthbox surfaces the load-bearing ones.

## Session/world boundary — CONSISTENT
- assertPlayable() is the single live-policy guard, called at every world
  boundary (enterZone, walkTo, interact, adventure, travel, expedition).
  Its redundancy in stageAction is documented EQUIVALENT (002E campaign #7).
