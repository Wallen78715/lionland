# MUTATION CAMPAIGN — LL-METAVERSE-002 (four-gap completion)
Harness: anchor asserted in source before applying; `node --check` syntax
validation; named batteries executed; byte delta recorded; original restored
from copy. Anchor absent or syntax invalid => MALFORMED_MUTANT, never counted
as evidence in either direction.

| # | Semantic attack (directive §8/§10/§13) | Round 1 | Final |
|---|---|---|---|
| 1 | forged boarding (eligibility ignored) | SURVIVED — the gap battery only boarded via the expedition path, which always authorises | +direct `travel.board(..., false)` and malformed vehicle/route assertions -> KILLED |
| 2 | wrong passenger disembarks | SURVIVED — no battery ever produced a record whose passenger differs from the actor | +forged/stale travel record test -> KILLED |
| 3 | deck action without transit | KILLED | KILLED |
| 4 | steering from anywhere on deck | KILLED | KILLED |
| 5 | quest stage skip | KILLED | KILLED |
| 6 | quest completion without evidence | KILLED | KILLED |
| 7 | quest prerequisite bypass | KILLED | KILLED |
| 8 | unknown prerequisite type admitted | SURVIVED — nothing asserted that an unrecognised gate is a CLOSED gate | +doubt-withholds assertion -> KILLED |
| 9 | test fixture quest exposed to children | KILLED | KILLED |
| 10 | safety UNKNOWN silently becomes ALLOWED | KILLED | KILLED |
| 11 | ordinary refusal dressed as a safety block | KILLED | KILLED |
| 12 | report falsely marked externally delivered | SURVIVED — the battery checked the message shown to the child but never the PERSISTED record | +stored-record honesty assertions -> KILLED |
| 13 | help path leaks internals | SURVIVED — the leak scan covered mapped codes only, and the mutant hit the unmapped fallback | +fallback included in the scan -> KILLED |
| 14 | another child's reports readable | KILLED | KILLED |
| 15 | prediction pays out (guessing rewarded) | KILLED | KILLED |
| 16 | prediction accepts free text | KILLED | KILLED |

Final: 16/16 KILLED. Cumulative recorded attacks across the whole programme: 150.

## ENGINE GAP FOUND BY THE DIRECTIVE'S OWN ATTACK LIST
§10 names "child block ignored by co-op/social path". It was. The Lion Cafe
Band built its roster from raw presence and never consulted the social graph,
so a lion the child had blocked still joined the song. Fixed: the band roster
filters blocked participants, and the engine's synthetic-turn walker cannot
reintroduce them. Battery added.

## WHAT THE SURVIVORS TAUGHT (again)
Five of five survivors were evidence gaps, not engine holes — each one a case
where the test checked the friendly surface (the message shown, the happy
path, the mapped codes) instead of the persisted truth or the unhappy edge.
The pattern is now explicit in the batteries: check what is STORED, not only
what is SHOWN; attack the fallback, not only the table.
