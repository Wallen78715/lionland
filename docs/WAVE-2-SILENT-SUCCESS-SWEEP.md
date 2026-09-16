# WAVE 2 §032 — SILENT-SUCCESS SWEEP: a negative result, reported as one
**Outcome: the detector is NOT trustworthy and was NOT shipped.**

## What I tried
After finding two real §032 defects by hand — the Lumen discovery that changed
authoritative state and said nothing, and the voyage home that succeeded in
silence — I tried to build a detector for the whole class: find every client
handler that calls the engine and says nothing on its success path.

## What it reported
Two handlers: `thisIsMyLion` and `goZone`.

## Both are false positives, for two DIFFERENT reasons
1. **`goZone` speaks.** It sets `app.screen` and walks the child to a spot. My
   detector sliced the "success path" as everything between the first `try{` and
   the first `}catch`. `goZone` opens with a small guarded `leaveVenue` call, so
   the slice captured only that guard and never reached the real body.
2. **`thisIsMyLion` delegates.** It calls `ui.enterWorld()`, which performs the
   perception. The detector does not follow calls into other handlers.

## And it would have missed the bug that motivated it
The Lumen handler set `app.discPanel='done'` on success. My check counts that as
speaking. **The detector would not have caught the defect it was built to catch.**

## Decision
Not shipped. A detector that produces two false positives and misses its
motivating case would add noise to the gate and invite exactly the failure this
programme keeps guarding against: trusting an instrument more than the thing it
measures.

The two real §032 defects were found by **driving the journey and watching what a
child is told** — and that remains the method that works. Recorded here so the
next attempt starts from a known dead end rather than repeating it.

**Related precedent:** the Wave 2 depth matrix also mis-measured two zones
(health garden, isle of whispers) because panel-driven and engine-driven depth
are invisible to a spot-action metric. Same lesson twice in one wave: these
instruments see one channel, and the world speaks through several.
