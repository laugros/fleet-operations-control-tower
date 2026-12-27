# G1 candidate integrity root mechanism

**Release:** `DEMO-R1 v2.1.4`  
**State:** `PENDING_FINAL_REVIEW`  
**Authority:** technical evidence only; does not authorize merge or G2-G6  
**Open formal blocker:** `PR1-BLK-005`

## Purpose

The candidate root freezes the complete technical correction surface prepared
after the R9 blocker correction. It detects drift in executable G1 behavior,
migrations, normative contracts, runner code, tests, integrity tools,
configuration, documentation and historical evidence. It is independent from
the mutable baseline manifest and `SHA256SUMS.txt` inventories.

The repository-local verifier establishes only a match against the pending
candidate. Final authenticity requires an independent R10 recomputation, the
full reviewed commit SHA, the literal candidate-root file hash and a formal
repository-embedded decision.

## Reproducible commands

The candidate is created once, after every protected file is final. Git uses
LF for text files under `.gitattributes`. Run creation from a checkout of the
intended Git tree after recomputing the derived inventories. An existing
working tree can still contain CRLF files from an earlier checkout.

```text
node tools/g1-candidate-root.mjs create
```

Creation uses exclusive file semantics and refuses to overwrite an existing
revision. Candidate `v1` was invalidated during pre-commit validation when a
protected negative-test expectation required correction. Candidate `v2` was
invalidated when final diff review found its write guards still bound to the
v1 path. Candidate `v3` was invalidated by R9-BLK-001 because the already
applied foundation migration had been changed retroactively without an
append-only upgrade migration. Candidate `v4` matched the Windows working
tree, but 14 protected files differed from the bytes stored by Git because
of line-ending conversion. Candidates `v1` through `v4` remain byte for byte
unchanged. Candidate `v5` is the technical review target for R10.
Verification is read-only:

```text
node tools/g1-candidate-root.mjs verify
node tools/verify-g1-assembly.mjs
```

Run both checks in a clean checkout of the candidate commit. The expected technical result is
`PASS_CANDIDATE_MATCH_PENDING_RATIFICATION` with
`merge_authorized: false`. Ratification validation is deliberately unavailable
until an independently approved decision contract exists.

## Protected-set derivation for v5

The v5 scope is derived from the complete diff against PR base
`880e2f202014f8a9f17f58657ccf49e45541f796`, including untracked candidate
work. After v5 exists, the diff has 54 paths. Seven are outside the
protected set: `SHA256SUMS.txt` and the baseline manifest are derived inventory
layers, while candidates v1-v5 are excluded to prevent self-reference and to
preserve all prior roots literally. The remaining 47 changed paths are all
protected. The original foundation migration is the sole additional protected
path: it no longer differs from the base, but remains protected so any future
retroactive edit is rejected. The resulting protected set contains 48 files,
including `.gitattributes`, both immutable R9 evidence files, the append-only
migration and its upgrade/clean-install test.

## Post-review boundary

The candidate records an exact allowlist for review reports, review evidence,
future decision artifacts, authorization-control evolution, baseline manifest
and final checksum inventory. Presence in that allowlist is not authorization.
Every later control change remains subject to the human decision, schema
validation, preservation of the G2-G6 blockers and post-decision audit.

## Threat-model limit

The candidate prevents accidental or technical self-consistent recomposition.
It is not itself authority, and a verifier in the same repository cannot defend
against coordinated malicious replacement of itself, the candidate and the
protected files. R10 must recompute the complete set independently.
