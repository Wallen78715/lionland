#!/usr/bin/env bash
set -e
echo "== Lion Land verify =="
node --version
node --test test/journey.test.js test/invariants.test.js test/time-events.test.js test/hardening.test.js test/closure.test.js 2>&1 | grep -E "^# (tests|pass|fail)"
node tools/gate.js
node tools/census.js /tmp/ll-verify-census.json
echo "== verify complete =="
