# Known Limitations (honest, current)
- Single-process platform; no live multiplayer infrastructure (BLOCKED_EXTERNAL §089).
  Social spaces run with SYNTHETIC demo players, labeled as such (§036, §060).
- Captain dialogue is a governed scripted interaction contract; no live AI provider
  (BLOCKED_EXTERNAL). Architecture ready for future governed AI (§010).
- Translation: language bridge pipeline with deterministic stub translator; real
  translation provider BLOCKED_EXTERNAL (§013).
- No production identity provider, no legal/privacy review, no external validation
  of educational effectiveness (§077, §078).
- Persistence is file-based event log + snapshots (D-002), not a managed database.
- Mutation survivor (§067 reachability): worldgraph AGE_BAND_NOT_PERMITTED guard is
  currently unreachable via enterZone because every OPEN zone admits all bands; it
  guards future band-restricted zones. Recorded, not silently excluded (§092).

- 002D journeys assume Captain may begin a path from any square spot; if he starts mid-path (e.g. at the telescope after a previous journey), advance() snaps to path step 1 (spot_fountain). Cosmetically discontinuous, authority-correct. Fix candidate: nearest-path-entry routing.
- 002E cosmetic: Lumen sprite can overlap the player avatar at shared spots (e.g. spot_machine); offset tuning deferred.
