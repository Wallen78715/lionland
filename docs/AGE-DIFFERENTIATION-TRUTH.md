# AGE DIFFERENTIATION — WHAT IS REAL, AND WHAT IS DECLARED INTENT
Derived precisely. An earlier word-match said `reading` and `navigation` were
consulted; they are not — the words simply appear elsewhere. **That instrument
was too crude to trust, the same lesson as the depth matrix.**

## Actually differentiating today

| Mechanism | Evidence |
|---|---|
| **Captain language** — all five capabilities | `BANDS[band].captainLanguage` read by the client; GREETING, GUIDANCE, MISSION_BRIEF, ENCOURAGEMENT and SAFETY_COMPANION each carry EARLY / MIDDLE / OLDER text |
| **Communication tier** | `policy/communication` maps band to tier; enforced in café, co-op and guardian policy |
| **Arena routines** | `ROUTINES.bands` — EARLY two moves, MIDDLE three, OLDER four |
| **Zone age bands** | every zone declares `age_bands` |

## Declared in the band record, read by NOTHING

| Property | Direct reads |
|---|---|
| `missionComplexity` | **0** — but see the correction below |
| `parentInvolvement` | **0** |
| `reading` | **0** |
| `navigation` | **0** |
| `range` | consumed only inside `bandForAge` |

These are **intent, not implementation**. A five-year-old and an eleven-year-old
currently get the same mission complexity, the same reading load, the same
navigation model and the same level of parent involvement.

## CORRECTION — learning content IS banded, and I under-reported it
This document originally said mission complexity was not differentiated, on the
strength of `missionComplexity` having zero direct reads. **Driving the product
found otherwise.**

The Star Bridge is the same puzzle as three different operations:

| band | prompt | answer |
|---|---|---|
| EARLY | "Captain sees 2 stars, then 1 more star lands. How many stars light the bridge?" | 3 — addition |
| MIDDLE | "The bridge needs 7 stars. 4 are shining. How many more stars do we need?" | 3 — subtraction |
| OLDER | "Each arch holds 3 stars and there are 4 arches. How many stars light the whole bridge?" | 12 — multiplication |

`activities-catalog.js` carries `prompt_by_band` and `answer_by_band`. The band
field named `missionComplexity` is indeed unread — but the **content** is banded
by a different mechanism, and asking only "who reads this field?" missed it.

**Sixth time a static reading of mine was wrong about the product, and the first
time it was wrong in the product's FAVOUR.** It was found by an eleven-year-old
fixture failing to solve a puzzle a nine-year-old had solved all programme.

## The honest claim
> Lion Land differentiates **Captain's voice, communication tier, physical
> routines, zone eligibility and learning content** by developmental band — the
> same Star Bridge is addition, subtraction or multiplication depending on who is
> standing there. It does **not** yet differentiate reading load, navigation
> style or parent involvement, though the policy declares all three.

That is a real beginning of "one Lion Land, multiple developmentally appropriate
experiences" — and roughly half of what the band record itself promises.

**Not repaired here.** Implementing `missionComplexity` or `navigation` means
changing what a child is actually asked to do, which is product design rather
than wiring, and belongs to a wave that is scoped for it. A battery asserts the
band record still declares its full intent, so the gap stays visible.
