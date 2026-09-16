> **HISTORICAL SNAPSHOT — derived at 27a4c01.** Lion Land has changed substantially since. These figures describe the world as it was at that commit and must not be read as current. Current counts come from `openworld/reach.js` and `tools/evidence.js`.

# SURFACING ANALYSIS — the 52 modules a child cannot reach
Derived at 27a4c01 with a nested-aware bundle map. Observational.

## Two very different groups

**A. SHIPPED BUT UNREACHABLE — 14 modules.** These were compiled into the
browser bundle, which means somebody intended a child to reach them. There is no
call path. This is the same class as FINDING 22, one layer down.

| Module | What it does | Surfacing value |
|---|---|---|
| communication | core communication surface | MEDIUM — policy layer is reachable |
| coop | local two-seat co-op play | HIGH — a whole play mode is dark |
| interaction | generic object interaction verbs | HIGH — shared verb layer |
| inventory | holding, dropping, owning items | HIGH — carrying things is basic play |
| langbridge | renders a preset into the receiver language | HIGH — the multilingual promise |
| npcs | inhabitants, talk, notice, relationships | VERY HIGH — the living world a child would meet |
| ocean | sailing, routes, landfall | HIGH — a whole traversal mode |
| quest | quest catalogue, stages, prerequisites | VERY HIGH — structured play |
| reality-bridge | capability gating for synthetic expeditions | MEDIUM — infrastructure |
| socialGraph | friends, requests, approval, block | HIGH — guarded social core |
| transport | transport network, departures, riding | HIGH — how a child crosses the world |
| workshop | saving and managing child creations | HIGH — creation persistence in-session |
| worldevents | joinable world events | VERY HIGH — shared living-world moments |
| safety | policy-layer safety rules | MEDIUM — core safety engine IS reachable |

**B. NEVER SHIPPED — 38 modules.** Most of these should never be client-facing.

| Area | Count | Modules | Intent |
|---|---|---|---|
| xlab | 16 | algebra, arbiter, attention, captain, causality, dreaming, environment, genome, history, knowledge, motion, propagation, registry, scene, scheduler, society | EXPERIMENTS. Deliberately unshipped. Attacked in isolation, never promoted. Correctly non-client. |
| openworld | 8 | atlas, census, chains, claims, depth, graphcheck, reaction, transitions | AUDIT INSTRUMENTS. Measurement, not play. Correctly non-client. |
| platform | 7 | couch, devices, input, lifecycle, platform, save, simulator | DEVICE/PLATFORM ABSTRACTION + save/simulator. Infrastructure. Correctly non-client for now; save becomes relevant at the Persistence Contract. |
| creation | 2 | expansion, fabric | GOVERNED CREATION PIPELINE + expansion engine. Architecture. Correctly non-client. |
| story | 3 | canon, graph, timeline | STORY MACHINERY. graph.js holds the three empty trilogy slots. Becomes child-facing only once Founder source exists. |
| src/core | 2 | characters, events | mixed: review individually. |

## The honest split

- **14 modules are a reachability problem** — built, shipped, intended for a child, dark.
- **33 modules are correctly non-client** — experiments, instruments, infrastructure.
- **5 need a judgement call** (story machinery, characters, events).

**48/100 is not 48% finished.** Treating it as a completion ratio would be wrong: the
majority of the unreachable half is deliberately not child-facing. The number that
matters for LL-WORLD-001 is the 14 shipped-but-dark modules plus the seven
unreachable zones — that is the actual experience-surface gap.
