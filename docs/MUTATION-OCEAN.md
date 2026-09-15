# MUTATION — F-021/F-022 (transport, ocean, NPC memory, systemic depth)

## Transport (8)
tram delivers to the island · ride bypasses zone authority · expedition service
boardable from the network · service introduces a real wait · departures claim a
countdown · stop proximity dropped · cross-check ignores hard requirements · a
leg points at a zone that does not exist.
Round 1: 6 KILLED, 2 SURVIVED — both equivalence-shaped, because with no gated
leg in the network "respects authority" and "ignores authority" are identical.
A COUNTERFACTUAL FIXTURE (OMEGA §234) now gives the tram an island leg on
purpose. Final: **8/8 KILLED.**

## Ocean + NPC memory (9)
landfall without sailing · ocean fabricates arrival instead of delegating ·
weather closes the direct crossing too · sea discovery pays stars · flotsam
presented as real history · sailing while not at sea · npc memory accepts a
visit counter · npc memory accepts an inferred trait · dossier guard never runs.
Result: **8 KILLED, 1 EQUIVALENT (demonstrated).**

### The equivalent one, stated plainly
Removing the `assertNotADossier` call from the write path changes nothing
observable, because no current call path can produce a violating record:
`noticed()` filters candidate facts through NOTICEABLE, and every NPC's
`notices` keys are inside that closed set (verified: zero keys outside it). The
guard is therefore DEFENCE IN DEPTH for a future writer, not a live control. It
is tested directly by assertion instead, and left in place deliberately. Calling
this a kill would have been a lie about what the mutation proved.

Cumulative recorded attacks: 319.
