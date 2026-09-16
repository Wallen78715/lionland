# FINDING 22 — seven OPEN zones have no child-reachable path
**Campaign:** LL-STATUS-001 (master status census, observational)
**Status:** CLASSIFIED — NOT REPAIRED. Recorded per §29; repair not authorized.
**Class:** CREATED != PLAYABLE, applied to world content
**Severity:** high for product reality; zero for safety or isolation

## What is true
Canon has 15 zones: 14 OPEN, 1 COMING_SOON. Of the 14 OPEN zones, a child can
reach **7**: six via literal buttons, plus `zon_lion_gate` via the arrival
sequence.

The other seven are unreachable:

    zon_knowledge_tower   zon_history_hall     zon_mission_hq
    zon_captain_stage     zon_creator_workshop zon_movement_arena
    zon_isle_whispers

## Why
Two routes exist and neither works for these zones.

1. **No literal button.** Only seven `ui.goZone('...')` literals exist in the
   client, one of which is the COMING_SOON science lab.
2. **The world map refuses them.** `worldMap()` returns these zones with status
   `AVAILABLE`. `mapGo` navigates only when status is `'OPEN'` or `'DISCOVERED'`,
   so it falls through to `tryLocked` and the child is told:

       "Knowledge Tower is locked right now."

   The zone is OPEN in canon. The engine admits entry. The child is told it is
   locked.

## Why eleven campaigns and a closed programme missed it
Every client campaign navigated with `c.ui.goZone('zon_knowledge_tower')` —
calling the method directly, which works. None asked whether a child could
arrive at that call. The High Halls were entered thousands of times in tests and
never once from the map a child would actually tap.

This is the same shape as the original wellbeing gap and FINDING 17: a capability
that exists, is proven, and has no route to it. CLIENT REALITY-001 closed on
evidence that was true and did not cover this question.

## What it does NOT affect
No safety, isolation, authority or guardian control is implicated. Nothing a
child can reach behaves incorrectly. This is a content-reachability defect.

## Evidence pointers
- `src/core/worldgraph.js` — zone states
- `dist/first-playable-app.js` — `mapGo`, and the seven goZone literals
- `worldMap()` status vocabulary (`AVAILABLE`) vs `mapGo`'s accepted set
  (`OPEN`, `DISCOVERED`)
