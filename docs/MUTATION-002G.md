# MUTATION CAMPAIGN — LL-F-002G §28 (travel / expedition / companion seams)
Judged by test/expedition.test.js. Survivors = battery defects (meta-evidence law).

| # | Mutant (attack) | Round 1 | Final |
|---|---|---|---|
| 1 | client-forced boarding (eligibility ignored) | SURVIVED | +assertion -> KILLED |
| 2 | arrival without transit | SURVIVED | +assertion -> KILLED |
| 3 | arrival without bearing (Coral bypassed) | KILLED | KILLED |
| 4 | walk onto island without ship | KILLED | KILLED |
| 5 | duplicate expedition completion (grant randomized) | SURVIVED | +deterministic-key assertion -> KILLED |
| 6 | wrong-player expedition state (shared key) | SURVIVED | +player-scoped-record assertion -> KILLED |
| 7 | Coral presence without collection | SURVIVED | +no-Coral-no-presence test -> KILLED |
| 8 | play-OFF transit continuation (assertPlayable dropped in setBearing) | sed no-op | python-applied -> KILLED |
| 9 | false VISITED before arrival | KILLED | KILLED |
| 10 | return without valid expedition | SURVIVED | +mid-transit-return assertion -> KILLED |
| 11 | stones answer accepts anything | KILLED | KILLED |

Final: 12/12 KILLED (11 sed + 1 python-applied). Battery grew by 6 assertions + 1 test.
Prior campaigns unchanged: 45-mutant programme-wide (1 documented reachability
survivor), 002D 8/8, 002E 11 KILLED + 1 proven EQUIVALENT, harbor 2/2.
