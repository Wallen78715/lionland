# CAMPAIGN F — ATTACK THE CAMPAIGNS' OWN GUARDS
Eleven mutants aimed not at the product but at what campaigns A–E and the
Finding 17 repair CLAIM to protect. If a campaign is green because its
assertions are weak, closure rests on sand.

## Round 1: FIVE of eleven survived
| Mutant | Round 1 | Now |
|---|---|---|
| B: strip the colour names from the pattern | SURVIVED | KILLED |
| B: strip aria-labels from every figure | KILLED | KILLED |
| B: silence the wrong-answer message | KILLED | KILLED |
| C: break the matchMedia guard | SURVIVED | KILLED |
| C: make a non-essential element load-bearing | KILLED | KILLED |
| D: let a guardian reach another family's child | KILLED | KILLED |
| D: attribute a report to the wrong child | SURVIVED | **EQUIVALENT — re-cast, then KILLED** |
| E: let an ended session act again | SURVIVED | **EQUIVALENT (defence in depth) — both guards removed, then KILLED** |
| A/E: blind the classifier to incoherent authority | SURVIVED | KILLED |
| E: make the recorder always claim full coverage | KILLED | KILLED |
| F17: reopen the authority tunnel | KILLED | KILLED |

**9 / 11 killed. Two remain open and are NOT claimed as closed.**

## The weaknesses were all one shape
Every survivor tested the thing rather than its use — the same class that
Campaign 5 found four times:
- **B** asserted a colour name EXISTS somewhere. Three render sites exist; a
  mutant stripped one and the `match()` still found another. Counted now,
  against the dot count.
- **C** asserted no engine CODE reached the child. The mutant produced friendly
  prose — "That did not work this time" — during onboarding, which no
  code-shaped check could ever see.
- **A** asserted INCOHERENT_AUTHORITY is classifiable using a mismatched PLAYER.
  The mutant removed a different branch: a live session with NO identity — the
  exact shape Finding 17 produced. Both branches are exercised now.

## And the audit found a real product defect
Strengthening C's assertion and running it against the UNMUTATED build surfaced
FINDING 19: a browser whose `matchMedia` THROWS (rather than being absent) shows
a child a failure message during ordinary onboarding. Classified, not repaired.

**A mutation campaign that strengthens an assertion and then re-runs it clean is
a good way to find the defect the assertion was always missing.**

## The two survivors were bad mutants, not weak guards
Both took three attempts to resolve honestly, and both were worth the time:

- **D's report mutant** wrote the misattributed id from
  `Object.keys(store.state.progress)[0]` — and `progress` is EMPTY at report
  time, so the fallback resolved to the original player and the mutant changed
  nothing. Re-cast to take a player id from another live session, it died at
  once: Campaign D's report guard was sound all along.
- **E's ended-session mutant** removed the state check from `assertPlayable` —
  but `enterZone` calls BOTH `assertActive` AND `assertPlayable`. Removing one
  of two redundant guards is unobservable. Removing BOTH killed it immediately.
  That is defence in depth working exactly as intended, and the campaign was
  never blind to it.

Along the way E did gain a real improvement: the coverage-directed driver
switched explorers immediately after ending a session, so no action ever landed
on a dead one. It now presses once before moving on, which is the Campaign A
path-coverage lesson applied for the third time.

**A SURVIVING MUTANT IS A QUESTION, NOT A VERDICT.** Two of these five accused
the tests of weakness when the fault was in the mutant. Reporting them as open
gaps would have been as wrong as ignoring them.

## Consequence for closure
Three of the five survivors were GENUINE guard weaknesses (B's existence-only
colour check, C's code-shaped-only message check, A's single-branch classifier
check) and are now closed. Two were bad mutants and are resolved.

**FINDING 19 is now REPAIRED** with three mutants killed, including one that
revealed a subtler fault in the repair itself: treating a browser that cannot
answer as though it had expressed a preference.

No open findings remain from campaigns A-G.
