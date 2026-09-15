# MUTATION — F-019 / LL-OMEGA-002 (world platform governance)
Twelve attacks on the four laws.

an outside engine may approve its own work · a candidate may declare itself
canon · forbidden effects permitted · approved content enters the registry as
canon · pipeline stages can be skipped · security stage allows script payloads ·
child-safety stage allows external links · a device may weaken authority ·
authority divergence goes unnoticed · child signals accepted by the expansion
engine · founder-gated gap invented instead of escalated · undeclared character
capability is permitted.

Round 1: 11 KILLED, 1 SURVIVED. The survivor — "authority divergence goes
unnoticed" — was equivalence-shaped: with every device profile identical, a
comparator that checks and one that never checks are indistinguishable. The
battery now FORCES a diverging fixture and demands detection. Final: **12/12.**
Cumulative recorded attacks: 293.

## TWO REAL BUGS THE BATTERY FOUND FIRST
1. Every fabric validator was written `(cond) || 'message'`, which returns the
   last truthy VALUE rather than `true`. The pipeline compared `!== true`, so a
   perfectly valid candidate was rejected with `reason: "r"` — the request id.
   All validators now return explicit booleans.
2. The source scan asserting "the fabric touches no world state" matched the
   header comment that promises exactly that. A denial is not a violation; the
   scan now strips comments and string literals. This is the third time this
   error class has appeared (calorie scan, claim census, here) and it is now a
   standing habit: scan code, assert prose separately.
