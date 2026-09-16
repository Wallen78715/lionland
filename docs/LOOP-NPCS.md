# PLAYABLE LOOP — NPCs (LL-WORLD-001 §5)
**Verdict: YES.** Proven end to end by driving the shipped client.

## The loop, as a child experiences it
DISCOVER — standing in the square, the context bar shows who is there:
**"👋 Mo the lamplighter"**, beside the other things you can do where you stand.
Not a menu called NPCs. Not a developer panel.

ACT — tapping him greets him:
> Mo the lamplighter: *"Evening comes whether we are ready or not. I try to be ready."*

STATE CHANGE — the child goes to Math Mountain and mends the Star Bridge.
`obj_star_bridge` becomes REPAIRED in canon.

PERCEIVE CONSEQUENCE — back in the square, the same neighbour says something else:
> Mo the lamplighter: *"The bridge is shining again. That was you, was it? Good.
> It was dark up there."* — Mo the lamplighter remembers: bridge mended

CONTINUE — greeting someone who is elsewhere: *"They are not here just now.
Come back later!"*

## What is governed about it
- The memory is a **world fact**, never a rating. `reputation`, `score`, `rank`,
  `level`, `standing`, `popularity`, `grants` and `stars` are all null and a
  battery requires them to stay null.
- `assertNotADossier` refuses to write anything that is not a world fact.
- Every neighbour reports `is_real_child: false`.
- **Isolation:** a sibling on the same device starts unmet. Their neighbour does
  not remember the first child's deed — asserted BEFORE any greeting, because
  greeting creates an entry and would mask a leak.

## No new architecture
Nothing was built. `src/core/npcs.js` already contained the inhabitants, their
jobs, their greetings, what each one notices, and the memory rules. It was
bundled into the browser and unreachable. This is wiring.

## Mutation: 8/8 KILLED
remove NPC presence · remove the greet handler · greeting says nothing · the
deed is never mentioned · memory is not recorded · a neighbour is given a score ·
memory leaks across children · an absent neighbour can be greeted.

**Two survived the first pass, and both were my battery's fault:** I asserted on
the TOAST rather than the spoken line (the toast carries a "remembers:" suffix,
so it differed even when the neighbour said the identical words), and I read the
sibling's memory AFTER greeting (which creates an entry, masking a cross-child
leak). Both closed.

## A fragility in this battery, found by the quest work
The first version hardcoded `npc_lamplighter` as present in the square. **The
kingdom keeps a clock**: he lights the square at dusk and stands at the gate at
night. The battery passed when it was written and failed hours later — the same
wall-clock flake class as the timing budgets, wearing a different coat.

Presence is now derived from the world (`whoIsHere`), and the one test that needs
a specific neighbour controls the hour explicitly via `worldtime.phase`. The
engine already accepted an injected `now`; only my test assumed the wall clock.
