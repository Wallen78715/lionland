# FINDING 19 — a throwing matchMedia makes onboarding report a failure
**Campaign:** F (attack the campaigns' own guards)
**Status:** REPAIRED under CLIENT REALITY-001 §2 (a concrete defect in
already-authorized behaviour: recorded, reproduced, classified, repaired
narrowly, permanent regression added). No observation run was active.
**Severity:** low. The child still reaches the world and can play.

## What happens
The client guards the reduced-motion query with `typeof matchMedia === 'function'`
— which proves it EXISTS, not that CALLING it is safe. Some hardened browsers
and privacy extensions make `matchMedia` throw. When it does, `startArrival`
throws, `enterWorld` catches, and the child is shown:

  "That did not work this time. Nothing is broken — try something else!"

…during ordinary onboarding, before they have done anything wrong. They still
get a session, still land at the Lion Gate, still play. The damage is that their
first experience of Lion Land is an error message.

## How it was found
Campaign F attacked Campaign C's guards by removing the `typeof` check. C did
not notice, because its assertions only looked for engine CODES in the toasts
and this message is friendly prose. Adding "onboarding must not report a
failure" killed the mutant — and then failed on the UNMUTATED build under the
"matchMedia throws" runtime, which is how the real defect surfaced.

A mutation campaign that strengthens an assertion and then runs it against the
clean build is a good way to find the defect the assertion was always missing.

## The repair
A single helper replaces both inline guards:

    function prefersReducedMotion(){
      try { return typeof matchMedia === 'function' &&
                   !!matchMedia('(prefers-reduced-motion: reduce)').matches; }
      catch(e){ return false; }
    }

The known-failing allowance is REMOVED: the onboarding assertion now covers
every runtime unconditionally.

## The subtler half, found by mutating the repair
Returning `true` on failure also passes every obvious test — and would silently
take the arrival away from a child who never asked for less motion. **A BROWSER
THAT CANNOT ANSWER MEANS NO PREFERENCE, NOT A PREFERENCE.** The regression now
distinguishes all three cases by whether the arrival actually animates: no
preference animates, a stated preference does not, and a browser that cannot
answer must behave like the first.

Three mutants killed: remove the try/catch, claim reduced motion on failure,
reintroduce an unguarded inline call.

Regression: test/campaign-c-runtime.test.js — it drives the real client under a
matchMedia that throws an Error, throws a string, and returns nothing, and
distinguishes no-preference from a stated preference by whether the arrival
animates.
