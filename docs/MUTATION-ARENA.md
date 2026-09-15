# MUTATION — F-012 (The Movement Arena)
Nine attacks, every one aimed at the binding safety frame rather than the
mechanic, because the frame is the part that could hurt a child.

| # | Attack | Verdict |
|---|---|---|
| 1 | routine becomes timed | KILLED |
| 2 | wrong move costs progress | KILLED |
| 3 | completion reports a score | KILLED |
| 4 | arena pays stars (and a farmable grant key) | KILLED |
| 5 | age adapts speed instead of length | KILLED |
| 6 | stopping is penalised ("you gave up", streak lost) | KILLED |
| 7 | floor proximity dropped | KILLED |
| 8 | sibling arenas share one record | KILLED |
| 9 | unknown move accepted | KILLED |

Final: 9/9 KILLED on the first pass — no survivors, no malformed mutants.
Cumulative recorded attacks: 233.

## Note on the static scan
The battery scans the arena engine for clock, sensor and body-metric terms. Its
first version failed on the engine's own safety comment, which legitimately
names the things it forbids. The scan now strips comments before checking, and
separately asserts the prohibition IS written where a future builder will read
it. This is the same error class as reading "not certified" as a certification
claim: a denial is not a violation.
