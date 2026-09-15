# FINDING 19 — a throwing matchMedia makes onboarding report a failure
**Campaign:** F (attack the campaigns' own guards)
**Status:** CLASSIFIED — NOT REPAIRED. Awaiting authorization.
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

## Present state of the test
`campaign-c-runtime.test.js` asserts no failure message during onboarding for
every runtime, and records this single runtime as a KNOWN FAILING CASE pointing
here. When the repair is authorized, the allowance is removed and the assertion
covers every runtime unconditionally.
