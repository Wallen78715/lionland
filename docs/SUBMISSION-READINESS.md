# SUBMISSION-READINESS MATRIX (LL-CONSOLE-001)
"Ready for submission preparation" is not "submitted" and not "accepted".
Nothing below has been seen by any platform holder.

| Area | Built and builder-verified | External gate that remains |
|---|---|---|
| Platform-neutral game core | world authority is engine-side and renderer-independent | — |
| Controller-first input | 11 canonical actions, deadzone, repeat suppression, device-agnostic focus ring, disconnect pauses | real controller HID testing on dev hardware |
| Save / load / migration | versioned checksummed envelope, forward migrations, per-user binding, sealed sessions, conflict surfaced | platform save API + cloud save service |
| Suspend / resume / sign-out | lifecycle state machine; suspend advances nothing; sign-out ends the world session | platform lifecycle callbacks on dev kit |
| Achievements / trophies | adapter that MIRRORS canonical badges and cannot mint them | platform trophy/achievement service + definitions approved |
| Entitlements / DLC / commerce | contract only; nothing owned; REAL_MONEY=OFF | store contract, tax/legal, age-appropriate commerce review |
| Networking / multiplayer | none; synthetic participants only | real backend + platform network certification |
| Accessibility | discrete untimed non-pointer journeys, colour-independent state, reduced motion | platform accessibility requirement checklists |
| Child safety authority | parent authority, no free text, block/report, transient death | platform family-controls integration + policy review |
| Ratings | content dossier drafted (see RATINGS-DOSSIER.md) | IARC/ESRB/PEGI submission |
| Build/packaging | one-command build, clean-room archive, SHA-256 manifest | platform build target + signing |

**Per-platform activation checklist** (§59) — every item is external and unmet:
- **PlayStation**: partner account · authorized SDK + dev kit · TRC pass · age rating · store contract
- **Xbox**: partner account · GDK + dev kit · XR pass · age rating · store contract
- **Nintendo**: developer authorization · NintendoSDK + dev kit · lotcheck pass · age rating · store contract
- **PC**: store account if published · signing certificate · rating where required

**Certification status: NONE.** Not PlayStation certified, not Xbox certified,
not Nintendo certified, not approved for any store, not submitted.
