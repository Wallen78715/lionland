# THE FOUR REMAINING DARK MODULES — ADJUDICATED
At Base Camp, **14** modules were shipped into the browser with no call path.
Ten have since been surfaced and proven. **Four remain, and all four should.**

Each is judged on what it is for, not on whether surfacing it would improve a
count. §016 and §017 both warn against exposing something merely to eliminate a
BUNDLED_UNREACHABLE classification, and that warning decided every verdict here.

## 1. `src/policy/safety.js` — CORRECTLY INTERNAL
A vocabulary, not a behaviour: eight safety states, seven capability statuses and
seven truth classes, with the source noting *"no mystery eighth state"* and that
the truth classes are *"not synonyms"*. It exports three frozen lists and nothing
else. There is nothing here a child could do. **Surfacing it would mean showing a
child a taxonomy.**

## 2. `src/core/reality-bridge.js` — CORRECTLY INTERNAL, AND HONESTLY OFF
Architecture reserved for future mobile, AR and VR, with every external
capability declared `DEFERRED` and the reason written next to it: *"No AR runtime
in this programme. Interface reserved."* The header states the rule that matters —
a VR adapter *"never becomes a second authority system"*.

Exposing it would mean offering a child a capability the product does not have.
That is precisely what the truthfulness floor forbids.

## 3. `src/core/ocean.js` — CORRECTLY UNUSED, DELIBERATELY
A complete second voyage implementation — named sea routes, three legs, waypoint
prose, weather that closes a route as advice. The shipped client does not use it,
because the expedition path already carries the voyage a child takes.

Wiring it in would create **two authorities for one voyage**. A battery already
asserts the client never calls it. This is the same shape as `langbridge` beside
`renderPreset`: real, tested machinery running alongside the path actually taken.
Choosing between them is a governance decision, not a wiring job.

## 4. `src/core/interaction.js` — THE ONLY ARGUABLE ONE
A canonical interaction spine: *intent → target → context → capability →
authority/policy → transition → event → world-response → presentation*, where
*"absence of a declared capability means REFUSAL, not guess"* and every refusal
returns a child-appropriate line without leaking policy internals.

§015 says this module should become *"connective tissue, not another visible
feature"* — and connective tissue is invisible by definition. The client today
reaches the same authorities directly, and the refusal discipline it describes is
already enforced, by the refusal battery, at the surface a child actually meets.

**Verdict: correctly internal today, but the one worth revisiting.** Routing the
client's verbs through a single spine would be a real architectural improvement —
one authority path instead of many — and that is a design decision for a wave
scoped to it, not something to do in passing.

## The count, stated honestly
**58 of 101 modules are child-reachable, and 4 are dark by decision.** The other
39 are never shipped at all: 16 X-LAB experiments, audit instruments, platform
abstractions and story machinery awaiting Founder source. None of that is a gap.

**Surfacing is not a numbers game.** Four is the right answer, and it should stay
four until someone decides otherwise for a reason that is not the number.
