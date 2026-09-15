# Lion Land — Restore & Verify (independent environment)
Requirements: Node.js 22+, git. No network, no npm install needed.

1. git clone lionland.bundle lionland && cd lionland
2. bash handoff/verify.sh
   Expected: all tests pass, GATE_GREEN, census derived.
3. Open dist/lionland-first-playable.html in a browser for the first playable.
4. Optional: node tools/mutate.js reruns the mutation campaign (isolated /tmp copies).

The reviewer challenges/verifies this frozen candidate (§095). The builder does
not silently repair findings; findings return for adjudication.
