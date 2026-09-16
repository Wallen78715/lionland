# FINDING 20 — the guardian daily limit runs on the device clock
**Campaign:** H (temporal adversarial)
**Status:** REPAIRED (Founder-authorized). Monotonic high-water mark of minutes
used held in canonical state; a clock may only ADD to it, an unreadable clock
grants nothing and invents nothing. Regression: test/finding20-clock.test.js.
9 mutants killed, 2 proven equivalent.
**Class:** safety-control bypass (guardian authority)
**Severity:** moderate. A child can extend play past a limit their guardian set.

## Reproduction, corrected
1. A child is 59 minutes into a 60-minute allowance. `minutes_used` = 59.
2. The device clock is wound back (equivalently, the session start now reads as
   in the future).
3. `minutes_used` stays at **59** — it does NOT reset — and the session stays
   ACTIVE. Play continues indefinitely, one minute below the limit.
4. Restore an honest elapsed time and the counter resumes: at 61 minutes the
   session ENDS.

## CORRECTION to the first version of this document
The original text said play continued "with no limit ever reached", which implied
the counter RESETS. It does not. `minutesActive` already keeps a MONOTONIC
HIGH-WATER MARK — `Math.max(held, claimed)` — and treats an unreadable clock as
granting nothing. That mitigation was already in the engine when this finding was
written and I did not notice it, which made the finding read as more severe than
it is.

What remains is real but narrower: **a wound-back clock cannot reduce counted
time, only stop it accruing.** A child cannot win minutes back; they can hold the
counter still while the clock is wrong.

## Why
`wellbeing.checkTimePolicy` computes elapsed minutes as `now - started_at`,
where `now` is `store.clock()`. The Store's default clock is `() => Date.now()`,
and the shipped client constructs `new L.Store(new L.MemoryDriver())` — injecting
nothing. So the guardian's limit is measured by the child's own device clock.

The module's own header reads: *"server-side time policy with injected clock
(client clocks never authoritative)"*. The ENGINE supports that; the shipped
CLIENT does not do it. **The capability exists and is not used — the same shape
as the wellbeing gap in the census, one layer deeper.**

## Why this is not a one-line repair
Making elapsed time tamper-resistant is a DESIGN decision about where time
authority lives, and there are at least three defensible answers:
- a monotonic high-water mark of minutes used, kept in canon, that winding back
  cannot reduce;
- a monotonic browser source (`performance.now()`) for elapsed measurement, with
  wall-clock used only for display;
- accepting device time in a local demo and enforcing properly only once a real
  backend exists.

The third may well be right for a LOCAL DEMO RUNTIME with a synthetic guardian
and no accounts. That is a Founder call about what the product claims, not a
defect I should quietly patch.

## What is NOT affected, and is worth recording as a strength
Garden growth is CARE-DRIVEN, not clock-driven, by explicit design (002H law).
No clock manipulation makes a plant bloom: a child must return and water it.
World phase, weather and ambient life all read the clock but are COSMETIC and
gate nothing — so a hostile clock changes scenery and never permission.
