# FINDING 24 — most named things in the world carry no provenance marker
**Campaign:** W2 (LL-SUPERBUILD Wave 2, §013/§015 depth and NPC society)
**Status:** CLOSED by Founder decision. Regression:
test/npc-society.test.js, which requires every inhabitant to declare provenance
and asserts Lumen, Coral and Boreas keep their Founder markers.
See docs/CHARACTER-PROVENANCE-REGISTER.md.

Residual, tracked separately and NOT part of this finding: zone and item names
remain FOUNDER_REVIEW_REQUIRED.
**Class:** canon governance / provenance coverage
**Severity:** MEDIUM for safety, HIGH for programme correctness

## What is true (machine-derived)

| Named class | carry provenance |
|---|---|
| quests | **2 / 2** |
| world events | **1 / 1** |
| vehicles (The Wavesong) | **1 / 1** |
| expeditions | **1 / 1** |
| zones | **1 / 15** — only `zon_isle_whispers` |
| items | **0 / 3** |
| NPCs / inhabitants | **0 / 6** |

`Lion Gate`, `Captain Square`, `Math Mountain`, `Fennel the baker`,
`Mo the lamplighter`, `Wren the gardener`, `Quill the archivist`,
`Odd Jansen, harbour keeper`, `Garden Basket`, `Shell of One Note` — **none of
these records whether it is Founder canon or builder-authored development
content.**

## Why this stopped Wave 2 work
The next depth slice was to give the three thin zones inhabitants — `world_explorer`,
`movement_arena`, `mission_hq` have **no NPC routed to them at any hour**. The
cheapest, most world-like way to do that is to extend an existing character's
routine.

But extending Fennel's routine is either a harmless development tweak or a
**change to Founder canon**, and the repository cannot tell me which. §027
forbids inventing or altering Founder canon. So I stopped rather than guess.

## What I did NOT do
- Did not add new named characters (that would be authoring canon).
- Did not extend existing characters' routines into new zones.
- Did not add a provenance marker myself — guessing `CREATIVE_PROPOSAL` for a
  character Ebrahim actually authored would write a false claim into canon, and
  guessing `FOUNDER_APPROVED_CANON` would be worse.

## The Founder decision needed
For each named class above: which entries are Founder canon, and which are
builder-authored development content? Once recorded, NPC routine and society work
can proceed safely — and a battery can then enforce that development content is
never silently promoted to canon.

**Note the asymmetry that makes this worth fixing:** the one zone that DOES carry
`FOUNDER_APPROVED_CANON` is the Island of Whispers, which is also the one zone
protected by a mutation guard against being explained away. The marker is clearly
meaningful where it exists. It is simply absent almost everywhere.
