# FINDING 28 — the `events` guardian control did nothing
**Campaign:** W5 (LL-SUPERBUILD Wave 5, policy-consumer sweep)
**Status:** REPAIRED. Regression: test/loop-events.test.js.
**Class:** guardian authority — a declared control with no consumer
**Severity:** HIGH. A guardian could switch events off and nothing happened.

## What was true
`parentAuthority.POLICY_VALUES` declares `events: [true, false]`. **No module read
it.** A guardian setting `events: false` still had their child offered, joined to,
and carried through The Lion Lantern Moment.

Observed: policy set to false, `joinEvent` succeeded, stage became `JOINED`, and
Captain lifted the lantern as usual.

## Third of its kind — and the shape has now changed once
- **FINDING 23**: `communication` — declared vocabulary, unhandled member, fell
  open to the most permissive tier.
- **FINDING 27**: `friends` — declared vocabulary, unhandled member, strictest
  setting became the loosest.
- **FINDING 28**: `events` — declared control, **no consumer at all**.

23 and 27 were partial handling. This one was *none*. The sweep that found all
three asked the same question: **for each declared policy value, who consumes it,
and does that consumer handle every member?**

## The repair
`worldevents.available()` and `worldevents.join()` now consult the guardian
policy. With events off, nothing is offered and nothing can be joined; the child
is told plainly rather than silently finding an empty square.

**An unset policy still means allowed** — `?? true` — because `events` defaults to
true in the declared values. Only an explicit `false` withdraws it, which is the
unset-versus-unrecognised distinction FINDING 27 established.

## `purchases` — checked, and NOT a finding
`purchases: ['FORBIDDEN']` also has no consumer, but there is no purchase path
anywhere in the product: `COMMERCE.status` is `OFF`, `REAL_MONEY=OFF`, and a
battery already forbids buy/shop/coins/gems language reaching a child. There is
nothing for the control to forbid. Recorded as unenforced-but-vacuous rather than
dressed up as a defect.
