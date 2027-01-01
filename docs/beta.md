# What ships in the first beta

[Review index](../README.md) · Scope, order and status

**Owner decision, 24 December 2026.** The first beta contains every feature in this list. Build and test them one milestone at a time. Nobody outside the project receives a build until the whole list passes.

This page is the only place that records feature status. Other chapters explain how each feature behaves.

**The plan is settled.** These documents were finalized on 24 December 2026. From here they change only when the owner decides something or a test proves a page wrong. Each change is listed in the changelog.

## How a milestone works

1. Build one feature at a time on its own branch.
2. Finish its checks. See the definition of done in `CONTRIBUTING.md`.
3. Give the owner a build and a short list of things to try.
4. Fix what the owner finds. After the owner accepts the milestone, merge `develop` into `main` and start the next one.

Status values are **Not started**, **In progress**, **In test**, **Accepted** and **Blocked**. Only the owner’s test moves a feature to Accepted.

**In test, 25 December 2026.** These features were used with real clicks and typing in Windows. Tests in Firefox for Linux check the main part of their “Accepted when” line, not every case of it. A Space does not keep a layout of its own, by owner decision of 26 December 2026, so SPC-01 is among them since that day. The words and outlines that show during a drag are newer than the last look in Windows (SPC-05). Others stayed In progress while a part of their line had not been seen in Windows: touch (LAY-09), an input method such as Japanese (LAY-12) and frame rates (SPC-11), among others.

**In test, 26 December 2026.** Separate profiles, Focus, reminders, your day, missed reminders, picking up a step and the search for a missing control were used with real clicks and typing in Windows too (SPC-07, FOC-01 to FOC-03, TIM-02, TIM-04, TIM-05, PUH-01, PUH-02, CUS-02). Focus was seen in Windows without a real call (FOC-02), and three missed reminders stood in one list there, seven only in a test (TIM-05). Still In progress: real sleep (TIM-01).

Later the same day these were used in Windows too: the three spacings, 100 tabs, resetting the layout by keyboard, containers, a rule for a site, tab groups after a restart, closing and bringing back tabs, 41 Spaces in one row, bookmarks in and out, hiding the card for the next step, one note written in two windows and an empty Home (LAY-03, LAY-04, LAY-07, SPC-02, SPC-03, SPC-06, SPC-08, SPC-12, BKM-04, PUH-03, HOM-03, HOM-05). Touch spacing was used with a mouse, not a finger. A container was made and used there; its color and deleting it were tested in Linux only (SPC-02). Of the Home decision table the last tab, Home itself and bringing a tab back were tried there; the other rows ran in Firefox for Linux (SPC-08).

A third round followed that day: Essentials, sleeping tabs, collections, search of bookmarks, the cards of Home and their sizes, the quick tools, and a Home of its own for a Space (SPC-04, SPC-09, BKM-02, BKM-03, HOM-02, HOM-09, HOM-10, HOM-12, HOM-14), then the looks of the cards and equal commands in every layout (HOM-11, LAY-05). A connected test call without a camera, a running upload and a form with typed words stayed awake while a plain page went to sleep (SPC-09). Moving a bookmark between folders was not tried there (BKM-02). That no search text leaves the computer was measured in Firefox for Linux, not in Windows (BKM-03). Of the cards, only tasks were cleared there, and the calculator, tasks and clocks were used without a connection (HOM-12). The menu of a tab was opened there with tabs on top, at the bottom, on the left, on the right and as icons, and a tab was moved, copied, closed and brought back from the row (LAY-05). Reader view, zoom, a PDF and the list of search engines worked with tabs on top. Translation was not tried, so DLY-05 stays In progress.

In the evening of 26 December 2026 the window buttons in the corner were used in Windows with a real mouse: the dots, a click thrown into the corner, links of a page right beside them, the Snap choices, moving the window by the column, the column on the right and spacing for touch (LAY-10). `tests/windows/window-buttons.ps1` passed there with 20 checks. Settings in two Spaces and translating a page from the column were tried too (CUS-10, DLY-05). A daily reminder for 2:30 in the night of 28 March 2027 said that there is no 2:30, and Windows had one alert planned for 3:00 and one at 2:30 for every day after it. The clock of the test PC set itself back, so no alert was seen in such a night that day (TIM-03). Every control has a name for a screen reader in Firefox for Linux. Narrator and NVDA were not tried (DLY-07).

Late that evening the curved line took the place of the dots. In Windows, with build 20261226174133 of commit `365f85b`, it was seen with soft, round and square corners, it left for the window buttons and came back, a link right beside it got its click, and a click thrown into the corner closed the window. `window-buttons.ps1` passed again with 20 checks, and all 130 browser tests passed in Firefox for Linux. How smoothly the line moves was measured in Linux only (LAY-10).

**31 December 2026.** The browser tests that ran only in Firefox for Linux until then now also run in the installed Windows build (`tests/windows/browser_tests.py`). They showed that menus, panels, the menu bar and the address looked a little different there, and those differences are gone. The two nights when the clocks change were gone through in Windows with `tests/windows/clock-changes.ps1`: a daily reminder for 2:30 gave one alert at 3:00 in March, one at the first 2:30 in October, none at the second one, and one on the day after. Sennit’s own list says that 2:30 came twice (TIM-03).

In the evening of 31 December these ran in the installed Windows build too, and moved to In test:

- The first launch with the keyboard alone, the controls in every state, contrast buttons, less movement, a slow animation that the frame check catches, search engines, reader, PDF and zoom, a translated page, picking up several tabs and pages whose container was deleted (CUS-07, DSN-01, DSN-02, DSN-04, DSN-05, DLY-05, PUH-04, HOM-07).
- The capture of the first launch is in [M0 results](engineering/m0-results.md) (DLY-06). Alerts passed there on 25 December (ENG-06).
- An update that was changed or signed by a stranger is refused, a good one is installed, and the older version goes back over it without a loss (DLY-10). Removing leaves nothing of Sennit but the person’s own data (DLY-09).
- A finger and a pen pull hidden tabs in from the edge of a window (LAY-09). At the left edge of the whole screen Windows takes a finger for its Widgets from about the first 20 pixels, so a maximized Sennit listens for 40. A pen works from the first.
- NVDA said a name at every stop of the tabs, the address, Home, the side panel and Settings. Nobody has listened to Narrator, so DLY-07 stays In progress.
- Microsoft’s Japanese input wrote a word in the address, in the bar and in the middle, and in a note: Space chose, Enter took the word and went nowhere, the first Escape belonged to the word (LAY-12). In the first try after Windows had installed that input, one letter was lost in the bar. It was right in all 20 tries after that, so the cause is unproven.
- Snap worked: halves, quarters and the choice under Win+Z. This test PC cannot change its display scale, so LAY-08 stays In progress.

ENG-02 is In test with a question for the owner: texts that say something true about Mozilla, such as whose list of certificate issuers is used, are still there. ENG-08 waits for the owner’s eye.

**All tests on `v0.1.0-alpha.4`, 31 December 2026.** Firefox for Linux passed 174 of 174. The installed Windows build passed 169 of 171. The other two were faults of the tests, one about where a menu of Windows may stand and one about how memory is counted. Both passed there after the tests were corrected, on the same build. Three tests run in Linux only.

**All tests on `v0.1.0-alpha.6`, 1 January 2027.** Firefox for Linux passed 186 of 186. The installed Windows build 20261231195118 of commit `dd14020` passed 183 of 183. The three left out there need a second profile, a sudden end of the program, or old data. One test was corrected on the way: it took a day for another one that was today in the virtual machine. Besides, windows were used in 352 different random orders in Firefox for Linux, 130 or 200 steps each, most of them before the last fixes. That found eight faults in Sennit, all fixed. Of 100 new orders after the fixes 99 passed, and the other one was a fault of the test, which asked for a card that does not exist. Windows still draws how a window is maximized, restored, minimized and closed as for any other program (`window-motion.ps1`). The virtual machine has no kind of sleep at all (`powercfg /a`), so TIM-01 waits for a real PC.

**`v0.1.0-alpha.7`, 1 January 2027.** A double click counted as two in several lists (see the changelog). Firefox for Linux passed 187 of 187 on commit `c4ed105`. In the installed Windows build 20261231212656 of that commit, the 34 tests of the changed parts and of the features around them passed. The other tests were not repeated there after `v0.1.0-alpha.6`.

**All tests on `v0.1.0-alpha.8`, 1 January 2027.** The rest of Sennit's own scripts and patches was read for faults, and the changelog lists what that found. On commit `b391fa0` Firefox for Linux passed 189 of 189, and 100 new random orders passed. The installed Windows build 20261231221657 of that commit passed 186 of 186. The installer of the release, build 20261231232522, was made again from the same commit after the tag, so that About names the version. Six of the tests were repeated on it and passed.

**`v0.1.0-alpha.9`, 1 January 2027.** Enter that was held on **Delete** deleted one entry after the other (see the changelog). On commit `cec464c` Firefox for Linux passed 190 of 190 at 100%. In the installed Windows build 20270101000945 of that commit 17 tests of the changed parts and of those around them passed at 100%. All 187 tests that run in Windows passed there with everything drawn at 150%. Eleven failed at first, because the tests expected whole pixels or photographed too little of the window, and passed after the tests were corrected. Nothing in Sennit had to change for it. Firefox's own setting made things larger, not Windows, so two displays with different scales, and touch, still need a real PC (LAY-08).

**`v0.1.0-alpha.10` to `v0.1.0-alpha.12`, 1 January 2027.** Alpha 10 was not finished in Windows: 32 of 207 tests had run there, all passed, when alpha 11 took its place. On alpha 11, commit `b2b2a54`, build 20270101142247, 207 of 208 passed in Windows. The other one, `downloads-wrong.js`, asked for a file name that Windows does not allow. Alpha 12, commit `109356e`, changes only the width of the name of the Space, and two tests. Firefox for Linux passed 211 of 211 on it. In its installed Windows build 20270101155146 ten tests were repeated, the corrected one among them. Nine passed at once. `many-tabs.js` once looked at an icon before it had loaded, passed three times after that, and waits for the icon now. With the real mouse there, the left edge brought the tabs, the top edge brought the bar over them, and both left again. The color behind the name of the Space stood in line with the tabs (LAY-09, LAY-02). An update from alpha 10 to alpha 12, signed with the real key, was installed there. One that was changed on the way and one of a stranger were refused, and alpha 10 went back over alpha 12 (`updates.py run`, DLY-10).

**`v0.1.0-alpha.13` and `v0.1.0-alpha.14`, 2 January 2027.** Alpha 13, commit `be2d87c`, passed 205 of 214 in Windows. Eight of the nine others stopped at a message that Sennit could not look for updates, and `priority.js` found no answer chosen under **What matters most**. Alpha 14, commit `5dc7c51`, corrects both. In its installed Windows build 20270101193753, 206 of 213 passed in the full run. For that run the test computer had started with a screen of 1024 × 768 in place of 1902 × 1030. Six tests that expect a wider window failed there and passed unchanged on the usual screen. The seventh, `priority.js`, compared with a value it had read too early. The test was corrected and passed. Firefox for Linux passed 216 of 217 on the same commit with the corrected test. The other one, `frames.js`, missed no frame. The minute changed during its own animation, so the clock on Home got its new time and laid out the window once. Only the clock is drawn again then. The test takes another turn in that case now. Updates were tried again with the real key: one that was changed on the way and one of a stranger were refused, a good one was installed without loss, and the older version went back over it (DLY-10). With the real mouse and keyboard, all twelve questions of setup, a new block in Your day, the card Today and both hidden bars worked (CUS-07, TIM-04, HOM-11, LAY-09).

**Checks that reach into a later milestone.** Accept the feature on what exists, then run the remaining part when its other half arrives.

| Feature | Accepted first on | Finished in |
| --- | --- | --- |
| LAY-05 Equal commands | Every command that exists in M2 | M3 for Spaces and containers, M7 for split view |
| LAY-09 to LAY-12, their settings | A plain **View → Layout** menu | M8, in Sennit Settings |
| LAY-12 Floating address bar | Open tabs, bookmarks from Firefox and visited pages | M3 for tabs of other Spaces, and for Essentials and containers |
| SPC-08 Close and restore | Tabs, undo and restore, with a plain empty view | M4, with the full Home decision table |
| HOM-08 Data manager | Notes, tasks and layouts | Every milestone that stores something new |
| HOM-09 Quick tools | Calculator, pinned sites and saved tasks | M5, with the reading list |
| HOM-11 Card styles | The cards that exist in M4, and Pick up here | M5 for the reading list, M6 for the timer and Today |
| HOM-15 The look of Home | Plain, picture, pattern, lettering and spacing | M8, with the colors and blends of CUS-09 |
| SPC-13 Peek | Everything except opening it beside the page | M7, with split view. Built on 31 December 2026. |

## Ready to build

M0 starts only when every line is checked. Problems found on paper cost minutes. The same problems found in a browser build cost days.

- [x] The owner has accepted the [final logo](../design/logo.html)
- [x] The owner has approved [clickable designs](../design/screens.html) of the browser window, Home, Space creation and first launch, in light and dark (24 December 2026)
- [x] The name has been searched for on the web and the owner has chosen Sennit
- [x] Every M0 feature has [written test steps](engineering/m0-tests.md) with an expected result
- [x] Every document has been read from start to end and the contradictions found are fixed (24 December 2026)
- [x] The Linux PC has at least 70 GB free for the source, tools, one build and a reserve (90 GB on 24 December 2026, so check again on the day)
- [x] The owner says to start (24 December 2026)

## Milestones

| Milestone | Result the owner can try | Main risk it settles |
| --- | --- | --- |
| M0 Engine | A Sennit-branded Windows build that opens websites | Can we build, block ads, separate logins and update? |
| M1 Design and motion | The new look, light and dark, with the first smooth animations | Can the interface hold 60 FPS? |
| M2 Layouts | Tabs on any edge, compact mode, spacing and undo | Do layout changes ever reload or lose a page? |
| M3 Spaces | Spaces, containers, Essentials, pins and profiles | Can anyone open a page in the wrong account? |
| M4 Home | Home with clock, notes and tasks | Does saved data survive crashes? |
| M5 Pick up here | Bookmarks with reasons and the return action | Is the signature feature worth using? |
| M6 Time | Timers, reminders and the scheduler | Do Windows alerts behave after sleep and restart? |
| M7 Focus | Focus mode and split view | Does leaving Focus restore everything? |
| M8 Customization | Toolbar editor, themes, shortcuts, panels, setup | Can people always recover? |
| M9 Daily use | Import, installer, updates and compatibility | Can someone use it as their main browser? |
| M10 Beta | Release candidate used daily for a week, then the beta | Is it safe to hand to other people? |

## Feature list

### M0 Engine

| ID | Feature | Accepted when | Status |
| --- | --- | --- | --- |
| ENG-01 | Repeatable Windows build from pinned Firefox ESR source | A clean environment, holding nothing from earlier builds, produces a working build from the written steps | In test |
| ENG-02 | Sennit name, icon and separate profile folder | No Mozilla trademark remains and an installed Firefox is untouched | In test |
| ENG-03 | Patch and upgrade process | A real Firefox ESR point release is merged and rebuilt | Not started |
| ENG-04 | Full uBlock Origin compatibility | Every operation in the [extension test](privacy.md) passes | In test |
| ENG-05 | Container isolation | Two test accounts stay signed in separately on one site after restart | In test |
| ENG-06 | Windows notification trial | An alert is scheduled, shown and canceled from the build | In test |
| ENG-07 | Automatic checks and scripted builds | GitHub checks every change and one local command produces a Windows build | In test |
| ENG-08 | [Sennit logo](../design/logo.html) and app icon | The owner accepts the design and the Windows icon is clear at 16 pixels | In test |

### M1 Design and motion

| ID | Feature | Accepted when | Status |
| --- | --- | --- | --- |
| DSN-01 | Design tokens for light, dark and Windows contrast themes | All interface colors, sizes and type come from tokens | In test |
| DSN-02 | Shared controls | Buttons, fields, menus, tabs, cards, panels and dialogs show every required state | In test |
| DSN-03 | [60 FPS motion with smooth curves](motion.md) | Every animation built so far passes on both reference setups. Repeated at each later milestone. | In progress |
| DSN-04 | Reduced motion | Movement disappears and every action still completes | In test |
| DSN-05 | Frame-rate test harness | It catches a deliberately slow animation | In test |

### M2 Layouts

| ID | Feature | Accepted when | Status |
| --- | --- | --- | --- |
| LAY-01 | [Tabs on top, bottom, left or right](layouts.md) | Changing edge never reloads a page | In test |
| LAY-02 | Compact mode with any edge | Every hidden command has a visible route | In test |
| LAY-09 | [Hidden tabs and top bar that come back on hover](layouts.md) | Every choice works by pointer, keyboard and touch, and no prompt, warning or recording sign is ever hidden | In test |
| LAY-10 | [Address and buttons in the tab column](layouts.md) | Every command, prompt and warning of the top bar works from the column, the end of a long site name stays visible, and the window buttons are always reachable | In test |
| LAY-11 | [Shelf of bookmarks](layouts.md) | One click or Ctrl+Shift+B opens it in every layout, it works by keyboard alone, and a dropped tab is saved | In test |
| LAY-12 | [Floating address bar](layouts.md) | It opens by click, Ctrl+L and typing without losing a letter, also with an input method such as Japanese. A light shade lies around it, tabs included, every row works by keyboard, and no key meant for it can answer a permission prompt. | In test |
| LAY-03 | Comfortable, dense and touch spacing | Works independently of compact mode | In test |
| LAY-04 | Overflow and all-tabs search | 100 tabs stay reachable and the selected tab stays visible | In test |
| LAY-05 | Equal commands in every layout | The parity list in the layout chapter passes in all five modes | In test |
| LAY-07 | Undo, reset and safe layout | A broken layout is recoverable with the keyboard alone | In test |
| LAY-08 | Windows Snap, mixed display scaling, touch and pen | The Windows checks in field tests pass | In progress |

### M3 Spaces

| ID | Feature | Accepted when | Status |
| --- | --- | --- | --- |
| SPC-01 | [Spaces](product.md) | Returning to a Space restores its tabs and Home | In test |
| LAY-06 | Profile and single-window layouts | The worked example in [field tests](field-tests.md) passes | In test |
| SPC-02 | Containers people create, name, color and delete | A link opens in the container the rules predict and its label is visible | In test |
| SPC-03 | Destination and account rules | No case in the routing tests opens another account silently | In test |
| SPC-04 | [Essentials that work as in Zen](product.md) | Every rule in the Essentials section passes, including full rows and separate sets per container | In test |
| SPC-05 | [Pinned tabs](product.md) | A tab can be pinned by menu, keyboard and dragging. Unpinning, closing and changing the address stay separate actions | In test |
| SPC-06 | [Tab groups](product.md) | Groups survive layout changes and restart | In test |
| SPC-07 | Separate profiles | One profile cannot see another’s titles, notes or logins | In test |
| SPC-08 | Close, undo and session restore | The [Home decision table](home.md) passes in the real browser | In test |
| SPC-09 | [Sleeping tabs](product.md) | Calls, uploads and unsaved forms are never put to sleep | In test |
| SPC-10 | Private windows | Nothing personal is shown in them or saved from them | In test |
| SPC-11 | Icon collection for containers and Spaces | Any icon is found by search or keyboard, offline, and scrolling holds 60 FPS | In progress |
| SPC-12 | [Spaces as a row of icons](product.md) | With 40 Spaces every one is reachable by pointer and keyboard, each icon is at least 24 pixels and names appear on hover and focus | In test |
| SPC-13 | [Peek](product.md) | Every row of the Peek tables passes, and the address shown is always that of the page in Peek | In test |

### M4 Home

| ID | Feature | Accepted when | Status |
| --- | --- | --- | --- |
| HOM-01 | [Home when no tab is open](home.md) | It appears without creating a tab or taking focus from the address bar | In test |
| HOM-02 | Card grid with add, move, resize and remove | Everything works by keyboard and pointer | In test |
| HOM-03 | Blank Home | No update or suggestion ever refills it | In test |
| HOM-04 | Clock | Follows system time and 12 or 24-hour choice | In test |
| HOM-05 | Notes | Two windows editing one note never lose text | In test |
| HOM-06 | Tasks | Removing the card keeps the tasks | In test |
| HOM-07 | Local library | Storage passes every drill in [resilience](resilience.md) | In test |
| HOM-08 | Data manager | Lists, exports, brings back and clears everything Sennit stores | In test |
| HOM-09 | Quick tools | Calculator, pinned sites, saved tasks and reading list open on demand | In test |
| HOM-10 | Shared Home or own Home, chosen when creating a Space | Changing the choice can be undone and never deletes notes or tasks | In test |
| HOM-11 | [Card styles, sizes and backgrounds](home.md) | Every style of every card fits at every size, a card keeps the size it was given, and a card’s data never depends on its style | In test |
| HOM-14 | [Resizing a card](home.md) by its corner, the arrow keys or its menu | The content grows with the card, words are never cut and Undo restores the size | In test |
| HOM-15 | [The look of Home](home.md): colors, blends, picture, lettering, spacing | Text passes its contrast on every choice, and a picture never leaves the computer | In test |
| HOM-12 | [More cards](home.md): world clock, countdown, calendar, shortcuts, other Spaces, recently closed and habits | Each works offline, and its records can be listed, exported and cleared | In test |
| HOM-13 | Home button | It follows the Home decision table and can be hidden | In test |

### M5 Pick up here

| ID | Feature | Accepted when | Status |
| --- | --- | --- | --- |
| BKM-01 | [Bookmarks with a reason](product.md) | Ctrl+D saves in one step and the reason stays optional | In test |
| BKM-02 | Collections, folders and tags | Deleting a collection keeps its bookmarks | In test |
| BKM-03 | Local search across titles, notes and tags | No search text leaves the computer | In test |
| BKM-04 | Duplicate handling, import and export | A round trip preserves folders, order and notes | In test |
| PUH-01 | [Pick up here](identity.md) | The source and next step reappear together after restart | In test |
| PUH-02 | Reopen a check, return to a question, compare two sources | Each action has its safe fallback | In test |
| PUH-03 | Home card for the next step | Hiding the card keeps the bookmark | In test |
| PUH-04 | [Pick up here for several tabs](design.md) | A failed save never closes a tab | In test |

### M6 Time

| ID | Feature | Accepted when | Status |
| --- | --- | --- | --- |
| TIM-01 | [Timers](home.md) | One timer stays one timer across windows, sleep and restart | In progress |
| TIM-02 | Reminders on tasks and bookmarks | Stale alerts never open the wrong item | In test |
| TIM-03 | Repeating reminders and time zones | Clock changes produce one clearly labeled occurrence | In test |
| TIM-04 | Scheduler with today and week views | Conflicts are visible and editing works by keyboard | In test |
| TIM-05 | Missed reminders list | Seven missed alerts produce one quiet list | In test |

### M7 Focus

| ID | Feature | Accepted when | Status |
| --- | --- | --- | --- |
| FOC-01 | [Focus mode](product.md) | Starts by hand, from a timer or from a task | In test |
| FOC-02 | Gentle distraction warnings | People can always continue and calls are never interrupted | In test |
| FOC-03 | Leaving Focus | Layout returns and tabs opened during the session remain | In test |
| FOC-04 | Split view | The address and permission prompts always belong to the active pane | In test |

### M8 Customization

| ID | Feature | Accepted when | Status |
| --- | --- | --- | --- |
| CUS-01 | [Edit Layout for toolbars and controls](layouts.md) | Protected security controls cannot be removed or covered | In test |
| CUS-02 | [Find a missing control](layouts.md) | Searching settings reveals where any control lives | In test |
| CUS-03 | Themes, fonts, colors and wallpaper | Contrast stays readable and contrast themes win | In test |
| CUS-04 | [Shortcuts, mouse actions and gestures](customization.md) | Conflicts are shown and each action can be reset | In test |
| CUS-05 | [Side panels](customization.md) | Bookmarks, history, downloads, notes and reading list work on either side | In test |
| CUS-06 | Saved, shared and imported layouts | Import previews changes and never runs code | In test |
| CUS-07 | [First launch](product.md) in its own window, before the browser starts | All twelve questions work by mouse and keyboard, Back keeps every answer, skipping keeps the answers already given, and setup never returns by itself | In test |
| CUS-09 | [A theme for each Space](customization.md) | No color, blend, strength or pattern makes text fail its contrast at any point, and contrast themes win | In test |
| CUS-10 | [Customize panel](customization.md) | Every change shows at once, works by keyboard and can be undone | In test |
| CUS-08 | [Role and interest suggestions](personalization.md) from Settings | Nothing changes until the person accepts a suggestion | In test |

### M9 Daily use

| ID | Feature | Accepted when | Status |
| --- | --- | --- | --- |
| DLY-01 | [Import from another browser](requirements.md) | The source browser is untouched and skipped items are listed | In test |
| DLY-02 | Passwords, passkeys and Windows Hello | Test accounts sign in and out in each container | In test |
| DLY-03 | Extension compatibility report | The extensions named in the privacy chapter have recorded results | In test |
| DLY-04 | Website compatibility, including a protected video attempt | The site matrix passes or its limits are published | In test |
| DLY-05 | Search engines, reader, translation, PDF, zoom and downloads | Firefox’s versions work in every Sennit layout | In test |
| DLY-06 | [Privacy defaults and permissions](privacy.md) | A network capture of first launch shows only explained traffic | In test |
| DLY-07 | Accessibility | Main tasks pass with keyboard, Narrator and NVDA | In progress |
| DLY-08 | Speed, memory and battery | Results against Edge are recorded on both reference setups and the [memory leak checks](engineering/leaks.md) pass | In progress |
| DLY-09 | Installer and clean uninstall, signed if free signing is available | Default apps change only when the person asks. If unsigned, testers are told about the Windows warning in advance. | In test |
| DLY-10 | Verified updates and failed-update recovery | A tampered update is refused and a bad one can be recovered without losing data | In test |
| DLY-11 | Crash reports that ask every time | Nothing is sent without consent and the contents are visible first | In test |

## Outside the first beta

Earlier chapters already defer these or call them experiments. Moving one into the beta is an owner decision.

| Item | Reason |
| --- | --- |
| Sync between devices | Needs an encrypted service, accounts and running costs. Export covers moving data. |
| Linux and macOS | Windows first, revisit after measuring adoption |
| Third-party widgets, network cards such as weather, linked calendars and email | Each needs its own privacy and permission review |
| Page comparison table and recorded routines | [Experiments](design.md) that must first prove they save time |
| Tree-style tabs, multi-row tabs and screenshot capture | Proposed for separate experiments |
| Websites in side panels | The panel would need its own address, permissions and login rules |
| AI features, shared workspaces and a phone app | Outside the owner’s feature list |

## Decisions

| Decision | State |
| --- | --- |
| Gecko, the Firefox engine | Decided by the owner |
| Every listed feature in the first beta | Decided by the owner |
| Everything is aligned perfectly, measured by a check | Decided by the owner |
| Nothing in this project is guessed. Facts are looked up or measured first, and what is unknown is called unproven. | Decided by the owner |
| 60 FPS or better with smooth curves, a steady 30 allowed on battery, and never any flutter | Decided by the owner |
| First launch asks for vertical or horizontal tabs | Decided by the owner |
| Setup is a window of its own that asks everything before the browser starts, as in Zen | Decided by the owner |
| Tabs become Essentials or pins by dragging or right-clicking | Decided by the owner |
| Essentials fill their row, at most four in a row | Decided by the owner |
| Spaces are icons in a row at the bottom, named on hover | Decided by the owner |
| Tabs and top bar can both hide and come back on hover. The top bar lies over the tabs when both are in view. | Decided by the owner, the order on 1 January 2027 |
| The tab column can be resized, [never under 200 or over 360 pixels](layouts.md) | Decided by the owner, with the limits of the approved design |
| A layout with everything in the tab column and only bookmarks on top, as in Zen | Decided by the owner |
| In one column, clicking the address opens it large in the middle, as in Zen | Decided by the owner |
| Setup asks about every one of these choices | Decided by the owner |
| Home can be styled with colors and more, and its cards can be resized freely | Decided by the owner |
| Spaces and Home can have blends of several colors | Decided by the owner |
| Every screen uses the space it has | Decided by the owner |
| Links that would open a new tab open in a pop-up over the page, as in Zen | Decided by the owner |
| A Home button, a theme for each Space, and more cards with several styles | Decided by the owner |
| uBlock Origin offered during setup | Decided by the owner |
| Essentials work as in Zen, one set per container | Decided by the owner |
| New Spaces use the same Home unless the person chooses otherwise | Decided by the owner |
| People create their own containers and pick from a large icon collection | Decided by the owner |
| Nothing added from the outside-the-beta list | Decided by the owner |
| Sennit’s own code uses MPL 2.0 and the repository stays public | Decided by the owner |
| Logo is the Stitch design, altered so it does not resemble another brand | Decided by the owner |
| Logo color is green | Decided by the owner |
| The product is called Sennit, previously Skein | Decided by the owner |
| Crash reports ask every time | Decided by the owner |
| A crash is reported as an issue on GitHub, by the person, after seeing the text | Decided by the owner on 1 January 2027 |
| Sennit asks GitHub for updates, and a version reaches people when its release there is published | Decided by the owner on 1 January 2027 |
| “Your data” reads its own file again, with a preview. What is here stays as it is. | Decided by the owner on 1 January 2027 |
| People can support Sennit on GitHub Sponsors. The link stands in the README, in About and in Engine Settings, and nothing asks for money. | Decided by the owner on 1 January 2027 |
| The key that signs updates is kept in the secrets of the repository on GitHub, with a copy outside it | Decided by the owner on 1 January 2027 |
| No money for Windows code signing, only a free way | Decided by the owner on 1 January 2027 |
| A permission prompt waits while an address is typed, and the lock moves with the address | Decided by the owner on 1 January 2027 |
| Windows code signing only if it is free | Decided by the owner |
| Protected video is attempted and does not block the beta | Decided by the owner |
| First beta goes to at most about 20 friends | Decided by the owner |
| Browser building waits for the checklist above and the owner’s explicit go-ahead, given on 24 December 2026 | Decided by the owner |
| `main` holds the documents and accepted milestones. Building happens on `develop`. | Decided by the owner |
| Everything is downloaded and built on the owner’s Linux PC. Windows only tests the app. GitHub runs the checks. | Decided by the owner |
| Microsoft’s license terms for the Visual Studio and Windows SDK build files are accepted | Decided by the owner |
| The look is premium, clean and original, never generic | Decided by the owner |
| Sennit follows its [own design rules](engineering/design-system.md) and is not modeled on another browser | Decided by the owner |
| The name Peek, its rules and its own address bar | Proposed |
| Compact mode hides both bars unless the person chooses otherwise | Proposed |
| No fixed limit on Spaces | Proposed |
| The set of 15 cards and their styles | Proposed |
| The window is one piece in the Space’s color, mixed into white or near-black, as in Zen. Tab column, top bar and Home share it, cards, menus, Customize and settings match, and only web pages stay out. | Decided by the owner on 25 December 2026 |
| The tab column and the top bar look the same. Only Home differs a little from them. The color, blend and pattern run through all of them. | Decided by the owner on 25 December 2026 |
| A color is weakened when text would be hard to read | Decided by the owner on 25 December 2026 |
| The page is a rounded card with the color around it, 8 pixels wide, as in Zen | Decided by the owner on 25 December 2026 |
| Home cards go anywhere on a grid, with gaps and without overlapping, and only in Edit Home | Decided by the owner on 25 December 2026, built the same day (HOM-02) |
| Customize keeps color, light or dark, the side of the tabs and the place of the address. Everything else moves to Sennit Settings. | Decided by the owner on 25 December 2026, built the same day. |
| New Space offers the same colors, blends and patterns as Customize | Decided by the owner on 25 December 2026 |
| The address in the tab column shows only the site, as in Zen. A click or Ctrl+L opens it large in the middle of the window. | Decided by the owner on 25 December 2026 |
| The buttons in the tab column are always one row. Those without room wait behind a » that opens a small popup. | Decided by the owner on 25 December 2026 |
| The pattern of a Space covers Home too | Decided by the owner on 25 December 2026 |
| Home has all three designs of the [clickable page](../design/choices.html), and each person chooses one. Settings follow its third design, picture first. Customize follows its third design, the color field. | Decided by the owner on 25 December 2026 |
| There is no bookmarks bar. Bookmarks get a place of Sennit’s own that is quick to reach. | Decided by the owner on 25 December 2026 |
| Two settings pages with a link between them: Sennit Settings for look, tabs, Spaces and Home, and Engine Settings for privacy, passwords, downloads and search. Nothing in them overlaps. This replaces the one page decided earlier the same day. | Decided by the owner on 25 December 2026, built the same day. |
| Setup’s first ten questions, their order and first answers, beside a small live picture of the browser | Left to the agent by the owner on 26 December 2026, as long as every major thing is asked. Built on 31 December (CUS-07). |
| Setup asks two more questions: how Sennit updates, and what matters most (speed, a balance, or battery and memory) | Decided by the owner on 1 January 2027. The three sets of values are the agent’s. |
| The side of the tabs and the rest of the layout count for every Space | Decided by the owner on 26 December 2026. This replaces a layout for each Space. |
| The darker green of the icon is `#127a57` | Decided by the owner on 26 December 2026. Built on 30 December, for the app icon only. The logo keeps its own green. |
| Home starts with the design Tiles | Left to the agent by the owner on 26 December 2026 |
| Suggestions of the search engine while typing, and the search of addons.mozilla.org on the page for extensions, stay | Decided by the owner on 26 December 2026 |
| No line at the end of a tab group when the tabs are on top | Decided by the owner on 26 December 2026 |
| A timer can have lengths with a name, and its time left shows in the tab column while it runs | Left to the agent by the owner on 26 December 2026. Built on 30 December (TIM-01). |
| Split view looks like the one of Zen Browser | Decided by the owner on 26 December 2026. Built on 31 December, see the next two rows. |
| The tools of a page in split view stand on the page and come when the pointer reaches its top, and up to four pages stand beside each other. See design 1 of the [clickable page](../design/split-view.html). | Recommended, and agreed to by the owner on 31 December 2026 with “ok do all those things”. Built the same day (FOC-04). |
| The side panel is one panel for five lists, opens away from the tabs and closes with the key that opened it. Ctrl+B opens the bookmarks there, and the whole list stays at Ctrl+Shift+O. | Recommended and built on 31 December 2026 (CUS-05), after the owner asked to finish the browser. The owner has not seen it yet. |
| Sennit’s own commands have no key until someone gives them one. Gestures with the right button are off at first. | Recommended and built on 31 December 2026 (CUS-04), after the owner asked to finish the browser. The owner has not seen it yet. |
| Letting a tab go on another tab opens a split view | Decided by the owner on 31 December 2026. In Firefox it makes a group. A group is made in the menu. |
| The window buttons end exactly in the corner of the window in every layout | Decided by the owner on 25 December 2026 |
| In one column they wait in the corner of the frame behind a curved line, and the page reaches the top | Decided by the owner on 26 December 2026. The first sign, three dots, did not suit. The owner approved the curved line that follows the round corner of the page the same day, a bit shorter and thicker than drawn, with a clean animation. The corner is there from the start, a note tells of it the first time, **Always visible** brings the strip back, and with the spacing for touch the buttons are always visible. See [top-strip.html](../design/top-strip.html), number 2, and the [layout chapter](layouts.md). |
| With the floating address bar a new tab begins with its address and comes into being with Enter, as in Zen | Decided by the owner on 25 December 2026 |
| Around the floating address bar lies only a light shade, so everything behind it can be read. The bar itself is solid. | Decided by the owner on 1 January 2027 |
| The floating address bar is used only in one column unless the person chooses otherwise | Proposed |
| How [separate profiles](product.md) look: doors, a name on the window, or a stack of windows in Settings. See the [clickable page](../design/profiles.html). | Decided by the owner on 26 December 2026: the name on the window, with tabs on every side |
| How a next step comes back when two pages are compared, a check is reopened or a question is taken up again: one line above the page, a note beside it, or the pages on a table of Sennit’s own. See the [clickable page](../design/coming-back.html). | Decided by the owner on 26 December 2026: the note beside the page |
| How Sennit asks which tabs to close after saving: on the tabs, in a small list, or as pictures. Same page, “Close tabs”. | Decided by the owner on 26 December 2026: the small list. Built on 31 December and used by hand in Windows the same day. |
| How a reminder is set: ready times with one click, one typed sentence, or a place on the hours of a day. See the [clickable page](../design/reminders.html). | Left to the agent by the owner on 26 December 2026: ready times with one click |
| How the day and the week look: a list with what is next in large letters, a list beside the page, or a board of hours. Same page, “Your day”. | Decided by the owner on 26 December 2026: the board |
| Where missed reminders wait: in the tab column, on Home, or in a small list under the bell. Same page, “Missed”. | Decided by the owner on 26 December 2026: in the tab column with tabs on the left or right, and the small list with tabs on top or at the bottom |
| How Focus mode looks: one line above the page, a tab column with only what belongs to the work, or a page whose surroundings fill as time passes. See the [clickable page](../design/focus.html), with the start, a distraction, a call and the end. | Decided by the owner on 26 December 2026: the short column with tabs on the left or right, and the surroundings that fill with tabs on top or at the bottom. The one line was refused. |
| Bookmarks open as a shelf of tiles from a ribbon beside the Spaces | Left to the agent by the owner on 26 December 2026: the shape built on 25 December stays |
| Firefox’s bookmarks and screens never overlap with Sennit’s. There is [one of each](engineering/architecture.md). | Decided by the owner |
| Firefox keeps the bookmarks and Sennit’s library adds the reason, collections and next step | Chosen by the agent to meet the row above |
| M1 to M9 are built one after another and tested in batches of about four milestones. Windows results count only from those tests. | Decided by the owner |
| 24 theme colors, 12 ready-made blends and at most three colors in one blend | Proposed |
| Cards keep their size and leave gaps unless the person lets them grow | Proposed |
| Home starts with a clock, tasks and notes | Proposed |
| Role and interest suggestions move from setup to Settings | Proposed |
| Hanken Grotesk, the logo’s typeface, ships with Sennit for large text on Home and in setup | Proposed |
| Full uBlock Origin must work before M0 is accepted | Proposed |
| Tabler Icons as the icon collection | Proposed |

Owner decisions date from 24 December 2026. Proposed items are the working plan until the owner changes them.

## What only the owner can provide

| Needed | For | By |
| --- | --- | --- |
| Restarting the dual-boot laptop into Windows for a test session | Frame-rate, touchpad, battery and acceptance tests | End of M0, then each milestone |
| A touch-screen Windows PC to borrow for a day | Touch and pen checks for LAY-08 | M2 |
| An 8 GB Windows PC to borrow for a day | Proof that Sennit is smooth on modest hardware. The owner runs the test, so no build leaves the project. | Before M10 |
| A proper trademark search for the name and logo | Any release beyond invited friends | Before a public release |
| A Google account for a Safe Browsing key. M0 showed that one is needed and that Google allows non-commercial use only. The steps are in [Releases](engineering/releases.md). | Phishing and malware warnings | M9 |
| Names of up to 20 testers and a private contact for security reports | The beta itself | M10 |
