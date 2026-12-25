# Changelog

Notable changes in plain language, newest first. Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

### Added

- The buttons in the tab column stay in one row. In a narrow column the last ones wait behind a », which opens a small popup. Seen in Firefox for Linux, not yet in Windows (LAY-10).
- In the tab column the address shows only the site, as in Zen. A click widens it over the page with all of the address in it, and Ctrl+L opens it in the middle. A button beside the star copies it. The shield, the site’s name, the buttons and the mark of a container stand on the same lines as the tabs. Seen in Firefox for Linux, not yet in Windows (LAY-10, LAY-12).
- With a Windows contrast theme the whole window uses the colors of Windows, and the selected tab, the open Home button and the cards of Home can be told apart. Used by hand in Windows on 25 December 2026 with one of the four contrast themes (DSN-01).
- More to choose in Customize and Settings: light or dark for each Space, three looks for Essentials and their names, the close button on tabs, and the Home and other toolbar buttons. Used by hand in Windows on 25 December 2026 (CUS-09, CUS-10).
- Customize in the main menu: a panel beside the page that changes colors, blends, patterns, light or dark, corners, spacing, the place of tabs and address, and Peek. Each change shows at once and can be undone. Used by hand in Windows on 25 December 2026 (CUS-09, CUS-10).
- Move before, Move after and Move to another open window in the menu of a tab, so nothing needs dragging. The menu holds the same commands in all five modes. The menu was seen in Windows on 25 December 2026, moving to another window only in Firefox for Linux (LAY-05).
- One settings page. Sennit’s sections come first, Firefox’s switches for the same things are gone, and settings, add-ons and downloads have Sennit’s colors. Used by hand in Windows on 25 December 2026 (CUS-10).
- Large text on Home and the headings of Sennit’s sheets are set in Hanken Grotesk, as in the approved designs. The font was only named until now, so Windows showed its own. Used by hand in Windows on 25 December 2026 (HOM-15).
- The History panel is a flat part of the window beside the page, no longer a rounded card on gray. Used by hand in Windows on 25 December 2026 (LAY-01).
- The menu bar that Alt brings has the color of the Space, stands on the lines of the window and can be seen in every layout, also in one column. Used by hand in Windows on 25 December 2026 (CUS-09, LAY-01).
- Customize keeps its sections in view, also at Home, and has the color of the Space. Used by hand in Windows on 25 December 2026 (CUS-10).
- Text typed into a form is not lost when another command closes it, and Enter saves the reason of a bookmark. Used by hand in Windows on 25 December 2026 (BKM-01).
- Settings says plainly that Sennit does not warn about dangerous websites and downloads yet, instead of showing switches that do nothing. Used by hand in Windows on 25 December 2026 (CUS-10).
- A list of containers. Each can be named, given an icon and a color, and deleted after its Essentials, open tabs and Spaces were listed. The address bar shows the container’s own icon. Used by hand in Windows on 25 December 2026. Deleting one was tried only in Firefox for Linux (SPC-02).
- Home with its cards, their styles, sizes and backgrounds, the look of Home, a blank Home, a Home for one Space and the Home button. The first screen was seen in Windows, everything else in Firefox for Linux. The timer, Today, Pick up here and the reading list come with their milestones (HOM-01 to HOM-06, HOM-09 to HOM-15).
- Reset layout also brings back removed toolbar buttons and offers Undo. It can be reached with Alt, V, L, R in every layout, and Troubleshoot Mode starts with the usual layout. Seen in Firefox for Linux, not yet in Windows (LAY-07).
- A site can always open with one account. Any other tab stops before it opens the site, names both accounts and asks. Seen in Firefox for Linux, not yet in Windows (SPC-03).
- Private windows show no bookmarks, history or old searches of normal windows, also not in the address bar, and save no bookmarks. Opened and used by hand in Windows on 25 December 2026, every rule checked in Firefox for Linux (SPC-10).
- The floating address bar: in one column the address opens in the middle of the darkened window by click, Ctrl+L or typing. Used by hand in Windows on 25 December 2026. The list before typing and the name of the container are not built (LAY-12).
- Peek opens links that ask for a new tab, and any link with Shift+click, over the page. Opened and closed by hand in Windows on 25 December 2026. Opening it beside the page and its settings are not built (SPC-13).
- Unused tabs sleep after two hours and busy ones stay awake (SPC-09).
- Tab groups that belong to a Space, move to another one whole and come back in order with Undo (SPC-06).
- Undo takes back only its own change, a broken file of Spaces is restored from the save before, and a window with 40 Spaces opens tabs without delay (SPC-01, SPC-04, SPC-05).
- Spaces with their own tabs, logins, pins and color, and Essentials for each container. Seen in Firefox for Linux, also after a restart and in a second window, not yet in Windows (SPC-01, SPC-04, SPC-05, SPC-12).
- Sennit's own look in the browser window, with tabs on any of the four edges, one column, compact mode and a View → Layout menu. Seen in Firefox for Linux, not yet in Windows (DSN-01, LAY-01, LAY-02, LAY-09 to LAY-11).
- The tab column can be dragged wider or narrower, from 200 to 360 pixels, also with the arrow keys (LAY-01)
- [Clickable designs](design/screens.html) of the browser window, Home, New Space and first launch, approved by the owner on 24 December 2026. One offline page, with the directions that were not chosen. Tabs can be dragged or right-clicked to pin them or make them Essentials.
- Peek: a link that would open a new tab opens over the page instead, as in Zen (SPC-13)
- Hidden tabs and top bar that come back on hover or keyboard focus (LAY-09), with a decision record on hiding the address
- A layout with the address and everything else in the tab column and only bookmarks on top, as in Zen (LAY-10), and a bookmarks bar for the other layouts (LAY-11)
- A floating address bar that opens in the middle of the window, on by default in one column (LAY-12)
- Browser checks of the clickable designs, run with one command in Chromium and Gecko
- A proposed decision that Firefox keeps the bookmarks and Sennit adds to them
- Bookmarks with a reason, collections, tags and folders, one list with search, and import and export with Undo. Firefox’s own windows and sidebar for bookmarks no longer open. Seen in Firefox for Linux, not yet in Windows (BKM-01 to BKM-04).
- “Your data” in the menu of Spaces lists, exports and deletes what Sennit itself keeps. Seen in Firefox for Linux, not yet in Windows (HOM-08).
- The top bar, the selected tab and Home take the color of the Space, lighter than the tab strip. Seen in Firefox for Linux, not yet in Windows (CUS-09).
- M0 now turns off Mozilla’s usage reports, studies, crash uploads and sponsored content
- Rules for using space, in the design system and the agent guide
- Alignment rules, and a check that measures them in the clickable designs in Chromium and Gecko
- A theme for each Space, and one Customize panel for the window, Home and links (CUS-09, CUS-10)
- Fifteen Home cards with up to three styles, any size and five backgrounds each, and a Home button (HOM-11 to HOM-14)
- A look for Home: colors, blends, a picture, patterns, lettering and spacing (HOM-15)
- Blends of up to three colors for Spaces and Home, always drawn so that text stays readable
- Setup is a window of its own that asks ten questions, shows the browser taking shape beside them, and then starts it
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
- Pinned Firefox ESR version and checksum
- A command that builds Firefox for Windows on Linux, in a container, from the pinned and checked source (ENG-01)
- Tests that install a build in the Windows VM and use it
- Sennit has its own name, icon, installer, profile folder and default settings, and can be installed beside Firefox (ENG-02)
- Mozilla’s usage reports, studies, crash uploads, installer reports, uninstall survey, sponsored content and promotions are off or left out of the build (ENG-02)

### Fixed

- A line ends the pins, so everyone sees which tabs are pinned. Nothing showed it before. Seen in Firefox for Linux, not yet in Windows (SPC-05).
- Edit Home says when a color was drawn weaker so that text stays readable. The message was never shown (HOM-15).
- Cards on Home can be moved, resized and removed only in Edit Home, and the way into it stays in view when Home is longer than the window. Used by hand in Windows on 25 December 2026 (HOM-02, HOM-14).
- The window buttons end in the corner of the window in every layout, where a gap of 6 pixels was. In one column the menu no longer covers Back, Forward, Reload or Home, and all icons there stand under each other. Used by hand in Windows on 25 December 2026 (LAY-10).
- The menu of a tab restored after a start shows the names of all its commands. Two were empty, because Firefox knows only the address of a tab that was not opened yet. Seen in Windows on 25 December 2026 (SPC-09).
- Email fields no longer offer Firefox Relay, a service of Mozilla. Checked in Firefox for Linux, not tried on a sign-up form in Windows (ENG-02).
- The app icon is sharp at 32 pixels, and a changed icon now reaches the program. Seen in the built program on 25 December 2026 (ENG-08).
- A new window has its final look from the first frame. Before, Firefox’s own window was visible for about a tenth of a second and everything then jumped into place. Measured in six layouts in Firefox for Linux, not yet seen in Windows (DSN-01).
- `about:home`, also from an old session, shows Home instead of an empty page (HOM-01).
- In one column the address stands in the middle, 8 pixels from both edges. It was 4 pixels too wide on the right (LAY-10).
- The downloads page has a heading, the width of Settings and plain rows (CUS-10).
- In the dark look, what the pointer is on and the chosen section in Settings are clearly visible. Both had nearly the color of what they lie on (DSN-01).
- The address field keeps the color of the Space while someone types. It turned white, and purple-gray in dark Spaces and private windows. The mask of a private window is no longer purple (DSN-01, CUS-09).
- “Import bookmarks…” and “Import from another browser” opened an empty Settings page. Both open the import window again, and no command can end on a section Sennit took out (CUS-10).
- An empty bookmarks bar says which folder fills it, and the screen for toolbar buttons no longer offers Firefox’s “Recent browsing” (LAY-11, CUS-10).
- “Home button” in Settings is ticked again after a reset, and the handle that resizes a card follows its round corner (CUS-10, HOM-02).
- With many tabs in the column, the search stands beside New Tab again, the white stripe beside the tabs is gone, and the icons at both ends share their lines in every spacing. Tried with 100 tabs in eight layouts and two window sizes in Firefox for Linux (LAY-04, DSN-01).
- “Reset the window” in Settings and “Reset” under Your data also bring back toolbar buttons, as Reset layout in the menu does. Ctrl+J goes back to an open downloads page (LAY-07, CUS-10).
- The History panel shows its days as plain rows, with every edge under the search field (CUS-10).
- Compact mode with tabs at the bottom hid only the address and left both bars standing. Every bar now hides and comes back on every edge, also the bookmarks bar, and the address moves with its bar (LAY-09, LAY-11).
- The bookmarks bar has the color of the bar above it and follows the spacing, and its first icon stands under Back. With touch spacing every toolbar button is 44 pixels (LAY-11, DSN-01).
- Firefox’s “Customize sidebar” panel, its density, toolbar and theme menus, its buttons for the sidebar and library, and the help and feedback pages of Mozilla no longer appear. Restore Defaults for toolbar buttons leaves the layout alone (CUS-10, LAY-07).
- The entry “Always open this site with No container” is gone where there are no containers, and says “without a container” elsewhere (SPC-03).
- Every Space comes back with its tabs after a restart. Sennit had kept Firefox’s default of one empty tab, and the tests hid it (SPC-01, SPC-08).
- The Space button above the tabs can be clicked in Windows, which had taken the click for dragging the window (SPC-01).
- A private window made from a window with History open showed that history. It opens no side panel of Firefox’s any more (SPC-10).
- In compact mode a bar stays while the pointer is held still at the edge, and turning it on says which edge to use, with Undo (LAY-09).
- Esc closes Peek while the website has the focus (SPC-13).
- The window buttons stay on top when the tabs are at the bottom (LAY-01).
- A new Space is ready for typing an address (SPC-01).
- A click on the address bar no longer asks the search engine for trending searches.
- Firefox’s menu entries for vertical tabs and the bookmarks bar are gone, and Ctrl+Shift+B changes Sennit’s layout (LAY-11).
- Every screen opens at its heading, also in a small window, and Your data says plainly what is kept (HOM-08).
- Firefox’s sidebar buttons no longer appear under the tabs when they move from the top to a side (LAY-01).
- Asking whether Windows allows alerts no longer fails before Sennit has shown its first one (ENG-06).
- The tab column no longer moves by 4 pixels when the next Space has no Essentials (SPC-04).
- A file of Spaces that is damaged right after its first save is restored too (SPC-01).
- Sennit starts on Home. The first Windows build showed an empty tab, because Firefox starts on a blank page of its own that Home did not know. The tests now start the way Sennit does (HOM-01).
- With tabs on top the icon of the Space stands exactly above the Back button, also when the window is not maximized (LAY-02).
- Ctrl+L works while the address is hidden in compact mode (LAY-09).
- Full-screen pages fill the whole window with tabs on the left, right or bottom (LAY-01).

### Changed

- The window is one piece in the color of the Space: tab column, bars and Home share one ground, mixed into white or near-black, without lines between them. The open tab, cards, fields, menus, Customize and settings match it, and only web pages stay out. The page is a rounded card with the color around it. Seen in Firefox for Linux, not yet in Windows (CUS-09, DSN-01).
- With the floating address bar, Ctrl+T and the plus open the bar at once, and the tab comes with Enter. Escape leaves no empty tab behind. Used by hand in Windows on 25 December 2026 (LAY-12).
- The clickable designs are aligned. With tabs on top, everything in the bar shares one line and the selected tab touches its page again. Close, pin and search share one column, colors start under their heading, and New Space has the same margins as Home.
- Settled documents and designs go to `main` at once. Code still waits for the milestone.
- Building may begin. The owner approved the designs and gave the go-ahead on 24 December 2026.
- Animations may run at a steady 30 FPS on battery, and flutter is defined and never allowed
- Everything is built on Linux. The backup plan of building on Windows is gone.
- Essentials fill their rows with at most four in each, and Spaces are a row of icons at the bottom instead of a list (SPC-04, SPC-12)
- Design system version 1: nine rules of Sennit’s own, steps for designing any screen and six tests before the owner sees it. The checks now block common generated-looking effects.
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
