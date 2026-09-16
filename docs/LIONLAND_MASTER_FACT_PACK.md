> **HISTORICAL SNAPSHOT — derived at 27a4c01.** Lion Land has changed substantially since. These figures describe the world as it was at that commit and must not be read as current. Current counts come from `openworld/reach.js` and `tools/evidence.js`.

# LION LAND — MASTER FACT PACK (LL-STATUS-001)
Repository-derived. Observational: no product code was modified.

**HEAD** 27a4c01 · tree d146ae6 · worktree CLEAN · 84 tags
**Gate** GATE_GREEN · 421 tests · 83 batteries
**Frozen candidate 294ffaa** INTACT (tree-identical to lionland-v0.4.0-metaverse-candidate)
**CLIENT REALITY-001** CLOSED at 27a4c01 (Founder-adjudicated)

---

## CORRECTIONS TO NUMBERS I PREVIOUSLY SUPPLIED

I offered four figures informally before this census. Three were wrong. They were
produced by grep and by a loose heuristic, not by a call graph.

| Figure | I said | Derived truth | Why I was wrong |
|---|---|---|---|
| Engine modules | 97 | **100** | earlier count omitted `src/policy` and `world` |
| Client-reachable modules | 62 | **48** | old heuristic matched a module's NAME anywhere in the client, not a call |
| Architecture-only | 33 | **52** (14 bundled-unreachable + 38 not bundled) | the old split had no category for "shipped but unreachable" |
| Trilogy slots awaiting source | 6 | **3** | grep counted occurrences of the marker, not distinct slots |
| History-era slots awaiting source | 4 | **3** | same |
| Zones open / coming soon | 14 / 1 | **14 / 1 — CONFIRMED** | — |

A fifth defect in my own census surfaced mid-derivation: four basenames are
duplicated across areas (`captain`, `communication`, `history`, `safety`), and
matching by basename mapped `L.safety` to the wrong file, reporting the child
safety engine as unreachable. Fixed by mapping bundle keys to exact paths.

---

## §4 ENGINE → CLIENT GAP (the central number)

100 modules. Reachability derived by resolving bundle export keys to exact files,
finding which keys the client actually calls (`L.key.` or `new L.key(`), then
walking `require` edges transitively.

| Class | Count | Meaning |
|---|---|---|
| DIRECT | 41 | the client calls it |
| TRANSITIVE | 7 | reached through a module the client calls |
| **CLIENT_REACHABLE** | **48** | a child's actions can reach this code |
| BUNDLED_UNREACHABLE | 14 | shipped into the browser with no path to it |
| NOT_BUNDLED | 38 | never shipped to the client |

**Shipped but unreachable (14):** coop, interaction, inventory, langbridge, npcs,
ocean, quest, reality-bridge, socialGraph, transport, workshop, worldevents,
plus `src/core/communication.js` and `src/policy/safety.js`.

**Never shipped (38):** the entire `xlab/` experiment set (16), `openworld/`
audit instruments (8), `platform/` (7), `creation/` (2), `story/` machinery (3),
and two core modules (characters, events).

See `LIONLAND_SURFACING_ANALYSIS.md` for which of these should be surfaced and
which are correctly non-client.

### A third defect in my own census, found mid-derivation
The bundle contains a NESTED `policy: { … }` block. A flat key regex let
`policy.safety` overwrite `safety`, and the census reported the **child safety
engine as unreachable**. It is DIRECT. Fixed with a nested-aware parser. This is
the third instrument defect in this census — after duplicate-basename matching
and constructor-style exports — and all three had the same shape: a checker that
looked right and measured the wrong thing. The headline 48/100 survived all three
corrections unchanged; the composition beneath it did not.

**52 of 100 modules cannot be reached by a child today.** That is not a defect —
much of it is deliberately experimental or architectural — but it is the true
size of the gap between the engine and the experience.

---

## §3 WORLD / ZONE CENSUS — and FINDING 22

15 zones: **14 OPEN, 1 COMING_SOON** (confirmed).

**Of the 14 OPEN zones, a child can reach 7.** Six via literal buttons, plus
`zon_lion_gate` via the arrival sequence.

Seven OPEN zones have no child-reachable route: knowledge_tower, history_hall,
mission_hq, captain_stage, creator_workshop, movement_arena, isle_whispers.
The world map lists them as `AVAILABLE`; `mapGo` navigates only on `OPEN` or
`DISCOVERED`, so tapping them tells the child *"…is locked right now."*

Recorded as **FINDING 22** (docs/FINDING-22-ZONES-UNREACHABLE.md). Not repaired.

Every campaign in CLIENT REALITY-001 navigated by calling `ui.goZone(zone)`
directly. None asked whether a child could arrive at that call.

---

## §5 CHILD JOURNEY — deepest currently executable path

REAL CLIENT PATH, end to end: launch → studio → name and age (validated) → lion
appearance and flag → identity minted → session → arrival at Lion Gate → open the
gate → Captain Square → café (synthetic guests, preset speech) → Math Mountain →
Star Bridge puzzle → Health Garden (plant, water, harvest) → World Explorer →
Adventure Harbor → help and report → guardian controls → session end.

ENGINE ONLY (proven, not child-reachable): all five High Halls, Island of
Whispers, Movement Arena, transport network, ocean, NPC society, co-op.

---

## §6 CAPTAIN — separated

| Layer | State |
|---|---|
| System Captain authority | BUILT, CLIENT_REACHABLE, tested |
| Captain NPC presence + dialogue | BUILT, CLIENT_REACHABLE (square, follow, talk) |
| Captain guidance / recommendation | BUILT, CLIENT_REACHABLE |
| Captain memory | BUILT, bundled, no reachable call path |
| Embodied Captain intelligence (xlab) | EXPERIMENT, attacked, NOT_BUNDLED |
| Captain animation / voice | NOT IMPLEMENTED |
| Production 3D asset (Goodbye Kansas) | EXTERNAL DEPENDENCY — the client shows placeholder SVG art labelled "development art" |
| Captain live AI / external runtime | NOT IMPLEMENTED |

---

## §17 PERSISTENCE — unchanged and not softened

**CLIENT PERSISTENCE: NOT IMPLEMENTED / NOT CLAIMED / NOT AUDITED AT CLIENT LEVEL.**
The shipped client runs a MemoryDriver, uses no browser storage, and the durable
FS driver is explicitly refused by the bundle shim. A reload is a fresh world: no
session, no player, no guardian survives it. Engine-side event sourcing and
persist-then-apply ordering exist and are tested; no child-facing persistence does.

---

## §19 WHAT YOU WOULD ACTUALLY SEE TODAY

A single self-contained HTML page. Hand-drawn SVG scenes and characters, flat
colour, no 3D, no photographic assets, no animation beyond CSS transitions and a
timed arrival sequence, no sound, no music, no cinematics. The Captain is
placeholder art that says so. It is a readable, governed, honest prototype — not
a production visual product.

---

## §25 SIX MASTER BUCKETS

**A. BUILT + PROVEN** — identity and session authority; guardian policy and
enforcement; child safety surface (help, report, why-can't-I); communication
modes; movement and zone authority; object and puzzle interaction; garden;
missions and progression; wellbeing time policy; event sourcing with
persist-then-apply; the seven reachable zones.

**B. BUILT, NOT FULLY PROVEN** — recommendation, ambient life, world time and
weather (cosmetic), adventure and discovery chains, expedition.

**C. BUILT BUT NOT CLIENT-REACHABLE** — five High Halls, Island of Whispers,
Movement Arena, transport, ocean, NPC society, co-op, inventory, workshop,
social graph, language bridge, quest, world events, Captain memory.

**D. DESIGNED / ARCHITECTURE ONLY** — all 16 X-LAB experiments; platform/console
abstraction; creation fabric and expansion engine; world atlas and audit
instruments; canon and timeline story scaffolding.

**E. EXTERNAL DEPENDENCY** — production Captain and lion 3D assets; art, animation,
audio and music production; real backend, accounts and networking; real
multiplayer transport; moderation service; console SDKs, devkits and
certification; legal and privacy review; independent red team; real-child and
parent testing; production operations.

**F. NOT YET BUILT** — client persistence; age-band experience differentiation
beyond policy data; trilogy story content; history era content; voice; camera and
lighting systems; cinematics.

---

## §26 FOUNDER-SOURCE REGISTER — genuine creative decisions only

1. **Trilogy source material — 3 slots**: `wrk_mystery_agency_york`,
   `wrk_the_last_beach`, `wrk_from_earth_to_space` (story/graph.js). Structure
   exists; no canon written. Nothing may be invented.
2. **History era source material — 3 slots**: `era_bronze`, `era_sail`,
   `era_printing` (src/core/history.js). Provenance classes exist and are
   enforced; the sourced content does not.
3. **Deliberately unexplained canon** — Starlight Door, Northern Mist, Boreas are
   protected by a mutation guard. Only you can decide whether they stay mysteries.
4. **Age-band boundaries** — data exists; the developmental experience design does not.
5. **Production art direction** — the visual identity of Lion Land is unset.

---

## §27 FROM TODAY'S LION LAND TO A WORLD A CHILD CAN LIVE IN

Evidence-backed gaps, not prioritized, not estimated.

- **WORLD EXPERIENCE** — half the open world is unreachable (FINDING 22); reachable
  depth is six zones plus the gate.
- **VISUAL PRODUCTION** — no production art, animation, camera, lighting, audio or
  cinematics exist. This is the largest single distance between today and the
  product you describe.
- **CONTENT** — six founder-source slots empty; no trilogy, no sourced history.
- **CAPTAIN** — authority and dialogue are real; the character a child would
  recognise is placeholder art.
- **SOCIAL / MULTIPLAYER** — synthetic guests only; no network transport, no real
  children, no moderation service.
- **AGE DEVELOPMENT** — policy data exists; differentiated experiences do not.
- **PERSISTENCE** — nothing a child does survives a reload.
- **PRODUCTION INFRASTRUCTURE** — no backend, accounts, storage, deployment or
  observability.
- **EXTERNAL ASSURANCE** — no independent audit, no legal or privacy review, no
  real-child testing.
- **PLATFORM / LAUNCH** — architecture only; no SDK, devkit, certification or store
  relationship.

**The honest summary:** what exists is an unusually well-governed and heavily
proven *foundation*, with a small genuinely playable surface on top of it. The
distance to the world you want is mostly not more engineering rigour — it is
content, art production, reachability, and external dependencies.
