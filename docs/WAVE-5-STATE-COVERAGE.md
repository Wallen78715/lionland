# WAVE 5 — STATE COVERAGE: an observation, with its limits stated
**Not a finding. A measurement, and a weak one — recorded so the next attempt
starts informed.**

## What was tried
Findings 25 and 26 were both predicates reading a state shape the engine never
writes. Two of a kind suggests a class, so I swept for it.

**The static sweep failed.** It flagged `arena`, `coop`, `creations`, `held`,
`npcs`, `travel` and `presence` as never written — all of which I have watched
fill during play. It cannot see the `store.emit` reducer pattern. **Third
instrument in this programme that measured the wrong channel**, after the depth
matrix and the silent-success detector.

## The behavioural measurement
One broad playthrough touching everything a child can reach — bridge, Lumen,
quest, lantern, band, café speech, friendship, creation, arena, country, Coral,
voyage, island, tidepool, stones, home, paw button — populated **19 of 38** state
namespaces.

Still empty afterwards: `safety`, `zoneOverrides`, `travel`, `garden`,
`expressions`, `presence`, `held`, `events2`, `safetyReports`, `quests`,
`predictions`, `timelines`, `tower`, `makery`, `stage`, `history`, `npcs`,
`ocean`, `worldEvents`.

## Why this is NOT a list of dead code
Several are **correctly** empty:
- `travel`, `presence`, `events2` are **cleared on purpose** when a child returns
  home, leaves a venue or leaves an event. Emptiness there is the design working.
- `npcs` is empty because this run never greeted anyone — a gap in my
  playthrough, not in the product.
- `makery` is the second creation system from FINDING 26, reachable by a path
  this run did not take.
- `ocean` belongs to the parallel voyage implementation deliberately left unused.

What remained genuinely unexamined: `predictions`, `timelines`, `zoneOverrides`,
`expressions`, `stage`. **I followed up, and the caution was warranted: none is
dead.**

| namespace | owner | reach | verdict |
|---|---|---|---|
| `stage` | stage.js | **DIRECT** | **reachable and playable** — `watch()` works from the seats and records `shows_seen`. My playthrough simply never visited the Captain Stage. |
| `predictions` | learning.js | TRANSITIVE | reachable code, path not taken |
| `zoneOverrides` | adventure.js | DIRECT | reachable code, path not taken |
| `expressions` | expression.js | TRANSITIVE | reachable code, path not taken |
| `timelines` | **story/timeline.js** | NOT_BUNDLED | **resolved: not an oddity.** It is the PLAYER_TIMELINE system — begin, choose, eligibleEndings, finish, replay — belonging to the Living Trilogy machinery, which is architecture-only because the trilogy has no Founder source. Empty is correct. |

**All five were explained, and none was dead.** Four were my playthrough's gap;
the fifth is trilogy machinery correctly waiting for source.

**Four of five were my gap, not the product's.** Had I reported that list as dead
code, I would have been wrong four times out of five — which is exactly why it
was filed as an observation.

The Captain Stage is worth noting positively: a full show system — a showbill,
watching from the seats, stepping up, taking a part from a closed word list — that
the deep kingdom journey has never once visited.

## The lesson worth keeping
Every real defect this programme found was found by **driving the shipped client
and watching what a child is told** — never by a static scan. Three scans have
now produced false positives; the behavioural method has produced Findings 22
through 26. When the two disagree, the playthrough wins.
