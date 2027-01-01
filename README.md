<picture><source media="(prefers-color-scheme: dark)" srcset="design/logo/logo-dark.svg"><img src="design/logo/logo-light.svg" alt="Sennit" height="64"></picture>

# A browser for Windows that remembers what you were doing

Sennit keeps your projects and accounts apart, and brings you back to the exact place where you stopped. It is built on Firefox, so your extensions and websites work. Free, open source, and everything you write in it stays on your computer.

**[Download](https://github.com/SAKTHIVEL280/sennit/releases)** · [Installing](docs/installing.md) · [What is new](CHANGELOG.md) · [Report a problem](https://github.com/SAKTHIVEL280/sennit/issues) · [Support Sennit](https://github.com/sponsors/SAKTHIVEL280)

![A Sennit window with tabs at the side and a page](docs/pictures/window.png)

> **Early version.** Sennit is for people who like to test. Keep another browser, and keep a copy of what matters to you. Windows warns before it installs Sennit, because there is no paid signature. [Why, and what to check](docs/installing.md).

## What it does

**Spaces.** One for work, one for university, one for yourself. Each has its own tabs, pins, colors and Home, and can have its own logins, so two accounts of one site stay signed in side by side.

**Pick up here.** Save a page with the next thing you want to do. Later you come back to that question, not only to the address.

![Home with a clock, tasks, notes and the next step](docs/pictures/home.png)

**Home instead of an empty tab.** Close the last tab and your Home is there: clock, tasks, notes, timers, habits, your day, or nothing at all. No news, no advertising.

**Tabs where you want them.** On top, below, left or right, or all in one column with the address. Hide everything, and it slides back when you move to the edge.

![Two pages side by side in a split view](docs/pictures/split.png)

**Peek and split view.** Look at a link over the page you are reading, and close it with Esc. Or put up to four pages side by side.

**Focus.** Choose one thing and the pages it needs. Sennit asks before you wander off, and never locks you out.

![Sennit Settings with a small picture of the window](docs/pictures/settings.png)

**Your look.** Colors and blends for every Space, pictures, letters, corners, spacing, your own shortcuts and mouse gestures. Save a layout, or share it as a file.

**Fast or frugal, as you like.** Say what matters most to you: speed, a balance, or battery and memory. Tabs you do not use go to sleep.

## Privacy

- No account, no usage data, no suggestions sent to us. Sennit has no server.
- It asks GitHub every 6 hours, and when you open Settings, whether there is a new version. GitHub sees your internet address then.
- A crash report is never sent by itself. You see its text first.
- uBlock Origin works in full, and setup offers it.
- **Missing so far:** Sennit does not warn about dangerous websites and downloads yet. Check the address before you enter a password.

[More about privacy](docs/privacy.md)

## Get it

You need Windows 11, 64-bit. Download the installer from the [releases](https://github.com/SAKTHIVEL280/sennit/releases), open it, and answer twelve short questions, or skip them. Later versions come by themselves, or Sennit asks you first.

Something is wrong? [Open an issue](https://github.com/SAKTHIVEL280/sennit/issues) with what you did, what you expected and what happened. Please use invented names and addresses, because everybody can read it. Security problems go a [private way](SECURITY.md).

## Support

Sennit is made by one person, without investors and without advertising. If it helps you, you can [sponsor it on GitHub](https://github.com/sponsors/SAKTHIVEL280). A good description of a fault helps as much.

## Start here if you want to build or change it

Sennit is a set of patches and its own interface on top of the source of Firefox ESR. The Windows version is built on Linux, in a container.

```sh
python3 tools/build.py build      # the Windows installer, 2 to 45 minutes
python3 tests/browser/run.py      # all tests of the window, in Firefox for Linux
python3 checks/repo.py && python3 checks/review.py
```

| Document | What it covers |
| --- | --- |
| [Contributing](CONTRIBUTING.md) | Setting up, branches, commits and when a change is done |
| [Build guide](docs/engineering/build.md) and [architecture](docs/engineering/architecture.md) | How a build is made, and where code goes |
| [Features and their state](docs/beta.md) | Everything the first beta holds, and how each part is accepted |
| [Product](docs/product.md), [layouts](docs/layouts.md), [Home](docs/home.md), [customization](docs/customization.md) | How Sennit behaves, in detail |
| [Design system](docs/engineering/design-system.md) and [motion](docs/motion.md) | Colors, sizes, wording and movement |
| [Leak prevention](docs/engineering/leaks.md) and [reliability](docs/resilience.md) | What must never get out, and what must never get lost |
| [Releases](docs/engineering/releases.md) and [risks](docs/engineering/risks.md) | Versions, updates, Firefox upgrades and what could go wrong |
| [Glossary](GLOSSARY.md) | The one name for each thing |

The [interactive review](Sennit-review.html) holds the whole plan as one page that works offline. On GitHub choose **Download raw file** first.

<details><summary>Decisions, research and history</summary>

Decisions: [Gecko](docs/adr/0001-gecko-engine.md), [full beta scope](docs/adr/0002-full-scope-beta.md), [patches over pinned source](docs/adr/0003-patches-over-pinned-source.md), [Essentials belong to containers](docs/adr/0004-essentials-belong-to-containers.md), [compact mode may hide the address](docs/adr/0005-compact-mode-may-hide-the-address.md), [Firefox keeps the bookmarks](docs/adr/0006-firefox-keeps-the-bookmarks.md).

Research: [why people switch or leave](docs/perspectives.md), [published studies](docs/research.md), [daily browser checklist](docs/requirements.md), [what makes it recognizable](docs/identity.md), [optional tools](docs/personalization.md), [further experiments](docs/design.md) and [failures that were reviewed](docs/audit.md).

Testing: [first milestone](docs/engineering/m0-tests.md) and its [results](docs/engineering/m0-results.md), [delivery](docs/delivery.md), [field tests](docs/field-tests.md), [Windows](docs/windows.md) and the [answers of the owner](docs/owner-answers.md).

</details>

`main` holds what the owner has accepted, `develop` what is being built. Coding agents start with `AGENTS.md`.

## License

Sennit’s own code uses the [Mozilla Public License 2.0](LICENSE). Sennit is an independent browser, built on the open source code of Firefox. Mozilla does not make or support it. A sennit is a cord braided from several strands.
