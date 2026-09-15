# MUTATION — Finding 17 repair (authority atomicity)
Nine mutants, every one judged THROUGH THE REAL CLIENT PATH. None asserts the
cleanup helper directly.

omit session invalidation entirely · clear only player_id · clear only
subject_id · retain a stale session through newExplorer · bypass cleanup on the
toOpening route · guard accepts a mismatched identity/session pair · guard
ignores a missing session record · the guard is never applied to actions ·
restore a stale id after a failed creation.

Final: **9/9 KILLED.** Cumulative recorded attacks: 435.

## The one that needed a different kind of proof
"Guard ignores a missing session record" survived at first, and correctly: the
ENGINE refuses a phantom session anyway, so world state is identical either way.
What distinguishes them is WHERE the refusal happens. With the guard, the child
is told "Let us make your lion first!" at the client; without it, an engine
error surfaces instead. The battery now asserts the message, not just the state
— the difference between defence in depth working and merely being present.

## Repair shape
Two layers, deliberately:
1. `releaseChildAuthority()` — identity and actionable authority are cleared
   together, called by newExplorer and toOpening (switchExplorer already did it).
2. A STRUCTURAL guard wrapping every child-world action once, at the boundary:
   no action runs unless the client's subject/player and canon's session agree.

Layer 2 is why a transition added later cannot reopen this tunnel. Layer 1 alone
would have been a per-transition promise, and finding 17 exists precisely because
one transition was fixed (switchExplorer, finding 9) and its sibling was not.
