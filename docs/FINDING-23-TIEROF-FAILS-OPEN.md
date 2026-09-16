# FINDING 23 — `tierOf` fails open on communication OFF
**Campaign:** W1 (LL-SUPERBUILD Wave 1, §015 co-op surfacing)
**Status:** REPAIRED (Founder-authorized to continue). Regression:
test/loop-coop.test.js. 7/7 mutants killed including a straight restore of the
original fail-open.
**Class:** guardian authority — fail-open
**Severity:** HIGH. A guardian control does not do what it says.

## What is true
`src/core/communication.js`:

    function tierOf(store, subject_id){
      const pol = store.state.links[subject_id]?.policy;
      if (!pol || pol.social === false) return 'OFF';
      if (pol.communication === 'EMOTES_ONLY') return 'EMOTES';
      return 'PRESETS';
    }

A guardian who sets **communication: 'OFF'** gets `tierOf` → **'PRESETS'**.
The value `'OFF'` is not recognised, so it falls through to the most permissive
tier the function can return.

Observed: with policy `communication: OFF`, `coop.start()` does NOT refuse on
`SOCIAL_OFF`. It proceeds to the venue check.

## Why this was not caught before
This is the **core** `communication.js` — a module classified
BUNDLED_UNREACHABLE. The fail-open I repaired earlier lived in
`src/policy/communication.js` (`allowedModes`), a DIFFERENT file with a
near-identical name. Four basenames are duplicated across areas, and this is the
second time that duplication has hidden something: the first was my census
mapping `L.safety` to the wrong file.

Surfacing co-op is what reached this code path for the first time. **Awakening
dark machinery exposes the authority gaps that darkness was hiding** — which is
an argument for continuing the superbuild carefully, not for stopping it.

## Reproduction
1. Create a child, enter the Lion Café.
2. Guardian sets communication to OFF.
3. `communication.tierOf(store, subject_id)` returns `'PRESETS'`, not `'OFF'`.
4. `coop.start()` does not raise `SOCIAL_OFF`.

## What is NOT affected
The reachable communication path is governed by `src/policy/communication.js`
`allowedModes`, which was repaired earlier and DOES fail closed on an
unrecognised value. No child-reachable speech path is known to be affected. This
finding concerns a module that co-op surfacing has just made reachable.

## The repair
The vocabulary is closed and declared in `parentAuthority.POLICY_VALUES`. Every
recognised value now maps explicitly, and anything unrecognised returns OFF:

    const TIER_BY_POLICY = {
      OFF:'OFF', EMOTES_ONLY:'EMOTES', PRESETS_ONLY:'PRESETS',
      PRESETS_AND_PHRASES:'PRESETS', STRUCTURED_MESSAGES:'PRESETS'
    };
    return TIER_BY_POLICY[pol.communication] ?? 'OFF';

AN UNKNOWN SAFETY SETTING MUST NARROW AUTHORITY, NEVER WIDEN IT. `social:false`
still overrides everything. Verified across all five declared values and six
junk values including null, undefined, empty string, a number and a lowercased
variant — every one returns OFF.

Documented by test/loop-coop.test.js, which pins the current behaviour and will
fail the day it is repaired.

**Wave 1 co-op surfacing is therefore BUILT BUT NOT RELEASED.** The client wiring
exists on `ll-superbuild-w0`; it is not tagged and not declared playable.
