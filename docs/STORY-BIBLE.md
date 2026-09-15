# STORY ENGINE / CANON BIBLE (LL-GAME-001)

## The graph
work → act → sequence → scene → beat → choice → branch → consequence →
convergence → ending. Every node is authored data. Nothing is generated at
runtime, so "many endings" means *many written endings*, never invented ones.

## The seven canon classes and the single door between them
MASTER_CANON · FOUNDER_APPROVED_CANON · PLAYER_TIMELINE · CREATIVE_PROPOSAL ·
SYNTHETIC_FIXTURE · DERIVED_VIEW · EXPERIMENTAL_OUTPUT.

There is exactly one promotion path in the entire engine:
`CREATIVE_PROPOSAL → FOUNDER_APPROVED_CANON`, and only with an approval that
carries actor=FOUNDER, a decision id, a timestamp and a source reference. Every
other transition throws. A player timeline can never become canon. Generated
output can never become canon. An unrecognised class is treated as
EXPERIMENTAL_OUTPUT, never as canon. MASTER_CANON is read-only to the running
game: the game may read the work, never rewrite it.

## Player timelines
A child's run is a PLAYER_TIMELINE: durable, theirs, sibling-invisible.
Knowledge earned by choices gates later choices, so a closed option is a real
consequence rather than a hidden one — the UI shows it closed instead of
pretending it was never there. Endings must be *earned*: eligibility comes from
knowledge, and claiming an unearned ending is refused. Finishing grants a
badge and **zero stars** — a story is a memory, not a payout. Replay creates a
NEW telling; the earlier one is never overwritten.

## Versioning
A telling records the graph version it was told under. If the graph moves, the
engine refuses to continue that telling and the save refuses to load it, rather
than silently reinterpreting a child's old choice ids as new ones.

## Reachability (§69)
The engine computes, for any work: scenes, authored paths, endings, unreachable
endings and dangling choices. An unreachable ending is content nobody can ever
see; a choice that leads nowhere is a broken promise. Both must be empty.
Fixture work: 3 scenes, 4 authored paths, 3 endings, 0 unreachable, 0 dangling.

## The trilogy
Mystery Agency York · The Last Beach · From Earth to Space exist as MASTER_CANON
**slots** with `content_status: AWAITING_FOUNDER_SOURCE`. No screenplay, beat
sheet or character material was supplied to this build, so the engine holds the
shape and refuses to start them, saying so in plain words. The machinery is
proven instead by an unrelated fixture work that no child ever sees.
