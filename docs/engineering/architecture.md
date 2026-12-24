# Architecture

Where code goes and why. The boundaries come from the [delivery plan](../delivery.md). The repository shape is proposed in [ADR 3](../adr/0003-patches-over-pinned-source.md) and gets proven in M0.

## Repository

Folders marked “M0” do not exist yet.

| Path | Holds |
| --- | --- |
| `design/tokens.css` | Design tokens, packaged into the browser |
| `design/logo/` | Logo files. Source for the Windows app icon. |
| `docs/engineering/m0-tests.md` | Test steps for the first milestone |
| `engine.json` | Exact Firefox ESR version, source address and SHA-256 |
| `patches/` (M0) | Small changes to Firefox’s own files, one purpose per patch |
| `sennit/` (M0) | Our own files, copied into the Firefox tree at build time |
| `tests/` (M0) | Browser, storage and frame-rate tests |
| `engine/` (M0, ignored by git) | Downloaded Firefox source and build output |
| `prototype/`, `checks/` | Executable rules from the review. Reference for the real code, never shipped. |

## Modules

| Module | Owns | Must not |
| --- | --- | --- |
| Firefox engine | Pages, sandbox, network, permissions, passwords, extensions, container storage | Be changed when our own file could do the job |
| Window controller | Active Space, selected tab, active pane, Focus state, commands | Store personal content |
| Layout service | Resolving defaults, profile, Space and window settings. Preview, confirm, undo and safe start. | Reload a page or run imported code |
| Library | Bookmarks, notes, tasks, follow-ups and events in a transactional database | Store passwords, cookies or private-window data |
| Scheduler | One timer and reminder authority per profile, plus Windows alerts | Put titles or notes in alert text |
| Home and widgets | Showing Library and Scheduler records | Keep its own copy of the data |
| Import and export | Staging, validating and previewing files | Execute markup or fetch addresses |

Interface code asks a module for data. It never opens the database or the Windows scheduler itself.

## Rules that already have executable examples

| Rule | Source | Example |
| --- | --- | --- |
| Which Home appears | [Home decision table](../home.md) | `checks/spec.py` |
| Routing, close, reminder and layout ordering | [Audit](../audit.md) | `checks/concept.py` |
| Save, retry, restore and stale alerts | [Resilience](../resilience.md) | `checks/storage.py`, `prototype/store.py` |

Port the cases to browser tests when building the real feature. Passing the model says nothing about the browser.

## Changing Firefox

Try these in order: a Firefox setting, our own file, a hook in a Firefox file that calls our code, and last a larger patch. Each patch header states its purpose, feature ID and how to tell when it can be removed.

Modified Firefox files remain under the [Mozilla Public License](https://www.mozilla.org/en-US/MPL/2.0/FAQ/). When a build is distributed, their source must be available to its recipients. A modified build cannot use the [Firefox or Mozilla names and logos](https://www.mozilla.org/en-US/foundation/trademarks/distribution-policy/) without written permission.

## Build platforms

| Where | Job |
| --- | --- |
| Linux development PC | Edits code and makes the Windows build, if M0 proves this works |
| GitHub | Stores the code and checks every change. Its free machines have [14 GB of disk and four processors](https://docs.github.com/en/actions/reference/runners/github-hosted-runners), and jobs [stop after six hours](https://docs.github.com/en/actions/reference/limits). A full Firefox build does not fit. |
| Windows VM on the Linux PC | Installs each build and runs functional tests |
| The same PC restarted into Windows | Frame rate, battery, display scaling and final acceptance. Collect these tests into one session, because Linux and its build tools are unavailable meanwhile. |
| Borrowed PCs | Touch and pen in M2, and an 8 GB machine before M10. The owner runs these tests. |

Never attach a personal computer to this public repository as a GitHub build machine. A stranger’s pull request could run code on it.

Windows 11 x64 is the only platform that counts for test results. Mozilla documents native [Windows builds](https://source.firefox.dev/docs/setup/windows_build.html), with 8 GB or more of memory recommended and at least 40 GB of free disk space.

Two shortcuts need proof in M0 before anyone relies on them:

- **Building for Windows from Linux.** Mozilla’s steps appear on a page written for [ESR 115](https://source.firefox.dev/docs/contributing/build/working_with_esr_115.html). They may not work for the current ESR.
- **Artifact builds.** These download Mozilla’s compiled parts, so only script, style and markup can change. The [guide](https://source.firefox.dev/docs/contributing/build/artifact_builds.html) calls them delicate and does not mention forks.
