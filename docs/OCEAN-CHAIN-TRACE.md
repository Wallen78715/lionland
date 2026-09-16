# WAVE 1 §016 — OCEAN: the chain traced, not yet surfaced
**Verdict: PARTIAL.** Traced to its root. Not wired, and not called sailing.

## The real chain, derived from source
    explorer mission completed
      -> Coral becomes eligible at spot_pier (discovery.OPPORTUNITIES.disc_coral)
      -> discover Coral
      -> expedition.prepare()            [currently INELIGIBLE without the above]
      -> expedition.boardShip()
      -> travel: BOARDING -> depart() -> IN_TRANSIT
      -> ocean.atSea() satisfied
      -> ocean.routes() / setRoute() / sail() / makeLandfall()
      -> arrive zon_isle_whispers  (access.requires: expedition_arrival)

This is why the Island of Whispers is the fourteenth zone: it is not unreachable,
it is reachable only by completing a genuine voyage. The gate is canon, not a bug.

## What is actually available today
`ocean.routes()` returns two named routes — `sea_direct` ("the direct crossing")
and `sea_north` — with prose, leg counts, and **weather as advice rather than a
wall**: a closed route says *"The reef is invisible in this. Captain says not
today."* That is real content, readable now.

Everything past route listing requires IN_TRANSIT, which requires the expedition,
which requires Coral, which requires an explorer mission.

## Why I stopped rather than wired it
`ui.expBoard()` currently fails with the unmapped fallback because
`expedition.prepare()` is INELIGIBLE — correct behaviour, reported badly. Wiring
sailing means first surfacing the explorer-mission → Coral → expedition chain,
which is a multi-system piece of work, not a wiring fix like the other four.

**Ocean stays PARTIAL.** Route metadata with prose is readable; no sailing is
claimed. Calling this a sailing loop today would be false.

## One thing worth fixing cheaply later
`expBoard` shows a child *"That did not work this time"* when the honest message
is *"Not yet — there is something to do first."* That is a §032 perceptual gap on
an existing path, separable from the ocean work.
