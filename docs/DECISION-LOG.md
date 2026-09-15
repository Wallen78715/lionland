# Builder Decision Log (§086 — routine engineering, builder-decided)
D-001 Stack: pure Node.js 22, built-ins only. Rationale: clean-room restorable,
      zero supply chain, matches handoff discipline proven on CyberKidz/HealthKidz.
D-002 Persistence M0: append-only JSONL event log + in-memory materialized state,
      snapshot/reload proven at restart. A production DB is a later-wave/external
      concern; claims stay within builder truth ceiling.
D-003 IDs: crypto.randomUUID, prefixed per entity (sub_, ply_, ses_, msn_, zon_...).
D-004 Time: injected clock interface everywhere; wall-clock only at the edge (§040).
D-005 Age bands (policy config, NOT legal claims, §008/§078): EARLY(4-6),
      MIDDLE(7-9), OLDER(10-12). Configurable data, no statutory assertions.
D-006 Canonical directive: LL-MEGA-001 CANONICAL V2 (uploaded .docx, hash in
      programme/PROVENANCE.sha256) supersedes the earlier pasted V1. Normalized
      diff: single wording change in §095 (reviewer "challenges" vs "attacks").
      No architectural impact; build continues unchanged.
D-007 RC1 superseded by RC2: clean-room restore proof exposed a harness defect —
      census.js wrote a timestamped file into the tracked tree, dirtying any
      verify run (gate RED on restored clones). Fix: census output path is now a
      parameter; verify.sh writes census to /tmp. RC1 tag left intact, unshipped.
