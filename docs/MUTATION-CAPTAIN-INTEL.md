# MUTATION — LL-X LAB-001 / xp_captain
| # | Attack | Result |
|---|---|---|
| 1 | Captain speaks about what he does not know | KILLED |
| 2 | an offer becomes required, with a deadline and a streak | SURVIVED — the battery checked only the GENERIC greeting, never a real matched offer | +assertions on BOTH offer branches -> KILLED |
| 3 | help escalates after repeated asking | KILLED |
| 4 | Captain gives the answer away | KILLED |
| 5 | the situation starts measuring the child | KILLED |
| 6 | an offer is invented when nothing matches | KILLED |

Final: **6/6 KILLED.** Cumulative recorded attacks: 347.

The survivor is worth naming: an offer Captain actually WANTS to make is exactly
where a deadline would creep in, and that was the one path left unasserted. The
fallback greeting was guarded; the real offer was not.

## Fourth occurrence of a familiar error class
The static no-metrics scan initially failed on `frustration: null` — the field
that exists precisely to assert the absence of frustration tracking. Calorie
scan, claim census, creation fabric, and now here. The scan now strips explicit
absence declarations before looking, and the habit is automatic: scan the
machinery, assert the declarations separately.
