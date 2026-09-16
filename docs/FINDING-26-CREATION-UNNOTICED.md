# FINDING 26 — a child's creation was never noticed
**Campaign:** W5 (LL-SUPERBUILD Wave 5, §023 creation + world)
**Status:** REPAIRED. Regression: test/npc-society.test.js.
**Class:** dead predicate — second of its kind
**Severity:** LOW for safety, MEDIUM for world life

## What was true
    something_made: (store,p)=> !!store.state.makery?.[`${p}:makery`]?.gallery?.length

The workshop a child can actually reach writes to **`state.creations`**, not
`state.makery`. So a child could make a Golden Lantern, see it in "What I have
made", and **no inhabitant would ever know.** Fennel's line —
*"I heard you made something. Everyone here makes something eventually."* — could
never fire.

## Not a typo: two creation systems
`state.makery` is real; a separate makery gallery exists. The predicate pointed at
that one while the surfaced path used the other. The repair therefore accepts
**either**, rather than moving the predicate from one system to the other and
breaking the makery gallery instead:

    something_made: (store,p)=>
      !!store.state.makery?.[`${p}:makery`]?.gallery?.length ||
      Object.values(store.state.creations ?? {}).some(c => c.owner === p)

## Second instance of the same class
FINDING 25 (`lion_found`) was identical: a predicate reading a shape the engine
never wrote. Both were invisible because **a world fact nobody consults cannot be
observed to be broken** — 25 surfaced when a coverage sweep wired the busker to
it; 26 surfaced when Wave 5 asked whether creation participates in the world.

The coverage battery added after 25 proves every fact is *noticed by somebody*.
It does not prove every fact can *become true*. That is now also asserted, for
every predicate, by constructing the state each one describes.
