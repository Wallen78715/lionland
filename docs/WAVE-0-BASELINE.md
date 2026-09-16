# LL-SUPERBUILD — WAVE 0 RECONNAISSANCE BASELINE
Branched forward from Base Camp `84d4787`. **Base Camp not modified.**
Observational only: no product code changed in Wave 0.

## DIRECTIVE NOT RECEIVED
LL-SUPERBUILD-001 (§001–§003, wave gates, world-expansion laws, Captain
boundaries, per-wave deliverables) **did not arrive in this conversation**. The
preceding message was the governance discussion containing the Week 1–8 outline.
Wave 0 proceeds on the unambiguous instructions only: branch forward, never
modify Base Camp, verify each blocker from repository evidence.

## BLOCKER VERIFICATION — and one verdict was WRONG

### CO-OP — the Base Camp verdict of NO is INCORRECT
`presence.joinVenue(store, session_id, venue_id)` takes a **venue id**. My
Base Camp probe called it without one, so it looked up `VENUES[undefined]` and
returned `NOT_A_SOCIAL_VENUE`. I recorded CO_OP as **NO / BUILT_UNREACHABLE** on
the strength of my own missing argument.

Driven correctly, the whole loop runs:

    joinVenue(…, 'zon_lion_cafe')
      -> "The lions here are pretend friends — practice pals, not real children."
    coop.start(…)
      -> "The Lion Café Band", 5 participants
      -> Captain taps a paw: "Everyone pick a sound — and ONE, two, three!"
    coop.contribute(…, 'DRUM_TA')   -> contributed by you
    coop.syntheticTurn(…)           -> DRUM_TA by Saga (synthetic: true)
    coop.finish(…)
      -> Captain conducts the last beat and beams: "THAT, little lions, was OURS."

Parts are an **enum only** — `DRUM_TA, DRUM_TUM, SHAKER_SH, BELL_DING, HUM_LA` —
with the source comment *"no text rides here"*: a child cannot smuggle free text
through a co-op contribution. Participants are labelled pretend friends.

**Corrected classification: BUILT_UNREACHABLE with a complete engine loop** —
a wiring job, not a build job. It cannot be marked YES until it is reachable
through the shipped client and proven there.

**Base Camp is frozen and stays wrong on this point.** That is the correct
behaviour: the checkpoint records what was believed and proven at the time, and
this correction lives forward in Wave 0 rather than being retro-fitted.

### OCEAN — blocker confirmed
`atSea()` requires a transit record with `state === 'IN_TRANSIT'`. Nothing in the
client creates one; it comes from the expedition chain. Surfacing sailing means
surfacing that chain first. Verdict stands: not sailing today.

### WORKSHOP — blocker confirmed, and narrower than reported
`save(store, session_id, { creation_id, pieces, title_words })` — an OBJECT, not
positional arguments. It requires standing at the bench, a non-empty `pieces`
array from a closed component set (`cmp_star, cmp_leaf, cmp_shell, cmp_lantern`),
and title words from a **closed vocabulary** (`UNKNOWN_TITLE_WORD` otherwise).
No free text anywhere. A wiring job.

### LANGUAGE — blocker confirmed
`render(preset_id, lang)` works and returns a governed preset rendering with
`source_intent` and `version` preserved. The café speech path does not call it.

### SOCIAL — blocker confirmed
Bundled under the key **`social`**. `relationship` returns NONE and
`requestFriend` returns REQUEST_PENDING against synthetic participants. Local
only; no networking exists or is implied.

## What Wave 0 establishes
Four of the five are wiring jobs with exact, verified blockers. The fifth
(ocean) needs one upstream chain surfaced first. **And one Base Camp verdict was
wrong in the product's favour** — found by verifying from source rather than
trusting my own earlier probe, which is precisely why Wave 0 exists.
