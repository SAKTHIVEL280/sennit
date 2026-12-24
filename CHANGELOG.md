# Changelog

Notable changes in plain language, newest first. Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

### Added

- [Clickable designs](design/screens.html) of the browser window, Home, New Space and first launch, waiting for the owner’s approval. One offline page, with the directions that were not chosen. Tabs can be dragged or right-clicked to pin them or make them Essentials.
- Setup is a window of its own that asks seven questions, shows the browser taking shape beside them, and then starts it
- Role and interest suggestions moved from setup to Settings as CUS-08
- A check that the clickable designs use the current tokens and load nothing from the network
- Requirement that every interface animation runs at 60 FPS or better with smooth curves
- Full first-beta scope with milestones and acceptance checks
- Design system, architecture, release, risk and contribution guides
- Generator for the offline review page
- Owner decisions on first launch, Essentials, containers, Home, ad blocking, licensing, signing, crash reports and testers
- “Ready to build” checklist, design direction, reference test setups and a warning about the product name
- Sennit logo in light, dark, one-color and 16-pixel versions
- Test steps for every M0 feature, a security policy and a bug report form
- Risks for browser services that need their own keys and for the update signing key
- Rules for tab groups, sleeping tabs and the reading list
- Build environment, read from Mozilla’s ESR 153 source. It needs 70 GB free, not 60.
- Glossary, leak-prevention guide and engineering skills for agents
- Checks that run before each commit and on GitHub, including a scan for secrets and personal paths
- Mozilla Public License 2.0 for Sennit’s own code
- Pinned Firefox ESR version and checksum. Nothing has been downloaded or built.

### Changed

- Design system version 1: eight rules of Sennit’s own, steps for designing any screen and five tests before the owner sees it. The checks now block common generated-looking effects.
- New neutral colors, a calmer main button in dark mode and Windows text sizes. The clock is no longer the largest text on Home.
- The plan is settled. Building happens on `develop`, and `main` receives a milestone after the owner accepts it.
- Profile, Space and window layouts (LAY-06) moved from M2 to M3, because they need Spaces. Checks that reach into a later milestone are now listed.
- Pre-beta hardware tests use borrowed PCs, so no build leaves the project early.
- The product is now called Sennit. It was called Skein.
- The accent color is the logo’s green.
- Builds are made on Linux and tested on Windows. Earlier chapters said to work entirely from Windows.
- “Pick up here” is the one name for saving pages with a next step. One chapter called it “Save for later”.
- Gecko is the chosen engine. Earlier chapters listed it as an open question.
- Essentials belong to containers, as in Zen, instead of being profile-wide shortcuts.
- The Home style once called Essentials is now called Shortcuts.
