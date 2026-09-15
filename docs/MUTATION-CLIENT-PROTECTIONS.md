# MUTATION — LL-MAX-001 Client Reality Closure
Ten attacks on the client-level protections built across the last six audit
turns, taken from the directive's own attack clause: delete UI handlers,
reintroduce browser-only hazards, bypass safety wiring, inject raw errors.

| # | Attack | Round 1 | Final |
|---|---|---|---|
| 1 | delete a UI handler a button calls | KILLED | KILLED |
| 2 | unwire the child's report button | KILLED | KILLED |
| 3 | reintroduce a browser-only hazard in a bundled module | SURVIVED | +static bundle scan -> KILLED |
| 4 | leak a raw engine error to the child again | SURVIVED | +forced unmapped-error probe -> KILLED |
| 5 | bypass the guardian time policy in the client | KILLED | KILLED |
| 6 | reintroduce the cross-child screen leak | KILLED | KILLED |
| 7 | make guardian policy fail open again | SURVIVED | +unknown-value narrowing test -> KILLED |
| 8 | accept an invalid policy value again | SURVIVED | +enforcement test -> KILLED |
| 9 | let an emote invent a crowd again | KILLED | KILLED |
| 10 | remove the identity uniqueness counter | KILLED | KILLED |

Final: **10/10 KILLED.** Cumulative recorded attacks: 426.

## The four survivors were all the same mistake in different clothes
Each tested the thing rather than its use.

- #8 is the clearest: the suite asserted `validatePolicyPatch()` directly, so
  deleting its CALL inside `setPolicy` changed nothing observable. I had tested
  the lock lying on the bench, not the door.
- #7 asserted the values it already knew about, so the fallback branch that
  handles everything else was never reached.
- #4 asserted "no raw codes in the toasts" over paths whose errors were all
  mapped, so the unmapped fallback was never exercised. It needed a spot that
  does not exist.
- #3 had no test at all: the client journey loads the bundle in Node, where a
  node:fs import resolves happily.

A protection is only proven by the attack that would defeat it, executed on the
path a child would actually take.
