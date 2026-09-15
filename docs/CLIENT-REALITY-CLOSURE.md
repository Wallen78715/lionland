# CLIENT REALITY CLOSURE — campaign ledger (LL-MAX-001)

EXIT CONDITION: several materially different client campaigns produce no genuine
new seam defect.

| # | Campaign | Technique | Genuine new defects |
|---|---|---|---|
| 1 | Reachability census | static: is each module referenced, tested, bundled, client-reachable? | 2 — guardian time policy unreachable; 11 dead buttons |
| 2 | Golden client journey | execute the shipped client, press buttons on the happy path | 1 severe — transport.js used node:fs inside the browser bundle |
| 3 | Identity & guardian reality | drive controls as a guardian; degrade the runtime | 2 — secure-context dependency; identity collision under weak entropy |
| 4 | Safety & social surfaces | reach the child's own safety channel; every comms mode | 4 — safety unreachable; session/player id defect; policy FAIL-OPEN; screen-level cross-child leak |
| 5 | Protection mutation | attack the guards built by campaigns 1–4 | 4 gaps in my own tests (tested the thing, not its use) |
| 6 | Hostile journey + browser matrix | wrong order, junk arguments, degraded browser | 3 — timer leak; unbounded reduced-motion loop; raw-error passthroughs |
| 7 | Differential | 400 valid presses, client-vs-canon invariants after EVERY step | **0** |
| 8 | Concurrent + long soak | two clients on ONE store; 3000-press sustained run | **0** |

## Status: NOT CLOSED, but the evidence has turned
Campaigns 7 and 8 are both clean, using different techniques, and NEITHER made
any repair. That is two consecutive clean campaigns — the first real evidence
toward the exit condition rather than against it.

It is still not "several" by any confident reading, and campaign 7 ran
immediately after repairs, which weakens it. Campaign 8 ran after a turn with no
product changes at all, which makes it the stronger of the two.

Two caveats recorded rather than argued away:

1. **Repairs have generated their own defects.** Campaign 6 found
   INVALID_POLICY_VALUE leaking raw to children — an error introduced by the
   campaign-4 repair. A clean campaign run immediately after repairs is
   therefore weaker evidence than a clean campaign run after a quiet period.
2. **Campaign 7 made no repairs**, which is what makes its result meaningful at
   all. Future campaigns should preserve that separation: observe, then repair,
   then re-observe with a different technique.

## What campaign 8 proved
Two clients on one world: distinct sessions, neither view drifting onto the
other across sixty alternating steps; a guardian turning play off for one child
leaves the other playing; ending one session leaves the other alive; and five
reports filed in one client are invisible to the other child, both in canon and
through the child's own screen. The long soak ran 3000 presses with no star or
badge decay, never more than one timer alive, no session substitution, and no
unbounded growth in sessions or players.

## Techniques still not attempted
Persisted-state corruption (the client persists nothing, so this needs the
engine save path driven through a client that uses it) and real-duration soak
(this one is press-count, not wall-clock).

## A fixture error worth recording
Campaign 8's first run failed on my own loop arithmetic: the test hardcoded a
final zone that the loop never produced, and blamed the product. Expectations
are now computed from the loop. This is the fourth fixture-premise error in this
programme, and every one has been corrected against the system's real behaviour
rather than by loosening a check.
