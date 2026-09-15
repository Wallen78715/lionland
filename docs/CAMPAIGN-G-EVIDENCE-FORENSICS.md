# CAMPAIGN G — EVIDENCE / ARCHIVE FORENSICS
An orthogonal technique never run adversarially before: attack the EVIDENCE
rather than the product. Forty turns of archives, manifests and clean-room
claims had never themselves been audited.

## Custody verified
- Frozen audit target `294ffaa`: commit and TREE both unchanged, and the tree of
  `lionland-v0.4.0-metaverse-candidate` is the identical object.
- 65 tags, every one annotated. No lightweight tag, no rewritten tag.

## Attacks run against the shipped package
| Attack | Result |
|---|---|
| flip one byte in a listed file | caught |
| delete a listed file | caught |
| **add an unexpected, unlisted file** | **NOT CAUGHT — finding** |
| wildcards substituting for exact identities | none present |
| absolute paths or `../` traversal in the archive | none present |
| writer absolute paths in the package | none present |
| credential patterns | 24 matches, ALL benign |

The credential matches were "The Secret of the Starlight", "no accounts, no
passwords" and "contains no secret values" — mostly DENIALS. The same error class
as the calorie scan, the claim census and the creation fabric: a prohibition read
as a violation. Recorded rather than filed.

## TWO TOOLING GAPS FOUND
1. **`handoff/verify.sh` never checked the manifest at all.** Every manifest
   verification across forty turns was run BY HAND. Evidence a recipient cannot
   reproduce from the package is not evidence.
2. **`sha256sum -c` does not detect an extra file.** It proves every LISTED file
   is intact and says nothing about a file that is present and unlisted —
   exactly what LL-MAX §006 forbids. An unexpected file passed verification.

Both are AUDIT TOOLING, not product: the shipped client is untouched, so this
does not disturb the Finding 19 decision or the clean-streak accounting.

`verify.sh` now verifies the manifest and compares the exact file SET, failing
with `MANIFEST_EXTRA_FILES` on any unlisted member. Proven on a fixture against
a clean package, an extra file, and a tampered file. The current shipped package
verifies exact.
