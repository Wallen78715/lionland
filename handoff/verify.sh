#!/usr/bin/env bash
set -e
echo "== Lion Land verify =="
node --version
node --test test/journey.test.js test/invariants.test.js test/time-events.test.js test/hardening.test.js test/closure.test.js 2>&1 | grep -E "^# (tests|pass|fail)"
node tools/gate.js
node tools/census.js /tmp/ll-verify-census.json

# LL-MAX 006 — MANIFEST FORENSICS. Two gaps found by Campaign G:
#  (1) this script never checked the manifest at all; every previous check was
#      run by hand, which is evidence nobody can reproduce from the package.
#  (2) sha256sum -c proves every LISTED file is intact and says NOTHING about a
#      file that is present and unlisted. An extra file passed verification.
if [ -f MANIFEST.sha256 ]; then
  sha256sum -c MANIFEST.sha256 > /dev/null || { echo "MANIFEST_FAILED"; exit 1; }
  LISTED=$(awk "{print \$2}" MANIFEST.sha256 | sed "s|^[*]||" | sort)
  PRESENT=$(find . -type f ! -name MANIFEST.sha256 ! -name "*.bundle" -printf "%P\n" | sort)
  EXTRA=$(comm -13 <(printf "%s\n" "$LISTED") <(printf "%s\n" "$PRESENT"))
  if [ -n "$EXTRA" ]; then echo "MANIFEST_EXTRA_FILES:"; printf "%s\n" "$EXTRA"; exit 1; fi
  echo "manifest: intact and exact"
else
  echo "manifest: NOT PRESENT (running outside a package)"
fi
echo "== verify complete =="
