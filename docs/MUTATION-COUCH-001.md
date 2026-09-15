# MUTATION — F-010 / LL-COUCH-001 (local couch co-op)
Anchor-asserted, syntax-checked, byte deltas recorded, originals restored.

| # | Attack | Round 1 | Final |
|---|---|---|---|
| 1 | seat routing ignores the device (any pad acts for seat 0) | KILLED | KILLED |
| 2 | spectator may act | KILLED | KILLED |
| 3 | any adult may seat any child | KILLED | KILLED |
| 4 | one child seated in both chairs | KILLED | KILLED |
| 5 | seat ownership check accepts any session | KILLED | KILLED |
| 6 | a controller can seat itself twice | SURVIVED — demonstrated in a scratch script, never asserted in a battery | +SEAT CAPACITY battery -> KILLED |
| 7 | couch accepts unlimited players | SURVIVED — same gap | +capacity assertion -> KILLED |
| 8 | seats share one input state (spam crosses chairs) | KILLED | KILLED |
| 9 | claiming a seat makes you a player immediately | KILLED | KILLED |

Final: 9/9 KILLED. Cumulative recorded attacks: 190.

Note: both survivors were guards I had watched work by hand and then failed to
assert. A guard nobody asserts is a guard nobody is keeping.
