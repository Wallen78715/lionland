# WAVE 35 — MUTATION SUPER-CAMPAIGN (LL-METAVERSE-001)
Anchor-asserted harness: every mutant verifies its anchor exists in source
before applying, runs `node --check` for syntax validity, executes named
batteries, records a byte delta, and restores from a copy. A mutant whose
anchor is absent or whose result is syntactically invalid is MALFORMED_MUTANT —
never counted as SURVIVED or KILLED.

| # | Semantic attack | Round 1 | Final |
|---|---|---|---|
| 1 | session guard deletion (interaction spine) | MALFORMED_MUTANT (anchor drift) | covered by the spine campaign mutant #3, already KILLED |
| 2 | proximity deletion | KILLED | KILLED |
| 3 | cross-child progress leakage | SURVIVED — blind spot: only ONE child earned anything, so "first progress record" was coincidentally right | +two-earner assertions -> KILLED |
| 4 | durable state loss (object reducer disabled) | KILLED | KILLED |
| 5 | transient becomes durable (death list emptied) | KILLED | KILLED |
| 6 | Boreas accidental activation | SURVIVED — nothing asserted the concept lock system-wide | +BOREAS LOCK battery (canon flag, no discovery path, no companion config, grant API refuses, silhouette leaks no name) -> KILLED |
| 7 | map secret exposed before eligibility | SURVIVED — batteries only checked secrets AFTER earning them | +fresh-explorer battery (secrets empty, id absent from payload, unrevealed lore never ships) -> KILLED |
| 8 | ambient time creates progression | SURVIVED (probe-only mutant, no semantic change) | re-cast as "garden growth reads world phase" + AMBIENT NON-AUTHORITY static proof across 13 granting engines -> KILLED |

Final: 7/7 semantic mutants KILLED (1 folded into an existing kill).
Cumulative recorded attacks across the whole programme: 134.

## What the survivors taught
Every survivor in this campaign was a TEST-POPULATION blind spot, not an engine
hole: one child earning, one secret checked only after eligibility, one concept
lion nobody asserted. The engine held; the evidence did not. Three new batteries
now close those gaps permanently.
