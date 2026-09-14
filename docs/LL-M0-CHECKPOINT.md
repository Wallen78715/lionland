# LL-M0 — FOUNDING ARCHITECTURE CHECKPOINT (§085)
Programme: LL-MEGA-001 CANONICAL V2 · Builder: OPUS · Status: GATE_GREEN

## Measured repository state
See evidence/census.json (machine-derived, §080). 13/13 tests green, repo clean.

## Chosen stack
Pure Node.js 22, built-ins only (D-001). Event-sourced canonical store, JSONL log,
single-writer lock (§082), replay-proven restart (§055).

## Architecture & trust boundaries
docs/ARCHITECTURE.md. Identity layered subject→player→avatar (§006); parent
authority server-enforced (§007/§051); policy data-driven (§008/§012/§024);
canonical events (§047); minimized evidence (§048/§075).

## Canonical entities & world graph
world/world-graph.json — 14 zones, 3 OPEN (Lion Gate, Captain Square, Lion Café)
+ Math Mountain OPEN for first mission; 10 honestly COMING_SOON. Map status
derives from canonical state; LOCKED means locked (§038).

## Registries
registry/capabilities.json — 30 capabilities, each exactly one §090 status:
14 implemented/limited (BUILDER_VERIFIED), 7 BLOCKED_EXTERNAL, 4 REJECTED
(firewalls §027–§031), 5 DEFERRED_BY_ARCHITECTURE. registry/stores.json — 10
stores with writer/readers/purpose/retention/authority (§045).

## Initial threat/safety model
Untrusted: child client, parent transport, all content, client clocks. Enforced
at boundary: guardian link required for play, zone access, communication modes,
friend approval (receiver's parent), session termination, catalog-only avatar
input. Explicit safety states incl. UNKNOWN (§024).

## Test & mutation strategy
node:test batteries; every MUST NOT as forbidden-state invariant (§050) with
negative controls (§068); composed cross-module journey (§071); isolated tmp
roots (§053). Mutation programme: Wave 24 (deferred, declared).

## First playable plan
Wave 26 target: polished child-facing HTML experience + distinct parent surface
(§088) driving THIS engine — no faked backend behavior. Journey per §036 already
proven at engine level (test/journey.test.js).

## Open Founder decisions
docs/FOUNDER-REGISTER.md — F-001 Captain assets, F-002 zone-name canon,
F-003 real-money (OFF), F-004 external providers, F-005 country/culture policy.
None block the next waves.

## Blocked external dependencies (§089)
Live multiplayer, governed AI, translation, identity/moderation/payment
providers, Captain TV, legal/privacy review, educational validation — all
declared, none fabricated.

## Truth ceiling (§096)
FOUNDATIONAL LION LAND PLATFORM · BUILDER-VERIFIED · NOT production/certified/
audited/validated.
