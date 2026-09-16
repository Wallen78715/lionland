# LL-WORLD-002 §001/§003/§005 — DERIVED STATE AND HANDOFF AUDIT
Machine-derived at HEAD b60b880. No product code changed for this audit.

## §001 — LL-WORLD-001 DID NOT COMPLETE

LL-WORLD-002 is written as though the previous programme finished. It did not,
and the directive itself instructs me to derive rather than assume.

| LL-WORLD-001 section | State |
|---|---|
| §2 FINDING 22 controlled repair | **DONE** — repaired as a class, 7/7 mutants killed |
| §5 NPC loop | **DONE** — playable, 8/8 mutants killed |
| §6 Quest loop | **DONE** — playable, 6 killed + 1 reasoned equivalent |
| §7 world events | NOT STARTED |
| §8 transport · §9 ocean · §10 inventory | NOT STARTED |
| §11 workshop · §12 social · §13 co-op | NOT STARTED |
| §14 language bridge · §15 interaction | NOT STARTED |
| §29 ten-loop completion handoff | **NEVER PRODUCED** |

Three of roughly fifteen sections. The ten playable-loop verdicts LL-WORLD-001
required as its handoff were never delivered, so LL-WORLD-002 §005 is being
answered here for the first time.

## §002 — PROTECTION INTACT
`294ffaa` tree-identical to the v0.4.0 candidate. CLIENT REALITY closure
`27a4c01` is an ancestor. All protected tags resolve. 87 tags, none rewritten.

## §003 — CURRENT COUNTS (recomputed, not carried forward)

| | Before LL-WORLD-001 | Now |
|---|---|---|
| Total modules | 100 | **101** (the census instrument itself) |
| CLIENT_REACHABLE | 48 | **50** |
| DIRECT | 41 | **43** |
| TRANSITIVE | 7 | 7 |
| BUNDLED_UNREACHABLE | 14 | **12** |
| NOT_BUNDLED | 38 | 39 |

**npcs and quest crossed from dark to reachable.** That is the measurable result
of LL-WORLD-001.

| Zones | |
|---|---|
| Total / OPEN / COMING_SOON | 15 / 14 / 1 |
| **Child-reachable via the shipped map** | **13** |
| Journey-gated by canon | 1 — `zon_isle_whispers`, requires `expedition_arrival` |

## §003 — THE INSTRUMENT NOW PROVES ITSELF
`openworld/reach.js` replaces the ad-hoc scripts. `test/census-instrument.test.js`
exercises all three historical defects as named cases: duplicate basenames given
independent verdicts (the child safety engine must read DIRECT), constructor-style
`new L.Store(...)` counted as usage, and a nested `policy: { … }` block unable to
overwrite a top-level key. It also asserts the classes partition the modules and
that npcs/quest have not slipped back into darkness.

## §005 — HANDOFF AUDIT

| System | Reach | Client calls | Loop battery | Classification |
|---|---|---|---|---|
| npcs | DIRECT | 2 | yes | **PLAYABLE LOOP** |
| quest | DIRECT | 2 | yes | **PLAYABLE LOOP** |
| safety | DIRECT | 5 | no | READABLE ONLY (help/report/why reachable; no loop battery) |
| worldevents | BUNDLED_UNREACHABLE | 0 | no | NOT SURFACED |
| interaction | BUNDLED_UNREACHABLE | 0 | no | NOT SURFACED |
| inventory | BUNDLED_UNREACHABLE | 0 | no | NOT SURFACED |
| transport | BUNDLED_UNREACHABLE | 0 | no | NOT SURFACED |
| ocean | BUNDLED_UNREACHABLE | 0 | no | NOT SURFACED |
| workshop | BUNDLED_UNREACHABLE | 0 | no | NOT SURFACED |
| langbridge | BUNDLED_UNREACHABLE | 0 | no | NOT SURFACED |
| socialGraph | BUNDLED_UNREACHABLE | 0 | no | NOT SURFACED |
| coop | BUNDLED_UNREACHABLE | 0 | no | NOT SURFACED |
| communication (core) | BUNDLED_UNREACHABLE | 0 | no | INTENTIONALLY INTERNAL — to confirm (§016) |
| reality-bridge | BUNDLED_UNREACHABLE | 0 | no | INTENTIONALLY INTERNAL — to confirm (§017) |

**Nothing is classified PARTIALLY PLAYABLE or COMPOSED INTO WORLD.** Two systems
are playable; one is readable; ten are untouched; two need an intent decision.

## What this means for LL-WORLD-002
Its §007 world-composition goal — *meet an NPC → learn of a problem → receive a
quest → travel → use an object → trigger a consequence → return → the NPC
acknowledges it* — needs transport, inventory and world events, none of which
are surfaced. **Composition cannot be proven before its components exist.**

The honest sequence is to finish the remaining LL-WORLD-001 loops first, under
whichever programme banner you prefer, and then attempt composition.
