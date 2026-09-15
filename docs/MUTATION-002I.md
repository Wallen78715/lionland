# FINAL MUTATION SWEEP — LL-F-002I §9 (integration seams)
Judged by test/complete-world.test.js (Grand Tour, Restart Proof, Hostile
Session, Two-Explorer Family, Scale Sanity).

| # | Mutant (attack) | Round 1 | Final |
|---|---|---|---|
| 1 | cross-player grant leak | KILLED | KILLED |
| 2 | zone_history corruption | KILLED | KILLED |
| 3 | transient-death invariant dropped | KILLED | KILLED (this invariant was itself born from the Hostile Session battery this directive demanded) |
| 4 | replay order scrambled | sed no-op | re-anchored -> KILLED |
| 5 | collection cross-contamination | KILLED | KILLED |
| 6 | travel session-id confusion | SURVIVED (single-session batteries were blind) | Two-Explorer Family battery added -> KILLED |

Final: 6/6 KILLED. Cumulative recorded attacks across all campaigns: 45
programme-wide + 8 (002D) + 12 (002E incl. 1 proven EQUIVALENT) + 2 (harbor)
+ 12 (002G) + 6 (002H) + 6 (002I) = 91, with 1 documented reachability
survivor (worldgraph AGE_BAND, ll-m1) and 1 proven equivalent on record.
