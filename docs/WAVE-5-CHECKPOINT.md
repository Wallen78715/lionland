# LL-SUPERBUILD WAVE 5 — CHECKPOINT
Social, creation, and the systems the journey had never walked into.

## What changed for a child
- **A creation is finally noticed.** Fennel: *"I heard you made something.
  Everyone here makes something eventually."* (FINDING 26)
- **The Captain Stage entered the canonical journey** — watch *The Shadow Tale*
  from the seats, step up, hold the lantern steady, perform to *"a hush, then
  everyone breathes out together"*, and step down to *"Watching is a proper job
  too."*
- **The Knowledge Tower is climbed** — six floors, five artifacts, and the orrery:
  *"Brass planets lift, swing, and begin to move."*

## Findings
| # | What | Status |
|---|---|---|
| 26 | `something_made` read a shape the engine never writes | REPAIRED |

## Invariants added
- **Every world fact can be driven true through play** — not merely noticed by
  somebody. Findings 25 and 26 both hid in that gap.
- **The no-coercion floor**, cross-cutting: nothing scored or ranked, absence
  never punished, no scarcity, no commerce, leaving always as welcome as joining,
  a child never told they fell short, memory a world fact and not a judgement.
- **Every route up the tower proven alone** — riddle, search and mechanism.

## Three measurement lessons, all recorded
1. **A static scan said 19 state namespaces were unwritten.** Behavioural testing
   narrowed it to 5. Following each one narrowed it to 0. Every step of actually
   looking removed false positives a scan had produced.
2. **A word list produced three false positives in the coercion floor**: stars are
   a GRANT not a rating, `penalty:null` IS the promise, and the tower's `level`
   values are storeys. Each check now names what it means.
3. **A redundant design hides single-route failures.** The tower's three ways up
   are an accessibility property — no single skill gates the climb — but a mutant
   breaking one route survived the end-to-end journey. Redundancy must be tested
   branch by branch.

## Measured
- Gate: GATE_GREEN ×3 · **546 tests · 102 batteries** · 0 open findings
- Mutation this wave: tower/stage 6 attacks with one survivor that produced a new
  battery, then 4 per-route attacks all killed; no-coercion floor 7/7
- Base Camp `84d4787`: **untouched**
