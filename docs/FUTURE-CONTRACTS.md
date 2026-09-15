# WAVES 39/40/41 — FUTURE BOUNDARY CONTRACTS (specification only; nothing active)

## 39 — REAL MULTIPLAYER (status: BLOCKED_EXTERNAL, no provider chosen)
Adapter boundary only. Required semantics when a genuine backend arrives:
server-authoritative identity/session/action/state; the client is an untrusted
presentation+input endpoint; presence heartbeat with expiry (never inferred);
reconnect replays canonical state, never client claims; every action carries an
idempotency key (the existing grant_id pattern generalises); message ordering
per-session monotonic with version fields; rate/size bounds; parent policy and
block/revoke propagate as authority events, not UI hints; evidence stays
intent-level. Provider-specific code must live outside canonical world logic.
NOTHING in this build talks to a network. Synthetic harness != networking.

## 40 — 3D / RENDERING ADAPTER (status: DEFERRED)
Canonical world state must remain independent of any renderer. Adapter surfaces:
avatar animation (driven by canonical pose/emote already), locomotion
(spot graph → transform interpolation), interaction targets (object registry →
colliders), camera, spatial audio (existing sound_hook labels), environment
(worldtime phase/weather), VFX. The renderer NEVER becomes a source of
progression. The premium Captain Commander identity is not substituted by a
generic mascot; current art remains labeled builder_dev_art.

## 41 — REALITY BRIDGE (status: AR/VR DEFERRED, LOCATION/CAMERA OFF)
Lion Quest stays architecturally separate. The same governed lion identity may
later bridge outward, but presentation never creates new authority. Frozen
safety law (LOCATION-SAFETY-CONTRACT.md): no public precise child location, no
home/school/routine exposure, guardian authority required, minimum data,
safe-zone proximity proofs rather than coordinates. Collection must never become
randomized paid acquisition. No activation in this programme.
