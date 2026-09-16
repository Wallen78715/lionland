# PLAYABLE LOOP — TRANSPORT (LL-WORLD-002 §013)
**Verdict: YES.** The kingdom is connected space, not a menu of places.

## The loop, as a child experiences it
**🚋 Travel** from Captain Square:

> From here you can go 11 ways (and 1 place is not open yet).

Eleven destinations appear, each showing how you get there — **🚶 on foot** to
neighbouring places, **🚋 by tram** to the halls.

Walking: *"You walk it. You arrive at Math Mountain."*

The tram will not take you from the middle of the square. Walk to the stop
(`spot_globe_portal`) and board:

> 🚋 The tram hums, leans into the curve, and lets you off. You arrive at
> Knowledge Tower.

## What the tram is for
Its legs serve exactly the places walking does not: **Knowledge Tower, History
Hall, Mission HQ, Captain Stage, Creator Workshop, Movement Arena.** Those are
the six zones that were unreachable before Finding 22 — and the tram is how the
world always intended a child to reach them.

## Authority is never bypassed
`ride()` ends with `world.enterZone(...)`: the destination's own admission
decides, exactly as if the child had walked. `bypassed_authority` is false and a
battery asserts it. No tram leg serves the Island of Whispers, so no tram can
deliver a child around its expedition requirement.

A COMING_SOON zone is never offered, and the count is honest about it — *"and 1
place is not open yet"* — rather than hiding it.

## Mutation: 7/7 KILLED
remove travel from the world · offer unboardable destinations · the client
invents a leg · board the tram from anywhere · transport bypasses zone authority ·
arrival is never announced · a coming-soon zone becomes boardable.

The last needed re-casting: my first version added an unused constant and changed
nothing. A mutant that does not mutate proves nothing, and counting it as a
survivor would have been worse than useless.
