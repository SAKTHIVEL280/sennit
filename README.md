# Skein for Windows

**Plan for a full-featured first beta · No browser build yet**

Built on Gecko, the Firefox engine. Every interface animation must run at 60 FPS or better with smooth curves. See [what ships in the first beta](docs/beta.md) and [the motion requirement](docs/motion.md).

Skein should feel quiet on the first day and let people change nearly every part of their workspace as they learn what they need. Close the last tab and Home appears. A student might keep a timer and two assignments there. Someone else might choose a single clock or a blank window.

## What broke in review

Read the [failure cases, retests and remaining risks](docs/audit.md) before deciding whether to build. From the extracted package run `python checks/review.py` with Python 3 and Node.js. See `checks/before-after.txt` for recorded failures and `checks/results.txt` for the latest test run. The temporary databases test interrupted saves, retry behavior and stale alerts. No installation or real user data is required beyond the two runtimes.

## Pick up here

Save a page with the next thing you want to do. Come back to the exact question, comparison or check you left unfinished. A developer planning a trip can use both the viewport check and the travel comparison. No permanent role or account is required.

Open [the interactive review](Skein-review.html) locally in a browser. If viewing the file on GitHub choose **Download raw file**. The demos use fictional pages and work offline.

- [What makes Skein recognizable](docs/identity.md) compares existing products and sets up a test of the idea.
- [Optional setup and 13 use cases](docs/personalization.md) explains which tools people can choose, mix or remove.
- [Reliability and recovery](docs/resilience.md) covers failed saves, privacy boundaries, migration and release checks.

## Start here

[Try the interactive layout preview](Skein-review.html#preview) in the offline review. Switch tab position, compact mode and target spacing separately. Pick a tab and check that your selection survives. The preview uses sample pages and saves nothing.

**Core design decision.** Horizontal and vertical layouts have equal priority. Compact mode can be combined with either, including touch spacing. People should be able to try one change, see what it affects and undo it without rebuilding their setup.

- [Layout specification](docs/layouts.md) covers behavior, competing user preferences and creative controls.
- [Windows engineering and field tests](docs/field-tests.md) turns those choices into implementation boundaries, failure cases and a pilot plan.

| Document | What to review |
| --- | --- |
| [1. Product behavior](docs/product.md) | Spaces, identity, Essentials, pins, Focus and bookmarks that remember why you saved a page |
| [2. Customization](docs/customization.md) | Vertical and horizontal tabs, themes, toolbars, shortcuts, panels and layout recovery |
| [3. Home and widgets](docs/home.md) | Clock, notes, tasks, timers, reminders, scheduling and Windows sleep behavior |
| [4. Other users’ perspectives](docs/perspectives.md) | Reasons people switch or leave, competing requests and accessibility needs |
| [5. Privacy and extensions](docs/privacy.md) | Full uBlock Origin, Lite, engine constraints, permissions and data controls |
| [6. Delivery plan](docs/delivery.md) | Technical boundaries, storage, dependencies, failure drills and launch criteria |
| [7. First beta](docs/beta.md) | Every feature, its milestone, acceptance check and status |
| [8. Motion](docs/motion.md) | The 60 FPS requirement, curves, animation catalog and tests |

## For engineers and agents

- [Glossary](GLOSSARY.md) fixes the name of every concept.
- `AGENTS.md` is the starting point for Claude and other coding agents. `CLAUDE.md` loads it.
- [Contributing](CONTRIBUTING.md) covers branches, commits, reviews and the definition of done.
- [Design system](docs/engineering/design-system.md) explains the tokens in `design/tokens.css`, components and wording.
- [Leak prevention](docs/engineering/leaks.md) covers data, network, memory and repository leaks.
- [Architecture](docs/engineering/architecture.md), [releases](docs/engineering/releases.md) and [risks](docs/engineering/risks.md)
- Decisions: [Gecko](docs/adr/0001-gecko-engine.md), [full beta scope](docs/adr/0002-full-scope-beta.md), [patches over pinned source](docs/adr/0003-patches-over-pinned-source.md), [Essentials belong to containers](docs/adr/0004-essentials-belong-to-containers.md)
- Skein’s own code uses the [Mozilla Public License 2.0](LICENSE).

## Supporting research

- [Research foundations](docs/research.md) covers published studies and existing browsers.
- [Additional concepts](docs/design.md) explores resuming work, comparing pages and reusable routines.
- [Daily browser checklist](docs/requirements.md) covers migration, compatibility, accessibility and reliability.
- [Windows experiments](docs/windows.md) describes engine comparisons, performance measurements and an optional task-resumption study.

## Open decisions

The first release is Windows only. The owner has chosen Gecko and a first beta containing every listed feature, built and tested one part at a time. The [decision list](docs/beta.md) records what is settled. These questions remain open.

1. Can Windows code signing be obtained for free?
2. Can protected video services such as Netflix be supported?
3. Which data must move between devices before people will switch? The first beta keeps data local and offers export.

The research combines published studies, product documentation and community reports. It does not include original interviews, a working build or compatibility results. Community requests identify problems worth testing. They cannot establish how widespread a preference is.
