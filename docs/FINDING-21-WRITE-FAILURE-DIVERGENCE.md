# FINDING 21 — a failed write leaves memory ahead of the log
**Campaign:** K (fault injection at the write boundary)
**Status:** REPAIRED (Founder-authorized). Ordering is now persist-then-apply:
the log is authoritative and an event is durable before it is believed, so a
failed write changes nothing. Regression: test/finding21-write-order.test.js.
**Severity today:** low. **Severity once persistence exists:** material.

## What happens
`Store._apply` runs the reducer and THEN persists:

    reducer(this.state, ev);
    if (persist) this.driver.append(JSON.stringify(ev));

If `append` throws — a full disk, a lost lock, a revoked handle — the event has
already been applied to memory and will never be in the log. The running process
believes something happened that a restart will not reproduce.

Measured: with a driver failing on the third append, memory holds one player and
the log holds none. Memory is ahead of the log by exactly the failed event.

## Why it is low severity TODAY
The shipped client runs on a MemoryDriver and never replays anything, so no
child can observe the divergence: the log is write-only in the demo runtime and
the FS driver is explicitly refused. Nothing that exists today is wrong for a
user.

## Why it matters LATER
The moment persistence is real, this is a correctness bug in the core write
path: a failed write produces a process whose beliefs cannot be reconstructed.
Two orderings are defensible and they are not equivalent —
- **persist then apply**: a failed write changes nothing, at the cost of memory
  lagging a successful-but-unacknowledged write;
- **apply then persist with compensation**: memory leads, and a failure must
  roll the reducer back, which requires reducers to be invertible.

That is a design decision about the event-sourcing contract, not a patch. It
belongs to LL-MAX's Persistence Contract workstream, where the Founder has
already ruled that persistence will be built and attacked properly.

## Recorded so it cannot change silently
`test/campaign-k-faults.test.js` pins the CURRENT behaviour. The day the
ordering changes, that battery fails and the change becomes deliberate.
