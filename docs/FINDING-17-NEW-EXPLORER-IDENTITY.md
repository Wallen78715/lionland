# FINDING 17 — newExplorer leaves the previous child's session addressable
**Campaign:** 10 (quiet-soak / adversarial observation, Founder-authorized)
**Status:** CLASSIFIED — NOT REPAIRED. Repair requires separate authorization.
**Class:** identity substitution at the client (child-facing)
**Severity:** high — actions on one screen mutate a different child's world

## Reproduction (exact)
1. Create a child ("Nova") and enter the world.
2. Press "new explorer" WITHOUT first switching explorers.
3. Observe: `app.subject_id` and `app.player_id` are cleared; `app.session_id`
   still points at Nova's LIVE session.
4. Press any world action, e.g. `ui.goZone('zon_lion_cafe')`.
5. Nova's session moves: `zon_lion_gate` -> `zon_lion_cafe`, while the screen
   shows the new-lion studio and the client believes no child is present.

## Why the campaign did not catch it unaided
The quiet-soak sequence always calls `switchExplorer()` before creating a child,
and `switchExplorer()` WAS fixed in finding 9 to clear every child-scoped field
including the session. `newExplorer()` was never given the same treatment. The
defect therefore lives on the path a child takes when they tap "make a new lion"
directly from the opening screen while a session is still live — a path the
generated sequence never produced. It was found by manual probing alongside the
campaign, which is a legitimate campaign result, not a substitute for one.

## Relationship to finding 9
Same family, different door. Finding 9 was presentation leakage across a switch
(name, lion, flag, chosen friend, help panel). This is worse: it is not what the
next child SEES, it is what the next child's presses DO — they reach the
previous child's world.

## Detection power
The campaign's `identity_substitution` probe fires correctly on this state
(`session.player_id !== app.player_id`). The probe was never wrong; the sequence
simply never visited the state. This is an argument for path coverage alongside
invariant strength, and it is recorded rather than smoothed over.

## Adjudication consequence
Per the Founder's closure rule: a real defect appeared, so the closure streak
returns to ZERO. Campaigns 7 and 8 remain clean in the record; campaigns 9 and
10 both found genuine defects. CLIENT REALITY remains NOT CLOSED.
