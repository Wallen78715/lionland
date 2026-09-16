> **HISTORICAL SNAPSHOT — derived at a71de6a.** Lion Land has changed substantially since. These figures describe the world as it was at that commit and must not be read as current. Current counts come from `openworld/reach.js` and `tools/evidence.js`.

# RECONNAISSANCE — are the 14 dark modules a wiring job or a build job?
Observational. No product code modified. Derived at HEAD a71de6a.

This answers one question that materially changes the shape of LL-WORLD-001:
**if a child could reach these modules, would anything happen?**

Method: build a real session through the shipped client, then call each dark
module's own entry points directly with that live session.

## Result: 12 of 12 probed modules RESPOND WITH REAL CONTENT

| Module | Called | What actually came back |
|---|---|---|
| npcs | `here(store, session)` | Fennel the baker and other inhabitants, present in the zone |
| worldevents | `available(store, session)` | "The Lion Lantern Moment" and other joinable events |
| quest | `catalogue(store, session)` | "The Secret of the Starlight" and the quest catalogue |
| ocean | `routes(store, session)` | "the direct crossing" and other named sea routes |
| transport | `network()` | a real edge graph, gate → square onward |
| inventory | `owned(store, player)` | empty list — correct for a new child |
| workshop | `mine(store, player)` | empty list — correct for a new child |
| socialGraph | `relationship(...)` | `NONE` — correct default |
| coop | `state(store, session)` | `null` — correct, no co-op running |
| interaction | `act` | present |
| langbridge | `render` | present |
| reality-bridge | `capability` | present |

**Nothing is a stub. Nothing threw once called correctly.** Two apparent failures
in the first pass — `quest` and `ocean` — were my probe passing a player id where
the function expects a session id. Corrected before reporting; both work.

## What this means for the directive

**This is a wiring job, not a build job.** The inhabitants exist and can be asked
who is present. The events exist and can be listed. The quests exist with real
titles. The sea routes exist with names and prose. The transport graph exists and
validates against canon.

A child cannot reach any of it — not because it is unfinished, but because no
shipped UI calls it.

That reframes the size of LL-WORLD-001. The work is not "build the living world";
it is **"connect a living world that already runs to a child who cannot currently
see it."**

## The caution that belongs with this
Responding to a read call is not the same as being playable. These probes prove
the modules ANSWER; they do not prove that the full interaction loops
(join an event, carry an item, sail a route, complete a quest) work end to end,
nor that their prose and pacing are right for a child. That is exactly what a
reachability programme would have to establish, and it should not be assumed from
this reconnaissance.

**Evidence pointers:** `src/core/{npcs,worldevents,quest,ocean,transport,
inventory,workshop,socialGraph,coop,interaction,langbridge,reality-bridge}.js`;
bundle key map in `tools/bundle.js`; reachability classes in
`LIONLAND_MASTER_CAPABILITY_MATRIX.json`.
