# MUTATION — LL-PLUG-001 (deployability seams), §37
Anchor-asserted harness; `node --check` syntax validation; byte deltas recorded;
originals restored from copy. Judged by test/plug.test.js.

| # | Attack | Round 1 | Final |
|---|---|---|---|
| 1 | config fails open | KILLED | KILLED |
| 2 | capability switched ON without a provider | KILLED | KILLED |
| 3 | kernel law becomes configurable | KILLED | KILLED |
| 4 | capability defaults to ON | KILLED | KILLED |
| 5 | adapter fakes success when unavailable | KILLED | KILLED |
| 6 | adapter reports delivered without a provider | KILLED | KILLED |
| 7 | adapter health claims READY | KILLED | KILLED |
| 8 | diagnostics echo secret values | KILLED | KILLED |
| 9 | UNKNOWN dependency counted as ready | SURVIVED — no battery ever produced a genuinely UNKNOWN dependency | +UNKNOWN-probe assertion -> KILLED |
| 10 | non-servable profile reported ready | KILLED | KILLED |
| 11 | battery completeness guard removed | KILLED | KILLED |
| 12 | unknown git state called clean | KILLED | KILLED |
| 13 | server binds beyond loopback silently | SURVIVED — the warning was asserted, the DEFAULT never was | +default-is-loopback assertion -> KILLED |
| 14 | non-servable profile served anyway | SURVIVED — the config warned, but nothing proved the SERVER refuses | +serve-refuses-contract-profile battery -> KILLED |

Final: 14/14 KILLED. Cumulative recorded attacks across the whole programme: 164.

## TWO PRODUCTIZATION DEFECTS FOUND AND FIXED
1. The gate hard-crashed outside a git workspace (an uncaught `git status`
   failure), so a fresh engineer restoring from an archive without git history
   got a stack trace instead of a verdict. Now: `UNKNOWN_NOT_A_GIT_WORKSPACE`,
   and unknown cleanliness is never GATE_GREEN.
2. The battery-completeness guard ran AFTER the git check, so in that same
   situation it never reported at all. It now runs first.

## METHODOLOGY NOTE
One attack in the §5 shrinkage battery initially failed to apply because it
assumed two batteries were adjacent in a sorted list. It was reported as a
result until inspection showed the replacement never matched. The battery now
DERIVES an adjacent pair from the file under attack — an attack that does not
apply is not evidence, in either direction.
