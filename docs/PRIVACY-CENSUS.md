# WAVE 37 — STORED DATA CENSUS (machine-derived from store.js state keys)
Every field, its purpose, its authority, its retention class. Synthetic data only.

| Store | Contains | Class | Purpose | Who may read | Retention |
|---|---|---|---|---|---|
| subjects | synthetic child id, display name, age band | DURABLE | age-appropriate policy | guardian, engine | life of profile |
| players | world player id | DURABLE | separates world identity from subject | engine | life of profile |
| parents / links | guardian id, policy (play, social, communication, friends, purchases, daily_minutes, events) | DURABLE | authority | that guardian only (scope-proven) | life of link |
| sessions | session state, zone, zone_history | SESSION_TRANSIENT | live authority | engine | dies with session |
| avatars | lion appearance choices, equipped slots | DURABLE | embodiment | owning player | life of profile |
| objects / collections / missions / adventures / expeditions / garden / destinations / creations | world progress facts keyed by player | DURABLE | the child's own world | owning player | life of profile |
| progress | stars, badges, grants (idempotency keys) | DURABLE | earned recognition | owning player | life of profile |
| social | pairwise relationship state only | DURABLE | friendship/block authority | the pair | until changed |
| SOCIAL_EVENT payloads | kind + intent label (e.g. GREETING); NEVER message text | DURABLE (minimal) | safety governance | governance | minimal |
| travel / captain / expressions / presence / coop / held / events2 | in-flight world state | SESSION_TRANSIENT | live presentation | engine | deleted by the SESSION_EVENT reducer at session death; replay-proven |
| reports / safety | report category + status | DURABLE (minimal) | help paths | governance | minimal |

## What is deliberately ABSENT — and cannot be added by accident
- No physical location of any kind. No GPS, no IP, no home/school/routine.
- No free text anywhere: communication is closed-enum emotes + catalog presets;
  creations use closed components + a closed title vocabulary. There is no field
  in which a phone number, address, school or handle could be stored, so PII
  minimisation here is ARCHITECTURAL, not a filter claim. (We do NOT claim
  perfect PII detection — we claim the absence of an arbitrary-text channel.)
- No behavioural dossier, popularity score, follower/friend counts, streaks,
  session-duration profiling, or inferred mood/loneliness/personality.
- No message transcripts: social evidence is kind+intent, never content.
- No cross-product identity: HealthKidz/CyberKidz/Captain TV/Hollywood Zero/
  Cinematic Mind/Whitebox data never enters and is never referenced.
- No real child data, no production accounts, no payment data (REAL_MONEY=OFF).
