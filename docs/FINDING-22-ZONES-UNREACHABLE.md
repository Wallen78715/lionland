# FINDING 22 — seven OPEN zones have no child-reachable path
**Campaign:** LL-STATUS-001 (master status census, observational)
**Status:** REPAIRED under LL-WORLD-001 §2 (Founder-authorized as the first
controlled repair of that programme). Regression: test/world-reachability.test.js.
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


---

## THE REPAIR (LL-WORLD-001 §2)

Not seven buttons. **The client no longer decides admission at all.**

`mapGo` used to compare a UI-supplied status string against its own idea of
`OPEN`/`DISCOVERED`. It now asks `L.world.enterZone` — the authority that owns
the fact — and converts a `ZONE_NOT_OPEN` refusal into a kind message. Any zone
that is OPEN in canon becomes navigable; any zone that is not is refused by the
engine. **That kills the class rather than today's seven instances.**

## Result, measured by driving the shipped client

- **13 of 14 OPEN zones are now reachable by a child from the map.**
- The fourteenth, the Island of Whispers, is correctly refused: canon gives it
  `access.requires: ["expedition_arrival"]`. It is not unreachable — it is
  reachable only the way canon intends, by ship. Surfacing that journey is
  LL-WORLD-001 §9.
- `zon_science_lab` (COMING_SOON) remains correctly refused.

## The invariant, and why the battery is not a tautology
Population comes from `world/world-graph.json` — the canon DATA file.
Reachability is measured by DRIVING THE CLIENT. Deleting a route in the client
cannot delete the test population, which is what makes this a detector rather
than a restatement of the implementation.

A classification error of mine on the first run is worth recording: I treated
every `access.requires` alike, which lumped the 13 zones gated on `entered_gate`
(satisfied the moment a child arrives) together with the one gated on
`expedition_arrival`. That would have hidden precisely the defect this battery
exists to catch.

## Mutation: 7/7 KILLED
revert to client-side admission (the original defect) · remove the navigation
handler · drop one OPEN zone from the map · UI claims success while the engine
refuses · bypass authoritative admission with client-only navigation · make a
journey-gated zone tappable · reinterpret COMING_SOON as enterable.
