# MUTATION — F-011 (thin-zone closure, derived views)
| # | Attack | Round 1 | Final |
|---|---|---|---|
| 1 | ledger shows every child's travels | KILLED | KILLED |
| 2 | compass points at another child's country | KILLED | KILLED |
| 3 | reading the ledger pays stars | KILLED | KILLED |
| 4 | lantern becomes a progression object | SURVIVED — free play was habit, not classification | +mission_hook/learning_hook assertions -> KILLED |
| 5 | new spots become teleports (adjacency dropped) | SURVIVED — the battery walked without proving a route existed | +explicit route assertions -> KILLED (re-run with a corrected anchor after the adjacency repair changed the target text; the first re-run was MALFORMED_MUTANT and not counted) |
| 6 | thin-zone threshold relaxed to hide thinness | SURVIVED — nothing forced the metric to discriminate | +strip-a-zone-bare assertion -> KILLED |

Final: 6/6 KILLED. Cumulative recorded attacks: 224.

## TWO REAL BUGS EXPOSED BY MUTANT #5
1. **Duplicate object key**: the new gate adjacency was written as a second
   `spot_gate:` key in the same object literal, so JavaScript's last-key-wins
   silently discarded it. The gate's new spots were reachable only because
   movement falls back when no route exists.
2. **World Explorer had no adjacency graph at all** — the zone was never in
   SPOT_GRAPH, so an edit that "added" edges there was a silent no-op. Both
   fixed; routes now verified by assertion in both zones.
