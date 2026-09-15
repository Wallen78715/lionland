# MUTATION — LL-METAVERSE-001 Waves 22/28/29 (isolation, concurrency, hostile input)
Judged by test/family-hostile.test.js. Meta-evidence: anchor verified in source
before application, byte delta recorded, original restored from copy.

| # | Mutant | Round 1 | Final |
|---|---|---|---|
| 1 | parent policy scope lost (reads any link) | SURVIVED — real battery blind spot: a single-guardian family cannot observe scope, because "first link" is coincidentally correct | +second guardian + wrong-guardian setPolicy assertion -> KILLED |
| 2 | unknown event type silently absorbed | KILLED | KILLED |
| 3 | lock stranded on replay failure | KILLED (proves the W29b hardening is load-bearing) | KILLED |
| 4 | malformed walk target accepted | KILLED | KILLED |

Final: 4/4 KILLED. Cumulative recorded attacks: 127.

## CONFIRMED DEFECT FOUND AND FIXED THIS WAVE
The Store acquired the writer lock BEFORE log replay. A corrupt or unknown
event line therefore threw out of the constructor with the lock still held,
leaving the store permanently unopenable — a self-inflicted denial of the
child's own world. Fixed: replay failure releases ownership and rethrows.
Mutant #3 exists specifically to keep that fix load-bearing.

## METHODOLOGY NOTES
- Three MALFORMED_MUTANT events occurred in this campaign (sed anchors defeated
  by optional-chaining brackets and multi-line anchors). Each was re-run via a
  python harness that ASSERTS the anchor exists before mutating; a mutant whose
  anchor is absent is never counted as SURVIVED or KILLED.
- Restore hazard observed: running the mutation harness while an uncommitted
  source edit was in flight caused a restore to clobber the edit. Practice
  adopted: commit hardening before running campaigns that touch the same file.
