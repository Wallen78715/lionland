# WAVE 38/44 — CAPABILITY REGISTRY & COMPLETION MATRIX (LL-METAVERSE-001)
Every capability ends in exactly one status. No "later" bucket.

## IMPLEMENTED_AND_BUILDER_VERIFIED
spatial movement (walk/run/stop + BFS routing) · canonical interaction spine
(closed verb registry, uniform refusals, child-safe lines) · INSPECT on every
registered object · expression (8 emotes, sit/stand; enum-only) · interactive
object universe (18 interactive, censused) · Captain presence, knowledge
boundaries, journeys, daily rhythm · companion ecology (Lumen, Coral;
config-driven, no name-hardcoded authority) · collection & discovery ·
adventure engine + The Secret of the Starlight · travel + The Wavesong ·
expedition + The Island of Whispers · Health Garden (care-driven growth) ·
world time/weather/ambient (cosmetic, non-authoritative — proven) · social
presence with explicit participant classes · governed communication pipeline ·
Language Bridge (6 presets x 6 languages + explicit failure state) ·
friendship states incl. block/revoke · co-op engine + The Lion Café Band ·
synthetic shared-world harness (2/3/8) · world events (anti-FOMO lantern) ·
inventory (badge-derived ownership) · Creator Workshop (closed vocabulary) ·
parent authority (play/social/communication tiers, mid-session biting,
guardian-scoped) · persistence/replay/restart semantics · multi-child isolation
(4 children, 2 guardians) · event-log hostility handling.

## IMPLEMENTED_WITH_LIMITATION
- Rendering is 2D SVG in one HTML page; there is no 3D engine. Spatial feel is
  node/path + scene composition, never described as an open world.
- Locomotion is spot-to-spot along a navigation graph, not free-roam physics.
- Synthetic participants are deterministic scripted world characters, not AI.
- Audio: hooks and labels only; no assets ship (AUDIO-CONTRACT.md).
- Accessibility: structural + behavioural coverage proven at the engine and
  reduced-motion level; no assistive-technology lab testing has been done.

## BLOCKED_EXTERNAL
REAL_MULTIPLAYER · PRODUCTION_3D_CAPTAIN_ASSET (F-001) · PRODUCTION_AUTH ·
REAL_CHILD_ACCOUNTS · REAL_CHILD_DATA · production voice assets.

## DEFERRED_BY_ARCHITECTURE
AR · VR · GPS (OFF) · CAMERA (OFF) · REAL_MONEY (OFF) · cross-system federation
(CyberKidz/HealthKidz/Captain TV/Hollywood Zero/Cinematic Mind/Whitebox).

## REJECTED (deliberately never built)
unrestricted child free text · global child search · follower/friend counts ·
popularity or beauty ranking · streaks and FOMO windows · loot boxes and
randomized paid acquisition · behavioural dossiers · location sharing.

## NOT_APPLICABLE
server infrastructure, CDN, analytics pipelines — no backend exists in this build.

---

# CORRECTION — recorded at the opening of LL-METAVERSE-002
This section CORRECTS the matrix above. The original text is deliberately left
intact: evidence is amended by addition, never by rewriting the record to
pretend a gap never existed.

At the v0.3.0 freeze (a4f0bcf) the following four areas were listed under
IMPLEMENTED_AND_BUILDER_VERIFIED, or implied complete by the programme report.
Their ACTUAL status at v0.3.0 was:

| Area | Claimed at v0.3.0 | Actual status at v0.3.0 |
|---|---|---|
| W16 learning-by-doing expansion | implied complete | INHERITED_UNCHANGED — educational surfaces carried over from earlier programmes; no quiz-to-world-action conversion pass was performed |
| W17 quest system 2.0 | implied complete | NOT_GENERALIZED — the 002E adventure engine was never abstracted into a reusable quest graph with prerequisites, branching and versioning |
| W18 travel & vehicles 2.0 | implied complete | PARTIAL — travel/expedition authority is sound and mutation-tested, but deck presence, disembarkation and a generalized vehicle contract were absent |
| W24 safety engine & child help paths | implied complete | PARTIAL — the refusal envelope with child-appropriate lines exists; the ALLOWED/RESTRICTED/BLOCKED/REVIEW_REQUIRED/UNKNOWN outcome model and child-facing help/report/block flows were inherited, not deepened |

v0.3.0 (a4f0bcf) therefore remains a legitimate historical builder checkpoint
and is NOT the candidate for independent review. LL-METAVERSE-002 closes these
four areas and produces the candidate that goes forward.

## STATUS AFTER LL-METAVERSE-002 (second correction, again by addition)
| Area | Status now |
|---|---|
| W16 learning-by-doing | IMPLEMENTED_AND_BUILDER_VERIFIED — PREDICT -> ACT -> OBSERVE across maths (bridge), science (prism, carrying its SIMPLIFIED_MODEL label), nature (garden) and geography (bearing). Closed option sets; guessing grants and costs nothing; predictions are session-transient. LIMITATION: synthetic battery completion is NOT evidence of educational efficacy and is never described as such. |
| W17 quest system 2.0 | IMPLEMENTED_AND_BUILDER_VERIFIED — reusable quest graph (identity, availability, prerequisites, stage prerequisites, branching, retry, evidence, completion, deterministic reward, versioning, provenance). The Secret of the Starlight is PROJECTED through it with the 002E adventure engine still the sole authority: no migration, no behaviour change. Branching proven by a SYNTHETIC_FIXTURE quest that never appears in a child's catalogue. |
| W18 travel & vehicles 2.0 | IMPLEMENTED_AND_BUILDER_VERIFIED — generalized vehicle contract, deck presence with real deck spots, deck free-play that pays nothing, steering that requires standing at the wheel, passenger bound at boarding, canonical disembarkation, separated vehicle view. LIMITATION: one vehicle exists; no new vehicles were invented merely to demonstrate generality. |
| W24 safety engine & help paths | IMPLEMENTED_AND_BUILDER_VERIFIED — kind-first classification (ordinary gameplay refusal / policy restriction / safety block / uncertainty / review required / technical failure) with outcomes applied only where they belong; WHY CAN'T I and WHAT CAN I DO INSTEAD for every refusal including the unmapped fallback; HELP topics; BLOCK that now bites messaging AND co-op; REPORT recorded locally with delivered_externally:false. EXTERNAL HANDOFF: BLOCKED_EXTERNAL — no external moderation or human review service exists in this build and nothing is ever presented as delivered to one. |
