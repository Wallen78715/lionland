# FINDING 27 — `friends: 'NONE'` makes the control WEAKER, not stronger
**Campaign:** W5 (LL-SUPERBUILD Wave 5, policy-consumer sweep)
**Status:** REPAIRED. Regression: test/loop-social.test.js.
**Class:** guardian authority — fail-open on an unhandled declared value
**Severity:** HIGH. The strictest setting produced the weakest behaviour.

## What was true
`parentAuthority.POLICY_VALUES.friends` declares three values:
`NONE`, `PARENT_APPROVAL`, `OPEN`.

`socialGraph.approveFriend` handled only one of them:

    const needsParent = (link?.policy?.friends ?? 'PARENT_APPROVAL') === 'PARENT_APPROVAL';
    if (needsParent) {
      if (approving_actor !== link.parent_id) throw new Error('UNAUTHORIZED: parent approval required');
    } else if (approving_actor !== receiver.subject_id && approving_actor !== link?.parent_id) {
      throw new Error('UNAUTHORIZED');
    }

With `friends: 'NONE'`, `needsParent` is **false**, so control fell to the `else`
branch — which permits **the child themselves** to approve. Observed: a guardian
sets the strictest available value and the child immediately self-approves a
friendship they could not have approved under the default.

**A guardian tightening a control made it looser.**

## Second of its kind
FINDING 23 was identical in shape: `communication.tierOf` recognised two values
and returned the most permissive tier for everything else, including `'OFF'`.
Both were **declared vocabularies with unhandled members**, and in both the
unhandled member was the one a cautious guardian would choose.

## The repair
Every declared value now maps explicitly, and anything unrecognised is treated as
`NONE`:

    NONE             -> no friendship may be requested or approved at all
    PARENT_APPROVAL  -> only the linked guardian may approve
    OPEN             -> the child or the guardian may approve
    anything else    -> NONE

**An unknown safety setting must narrow authority, never widen it** — the same
law the FINDING 23 repair established.

## What this suggests for the programme
Two fail-opens in two waves, both on declared vocabularies. The sweep that found
this one simply asked: *for each declared policy value, who consumes it, and does
that consumer handle every member?* Two fields — `events` and `purchases` — have
**no consumer at all**, which is recorded separately as unenforced intent rather
than a defect.

## One distinction the battery had to learn
`null` and `undefined` mean **unset**, not unrecognised. `??` falls them back to
the safe default `PARENT_APPROVAL`, which requires a guardian — that is correct
and the battery asserts it. Only a value that is *present and not a declared
member* fails closed. My first draft conflated the two and demanded that an unset
policy forbid friendship entirely, which would have been wrong.

## An equivalent mutant, reasoned rather than chased
Removing the explicit `if (rule === 'NONE') throw` line SURVIVES every battery —
and correctly so. With that line gone, `NONE` falls through to the final `else`,
which throws `FRIENDS_NOT_PERMITTED` anyway. The repair is closed by construction
twice: once by naming NONE explicitly, and once by the catch-all that treats every
unrecognised value as forbidden. The explicit line stays because it says what it
means, but its removal changes no behaviour. **Recorded as EQUIVALENT rather than
counted as a survivor.**

Chasing it further would have meant weakening the catch-all to make a mutant die,
which is the tail wagging the dog.
