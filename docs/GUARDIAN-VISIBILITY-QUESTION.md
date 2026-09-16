# WHAT MAY A PARENT SEE? — a Founder question, recorded rather than answered
**Status:** NOT BUILT. Deliberately. This is a decision about a relationship, not
a wiring gap.

## The observation
A guardian can now reach every control they are offered (FINDING 31). They can
see the session state. **They can see nothing about what their child actually
did.**

## The material already exists
`captain-memory.js` holds exactly the right shape, and holds it well:

    PLACES_DISCOVERED · MISSIONS_COMPLETED · BADGES_EARNED · LIONS_DISCOVERED

It is a **closed class list** with the source noting *"no mystery classes"*,
everything **derived** from governed world progress, **expiring with its
sources**, and explicitly **no behavioural profiling**. It records deeds, never
traits — the same rule the inhabitants follow, where what is remembered is
*"a list of specific things you did"* and *"there is no number here and there
never will be"*.

Surfacing it to the linked guardian would be four lines of client work.

## Why I have not done it
Every other gap in this programme was a capability the product already intended
to give someone, with no route to it. **This is not that.** Nobody has decided
that a parent should see this, and the decision is not technical:

- A parent of a five-year-old and a parent of an eleven-year-old may reasonably
  want different things, and the age bands already express that a child's
  experience should differ by band.
- A child who knows every place they visit is reported may play differently. The
  world currently promises them that memory is a list of deeds and not a
  judgement; it does not promise that the list stays between them and the world.
- The product's own discipline is that **a control offered must be real** and
  **nothing may be claimed that is not so**. A visibility feature carries an
  implied claim in both directions — to the parent about completeness, and to the
  child about privacy — and neither claim has been written.

## The shape of the decision, if it is wanted
Three honest options, none of which I should pick:

1. **Nothing.** The parent controls the boundaries; the play inside them is the
   child's. Simplest, and defensible.
2. **Deeds, and only deeds.** Surface `captainMemory` unchanged: places, missions,
   badges, lions. No times, no durations, no frequencies, no inferences. The
   child could be told plainly that a grown-up can see what they have done.
3. **Deeds on request, with the child aware.** The same list, shown when a parent
   asks rather than continuously, so nothing resembles monitoring.

What must NOT happen under any option: anything that turns deeds into a profile,
a score, a trend or a comparison. That is already forbidden everywhere else in
this world and the parent's screen is not an exception.

## Recorded for
Ebrahim and ChatGPT. This is the second thing in this programme I have declined
to build for a reason other than difficulty — the first being object composition,
where gating play behind carried objects would have made the world smaller.
