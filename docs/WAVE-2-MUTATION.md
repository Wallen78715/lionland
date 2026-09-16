# WAVE 2 — MUTATION CAMPAIGN
**8 attacks, 8 KILLED** (one after re-casting a no-op of mine).

| Mutant | Verdict |
|---|---|
| leaving the island early shrugs instead of explaining | KILLED |
| the voyage home goes silent again | KILLED |
| the stones scold a wrong answer | KILLED |
| a wrong answer ends the expedition | KILLED |
| the tidepool gives nothing | KILLED |
| the garden forgets between visits | KILLED |
| a neighbour forgets between visits | KILLED |
| an activity survives its own session | KILLED (re-cast) |

## The re-cast, recorded
My first version of the last mutant was `joinBand(){ if(false){}` — which changes
nothing. **A mutant that does not mutate proves nothing**, and counting it as a
survivor would have been worse than useless. Re-cast against the real property:
`coop.state()` falling back to another session's activity when the current one
has none. That was killed by both the return-value and co-op batteries.

This is the second no-op mutant I have written in this programme (the first was
in the transport campaign). Worth naming as a recurring builder error: when
attacking a CLIENT handler it is easy to write a mutation that the JavaScript
engine simply optimises away. **Attack the authority, not the button.**

## What these attacks protect
Two of them guard §032 perceptual repairs — a child being told why they cannot
leave yet, and the voyage home having a voice. Two guard the gentleness of the
island: the stones must never scold, and a wrong answer must never cost the
expedition. Three guard return value: the garden growing, a neighbour
remembering, and an activity NOT outliving its session.
