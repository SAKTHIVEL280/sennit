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
| `tools/build.py`, `tools/Containerfile`, `tools/mozconfig` | The build command, its container and Firefox’s build options. See the [build guide](build.md). |
| `patches/` | Small changes to Firefox’s own files, one purpose per patch, applied in the order of their numbers |
| `sennit/branding/` | Sennit’s name, installer texts and default settings. `tools/brand.py` adds the pictures, drawn from `design/logo/`, and refuses to finish while a file is still Mozilla’s. |
| `tests/names.py` | Lists every place in a built installer that still names Firefox, Mozilla or Nightly |
| `tests/windows/` | Test scripts that run in the Windows VM, and the runner that starts them |
| `tests/` (M0) | Browser, storage and frame-rate tests |
| `engine/` (ignored by git) | Downloaded Firefox source and build output |
| `checks/design/` | Browser checks of the clickable designs. `design/screens.html` holds its own source, so edit it directly. |
| `prototype/`, `checks/` | Executable rules from the review. Reference for the real code, never shipped. |

## Modules

| Module | Owns | Must not |
| --- | --- | --- |
| Firefox engine | Pages, sandbox, network, permissions, passwords, extensions, container storage | Be changed when our own file could do the job |
| Window controller | Active Space, selected tab, active pane, Focus state, commands | Store personal content |
| Layout service | Resolving defaults, profile, Space and window settings. Preview, confirm, undo and safe start. | Reload a page or run imported code |
| Library | Notes, tasks, follow-ups, events and what Sennit adds to a bookmark, in a transactional database. Firefox keeps the bookmark itself, as proposed in [ADR 6](../adr/0006-firefox-keeps-the-bookmarks.md). | Store passwords, cookies or private-window data |
| Scheduler | One timer and reminder authority per profile, plus Windows alerts | Put titles or notes in alert text |
| Home and widgets | Showing Library and Scheduler records | Keep its own copy of the data |
| Import and export | Staging, validating and previewing files | Execute markup or fetch addresses |

Interface code asks a module for data. It never opens the database or the Windows scheduler itself.

**First frame.** `window.js` sets a window up in its `load` event, because Firefox shows the window right after that. The colors, name and button of the Space are drawn there too, before Firefox has brought back the tabs. Code that changes how the window looks belongs there. `tests/browser/first-paint.js` compares the first frame with the settled window.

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

## One of each

**Owner decision, 24 December 2026.** Nothing of Firefox’s may overlap with Sennit’s. In an earlier browser two sets of bookmarks got in each other’s way. Each thing below has one store and one screen. A new feature must name its row here before it is built.

| Thing | Store | What people see | What of Firefox’s is switched off |
| --- | --- | --- | --- |
| Bookmarks | Firefox’s, see [ADR 6](../adr/0006-firefox-keeps-the-bookmarks.md). The Library adds the reason, collections and next step. | Sennit’s save row, panel and shelf, and the form of Pick up here | Its save window, library window and bookmarks sidebar |
| History | Firefox’s | The side panel (`panel.js`) | Its library window and its history sidebar |
| Downloads | Firefox’s | The button in the toolbar, the side panel and `about:downloads` | Its library window |
| Reading list | The unread mark of a bookmark, in the Library | The side panel, and “Reading list” in the shelf and in the list of bookmarks | None. Firefox for Windows has no list like it. |
| Side panel | Two settings of its own, the side and the width, and the open list in the session | One panel for five lists | Its sidebars for bookmarks and history. Extensions keep theirs. |
| Bringing things from another browser | None | **From another browser** (`other-browsers.js`, `OtherBrowsers.sys.mjs`), also after the first start | Its import window. Its code still finds the browsers and copies history and passwords |
| Suggestions of tools | None | **Find tools for me** (`find-tools.js`, `Tools.sys.mjs`). It keeps no answers | Nothing. Firefox’s feature tips stay off |
| Saved layouts | None | The list in the section Look (`layouts.js`, `Layouts.sys.mjs`), kept in the setting `sennit.layouts` | Nothing |
| Letters of the interface | None. Firefox’s fonts are for websites and stay in Engine Settings | **Letters** in the section Look (`Layout.sys.mjs`, `FONTS`) | Nothing |
| Picture behind the window | Its themes from the add-ons site, taken out by patch 0012 | The theme of a Space (`controls.js`, `keepPicture`), one file per picture in the profile | Nothing more |
| Buttons of the bar | Firefox’s, `browser.uiCustomization.state` | The lists in the section Address (`edit-buttons.js`), and Firefox’s screen for dragging them in the window | Its choices for spacing, title bar and theme on that screen |
| Shortcuts | Firefox’s, `customKeys.json` in the profile | The section Keys of Sennit Settings (`keys.js`, `Shortcuts.sys.mjs`) | Nothing. `about:keyboard` reads the same file and no link leads to it. |
| Gestures | `sennit.gestures` and `sennit.gestures.actions` | The same section, and a sign on the page (`gestures.js`) | None. Firefox has swipes of a touchpad only. |
| Home and new tab | The Library | Sennit’s Home | Firefox Home, its stories, shortcuts and search box |
| Open tabs | Firefox’s, with each tab’s Space noted in the session | One tab strip | Recent browsing, the list of all tabs in the toolbar, and in Windows the button that puts a site in the taskbar as an app (`browser.taskbarTabs.enabled`). That one takes the tab out of its Space and is not in the beta scope. |
| Essentials | Firefox’s pinned tabs | Icons above the tabs | The word “pin” for them |
| Pins | The file of Spaces, `sennit/spaces.json` in the profile, with a live tab when open | Rows below the Essentials | None |
| Containers | Firefox’s, with Sennit’s icon and color beside it in the file of Spaces | Sennit’s container list | Its four example containers and the menus that open its container settings |
| Undo and session | Firefox’s session store | Sennit’s Undo | None |
| Settings | Firefox’s settings, plus `sennit.*` | One page. `sennit/content/settings.js` adds Sennit’s sections to Firefox’s and stops with an error when an update changes the sections it takes out. | Account and sync, appearance, AI, Labs, layout, containers and recommendations |
| Timer | One, in `HomeTimer.sys.mjs`, saved in the setting `sennit.timer` | The Timer cards of Home | Firefox’s own timer on its new tab page, which Home replaces |
| Layout | One setting, `sennit.layout`, and the value `sennit.layout` of a window in the session for what differs in it | View → Layout and Sennit Settings, the side of the tabs and the place of the address also in Customize | Its sidebar settings and switch for vertical tabs |
| Updates | Firefox’s updater, with our address, our two keys and a folder of its own (patch 0022, `tools/updates.py`) | About Sennit and Firefox’s settings, both only once there is an address | Its maintenance service and its scheduled task, which act while the browser is closed |
| Crash reports | Firefox’s, in `Crash Reports` beside the profiles, kept 30 days and ten at most (patch 0023) | `crash-reports.js`, and the window after a crash of the whole browser | Sending: its window, its page after a crash, its bar about unsent reports and its messages without asking |
| Profiles | Firefox’s, one folder for each. Its shared list holds only names, icons, colors and settings about reports, terms and the default browser (`SelectableProfileService.sys.mjs`, `permanentSharedPrefs`). | The name on the window and its list, `Profiles.sys.mjs` and `profiles.js` (SPC-07). | Its entries in the main menu, the account menu and the menu bar |
| Motion of tabs and sidebar | None | `gSennit.slideTabs` and `slideSpace`, by [the catalog](../motion.md) | Its scripted motion (`gReduceMotionOverride`), except while a tab is dragged |

A test opens each switched-off screen by its command and shortcut and expects Sennit’s instead.

## Build platforms

| Where | Job |
| --- | --- |
| Linux development PC | Downloads the source, edits code and makes every Windows build. Nothing is built on Windows, by owner decision. M0 proves this route. |
| GitHub | Stores the code and checks every change. Its free machines have [14 GB of disk and four processors](https://docs.github.com/en/actions/reference/runners/github-hosted-runners), and jobs [stop after six hours](https://docs.github.com/en/actions/reference/limits). A full Firefox build does not fit. |
| Windows VM on the Linux PC | Installs each build and runs functional tests |
| The same PC restarted into Windows | Frame rate, battery, display scaling and final acceptance. Collect these tests into one session, because Linux and its build tools are unavailable meanwhile. |
| Borrowed PCs | Touch and pen in M2, and an 8 GB machine before M10. The owner runs these tests. |

Never attach a personal computer to this public repository as a GitHub build machine. A stranger’s pull request could run code on it.

Windows 11 x64 is the only platform that counts for test results. Mozilla documents native [Windows builds](https://source.firefox.dev/docs/setup/windows_build.html), with 8 GB or more of memory recommended and at least 40 GB of free disk space.

Two routes needed proof in M0:

- **Building for Windows from Linux.** Mozilla builds [ESR 153 for Windows this way](https://github.com/mozilla-firefox/firefox/blob/esr153/taskcluster/kinds/build/windows.yml). Its step-by-step page was written for [ESR 115](https://source.firefox.dev/docs/contributing/build/working_with_esr_115.html), so version numbers there may be wrong for us. **Proven here on 24 December 2026**, see the build environment below.
- **Artifact builds.** These download Mozilla’s compiled parts, so only script, style and markup can change. The [guide](https://source.firefox.dev/docs/contributing/build/artifact_builds.html) calls them delicate and does not mention forks. Not tried.

### Build environment

Read from Mozilla’s ESR 153 source and proven here on 24 December 2026. The steps are in the [build guide](build.md), the evidence in the [M0 results](m0-results.md).

| Need | Reason |
| --- | --- |
| A Podman container without administrator rights | The PC’s own tools change with every system update. Docker on this PC needs administrator rights. |
| Python 3.12 in the container | Firefox’s build tool looks for versions up to 3.12. The PC has 3.14. |
| `msitools` in the container | Unpacks the Windows files |
| `--target=x86_64-pc-windows-msvc` and `--enable-bootstrap` | Build for Windows, and let Mozilla’s tool fetch the matching compilers and Windows files |
| The owner’s agreement to Microsoft’s license terms, given on 24 December 2026 | The build downloads about 2 GB of Microsoft’s Visual Studio and Windows SDK files. They are used to build and never enter this repository. |
| Windows VM closed during a build | Both need a lot of the PC’s 32 GB of memory |
