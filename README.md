# Skein for Windows

**Product review draft · Two offline demos and a SQLite test prototype, no browser build**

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
| [6. Delivery plan](docs/delivery.md) | Implementation order, storage, dependencies, failure drills and launch criteria |

## Supporting research

- [Research foundations](docs/research.md) covers published studies and existing browsers.
- [Additional concepts](docs/design.md) explores resuming work, comparing pages and reusable routines.
- [Daily browser checklist](docs/requirements.md) covers migration, compatibility, accessibility and reliability.
- [Windows experiments](docs/windows.md) describes engine comparisons, performance measurements and an optional task-resumption study.

## Open decisions

The first release is Windows only. Deep customization and the core workflows in the product brief are the design priorities. Exact defaults remain proposals.

1. Should full uBlock Origin compatibility be mandatory? This affects engine selection before UI work begins.
2. Should Essentials open on demand or always stay live? The draft favors opening on demand.
3. Should each Space inherit one Home layout until customized? The draft favors inheritance.
4. Which data must move between devices before people will switch? The prototype keeps data local.

The research combines published studies, product documentation and community reports. It does not include original interviews, a working build or compatibility results. Community requests identify problems worth testing. They cannot establish how widespread a preference is.
