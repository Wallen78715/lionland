# Lion Land — Founding Architecture (LL-M0)

## Layers
1. CANONICAL STATE (src/core/store.js) — single authoritative in-process store with
   explicit stores registry, versioned records, single-writer discipline (§082),
   snapshot/restore for §055 restart proofs. UI is never the source of truth (§005).
2. DOMAIN MODULES (src/core/*) — worldgraph, identity, parentAuthority, avatar,
   session, captain, communication, socialGraph, mission, moderation, progression.
3. POLICY (src/policy/*) — age bands, communication policy, safety states. Data-driven
   (§008, §012, §024); modules consult policy, never inline rules.
4. CONTRACT LAYER (contracts/*.json) — versioned machine-readable schemas between
   subsystems (§046). Events on a canonical bus (src/core/events.js, §047).
5. INTERFACE (later waves) — child-facing world UI + parent surface, both deriving
   from canonical state. Server-authoritative boundary for authorization (§051).

## Trust boundaries
- Child client: untrusted. Renders derived view state only.
- Parent client: untrusted transport; parent AUTHORITY enforced server-side.
- Content (names, messages, creations): untrusted data, never commands (§072).
- Client clocks: never authoritative (§040).
- AI/translation/moderation providers: BLOCKED_EXTERNAL — interfaces defined,
  nothing fabricated (§089).

## Identity separation (§006)
subject_id (internal, never exposed) → player_id (world-facing) → avatar (lion).
Parent linked to subject, never revealed to other children. Public profile is
purpose-minimized: display name + avatar + optional country flag only.

## Safety spine
Every governed action passes: authority check → policy evaluation → explicit
safety state (§024, UNKNOWN representable) → evidence event (§048, minimized).
Mandatory child-safety policy is non-overridable by any other subsystem (§074).
