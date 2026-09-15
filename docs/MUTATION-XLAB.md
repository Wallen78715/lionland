# MUTATION — LL-X LAB-001 (xp_genome, xp_algebra)
Nine attacks on the experiment invariants.

| # | Attack | Result |
|---|---|---|
| 1 | an authority verb enters the genome alphabet | KILLED |
| 2 | affordances invented without traits | KILLED |
| 3 | an invented trait is accepted | **EQUIVALENT (demonstrated)** — see below |
| 4 | the genome overrides the declared world | KILLED |
| 5 | an authority verb enters the composition table | KILLED |
| 6 | emergent play grants stars | KILLED |
| 7 | unknown pairing guesses instead of refusing | KILLED |
| 8 | the exhaustive search stops looking | SURVIVED -> counterfactual leak fixture -> KILLED |
| 9 | an experiment card drops its negative control | malformed anchor -> re-run -> KILLED |

Final: **8 KILLED, 1 EQUIVALENT (demonstrated).** Cumulative attacks: 328.

## The equivalent one, stated plainly
Removing the `TRAITS.includes(t)` whitelist from `affordances()` changes nothing
observable: every rule's `needs` are drawn from TRAITS (verified: zero rule needs
outside the whitelist), so filtering out non-trait strings cannot change any
rule's evaluation. The whitelist is DEFENCE IN DEPTH against a future rule that
references something undeclared. It stays, and it is tested directly rather than
counted as a kill it did not earn.

## The counterfactual that mattered
Attack 8 removed the leak-detection line. With no leak in the real algebra, "the
search detects leaks" and "the search never looks" are indistinguishable — the
negative control would have been proving nothing. The battery now plants an
authority-producing composition on purpose and demands the search find it, then
restores. This is the fifth time in the programme that a counterfactual fixture
was needed to make an equivalence-shaped mutant meaningful.
