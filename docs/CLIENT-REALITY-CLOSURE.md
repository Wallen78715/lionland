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

## Status: NOT CLOSED
Campaign 7 is the first clean result. One clean campaign is not "several".

Two caveats recorded rather than argued away:

1. **Repairs have generated their own defects.** Campaign 6 found
   INVALID_POLICY_VALUE leaking raw to children — an error introduced by the
   campaign-4 repair. A clean campaign run immediately after repairs is
   therefore weaker evidence than a clean campaign run after a quiet period.
2. **Campaign 7 made no repairs**, which is what makes its result meaningful at
   all. Future campaigns should preserve that separation: observe, then repair,
   then re-observe with a different technique.

## Techniques not yet attempted
Persisted-state corruption (the client persists nothing, so this needs the
engine save path driven through a client that uses it), concurrent multi-context
(two clients, one store), and long-soak (hours of simulated play).
