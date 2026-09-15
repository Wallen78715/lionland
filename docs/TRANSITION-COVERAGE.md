# CAMPAIGN A — TRANSITION / AUTHORITY COVERAGE CENSUS

**DETECTION POWER != PATH COVERAGE.** Finding 17 hid behind a door no campaign
opened, while a correct probe watched an empty room. This census measures which
doors a campaign actually opens.

## Declared scope (explicitly NOT exhaustive)
10 client states, 15 identity/authority transitions. The declared set is what we
have chosen to care about; anything outside it classifies as UNCLASSIFIED and is
reported rather than folded into a neighbour.

## The measurement that matters
| Campaign | Technique | Transition coverage |
|---|---|---|
| Quiet soak (campaign 10) | 1800 mixed transitions, 6 invariants, negative controls | **5 / 15** |
| Campaign A sequence | built deliberately to open every declared door | see run output |

The soak never entered STUDIO_CREATING, CREATION_REFUSED or PROFILE_SELECTED at
all, and never opened `t_world_to_studio` — **the exact door Finding 17 lived
behind**. It had six correct invariants and visited a third of the rooms.

That is the whole argument for Campaign A existing as a separate technique: a
campaign's strength is the product of its detection power AND its path coverage,
and we had been measuring only the first.

## What the census refuses to claim
- It does not claim exhaustive state-space coverage.
- Compound presses can jump two states in one step, so the recorder reports some
  transitions as `undeclared:FROM->TO` (e.g. NO_CHILD->IN_WORLD_ACTIVE when a
  child is created and enters within a single step). These are listed, not
  silently mapped onto the nearest declared transition.
- INCOHERENT_AUTHORITY is declared so that if it ever occurred the census would
  NAME it. No legitimate sequence reaches it, which is the post-Finding-17
  expectation, not a proof of impossibility.

## Result
Campaign A found **no new product defect**. It is a measurement campaign, and its
output is a number we did not previously have.
