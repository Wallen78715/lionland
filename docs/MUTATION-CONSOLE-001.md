# MUTATION — LL-CONSOLE-001 (platform seams)
Anchor-asserted, syntax-checked, byte-deltas recorded, originals restored.

17 semantic attacks: achievement mints progression · entitlement unlocks content
· console target available without SDK · readiness claims certification ·
simulator loses its synthetic label · UNKNOWN entitlement becomes owned · save
accepts wrong user · corrupt save loaded · future-version save opened · saves
stop sealing sessions · cloud conflict auto-resolved · suspended game can act ·
illegal lifecycle transitions · sign-out keeps the world session · analog drift
becomes movement · button spam repeats · disconnected controller acts.

Round 1: 14 KILLED, 3 SURVIVED. All three survivors were evidence gaps — the
LOCAL entitlement path was never asserted, and lifecycle legality and sign-out
were only exercised incidentally inside journeys rather than asserted directly.
Final: **17/17 KILLED**. Cumulative recorded attacks: 181.

## DEFECT FOUND AND FIXED DURING THIS PROGRAMME
A save written mid-play stored its live session verbatim, so loading replayed
the session back into existence — the child returned "present" in a cafe they
had left, with travel and co-op state resurrected. Saving now SEALS every open
session (ENDED_AT_SAVE), so the transient-death reducer clears presence, travel,
co-op and expression on load, and a loaded world has no live session until the
player enters again. A mutant now keeps the seal load-bearing.
