# FINDING 31 — guardian controls a guardian cannot reach
**Campaign:** W6 (LL-SUPERBUILD Wave 6, guardian surface audit)
**Status:** REPAIRED. Regression: test/guardian-surface.test.js.
**Class:** guardian authority — capability exists, no route to it
**Severity:** HIGH. A parent could not switch chat off.

## What was true
Every surface examined in this programme had been child-facing. The Parents tab
had never been audited at all.

`parentAuthority.POLICY_VALUES` declares five communication settings. **The
Parents tab offered three.** The two missing were `PRESETS_AND_PHRASES` and —
the one that matters — **`OFF`**.

    declared : OFF, EMOTES_ONLY, PRESETS_ONLY, PRESETS_AND_PHRASES, STRUCTURED_MESSAGES
    offered  :      EMOTES_ONLY, PRESETS_ONLY,                      STRUCTURED_MESSAGES

A parent who wanted their child not to chat at all **had no way to say so.** The
engine honoured `OFF` correctly — FINDING 23 made sure of that — and no parent
could select it.

Three further declared controls had no widget at all: `social`, `events` and
`friends`. The `events` control is the one repaired in FINDING 28 two slices
earlier: the engine now enforces it and the guardian still could not set it.

## This is FINDING 22's shape, for parents
FINDING 22 was zones a child could not reach. This is controls a guardian cannot
reach. Both are capability without a route, and both hid for the same reason:
**everything was verified by calling the engine directly, where the control
works.** Nobody drove the parent's screen.

## The repair
The Parents tab now offers every declared communication value including OFF, and
carries switches for `social`, `events` and `friends`. `purchases` is deliberately
not offered — there is no purchase path anywhere and a switch for nothing would
be its own small untruth.

## The standing invariant
A battery now derives the parent's controls from `POLICY_VALUES` and fails if a
declared control has no route, or a declared value cannot be chosen — unless it is
named vacuous with its reason, exactly as the policy-binding floor already
requires of the engine side.

**A control that only the engine can honour is not a control a parent has.**
