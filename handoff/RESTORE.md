# Lion Land — Restore & Verify (independent environment)

Requirements: Node.js 22+, git, sha256sum. No network, no npm install.

Two findings from Campaign L shaped these steps. Following the previous version
literally NEVER VERIFIED THE MANIFEST — it said to `cd` into the clone, and the
manifest lives outside it — and it never named a tag, so a reviewer audited
whatever branch happened to be current when the bundle was made. Both are fixed
below, and `test/campaign-l-handoff.test.js` checks that this document keeps
saying so.

## 0. Verify the package BEFORE trusting anything in it
From the directory where you extracted the archive (the one containing
`MANIFEST.sha256`), NOT from inside the clone:

    sha256sum -c MANIFEST.sha256

Every line must read OK. Then confirm no unlisted file was added:

    bash lionland/handoff/verify.sh    # run from the package root, see step 2

If either fails, STOP. Do not proceed and do not repair. Report it.

## 1. Restore the repository at a NAMED tag
    git clone lionland.bundle lionland && cd lionland
    git tag --list | tail -20                 # the candidate tags
    git checkout <tag>                        # the tag under review, named by the handoff

A clone lands on whatever branch was current when the bundle was written. That
is not the same as the tag under review, and auditing the wrong commit is a
silent way to audit nothing.

## 2. Verify
    bash handoff/verify.sh

Expected: `manifest: intact and exact` (when run from the package root), all
tests pass, `GATE_GREEN`, census derived. Run it from the package root if you
want the manifest checked; from inside the clone it will say
`manifest: NOT PRESENT` and check only the code.

## 3. Confirm the protected target is untouched
    git rev-parse 294ffaa^{tree}
    git rev-parse lionland-v0.4.0-metaverse-candidate^{tree}

Both must print the same tree object. That commit is the frozen audit target and
must be identical in every package.

## 4. Play it
Open `dist/lionland-first-playable.html` in a browser. It is self-contained: no
network, no storage, no accounts.

## 5. Optional — rerun the attacks
    node tools/mutate.js          # mutation campaign, isolated /tmp copies
    node tools/flakehunt.js 5     # suite stability window, captures any failure

## What this package does NOT claim
- It is NOT independently audited, certified, production-ready or child-tested.
- CLIENT PERSISTENCE is NOT IMPLEMENTED, NOT CLAIMED and NOT AUDITED.
- Open findings travel WITH the package in `docs/FINDING-*.md`. Read them before
  forming a view: some are deferred by decision, not by oversight.

The reviewer challenges and verifies this candidate (§095). The builder does not
silently repair findings; findings return for adjudication.
