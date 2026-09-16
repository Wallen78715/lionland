# FINDING 30 — every access refusal said "walk through Lion Gate first"
**Campaign:** W6 (LL-SUPERBUILD Wave 6, error-message audit)
**Status:** REPAIRED. Regression: test/world-reachability.test.js.
**Class:** truthfulness — one message for several distinct causes
**Severity:** LOW for safety, real for honesty and for play

## What was true
    if (m.includes('ACCESS_REQUIREMENT')) return 'Walk through Lion Gate first!';

Zones declare their own access requirements. Thirteen need `entered_gate`. The
Island of Whispers needs **`expedition_arrival`** — you sail there.

A child who tapped the island on the map was told to *walk through Lion Gate* —
which they had already done, and which would never have helped. The one piece of
information that would have helped, **that the island is reached by sea**, was
sitting in the engine's own error text and thrown away:

    ACCESS_REQUIREMENT_NOT_MET: arrive by ship

## Same shape as FINDING 29
One engine error, several distinct causes, one sentence covering them all — and
for at least one cause the sentence is false. 29 was two guardian settings
sharing a message; 30 is thirteen zones and one island sharing a message. **The
audit that found it simply read every branch of the mapper and asked which could
fire for more than one reason.**

## Also repaired: two dead branches
`friendly()` contained duplicated tests for `UNKNOWN_SESSION` / `NO_SESSION` and
for `INVALID_POLICY_VALUE` / `UNKNOWN_POLICY_KEY`. The second of each pair was
unreachable — and for the session pair the two messages **differed**, so somebody
intended two situations to read differently and one of them silently could not.
Dead branches removed and the reachable message kept.

## The repair
The refusal now carries the engine's own reason:

    the island  -> "That island is out at sea. You will need to sail there!"
    everywhere  -> "Walk through Lion Gate first!"

A refusal that tells a child what would actually help is the difference between a
closed door and a direction.
