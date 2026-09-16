# WAVE 1 §005–§007 — OCEAN: RESOLVED. The child arrives.
**Verdict: the voyage is real AND the arrival works.** Possibility 1 was correct:
it was my call contract, for the fourth time this session.

## The chain, driven end to end through real engine calls
Every step below was executed, not read:

    explorer mission (World Explorer -> a country -> answer)   -> msn_explorer_KE COMPLETED
    Coral becomes eligible at spot_pier                        -> encounter opens
    answer Coral's compass question ("Africa")                 -> col_coral DISCOVERED
      "CORAL! The harbor lion of a hundred voyages!"
    expedition.state()                                         -> AVAILABLE
    expedition.prepare()                                       -> PREPARING + brief
      "Coral keeps looking east and singing the same three notes."
    walk to spot_berth
    expedition.boardShip()                                     -> BOARDING, The Wavesong
    travel.depart()                                            -> IN_TRANSIT
    ocean.setRoute('sea_direct')                               -> "the direct crossing", 3 legs
    travel.setBearing(WRONG)                                   -> {correct:false, nav_drift}   (no punishment)
    travel.setBearing('EAST')                                  -> {correct:true, nav_right}
    ocean.sail() x3
      leg 1 "The harbour shrinks behind you until the bell is just a glint."
      leg 2 "No land in any direction. The Wavesong feels much smaller out here."
      leg 3 "The island stands up out of the sea, closer than you expected."
    ocean.makeLandfall()   -> {state:'ARRIVED', destination:'zon_isle_whispers', sailed:3}

**That is a genuine route-based voyage** — not physics sailing, not open-world
simulation, and it should never be called those. Named routes, real legs, weather
that closes `sea_north` as advice, and a wrong bearing that produces gentle drift
rather than punishment.

## Where it stops
After a successful landfall:

    expedition.arriveIsland()  -> THREW ARRIVAL_WITHOUT_TRANSIT
    travel.arrive()            -> {state:'ARRIVED', destination:'zon_isle_whispers'}
    session.zone_id            -> STILL zon_adventure_harbor

The voyage completes and **the child never actually arrives**. `travel.arrive()`
reports arrival without moving the session, and `arriveIsland` refuses because
landfall has already ended the transit it wants.

## RESOLVED — possibility 1, as suspected

The client's own sequence is:

    expBoardShip  -> expedition.boardShip() + travel.depart()
    expBearing    -> travel.setBearing()
    expArrive     -> expedition.arriveIsland()
                     + world.enterZone('zon_isle_whispers')
                     + movement.walkTo('spot_shore')

**It never calls `ocean.sail()` or `ocean.makeLandfall()` at all.** My landfall
call consumed the transit that `arriveIsland` needed, so the refusal was correct
and my sequence was wrong.

Driven the client's way, the whole voyage completes:

    expedition board -> board The Wavesong -> IN_TRANSIT on rt_isle_whispers
    wrong bearing -> "Coral circles the ship slowly, tail flat. Hmm... the water
                      says otherwise."   (gentle, never punishment)
    right bearing -> arrive
    session.zone_id = zon_isle_whispers   screen = island

**The fourteenth zone is reached by completing a genuine voyage.** That is what
its canon `access.requires: ["expedition_arrival"]` always meant.

## Two voyage implementations exist — this matters
`src/core/ocean.js` (setRoute / sail / makeLandfall, with named routes, three
legs, waypoint prose and weather) is a SECOND, PARALLEL implementation that the
shipped client does not use. The same shape as `langbridge` beside
`renderPreset`: real, tested machinery running alongside the path actually taken.

**Neither should be wired into the other without a decision.** Surfacing
`ocean.js` behind the expedition would create two authorities for one voyage.
That is a Founder/governance call, not a builder's, and it is recorded here
rather than acted on.

## Honest classification
OCEAN: the expedition voyage is **child-reachable and complete**. The parallel
`ocean.js` route machinery is **BUILT, TESTED, UNUSED** — and deliberately left
that way.

## The chain that gets you there
See the executed trace above. Prerequisites are real: an explorer mission, then
Coral, then the expedition. Nothing is skippable.
