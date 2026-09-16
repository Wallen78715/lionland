# LL-SUPERBUILD WAVE 5 — FINAL CHECKPOINT
Everything since the Wave 5 mid-checkpoint (v9.6.0).

## Findings
| # | What | Status |
|---|---|---|
| 26 | `something_made` read a shape the engine never writes | REPAIRED |
| 27 | `friends:'NONE'` — the strictest setting was the loosest | REPAIRED |
| 28 | the `events` guardian control had no consumer at all | REPAIRED |

27 and 28 came from one sweep that asked: **for each declared policy value, who
consumes it, and does that consumer handle every member?** With FINDING 23 that
makes three of one family — a control offered to a guardian that did not do what
it said. A guardian control that does not bind is worse than no control, because
it tells a parent they made a choice they did not make.

## Two cross-cutting floors
- **NO COERCION** — the world never pressures a child.
- **TRUTHFULNESS** — the world never lies to a child.

Both derive their scope from the repository, so a new engine falls under both
automatically. See `docs/THE-TWO-FLOORS.md`.

## Coverage became invariant, not diligence
Populations are now derived from the product's own tables, so nothing can be
added without being exercised:
- every OPEN zone is entered by the canonical journey
- every inhabitant is met, where and **when** they actually are
- every declared item is proven earnable
- every spot carrying an action is walked to (doors and gates named as exempt)
- every world fact can be driven **true** through play
- every Captain capability is requested by the client
- every guardian control binds, or is **named vacuous with its reason**
- every guest language is covered by every preset

Each of these was written after finding something it would have caught: the
Captain Stage and Knowledge Tower were reachable and unvisited for waves; eight
of nine residents had never been greeted; the History Hall's "What is known, and
how" had a button no test ever pressed.

## What was found by looking, not by scanning
The island tidepool, the evidence table, the Captain Stage, the six-floor tower
climb, three dead or unbound guardian controls, two dead predicates. **Four
static scans produced false positives; the behavioural method produced every real
finding.** When they disagreed, the playthrough won.

## Verified at this checkpoint
- Gate: GATE_GREEN ×3 · **597 tests · 109 batteries** · 11 findings, **0 open**
- Clean-room restore **from the archive alone**: manifest 65/65, restores to the
  exact commit, isolated gate green
- Base Camp `84d4787`: **untouched throughout**

## Truth ceiling, unchanged
Not production ready. Not child tested. Not independently audited. No durable
persistence. No real networking. No production Captain asset. The two floors
assert two narrow properties; they do not make the product safe.
