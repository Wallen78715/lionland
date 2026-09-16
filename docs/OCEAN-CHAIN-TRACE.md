# WAVE 1 §005–§007 — OCEAN: the voyage is REAL, the arrival is UNRESOLVED
**Verdict: PARTIAL**, and now for a precise reason with the exact failing step named.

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

## Two possibilities, and I am not guessing between them
1. **A sequencing subtlety I have not found** — `arriveIsland` may need to be
   called BEFORE `makeLandfall`, or through a client handler that orders them.
   Three times this session an apparent defect was my own call contract, so this
   is the leading hypothesis and must be eliminated first.
2. **A genuine gap** — the final zone transition is simply not wired, so the
   voyage is complete and inert.

Resolving this needs a trace of the intended call order from the client's own
expedition handlers, not more probing from outside. **Do not repair anything
until possibility 1 is eliminated.**

## Honest classification
OCEAN remains **PARTIAL**. Everything up to and including landfall is real and
proven. Arrival at the Island of Whispers is NOT proven, so no sailing-to-the-
island experience may be claimed or surfaced to a child yet.
