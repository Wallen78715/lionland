# FINDING 29 — a refusal named the wrong guardian setting
**Campaign:** W6 (LL-SUPERBUILD Wave 6, guardian propagation)
**Status:** REPAIRED. Regression: test/loop-language.test.js.
**Class:** truthfulness — the world told a child something untrue
**Severity:** LOW for safety, real for honesty

## What was true
With `communication: 'OFF'`, a child who tried to speak was told:

> *"Your grown-up chose emotes only for now. Try a wave!"*

Their grown-up chose **OFF**, not emotes-only. Two different settings, one
message — because the client mapped the engine's single
`COMMUNICATION_MODE_NOT_ALLOWED` error to one sentence without consulting which
setting was actually in force.

The invitation compounded it. Under OFF a wave still "works", but it reaches
nobody — the emote path says *"You wave to the quiet square"* — so the child was
pointed at something that would quietly go nowhere.

## Not a bypass
Worth stating, because it looked like one at first: **emotes are not a guardian
bypass.** Under OFF a wave reaches no one, and `allowedModes` returns `[]`. A
solitary wave is not communication, and the engine has that right.

## The repair
The client now reads the actual setting and says what is true:

    OFF          -> "Your grown-up has chatting switched off for now."
    EMOTES_ONLY  -> "Your grown-up chose emotes only for now. Try a wave!"

Only the emotes-only case invites a wave, because only there does a wave reach
anyone.

## Why this counts
It is a small sentence, and it is exactly what the truthfulness floor exists for:
a child being told something about their own grown-up's decision that was not so.
A parent who switches chatting off has not chosen emotes, and the product should
not tell their child they did.
