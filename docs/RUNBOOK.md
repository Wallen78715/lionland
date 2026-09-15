# Lion Land — operator runbook

## Start / stop
`node tools/lionland.js dev` starts on loopback and prints the bind address,
storage path, profile and every enabled/disabled capability. SIGINT/SIGTERM
shut down cleanly and release the writer lock. A second start on the same port
exits 3 with `PORT_IN_USE` rather than corrupting state.

## Is it healthy?
- `/healthz` — the process is alive. Says nothing about the product.
- `/readyz` — the product is usable: config valid, runtime supported, store
  replayable and unlocked, no dependency in UNKNOWN, profile servable.
  **UNKNOWN is never READY.**
- `/diagnostics` — full machine-readable report. Read-only; mutates nothing;
  contains no secret values and no child data.

## Common failures and what to do
| Symptom | Meaning | Action |
|---|---|---|
| `UNSUPPORTED_NODE` | runtime older than 20 | install Node 20+ |
| `NOT_BUILT` | page missing | `lionland build` |
| `PORT_IN_USE` | another world is running | stop it or change `LIONLAND_PORT` |
| `PROFILE_NOT_SERVABLE` | contract profile | use `local`/`test`/`demo` |
| `CONFIG_INVALID` | bad or forbidden setting | read the listed keys; capability `ON` is refused by design |
| readiness `store_locked_by_writer` | a writer holds the store | stop the other process; a crashed replay releases its lock automatically |
| `HARNESS_DEFECT` from the gate | a battery exists but is unwired | wire it; never delete it to go green |

## Backup / restore / reset
The world is one append-only event log under `data_dir`. Copy the directory to
back up; `lionland clean` deletes it (synthetic data only, source untouched);
`lionland package` produces a full-history archive plus a SHA-256 manifest;
`lionland restore` verifies an archive restores and passes its own gate.

## What this build will never do
Call the network, read location or camera, take money, accept real child data,
or deliver a safety report to an external service. If an adapter is asked to do
something it cannot, it returns `BLOCKED_EXTERNAL` or `NOT_AUTHORIZED` — never
a fabricated success.
