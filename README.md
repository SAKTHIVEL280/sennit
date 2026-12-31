<picture><source media="(prefers-color-scheme: dark)" srcset="design/logo/logo-dark.svg"><img src="design/logo/logo-light.svg" alt="Sennit" height="64"></picture>

# Sennit for Windows

**A browser that keeps projects and accounts apart and helps you return to unfinished work.**

Sennit is being built and tested by its owner. There is no public release yet. Testers find what to expect in [Installing Sennit](docs/installing.md). Sennit is based on Gecko, the Firefox engine, and the first beta will contain [every feature on this list](docs/beta.md). A sennit is a cord braided from several strands.

## Pick up here

Save a page with the next thing you want to do. Come back to the exact question, comparison or check you left unfinished. Close the last tab and Home appears with whatever you chose to keep there: a timer and two assignments, a single clock, or nothing at all.

Every interface animation must run at [60 FPS or better with smooth curves](docs/motion.md), or a steady 30 on battery, and never flutter. Horizontal and vertical tabs have equal priority, and compact mode works with both.

## Start here

Open [the interactive review](Sennit-review.html) in a browser, or go straight to [the layout preview](Sennit-review.html#preview). On GitHub choose **Download raw file** first. It works offline with sample pages and saves nothing.

| Document | What it covers |
| --- | --- |
| [First beta](docs/beta.md) | Every feature, its milestone, acceptance check and status. The list to finish before building starts. |
| [Product behavior](docs/product.md) | Spaces, containers, Essentials, pins, Peek, Focus and bookmarks that remember why you saved a page |
| [Layouts](docs/layouts.md) | Tab positions, everything in one column, compact mode, competing preferences and recovery |
| [Home and reminders](docs/home.md) | Clock, notes, tasks, timers, scheduling and Windows sleep behavior |
| [Customization](docs/customization.md) | Space themes, the Customize panel, toolbars, shortcuts and panels |
| [Installing Sennit](docs/installing.md) | The warning of Windows, what installing changes and how to remove it |
| [Motion](docs/motion.md) | The 60 FPS requirement, curves, animation catalog and tests |
| [Privacy and extensions](docs/privacy.md) | uBlock Origin, permissions and data controls |
| [Suggestions](docs/personalization.md) | Optional tools for 13 situations, offered from Settings |
| [What makes it recognizable](docs/identity.md) | The idea behind Pick up here and how to test it |

## Build and quality

| Document | What it covers |
| --- | --- |
| [Contributing](CONTRIBUTING.md) | Branches, commits, reviews and the definition of done |
| [Architecture](docs/engineering/architecture.md) | Where code goes, and which machine builds and tests it |
| [Build guide](docs/engineering/build.md) | Making a Windows build on Linux and testing it |
| [M0 test steps](docs/engineering/m0-tests.md) and [results](docs/engineering/m0-results.md) | How the first milestone is proven, and what happened |
| [Design system](docs/engineering/design-system.md) | Logo, tokens, components, accessibility and wording |
| [Leak prevention](docs/engineering/leaks.md) | Data, network, memory and repository leaks |
| [Answers of the owner](docs/owner-answers.md) | What was asked, what was answered and what follows |
| [Reliability and recovery](docs/resilience.md) | Failed saves, migration and release checks |
| [Releases](docs/engineering/releases.md) and [risks](docs/engineering/risks.md) | Versions, Firefox upgrades and what could go wrong |
| [Delivery](docs/delivery.md), [field tests](docs/field-tests.md) and [Windows testing](docs/windows.md) | Technical boundaries, failure cases and measurements |
| [Glossary](GLOSSARY.md) | The one name for each concept |

Decisions: [Gecko](docs/adr/0001-gecko-engine.md), [full beta scope](docs/adr/0002-full-scope-beta.md), [patches over pinned source](docs/adr/0003-patches-over-pinned-source.md), [Essentials belong to containers](docs/adr/0004-essentials-belong-to-containers.md), [compact mode may hide the address](docs/adr/0005-compact-mode-may-hide-the-address.md), [Firefox keeps the bookmarks](docs/adr/0006-firefox-keeps-the-bookmarks.md). Coding agents start with `AGENTS.md`.

`main` holds the settled plan and every accepted milestone. Work in progress is on `develop`.

Run the checks with Python 3 and Node.js. [Contributing](CONTRIBUTING.md) has the one-time setup.

```sh
python3 checks/repo.py
python3 checks/review.py
```

## Research behind it

[Review failures and retests](docs/audit.md), [why people switch or leave](docs/perspectives.md), [published studies](docs/research.md), [daily browser checklist](docs/requirements.md) and [further experiments](docs/design.md).

The research combines published studies, product documentation and community reports. It includes no original interviews, working build or compatibility results. Community requests identify problems worth testing. They cannot establish how widespread a preference is.

## Open questions

1. Can Windows code signing be obtained for free?
2. Can protected video services such as Netflix be supported?
3. Which data must move between devices before people will switch? The first beta keeps data local and offers export.

## License

Sennit’s own code uses the [Mozilla Public License 2.0](LICENSE). Report security problems as described in [SECURITY.md](SECURITY.md).
