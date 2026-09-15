# DEPLOYMENT TRUTH MATRIX (LL-PLUG-001)
What is genuinely deployable, what is contract only, what is off.

| Capability | State | What actually exists | What would be needed |
|---|---|---|---|
| Local world (one command) | **WORKING** | boot, build, serve on loopback, health split, diagnostics, clean shutdown, port/lock conflict detection | nothing |
| Packaged archive + restore proof | **WORKING** | full-history bundle, SHA-256 manifest, verified restore | nothing |
| Config + capability switches | **WORKING** | typed schema, five profiles, refusal to enable unbacked capabilities | nothing |
| Diagnostics/observability | **WORKING** | machine-readable, read-only, no secrets, no child data | log shipping if an operator wants it |
| Adapter fabric | **CONTRACT ONLY** | 11 vendor-neutral adapter contracts + conformance battery | a real provider, credentials, and separate authorization per domain |
| Real multiplayer | **BLOCKED_EXTERNAL** | synthetic participants only | backend, presence service, security review, Founder decision |
| External report delivery | **BLOCKED_EXTERNAL** | reports recorded locally, `delivered_externally:false` | a real human review service and a legal basis |
| Production auth / real families | **BLOCKED_EXTERNAL** | synthetic guardians and children | identity provider, real-data authorization |
| Captain production runtime | **BLOCKED_EXTERNAL** | dev art, governed text | approved asset/voice pipeline (F-001) |
| 3D client runtime | **DEFERRED** | adapter boundary only; world authority is renderer-independent | engine choice, Founder decision |
| GPS / camera / AR / VR | **OFF / DEFERRED** | nothing; no permission is ever requested | separate authorization; none sought |
| Money / economy | **OFF** | no store, no currency, no randomized acquisition | commercial and legal decisions |
| Cross-system bridges | **BLOCKED_EXTERNAL** | five named ports, all closed | a separately authorized federation programme |
| Public internet exposure | **NOT SUPPORTED** | loopback default, warning on wildcard bind | independent security review first |

**Independent audit relationship:** this branch is forward work from frozen
candidate `294ffaa`, which is under separate independent review. Nothing here
is independently audited, and basing work on an audited-in-progress candidate
does not confer audit status.
