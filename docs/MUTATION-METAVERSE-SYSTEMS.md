# MUTATION — LL-METAVERSE-001 Waves 5/14/15 (inventory, world events, workshop)
Judged by test/metaverse-systems.test.js.

| # | Mutant | Round 1 | Final |
|---|---|---|---|
| 1 | inventory ownership forged (badge check dropped) | KILLED | KILLED |
| 2 | cross-child item visibility | MALFORMED_MUTANT (sed choked on `?.[` optional-chaining brackets; the "SURVIVED" it printed was NOT evidence) | re-applied via python with anchor assertion + sibling-after-earning assertion added -> KILLED |
| 3 | event grants stars (FOMO economy) | KILLED | KILLED |
| 4 | event rewards non-participants | KILLED | KILLED |
| 5 | event grant randomized (farmable) | SURVIVED | +deterministic-grant-key assertion -> KILLED |
| 6 | workshop accepts arbitrary title text | KILLED | KILLED |
| 7 | workshop accepts unknown components | KILLED | KILLED |
| 8 | creation ownership crosses children | KILLED | KILLED |
| 9 | child creation marked canon | KILLED | KILLED |
| 10 | held item survives session death | KILLED | KILLED |

Final: 10/10 KILLED. Cumulative recorded attacks: 123.
METHODOLOGY NOTE (Wave 35 law): a mutant whose anchor fails to apply is
MALFORMED_MUTANT, never SURVIVED and never KILLED — it is not evidence in
either direction. Two such cases are now on record across the programme
(this one; the 002H sed no-op), both re-run correctly via python.
