# CLIENT REALITY CLOSURE — campaign ledger (LL-MAX-001)

EXIT CONDITION: several materially different client campaigns produce no genuine
new seam defect.

| # | Campaign | Technique | Genuine new defects |
|---|---|---|---|
| 1 | Reachability census | static: is each module referenced, tested, bundled, client-reachable? | 2 — guardian time policy unreachable; 11 dead buttons |
| 2 | Golden client journey | execute the shipped client, press buttons on the happy path | 1 severe — transport.js used node:fs inside the browser bundle |
| 3 | Identity & guardian reality | drive controls as a guardian; degrade the runtime | 2 — secure-context dependency; identity collision under weak entropy |
| 4 | Safety & social surfaces | reach the child's own safety channel; every comms mode | 4 — safety unreachable; session/player id defect; policy FAIL-OPEN; screen-level cross-child leak |
| 5 | Protection mutation | attack the guards built by campaigns 1–4 | 4 gaps in my own tests (tested the thing, not its use) |
| 6 | Hostile journey + browser matrix | wrong order, junk arguments, degraded browser | 3 — timer leak; unbounded reduced-motion loop; raw-error passthroughs |
| 7 | Differential | 400 valid presses, client-vs-canon invariants after EVERY step | **0** |
| 8 | Concurrent + long soak | two clients on ONE store; 3000-press sustained run | **0** |
| 9 | Accessibility & input truth | colour-only information, timing, motion, labels | 1 — the flagship puzzle was colour-only |
| 10 | Quiet-soak / adversarial observation | mixed valid+invalid, lifecycle churn, policy changes mid-interaction, six negative controls | 1 — newExplorer leaves the previous child's session addressable |
| 9 | Accessibility & input truth | colour-only information, timing, motion, labels, keyboard reach | 1 — the flagship puzzle was colour-only |

## Status: NOT CLOSED — and campaign 9 is why that caution was right
Campaigns 7 and 8 were clean, using different techniques and making no repairs.
Two consecutive clean results looked like the beginning of closure.

Campaign 9 then found a defect on its first run, in a surface neither of the
clean campaigns could see: the Starlight pattern — the central puzzle of the
flagship adventure — was rendered as bare coloured dots. The engine's vocabulary
is literally GOLD / BLUE / RED; the client discarded those names and drew colour
alone, so a child who cannot distinguish those hues could not perceive or
reproduce the sequence at all. Three render sites now carry the name as visible
text and as an aria-label.

This is the clearest evidence yet that "several clean campaigns" must mean
several DIFFERENT TECHNIQUES, not several repetitions. Campaigns 7 and 8 pressed
buttons and compared state; neither could ever have seen a colour-only surface.

It is still not "several" by any confident reading, and campaign 7 ran
immediately after repairs, which weakens it. Campaign 8 ran after a turn with no
product changes at all, which makes it the stronger of the two.

Two caveats recorded rather than argued away:

1. **Repairs have generated their own defects.** Campaign 6 found
   INVALID_POLICY_VALUE leaking raw to children — an error introduced by the
   campaign-4 repair. A clean campaign run immediately after repairs is
   therefore weaker evidence than a clean campaign run after a quiet period.
2. **Campaign 7 made no repairs**, which is what makes its result meaningful at
   all. Future campaigns should preserve that separation: observe, then repair,
   then re-observe with a different technique.

## What campaign 8 proved
Two clients on one world: distinct sessions, neither view drifting onto the
other across sixty alternating steps; a guardian turning play off for one child
leaves the other playing; ending one session leaves the other alive; and five
reports filed in one client are invisible to the other child, both in canon and
through the child's own screen. The long soak ran 3000 presses with no star or
badge decay, never more than one timer alive, no session substitution, and no
unbounded growth in sessions or players.

## Techniques still not attempted
Persisted-state corruption (the client persists nothing, so this needs the
engine save path driven through a client that uses it — a Founder decision, not
an audit one), real-duration soak (campaign 8 was press-count, not wall-clock),
and localisation truth (every string a child sees, in every supported language).

## A fixture error worth recording
Campaign 8's first run failed on my own loop arithmetic: the test hardcoded a
final zone that the loop never produced, and blamed the product. Expectations
are now computed from the loop. This is the fourth fixture-premise error in this
programme, and every one has been corrected against the system's real behaviour
rather than by loosening a check.

## Campaign A and Campaign B (post-Finding-17)

| Campaign | Technique | Result |
|---|---|---|
| A — transition/authority coverage | classify the live client; record which doors a campaign opens | no product defect; **measured the soak at 5/15 declared transitions** |
| B — perceptual surface | wrong-answer feedback, reduced-motion play, single-channel facts | **clean** — one suspected finding withdrawn as a false positive |

### Campaign B nearly filed a phantom
A static scan of the line where the Star Bridge's shake flag is set found no
`toast(` on it, and the draft finding read: "a wrong answer produces no text at
all". The behavioural probe, running the real client, showed the child is told
"Not yet — have another look with Captain!" — the message is emitted earlier in
the same handler.

The heuristic was then narrowed to the enclosing handler and produced the SAME
false positive a second time. It was removed rather than narrowed again, and the
invariant is now verified by PLAYING with reduced motion switched on and
requiring the sentences to arrive.

**A STATIC PROXY CANNOT ANSWER A PERCEPTUAL QUESTION.** Campaign 9's real finding
was proven by reading the render sites, but only because the absence was total.
Where a channel might exist elsewhere in a handler, only behaviour can tell.

| C — browser/runtime/degraded | seven degraded runtimes, hostile DOMs, double engine load | **clean** — one candidate finding declined as unrealistic |

### Campaign C declined to inflate a finding
A first pass posited a DOM where EVERY `getElementById` returned null, and the
client crashed. That is not a browser state the shipped artifact can reach: it
is a single self-contained page whose elements are inline.

Narrowing to the realistic case — ONE element missing — showed exactly two are
load-bearing: `app` (the render root) and `nameIn`. A page that has lost its
render root is not a degraded page, it is the absence of the product, so no
defect was filed.

What the campaign asserts instead is genuinely useful: losing any NON-essential
element (toast, the three tabs, scene, panel) costs a child neither their
session nor their progress, and the load-bearing set is pinned at exactly two,
so if a future change makes a third element required that becomes a decision
rather than an accident.

**A CAMPAIGN THAT INFLATES A FINDING IS AS DAMAGING AS ONE THAT MISSES IT.**
Both corrupt the record the closure decision rests on.

### What Campaign C proved
Seven runtimes — no matchMedia, matchMedia throwing, no requestAnimationFrame,
timers returning objects rather than numbers, crypto without randomUUID, no
crypto at all, a bare window — and under every one a child creates a lion,
enters the world, opens the gate, asks for help, mends the Star Bridge, and the
repair is confirmed IN CANON rather than on screen. Loading the engine twice
does not mint a colliding identity. Negative controls prove both the
engine-published and the canon-state assertions are load-bearing.

| D — composed multi-child/guardian concurrency | two families on one device, interleaved ops, all-children invariants | **clean** |

### What Campaign D added over Campaign 8
Campaign 8 ran two clients on one store under ONE guardian, alternating cleanly.
Campaign D adds the case a shared family tablet actually presents:

- **Two guardians on one device.** Guardian B cannot set policy on Guardian A's
  child even when aiming directly at the subject id — UNAUTHORIZED, and nothing
  changes by the attempt.
- **Per-child controls stay per-child.** Guardian A switching play off reaches
  the child that client presents and not their sibling, and not the other
  family's child at all.
- **Invariants across EVERY child after EVERY step**, not only the one that
  acted: 300 interleaved steps across three children and two families, with
  each non-acting child's session, policy, progress, report count, object state
  and collections required to be byte-identical.
- **Mid-flow interruption.** A guardian ending one session while another child
  stands mid-adventure leaves that child able to finish; the ended session stays
  inert under twenty further presses.
- **Report accounting.** The sum of every child's own reports equals the total
  in canon, so a report can neither go missing nor be double-counted.

Negative controls corrupt state deliberately — forged progress on a sibling, a
client drifted onto another child's session, a report attributed to the wrong
child — and each is required to be caught.

| E — long quiet soak after a no-change interval | 2800 steps, two seeds, invariants after every step, **15/15 door coverage** | **clean** |

## Closure evidence as it now stands

| Campaign | Technique | Repairs made | Result |
|---|---|---|---|
| B | perceptual surface | none | clean (one false positive withdrawn) |
| C | browser/runtime/degraded | none | clean (one finding declined as unrealistic) |
| D | composed multi-child/multi-guardian concurrency | none | clean |
| E | long quiet soak, coverage-directed | none | clean, 15/15 transitions |

Four consecutive clean campaigns, four orthogonal techniques, and **no product
repair in any of them**. The last product change was the Finding 17 repair.

### What Campaign E fixed about soaking itself
Campaign 10's soak covered 5 of 15 doors. This one is COVERAGE-DIRECTED: every
sixth step classifies the live client and walks toward a transition that has not
yet been opened, so length and breadth are proven together rather than length
being mistaken for breadth. Two driver defects of my own were corrected on the
way — a blind rotation that fired doors the client was not standing in front of,
and a fallback that always took the first available door and so cycled
world -> studio -> world forever, leaving `t_ended_to_studio` permanently shut.

### Three fixture errors of mine in this campaign, all corrected against reality
1. Stars were compared globally across a CHILD CHANGE, so a new child's zero
   read as decay. Now tracked per child.
2. A coverage threshold of 8/15 was asserted for the second seed with no
   justification. Broad coverage is the first test's job; the second seed exists
   to show the invariants are not one lucky sequence, and now says so.
3. The blind door rotation described above.

### What remains outside this closure
CLIENT PERSISTENCE = NOT IMPLEMENTED / NOT CLAIMED / NOT AUDITED AT CLIENT LEVEL.
Deferred to LL-MAX's Persistence Contract by Founder ruling, where it will get
its own hostile client-level corruption programme before entering any candidate.

## CONFIRMATION PASS (post-Finding-19, zero product changes)

Run after the last product change, making none of its own.

| Check | Result |
|---|---|
| Full suite, three consecutive runs | 356/356 each |
| Campaign F guard-audit mutation set (11) | all resolved — 10 killed, 1 equivalent-by-design |
| E: ended session acts, BOTH redundant guards removed | KILLED |
| Clean-room restore from archive only | GATE_GREEN, repo clean |
| Manifest verified BY THE SCRIPT | `manifest: intact and exact` |

### Two more of my own errors, corrected here
1. **`verify.sh` checked the manifest LAST.** With `set -e`, anything failing
   before it meant the evidence was never verified at all — which is how it
   behaved the first time it ran in a real clean room. Manifest forensics is now
   the FIRST thing the script does.
2. **My clean-room fixture dirtied the clone** by copying the manifest into it,
   producing a GATE_RED that was my fault, not the product's. Redone without
   polluting the repository.

### On the two mutants that needed re-pointing
The C mutant's anchor no longer existed — the Finding 19 repair deleted the
inline expression it targeted — and E's single-guard mutant remains equivalent
because `enterZone` calls two independent session checks. Neither was a new
finding; both were stale bookkeeping in the mutation script, now corrected. A
mutation set is code too, and it rots against the product it attacks.

| H — temporal adversarial | hostile clock against the daily limit, growth, phases | **FINDING 20** — the guardian daily limit runs on the device clock |

### Finding 20 resets the streak
A child 59 minutes into a 60-minute allowance who winds the device clock back
keeps playing, with no limit ever reached. `checkTimePolicy` measures
`now - started_at` from `store.clock()`, and the shipped client constructs its
store without injecting one — so the guardian's control is measured by the
child's own device.

The wellbeing module's header says *"client clocks never authoritative"*. The
ENGINE supports an injected clock; the CLIENT does not use it. **The capability
exists and is not used — the same shape as the original wellbeing gap, one layer
deeper.** Four campaigns of pressing buttons could not see it, because nothing
before this one varied TIME.

It is classified and NOT repaired: where time authority lives is a design
decision with at least three defensible answers (a monotonic high-water mark in
canon, a monotonic browser source, or accepting device time in a declared local
demo). That is a Founder call about what the product claims.

### What Campaign H also confirmed as genuine strengths
- **Growth is care-driven, never clock-driven.** A year of clock change grows
  nothing; only returning and watering does. The garden engine consults no clock
  at all, asserted statically.
- **A hostile clock changes scenery and never permission.** Phase, weather and
  ambient life vary with time and gate nothing; every zone is enterable at every
  hour.

| I — claim integrity | every claim the code makes about itself, checked against the shipped artifact | 8/9 upheld; the ninth is Finding 20, now marked as an OPEN DECISION rather than a false claim |

### What Campaign I is for
Finding 20 was not only a bypass — it was **a lie in a comment**. `wellbeing.js`
asserted "client clocks never authoritative" while the shipped client injects no
clock at all. A claim that does not match the artifact is a defect whether or not
the behaviour beneath it is acceptable, and correcting it decides nothing about
where time authority should live.

The header now states what is TRUE: the engine accepts an injected clock, the
client does not use one, the capability exists and is unused, and the decision is
open and recorded. The census marks that claim `open_decision: FINDING-20`, so a
broken claim can never pass silently but a known open question does not read as a
failure either.

### Fifth occurrence of one error class
The census's first run reported "every social participant is synthetic" as
BROKEN — because `npcs.js` contains the words `REAL_PLAYER` inside the comment
that FORBIDS them. Calorie scan, claim census, creation fabric, Captain metrics,
and now this: **a prohibition read as a violation, five times.** The census now
strips comments through a shared `code()` helper, and prose is asserted
separately where it matters.

| J — what the world SAYS to a child | 2,144 harvested sentences: trait praise, claims about the child, outcome promises | **clean** |

Every other campaign asked whether the world BEHAVES correctly. This one asked
what it SAYS, across every sentence in src/core, xlab, story and creation.

- **Zero trait praise.** Nothing tells a child they are clever, smart or the
  best. Praise attaches to what they did, never to what they are — which matters
  because "clever lion" quietly tells a child that failing next time means they
  stopped being clever.
- **Zero claims about the child.** Nothing says "you usually", "you struggle",
  "you are good at". The world describes itself, not them.
- **Zero outcome promises.** Nothing guarantees a result.
- **And the inverse check passes too:** the world is still ABLE to say it does
  not know. Six sentences do — "Nobody knows. I am not going to pretend
  otherwise.", "Everything in here is labelled. Even the things we had to label
  'nobody knows'." A world scrubbed of every absolute would have lost something
  real, so the battery requires that honesty to remain reachable.

45 sentences matched a broad "absolute" pattern and NONE was a genuine
problem — most were epistemic honesty or true statements about the interface
("the paw button is always there if you need help"). Recorded rather than
"fixed": tightening a check until it flags nothing would have been the wrong
lesson.

| K — fault injection at the write boundary | a driver that fails on the Nth append | **FINDING 21** — memory ends ahead of the log |

Every previous campaign assumed writes succeed. This one made them fail.

**What holds:** a failed write stops the action rather than continuing regardless,
and no writes follow the failure. The in-memory world is left COHERENT at every
failure point — no player without its subject, no link to a subject that does not
exist. A clean run replays from the log to exactly the same world. An unknown
event type is refused on emit AND on replay, never quietly skipped.

**What does not:** `Store._apply` runs the reducer and then persists, so a failed
append is applied in memory and absent from the log. Measured: memory holds one
player, the log holds none.

**Severity today is low and that is not a dodge** — the shipped client runs on a
MemoryDriver and never replays, so no child can observe it. The moment
persistence is real it becomes a correctness bug in the core write path, and the
two defensible orderings (persist-then-apply, or apply-then-compensate with
invertible reducers) are a CONTRACT decision rather than a patch. It belongs to
LL-MAX's Persistence Contract, where the Founder has already ruled persistence
will be built and attacked properly.

The battery pins the current behaviour, so the day the ordering changes that
becomes deliberate rather than accidental.

| L — handoff literalism | follow RESTORE.md exactly, as a stranger with no prior knowledge | **two documentation findings** |

Documentation is a claim like any other, and the only honest test is to follow it
exactly and see whether it works. The restore itself succeeded — clone, verify,
GATE_GREEN, the playable file present. Two instructions were wrong by omission:

1. **The documented path never verified the manifest.** Step 1 said to `cd` into
   the clone; the manifest lives outside it. So `verify.sh` printed
   `manifest: NOT PRESENT (running outside a package)` and checked only the code.
   The evidence check added in Campaign G existed and the documented route
   bypassed it.
2. **No tag was ever named.** A clone lands on whatever branch was current when
   the bundle was written. It happened to match the tag under review — by luck.
   **Auditing the wrong commit is a silent way to audit nothing.**

RESTORE.md now verifies the package BEFORE trusting it, checks out a named tag,
confirms the frozen target by TREE, says what to do when verification fails
(stop, do not repair, report), and states what the package does not claim —
including that open findings travel with it and must be read.

**And the document is now tested.** `campaign-l-handoff.test.js` asserts every
file it names exists, that the manifest location is stated, that a named-tag
checkout is instructed, that the frozen-target instruction is TRUE right now,
that a failure instruction exists, and that the disclaimers are present. A
document that drifts from the product now fails a battery.

| M — build reproducibility | build twice, package twice, compare | **clean** |

Every SHA published in this programme assumes the same source produces the same
artifact. If it did not, the evidence chain would be weaker than claimed and
nobody would notice, because a differing hash looks like an ordinary change.

- **Two builds of the same source are byte-identical** across all three shipped
  artifacts.
- **No build time, hostname or writer path is embedded** — the usual reasons a
  build stops being reproducible, and each would also leak something about the
  machine that made it.
- **The manifest is identical for the same commit.** A package is a tar so its
  bytes legitimately differ (mtimes); what must not differ is the manifest,
  because the identities it records ARE the evidence.
- **Negative control:** a changed source really does change the hash, so the
  reproducibility assertion is measuring something rather than passing vacuously.

One near-miss worth recording: a first pass searched the package for the writer
username as well as the path, and reported three hits. All three were the
ordinary word "root" — in "roots", "rooted" and prose. The writer path itself
appears zero times. Checked before reporting rather than after.

| N — operability without a pointer | keyboard reachability, key activation, live announcement | **clean** |

Campaign B proved colour is never the only channel. It never proved the interface
can be OPERATED without a pointer, and a world that can be seen but not reached
is no better than one that cannot be seen.

Found already correct, and now locked:
- **78 of 80 controls are real `<button>` elements.** The two that are not are
  SVG groups carrying `role="button"`, `tabindex="0"` and an `aria-label`.
- **Those two are also ACTIVATABLE by key.** tabindex makes a thing REACHABLE; it
  does not make it OPERABLE, and an SVG group with role=button and no key handler
  is a control a keyboard user can land on and never press. Both have keydown
  handlers, and the walk control accepts Space as well as Enter — which is what a
  switch device sends.
- **The toast is `role="status" aria-live="polite"`.** Without a live region, a
  screen-reader user is played a silent film while the world talks.

A recon note worth keeping: my first pass reported ZERO live regions and looked
like a serious finding. It was searching the JS; the markup lives in the HTML
shell. Verified before reporting — the habit five prohibition-as-violation
errors paid for.

## The discovery curve — derived, and what it does NOT prove

`tools/evidence.js` now derives, from the Campaign line each finding document
carries, which campaign last produced a documented finding and how many have run
since. It is the evidence a closure decision needs and the evidence a builder is
least likely to volunteer: **whether more looking is still buying anything.**

At this commit: **last documented finding at Campaign K; three campaigns since
(L, M, N).** Of those three, L found two DOCUMENTATION defects, M and N found
nothing at all. The last finding that changed the shipped client's behaviour was
FINDING 20, at Campaign H — five campaigns ago.

**What this does not prove.** The count covers documented findings only. The
sixteen earlier findings live in LIMITATIONS.md without per-campaign attribution
and are not counted, so the curve UNDERSTATES early discovery and must not be
read as a complete history. A flattening curve is also exactly what a programme
running out of *imagination* looks like, not only one running out of defects —
campaigns H and K both found things after several clean runs, and both used
techniques nobody had thought of before.

**The honest reading:** techniques of the kinds already tried are no longer
finding defects in the shipped client. That is a genuine input to a closure
decision and it is not the same as the client being free of defects.

## CLOSURE PREREQUISITES — derived, not recalled

Two prerequisites were required against the REPAIRED lineage (post-`f2b2eaa`).
Both were computed from the repository rather than from the builder's account,
after a builder error in which findings already repaired were reported as open.

**1. Quiet confirmation — SATISFIED.** Seven commits since the repair, and every
file in every one of them classified against product paths: **zero
product-touching commits.** Documentation, tests, tooling and evidence only.

**2. Archive-only clean-room restore — PERFORMED, CLEAN.** This was ABSENT when
derived: the last recorded restore was Campaign L against
`LIONLAND-FAULTS-2562a72`, which predates the repair. Performed against
`LIONLAND-CLOSURE-d635720.tar.gz` (sha256 6be19403…e731), archive only, no
repository access, following `handoff/RESTORE.md` as written:

- manifest 65/65 OK, **no unlisted files**
- clone, checkout of the **named tag** `lionland-closure-v6.0.0-evidence`
- frozen audit target `294ffaa` confirmed identical **by tree**
- isolated environment: **GATE_GREEN, 415 tests, 82 batteries, repo clean**

Recorded in `evidence/clean-room-restore.json`, and the dossier RE-VERIFIES that
record against git rather than trusting it — descendant-of-repair and
tag-resolves-to-commit are both recomputed.

A checker error was caught doing so: the first verification compared an
annotated tag object against a commit id and reported a mismatch. The record was
right and the checker was wrong; it now resolves `tag^{commit}`.

**The dossier declares nothing.** `tools/dossier.js` assembles evidence and
computes readiness as a conjunction of its stated prerequisites. Closure is a
Founder adjudication.
