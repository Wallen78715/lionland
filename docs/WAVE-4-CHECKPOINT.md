# LL-SUPERBUILD WAVE 4 — CHECKPOINT
Captain + the age layer.

## What changed for a child
Captain now speaks to **the child in front of him**, across all five of his
capabilities:

| | age 5 | age 11 |
|---|---|---|
| greeting | "Hello, little lion!" | "Big adventures are waiting for you." |
| guidance | "Let us go to Captain Square and see what we can do!" | "the world map shows everything that is open today" |
| mission brief | "Can you help me count the stars on Math Mountain?" | "First mission: the Star Bridge. Solve it and earn your explorer badge." |
| safety | "If anything feels wrong, press the paw button and I will help." | "The paw button gets you help any time — blocking, reporting, or a grown-up." |

**Every one of those lines already existed.** The client asked for two of five
capabilities and discarded the band-aware text of the ones it did ask for.

## The safety ordering
When a child presses the paw button, the authoritative report is filed and
confirmed **first and unconditionally**. Captain's reassurance follows, in its
own guard. A battery proves a *failing* Captain cannot suppress the confirmation:
**a comforting voice must never stand in place of the action that protects a
child.**

## Three mistakes of mine, all caught before release
- I first wired GUIDANCE **inside** the block calling `captainPresence.invite`,
  so when the presence engine threw, a child asking where to go got nothing.
- My first age-coverage instrument was a word-match and reported `reading` and
  `navigation` as implemented. They are not. Same lesson as the depth matrix.
- The FINDING 25 regression greeted the busker in Captain Square — but the busker
  is at the Captain Stage in the evening, so the test passed when written and
  failed hours later. **Third time that flake has appeared in my batteries.** The
  engine has always accepted an injected `now`; only my tests assumed the clock.

## Measured
- Captain capabilities reachable: **2 of 5 → 5 of 5**, enforced by battery
- Mutation: **6/6 killed**, including the memory line masking the band greeting,
  the safety companion replacing the report, and guidance regaining its
  dependency on the presence engine
- Gate: GATE_GREEN ×3 · 531 tests · 100 batteries · 0 open findings
- Base Camp `84d4787`: **untouched**

## The boundary, stated
Lion Land differentiates **Captain's voice, communication tier, physical routines
and zone eligibility** by band. It does **not** differentiate mission complexity,
reading load, navigation style or parent involvement — all four declared in the
band record, all four read by nothing. That is roughly half of what the policy
promises, and closing it is product design rather than wiring.

## The class this wave closed
Four times: real, age-aware engine content the client threw away — the Lumen
reaction, the silent voyage home, the band greeting, the safety companion. A
battery now requires the client to request every capability the engine declares,
so a band-aware voice cannot go silent again unnoticed.
