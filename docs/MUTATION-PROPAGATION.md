# MUTATION — LL-X LAB-001 / xp_propagation
Seven attacks on perception and provenance. **7/7 KILLED on the first pass.**

everyone hears everything · reach ignores position entirely · telling without
ever having witnessed · telling across the whole kingdom · the chain terminates
in the database ("because it exists in the store") · knowledge without a rooted
chain counts as knowing · a circular chain loops forever.

Cumulative recorded attacks: 362.

Mutant 5 is the one this experiment exists to prevent. It makes an unresolved
chain return `knows:true, from_database:true` — which is exactly the old world,
where a character knows a thing because a database row exists. The whole point
of the slice is that a chain must terminate in somebody who was actually there.

## The counterfactual world, as the directive requires
World A: the bell rings; three residents hear it; the baker tells the lamplighter
in the square; the lamplighter can say why he knows. World B is identical except
the bell never rang — and every downstream link is checked individually and found
absent: no perception, no observation, nothing to pass on (TELLER_DOES_NOT_KNOW_IT),
no recipient knowledge, and an empty chain. The two worlds differ only in whether
the event happened.
