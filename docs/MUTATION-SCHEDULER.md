# MUTATION — LL-X LAB-003 (scheduler, replay, branching)
Eight attacks. **8/8 KILLED.** Cumulative: 407.

replay becomes nondeterministic · an illegitimate telling is allowed · the
counterfactual prunes unrelated history too · the scheduler records who played ·
an unknown input is silently skipped · the tick bound is removed · interruption
recorded as completion · input order stops mattering.

## A defect in my own test, found by mutant 8
"Input order stops mattering" survived round one — and it should have died. The
reason was a flaw in the battery, not the engine: the "reordered" input list
accidentally DROPPED an element, so it compared different CONTENT rather than
different ORDER. It would have passed even if ordering had been abolished
entirely. The test now asserts the reordered list is a genuine permutation
before comparing, and the mutant dies.

This is the failure mode that matters most in a suite this size: a test that
looks like it checks something, passes reliably, and checks something else.
