# ADR 3: Keep patches over a pinned Firefox source

**Status.** Proposed. Accept or replace it at the end of M0.

**Context.** Firefox’s source is very large. Keeping a full copy in this repository would bury our changes and make upgrades harder to review.

**Options.**

| Option | For | Against |
| --- | --- | --- |
| Full fork of the Firefox repository | Normal Git merges | Huge history. Our changes are hard to see. |
| Pinned source plus patches and our own files | Small repository. Every Firefox change is visible and has a reason. | Patches must be reapplied at each upgrade |

**Decision.** Pin one ESR version by checksum. Keep our files in `skein/` and changes to Firefox’s files in `patches/`.

**Consequences.** Upgrades are a clear, repeatable task. Large patches become painful, which encourages small ones. M0 must rehearse one real point-release upgrade before this is accepted.
