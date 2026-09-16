# PLAYABLE LOOP — WORLD EVENTS (LL-WORLD-002 §011)
**Verdict: YES.**

## The loop, as a child experiences it
Standing at the stage steps in Captain Square, the world offers:
**🏮 The Lion Lantern Moment**

> Captain lifts a paper lantern. *"Every lion who comes gets a light. Shall we?"*

**🏮 Lift your lantern**

> You hold your lantern up. Captain counts — three, two, one — and every light
> lifts at once.

**👋 Head home**

> The lanterns drift over the square like slow gold fireflies. Captain says:
> *"Same again whenever you like, little lion."*

## ANTI-FOMO IS THE DESIGN, AND IT IS ENFORCED
The engine declares `availability: ALWAYS_AVAILABLE_NO_FOMO`, `repeatable: true`,
and grants nothing but a keepsake memory. **Missing it is impossible; that is the
point.** The battery asserts the event is still available *while the child is
taking part* — not merely after leaving — and that the client contains no
scarcity language: no countdown, no "last chance", no "ends in", no "only today".

## Place matters
Joining from the café is refused kindly — *"That is happening somewhere else.
Have a look around the kingdom!"* — and the event is offered only in its own
zone. A sibling on the same device does not inherit it.

## Mutation: 7/7 KILLED
remove the event from the world · remove the join handler · participating changes
nothing · the event becomes one-time only · joinable from any zone · offered in
the wrong zone · the event leaks to a sibling.

**Three of these exposed my own weaknesses first.** I checked the SOURCE for the
offer instead of the RENDERED bar, so a mutant that threw inside the try survived
with an empty bar. I asserted repeatability only AFTER leaving, and leaving
clears the record — so a "one-time only" mutant survived. And my scarcity scan
flagged the comment that FORBIDS scarcity: *"no clock window, no countdown, no
last chance"*. That is the **sixth** time in this programme a prohibition has
been read as a violation.
