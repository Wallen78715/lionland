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

- ~~002D mid-path journey snap~~ RETIRED by 002E BFS routing + 002H rhythm (Captain re-homes canonically on square entry).
- 002E cosmetic: Lumen sprite can overlap the player avatar at shared spots (e.g. spot_machine); offset tuning deferred.
- 002H world time: one world day = 24 real minutes (demo rhythm, documented in worldtime.js). Phases/weather are cosmetic only — mutation-tested to never gate content.
- W36 harness self-guard added: the gate now refuses to pass if any test/*.test.js exists but is unwired (prevents silent battery-population shrinkage). Found one real instance at the social-wave commit (77 vs 81).
