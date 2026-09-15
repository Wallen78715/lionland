# MUTATION CAMPAIGN — LL-F-002E §30 (adventure / consequence / secret seams)
Method: targeted seam mutants judged by test/great-adventure.test.js +
test/golden-journey.test.js. Survivors treated as battery defects unless
equivalence is proven by path analysis.

| # | Mutant (attack) | Round 1 | Final |
|---|---|---|---|
| 1 | stage bypass (no active-stage check) | KILLED | KILLED |
| 2 | client-forced completion (wrong pattern accepted) | KILLED | KILLED |
| 3 | duplicate stage reward (grant_id randomized) | SURVIVED | battery + deterministic-grant assertion -> KILLED |
| 4 | locked destination opens (eligibility inverted) | SURVIVED | battery + ineligible-player test -> KILLED |
| 5 | experiment answer leaks via state() | SURVIVED | battery + leak assertion -> KILLED |
| 6 | wrong-zone stage action allowed | SURVIVED | battery + wrong-zone assertion -> KILLED |
| 7 | play-OFF stageAction (assertPlayable dropped) | sed no-op | python-applied -> SURVIVED -> **EQUIVALENT**: stageAction -> currentStage() -> state() -> assertPlayable fires transitively; dropped guard is redundant defense-in-depth. Kept in source deliberately. |
| 8 | zone unlock consequence dropped | KILLED | KILLED |
| 9 | map reveals unearned secret | KILLED | KILLED |
| 10 | terminated/play-OFF lab interaction (interact guard dropped) | SURVIVED | battery + play-OFF interact assertion -> KILLED |

| 11 | restart skips stage (reducer jumps to last stage) | added on directive re-audit | KILLED |
| 12 | wrong-player adventure state (key ignores player) | added on directive re-audit | KILLED |

Final: 11 KILLED, 1 EQUIVALENT (proven). Battery grew by 5 assertions + 1 test
in round one, plus follow-Captain + mid-stage-restart segments in the re-audit.
Prior campaigns (45-mutant programme-wide, 8/8 002D) unchanged and on record.
