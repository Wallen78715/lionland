# MUTATION CAMPAIGN — LL-F-002D §19 (Captain authority seams)
Method: targeted seam mutants, sed-applied to a working tree, judged by
test/captain-alive.test.js + test/discovery.test.js, restored after each.
Meta-evidence law: a survivor is a battery defect until proven otherwise.

| # | Mutant (attack) | Result |
|---|---|---|
| 1 | client-forced proximity (near() -> true) | KILLED |
| 2 | forced knowledge (knows_lumen -> true) | KILLED |
| 3 | dialogue grants (resolve without child action) | KILLED |
| 4 | duplicate collection grant (idempotency removed) | KILLED |
| 5 | session-dead Captain (active check removed) | KILLED |
| 6 | parent policy bypass (assertPlayable neutered) | KILLED |
| 7 | presentation authority (wheel always available) | KILLED |
| 8 | stale journey context (advance without WALKING check) | SURVIVED -> battery strengthened (advance-before-follow + advance-past-arrival assertions) -> KILLED on rerun |

Final: 8/8 KILLED. Prior programme-wide campaign result (45-mutant, 1
documented reachability-limited survivor) remains unchanged and on record.
