# FINDING 25 — `lion_found` could never be true
**Campaign:** W3 (LL-SUPERBUILD Wave 3, §015/§016 NPC society)
**Status:** REPAIRED. Regression: test/npc-society.test.js.
**Class:** dead predicate — a world fact that never fires
**Severity:** LOW for safety, MEDIUM for world life

## What was true
    lion_found: (store,p)=> Object.keys(store.state.collections ?? {})
                              .some(k => k.startsWith(p+':'))

Collections are keyed by **player id directly** — `collections[ply_…] = { col_lumen: … }` —
not `player:lion`. So `k.startsWith(p+':')` never matched, and **the predicate
returned false for every child who had ever found a lion.**

## How it stayed hidden
No inhabitant listed `lion_found` in their `notices`. A world fact nobody
consults cannot be observed to be broken. It surfaced only when a coverage sweep
asked which facts nobody notices — and then the busker, wired to it, stayed
silent after a real discovery.

**A dead predicate is invisible until something depends on it.** That is the
same shape as the dark modules: machinery that is real, tested in isolation, and
never reached.

## The repair
    lion_found: (store,p)=> Object.keys(store.state.collections?.[p] ?? {}).length > 0

Reads the real shape. Grants nothing, changes no authority.

## What it unlocks
A child who finds Lumen or Coral is now acknowledged in the world:
> a busker: *"You found one of the hidden ones, didn't you? I can hear it in how you walk."*

**Founder canon is untouched.** Lumen, Coral and Boreas keep their
`FOUNDER_APPROVED_CANON` / `FOUNDER_APPROVED_CONCEPT` markers, and the busker's
line acknowledges the CHILD'S DEED without asserting anything new about who those
lions are.
