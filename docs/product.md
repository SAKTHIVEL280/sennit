# What happens when you open Sennit?

[Review index](../README.md) · Product specification for Windows

**Owner requirements.** Deep customization, a quiet interface, horizontal and vertical tabs, compact mode, separate Spaces, Focus mode, containers, Essentials, pinned tabs, a better way to use bookmarks and a homepage whenever there are no open tabs. Include clock, notes, timers, tasks, reminders and scheduling. Every animation runs at [60 FPS or better with smooth curves](motion.md). The engine is Gecko and the [first beta](beta.md) contains the full feature list. Windows only for this phase. Revisit Linux and macOS after measuring adoption.

**Proposed defaults.** Everything below is a design recommendation for review. The owner has not prescribed exact shortcuts, widget placements or storage behavior.

## First launch

**Owner decision, 24 December 2026.** Setup is a window of its own, as in Zen. It asks everything first, and the browser starts after the last answer. This replaces the earlier plan to ask inside an open browser window. Try it in the [clickable designs](../design/screens.html).

**Proposed.** The window asks one question at a time. Beside the question is a small, live picture of the person’s own browser that changes with every answer. After the last answer it grows into the real window.

| Question | Already selected | What the small browser shows |
| --- | --- | --- |
| Where do you want your tabs? On the left, all in one column, or on top | On top | The whole layout changes. [One column](layouts.md) also takes the address. |
| What should stay on screen? | Everything | The chosen bars hide or appear |
| What color should your browser be? 24 colors, 12 blends or none, also for Home, and light, dark or like Windows | A soft color, like Windows | The tabs, and Home if chosen, take the color |
| Bring your things along? | Start fresh | Nothing changes. Copying starts when Sennit opens. |
| Which sites do you open every day? | None | Each chosen site becomes an Essential |
| Block ads and trackers? | No | The uBlock Origin shield appears in the toolbar |
| Where should searches go? | Firefox’s own default for that country | The address bar names the search engine |
| How should links open? | Over the page, in Peek | Nothing changes. The question explains Esc and Shift. |
| Open links from other apps in Sennit? | Not now | Nothing changes. Windows asks for confirmation later. |
| What do you want to do first? Also which of 12 cards Home shows | Empty, with clock, tasks and notes | The words appear as a task on Home, and cards come and go |
| How should Sennit stay up to date? By itself, or ask first | By itself | Nothing changes. The question says that GitHub sees the internet address. |
| What matters most to you? A balance, speed, or battery and memory | A balance | Nothing changes. “What matters most” below says what each one sets. |

- Every question has a safe answer selected, so accepting all twelve as they are is fine. **Back** keeps every answer.
- **Skip setup** starts the browser at once. Answers already given are kept and the rest use the selected answer above. Skipping on the first question without choosing gives tabs on top, nothing hidden and no extension.
- The answers use the room of the window. Layouts, hidden bars and links are chosen from large pictures.
- Twelve is long for a setup. The owner wants every major choice asked and added the last two on 1 January 2027, so each question fits on one screen, needs at most one click and can be skipped. Watch in M8 where testers stop reading.
- Setup never opens by itself again, including after its window is closed halfway. The menu item **Set up Sennit again** and Settings hold every choice.
- Setup itself makes no network request before the person chooses something that needs one. The check for updates may run meanwhile, as at every start. The icons of the suggested sites ship with Sennit.
- Which data each browser allows Sennit to copy, passwords above all, is unproven until M9.

**As built, 31 December 2026.** The first window opens in the middle of the screen (owner’s wish), and the questions fill it, and the window behind them is out of reach until the last answer. So the picture is not a drawing: it shows that window itself, smaller. Tested in Firefox for Linux and used by hand in Windows on 31 December 2026: history came from Microsoft Edge, uBlock Origin asked before it was added, the default browser opened the settings of Windows, and a second start asked nothing. Passwords and bookmarks from another browser are untested there. A site nobody has opened yet shows its drawing until its own icon is known. It differs from the design in these points:

- There is no bookmarks bar any more, so the second question does not offer one. With everything in one column it asks only whether to hide the column.
- Home always has the color of the window, so the third question does not ask about it.
- The fourth question lists only browsers that are on this computer and have something to copy. Another Firefox is not among them, because Firefox’s own importer copies from it only before a profile is used for the first time. Passwords are not ticked at first.
- The suggested sites have Sennit’s own drawings until the site is opened and gives its icon.
- The last question offers 11 cards. Today follows when that card is built.
- Copying, uBlock Origin and the default browser start after the last answer, one after the other. Closing the window before that starts none of them.

The proposed [Pick up here](identity.md) action works with or without personalization.

## Imagine an ordinary morning

Sennit opens to Home. In this example the student has chosen vertical tabs. A left column shows four Essentials in one row, the tabs, and the Spaces as icons at the bottom. The page has a clock, today's next task and a button to edit Home. Press Ctrl+L and start typing immediately. Open a website and Home gives way to the page. The sidebar now shows live tabs. Nothing else has to move.

Switch from Personal to Study. The chosen container opens the university site. Check the signed-in account on the page. A saved article carries the note “Compare the sample sizes”. Turn that into a task for 4 pm. Start a 25-minute focus session with the article and a PDF side by side. When the final tab closes, Study Home shows that task and its source if the student enabled the Tasks card. Returning to Personal restores its previous active tab.

## Define the objects before drawing the interface

| Object | Scope and lifetime | Action on click | Closing and deletion |
| --- | --- | --- | --- |
| Profile | Separate local library, settings, credentials and browsing data | Switch to a clearly labeled window | Closing leaves data. Deleting requires a data preview and confirmation. |
| Space | Named project view inside a profile | Restore its tabs and Home. The layout is the same in every Space (owner decision, 26 December 2026). | Archive first. Moving or removing tabs must be explicit. |
| Container | Engine-enforced site session within a profile | Open an isolated site session whose login may change | Deleting removes the local container and its session data. It cannot promise remote logout. List dependent shortcuts and open tabs first. |
| Essential | A saved page tied to one container, visible in every Space that uses that container | Show its live page, or load it if it is not loaded | Closing resets it to its saved address and unloads it. The icon stays until the person removes it. |
| Pin | Shortcut tied to one Space, with a remembered launch address | Focus its live tab or launch it | Close unloads the page. Unpin removes the anchor. Updating its launch address is explicit. |
| Tab | One live page or sleeping page in a window and Space | Focus it, preserving its current navigation | Close follows normal draft warnings and undo. |
| Bookmark | Long-lived reference in the profile library | Open in the selected context | Removing a Space removes a label, never the only copy of a bookmark. |

[Zen’s workspace model](https://docs.zen-browser.app/user-manual/workspaces) and [reports of missing or unexpected pins across windows](https://www.reddit.com/r/zen_browser/comments/1ik4gej) illustrate why these rules need to be visible. [Firefox containers](https://support.mozilla.org/en-US/kb/how-use-firefox-containers) provide a precedent for using different logins. Spaces alone confer no privacy boundary. A shared Windows account is unsuitable for keeping secrets from someone with access to that account.

### Separate profiles

Sennit uses Firefox’s profiles, because each has a folder of its own. In a trial in Firefox for Linux the second profile found no page, bookmark, login or Space of the first, and no file it wrote named them. A test repeats this with every change.

A profile shows only the name, icon and color of the others, never what they keep. It is therefore edited and deleted in its own window, after a list of what will be gone. The [three designs](../design/profiles.html) follow these rules, and the owner chose the name on the window on 26 December 2026.

**Built so far.** “Profiles” stands in the main menu. With one profile it opens the form for a second one: a name, an icon and a color. From then on the name of its profile stands on every window, above the tab column or before the tabs, and ends the title of the window. A narrow column shows only the sign. A click opens a small list: this window’s profile, the others, “Edit this one” and “New profile”. Another one opens in its own window. Two profiles cannot have the same name, and a form that is closed half filled can be opened again.

“Delete” first counts what will be gone: Spaces, open tabs, bookmarks, notes and tasks, and passwords. “Keep it” has the keyboard. After it, Sennit deletes the folder, opens another profile and closes this one. The other windows stop offering it at once. A page with unsaved text can stop that.

Making a second profile, opening it from the list and deleting it were seen in Windows on 26 December 2026. Firefox also asks Windows for a sign on the taskbar button of each profile. None appeared on the test machine, in Sennit or in plain Firefox, while another program’s sign did. The cause is unproven.

Private windows and Focus show no profile. Firefox’s own entries for profiles are hidden, and it does not ask for a profile at every start. Its pages, such as `about:profilemanager`, still open for someone who types their address. A Sennit started with a folder of its own, or where a policy forbids profiles, has no entry.

### Essentials

**Owner decision, 24 December 2026.** Essentials work as they do in Zen. The behavior below was read from [Zen’s source](https://github.com/zen-browser/desktop/blob/dev/src/zen/tabs/ZenPinnedTabManager.mjs) and its default settings on that date.

- Essentials are a grid of up to 12 icons above the pins and tabs. With horizontal tabs they come first in the strip.
- **They fill their rows.** One takes the whole row, two share it, and a row holds at most four. Uneven numbers are spread, so five become three and two and no row has an empty place. In Zen some numbers leave a gap. In the icon rail they stay one below the other.
- Each container has its own set. Two Spaces that share a container show the same Essentials. Changing to a Space with another container changes the set.
- After a restart every Space has its tabs again, and the window opens the Space it was closed in. Settings → Home and startup can turn this off. An Essential loads on the first click. It then stays live while the person moves between Spaces.
- Ctrl+W resets the Essential to its saved address, unloads it and moves to another tab. Page warnings about unsaved work come first. If no tab is open in the Space, Home appears.
- Add one by dragging a tab onto the icons, or by right-clicking a tab and choosing **Add to Essentials**. **Remove from Essentials** is in the same menu, which also opens from the keyboard and from **This tab** in the main menu. Every change offers Undo.
- Removing one whose page is open keeps the page as an ordinary tab.
- Only a tab in the same container can be added. Offer to reopen a page from another container instead of moving its login.

### Pins

**Proposed.** Pins sit below the Essentials and above the tabs, and belong to one Space.

- Right-click a tab and choose **Pin to** followed by the Space’s name, or drag the tab onto the pins. **Unpin** is in the same menu.
- While a tab is dragged, both areas are outlined and a label beside the pointer says what letting go will do: “Add to Essentials”, “Pin to Thesis” or “Unpin”. Escape, or letting go over the page, cancels.
- If there are no Essentials yet, a labeled empty area appears during the drag. The first pin of a Space goes on the name of the Space, or on its button with tabs on top and in the icon rail. That place is outlined, so no tab moves away under the pointer.
- A thin line in half a step of room ends the pins, so everyone sees which tabs are pinned.

### Spaces at the bottom

**Owner decision, 24 December 2026.** With tabs on the left or right, Spaces are one row of icons at the bottom of the column, as in [Zen](https://docs.zen-browser.app/user-manual/workspaces). Pointing at an icon shows the Space’s name. The current Space is filled, and its name stands above its tabs. With tabs on top, and in the icon rail, one Space button opens the list instead.

**Proposed details.**

| Situation | What happens |
| --- | --- |
| How many Spaces? | No fixed limit, as in Zen. The clickable designs show 40. The number that stays fast is measured in M3. |
| More icons than fit | They shrink to 24 pixels and no further. Then the row scrolls sideways, the current Space stays in view, and a button opens a list of all Spaces by name. Zen shrinks spare icons to 4-pixel dots, which are hard to hit. |
| Two Spaces look alike | The name appears on pointing, on keyboard focus and in the list. Screen readers hear the name and the number of open tabs. |
| Only one Space | It keeps its icon, so there is a place to right-click and a **+** beside it. |
| Right-click an icon | Theme, edit name, icon and logins, move earlier or later, delete. The Space’s name above the tabs opens the same menu. |
| Changing the logins | Tabs already open keep the logins they have. Only new tabs use the new container. |
| Drag a tab onto an icon | The label says “Move to Thesis”. The tab keeps its login. **Move to another Space** is in the tab’s menu. All chosen tabs go together, and so do pages that stand side by side. An Essential cannot be moved, because it belongs to a container. |
| Delete a Space | Its tabs close after the normal page warnings and one Undo brings everything back. Bookmarks, containers and Essentials stay. The last Space cannot be deleted. |

### Peek: a link without a new tab

**Owner decision, 24 December 2026.** Pressing a link that would open a new tab opens a pop-up over the page instead, like [Glance in Zen](https://docs.zen-browser.app/user-manual/glance). In Sennit it is called Peek. The behavior of Zen was read from its manual and from [its source](https://github.com/zen-browser/desktop/blob/dev/src/zen/glance/ZenGlanceManager.mjs) on that date. Zen needs a key held down for ordinary tabs. Its manual says Alt, and the installed version 1.26 uses Shift.

**Proposed rules.**

| Action | Result |
| --- | --- |
| Click a link that asks for a new tab | Opens in Peek |
| Click any other link | Changes the page as usual, so search results and menus behave as people expect |
| Click a link to another site in an Essential or pin | Opens in Peek, so the Essential stays on its own site |
| Shift+click any link | Opens in Peek |
| Ctrl+click or middle-click | Opens a background tab |
| Right-click a link | Offers Peek, a new tab and a background tab |
| Click a link inside Peek | Stays in the same Peek |

- Peek has its own bar with the real address, the lock, the container, **Open as a tab**, **Open beside this page** and **Close**. People never have to guess which site they are typing into.
- Escape or a click outside closes it and Undo brings it back, as a tab when the page under it is gone. If the page has unsaved text, the normal page warning comes first.
- There is one Peek for each tab. It hides when the person changes tab and is there on return. It does not count as an open tab, and closing its tab closes it.
- It uses the login of the page underneath. Site rules for containers are checked before it opens.
- While Peek is open the page underneath cannot be clicked, reached by keyboard or read by a screen reader. It keeps playing sound.
- **Open as a tab** places it beside its page without loading it again. The key for a split view does the same as **Open beside this page**.
- Settings can turn Peek off for ordinary clicks. Shift+click still works. Peek can sit in the middle or at the side.

**Cases that need care.**

| Case | Rule |
| --- | --- |
| Sign-in, payment and other windows opened by a website’s script | Stay real windows. They need to talk to the page that opened them. |
| A website tries to open Peek by itself | Not possible. It needs a click, and pop-up blocking still applies. |
| Mail links, app links, downloads and local files | Handled as usual, never in Peek |
| Camera, location and other prompts | Belong to Peek and name its site. The page underneath cannot ask while it is covered. |
| Full-screen video inside Peek | Allowed. Leaving full screen returns to Peek. |
| Restart or crash | The tab returns. Its Peek is offered in recently closed. |
| Private window | Peek is private too and leaves nothing in history |
| The tab under Peek, or the other half of its split view, closes | Peek closes with its own tab. With the other half it stays, and the window goes on. |
| **Pick up here** while Peek is open | Saves the page in Peek |
| Window narrower than 720 pixels | Peek covers the page, with the same bar |

### Containers and Spaces belong to the user

- **Containers.** Anyone can create, rename, recolor and delete them, and give each an icon. Deleting one first lists its Essentials, open tabs and Spaces.
- **New Space.** Choose a name, icon, theme, container and Home in one form. **Same Home** is already selected and **Its own Home** sits beside it. A person can change this choice later. An own Home starts as a copy, and going back to the shared Home can be undone.
  The form offers the same colors, blends, patterns, light and dark as Customize (owner decision, 25 December 2026). The whole window shows the new look at once, and Escape brings the old one back. The icon takes the nearest of the icon colors, so there is no second place to choose one.
- **Icon collection.** Containers and Spaces share one searchable picker with thousands of icons, grouped by topic, plus recently used ones. It works offline and by keyboard. See the [icon rules](engineering/design-system.md).

### Resolve competing rules predictably

- Each window has one active Space. Two windows in the same Space share shortcut definitions and saved records, with separate live tab lists. Show “Open in other window” before moving focus across windows.
- Resolve the destination before looking for duplicates. Never expose a saved-work match from a different profile or private session. For the same exact address, require the intended container and a still-valid browsing context. If identity is uncertain, request confirmation without revealing another account’s tab contents. A container name cannot establish who is logged in. Switching Space or window requires an explicit choice. Never switch silently.
- For new navigation use explicit user choice, then a confirmed site rule, then the saved container of a shortcut, bookmark or reminder, then the Space default. When the saved container was deleted, Sennit asks where the page should open and remembers the answer. When identities disagree, show both names before navigation. Cancel leaves the original page alone.
- Links opened from a page inherit its container. When a site rule conflicts, offer to reopen the destination in the other container. Never transfer a submitted form, session token or cookies between contexts. Stop redirect loops and let the person decide.
- Moving a live tab between Spaces keeps its login and visible badge. Changing identity opens a fresh tab. Never imply that moving a page logs the person out.
- External links open in the selected profile. Offer a chooser for ambiguous work and personal destinations. Private sessions cannot leave persistent widget history or reminders. Keep saving from private windows unavailable in the first build. A private window therefore has no shelf of bookmarks, no star and no menus for bookmarks and history, and its address bar suggests neither.
- Closing the final open page in this Space reveals local Home by default. Sleeping pages still count. Shortcuts alone do not. No placeholder enters tab history. Ctrl+Shift+T restores only an eligible tab in its original context. If the original Space or container is missing, stop and ask before opening a fresh page. Deleted profiles and closed private sessions have no recovery path through normal undo. Ctrl+W on an empty view does nothing, on a Home overlay dismisses it, and on a real new tab requests a normal close. Follow the [Home decision table](home.md) for each case. Alt+F4 requests a window close. Last-tab exit is optional and requires every Space in this window to be empty, reflecting [last-tab feedback](https://connect.mozilla.org/t5/ideas/when-closing-the-last-open-tab-firefox-could-default-to-a-home/idi-p/116).

### Tab groups

**Proposed.** A group is a named, colored run of neighboring tabs in one Space and window.

- Create one from selected tabs, by menu or keyboard. Dragging a tab into a group adds it. Letting it go on a single tab opens a split view instead, see the next chapter, by owner decision of 31 December 2026. Tabs from different containers may share a group, and each keeps its own label.
- Collapsing hides the tabs without closing them or putting them to sleep. If the active tab is inside, the next visible tab becomes active. If there is none, the group stays open.
- The arrow before the name has the color of the group on every edge, and half a tab’s height is free before and after the group.
- Ungrouping keeps every tab. Closing a group closes its tabs with the normal page warnings, and one undo brings back the group in order.
- Moving a group to another Space moves all of its tabs and never changes a container.
- Essentials and pins cannot join a group.

### Split view

**Owner decisions, 26 and 31 December 2026.** Up to four pages stand beside each other, like in Zen Browser. Their tools stand on the page and come when the pointer reaches its top. Letting a tab go on another tab opens both beside each other.

| Way in | Result |
| --- | --- |
| Drag a tab onto a page | It stands on the side the area shows: left, right, above or below |
| Drag a tab onto another tab and rest there | Both open side by side. With a split view under it, the page joins that. |
| Menu of a tab, **Open Beside the Page in Front**, or **Open in Split View** for selected tabs | The same without dragging |
| **Open beside this page** in Peek, or the key for a split view while Peek is open | The page in Peek stands beside the one under it |

- **Arrangement.** Side by side, one above the other, or as a grid from three pages on. A line between two pages can be pulled, moved with the arrow keys, and made even again by a double click. A page keeps at least 240 by 160 pixels.
- **One page is in front.** It has a line around it in the color of the Space. The address, the lock, find in page and every command belong to it.
- **A question never stands over a wrong address.** When another page asks for the camera, the location or anything else, a small button at the bottom of that page says so. The question opens once its page is in front.
- **Tools on the page.** Move, change the arrangement, show alone and close. The keyboard reaches them with Tab, and the menu of the tab has them too. **Show This Page Alone** can be undone.
- **In the list** the tabs of a split view lie in one row. From three on they are icons.
- **Too narrow for all.** Only the page in front shows, and its neighbors come with their tabs. With more room all are back.
- **A pin** can stand beside a page. It is then shown below the pins and goes back to its place afterwards. **An Essential** stands alone, and so does an empty tab.
- **Closing** one page gives its room to the others. The last one left is an ordinary tab. A split view belongs to one Space, moves to another one as a whole, never sleeps, and comes back after a restart with its arrangement and sizes.
- **Focus** offers “These 2 pages”. On “This page” the neighbors are away until it ends.

Firefox keeps the pages together (`tabsplitview.js`) and knows two in one row. Sennit draws the places, the lines and the tools (`sennit/content/split.js`). `patches/0021` keeps a tab still while another one is dragged onto it.

### Sleeping tabs

**Proposed.** A sleeping tab keeps its place, title and icon and frees its memory. Opening it loads the page again.

- A tab sleeps after two hours unused, or sooner when Windows is short of memory. People can change the time, turn sleeping off or keep one site awake.
- These never sleep: the active tab, both halves of a split view, playing or recording media, calls, uploads, downloads, pages with unsaved text, and pages holding a permission such as screen sharing.
- If Sennit cannot tell whether a page is busy, it stays awake. That covers pages with a worker, an open connection, a rich text editor or a leave warning, and pages that do not answer. So many chat and mail pages stay awake.
- Tabs in private windows never sleep, because Firefox’s own rule is the same.
- **Keep this site awake** is in the tab’s menu.
- A sleeping tab still counts as open. It is dimmed and named “sleeping” for screen readers.
- Before a tab sleeps its address and scroll position are saved. Waking offline shows the saved address and a retry, never an empty page.

**Ready after a start.** Firefox gives only the tab in front its page after a start, and every other tab loads when it is clicked. Sennit also loads the ones that were used last, all at the same time, once the front page is there. A click then shows them at once. Until 1 January 2027 they came one after the other. Windows gives pages in the background the lowest priority, so they take what the front page leaves over.

- Five tabs with 16 GB of memory, two with 8 GB, none with less. At most two when Sennit starts on battery. None offline, and none during Focus. All windows share this number.
- Measured in Windows on 30 December 2026 with five large sites: 11 to 30 ms from the click to the page, against 13 to 966 ms, for about 230 to 290 MB of memory a tab. Beside Zen and Firefox: [speed and memory](engineering/m0-results.md).
- They are the last ones used in any Space of the window. An Essential or pin without an open page stays closed.
- Each page is asked for once, just as after a click. Sound and video wait until the tab is in front.
- **Sennit Settings → Tabs → Load recent tabs ahead** turns it off.

### What matters most

**Owner decision, 1 January 2027.** One choice, in setup and in **Sennit Settings → Tabs**, fits Sennit to what the person cares about. It only sets things that exist anyway, and each of them can still be changed by itself. Then none of the three is selected.

| | Ready after a start, by memory | On battery | A tab sleeps after | Pages in the background |
| --- | --- | --- | --- | --- |
| A balance (usual) | 5 tabs with 16 GB, 2 with 8 GB | 2 at most | 2 hours | Lowest priority |
| Speed | 10, 4, and 1 with less than 8 GB | 5 at most | 8 hours | Lowest priority |
| Battery and memory | None | None | 30 minutes | Lowest priority in the efficiency mode of Windows |

How much battery the last one saves is unproven until it is measured on a laptop.

## Bookmarks that answer “why did I save this?”

[Firefox tags](https://support.mozilla.org/en-US/kb/categorizing-bookmarks-make-them-easy-to-find?redirectlocale=en-US&redirectslug=Bookmark+Tags) support lookup beyond folders. [Bookmark users](https://www.reddit.com/r/browsers/comments/1d8dyip/years_of_bookmarks_how_do_you_keep_them_organized/) describe pruning old links and relying on search. [Duplicate bookmark feedback](https://connect.mozilla.org/t5/ideas/avoid-duplicate-bookmarks-saved-urls/idc-p/4365) and [source-linked notes](https://help.vivaldi.com/desktop/panels/notes/) suggest a library where the reason to return survives filing mistakes.

**Proposed interaction.** Ctrl+D saves an eligible ordinary web address directly. Reject embedded credentials and ineligible contexts. Show a local review for potentially sensitive links before saving. A small optional row offers “Add a reason”, “Remind me” and “Add to collection”. No form is required. A bookmark can appear in several collections while retaining one editable record. A selected passage may be attached explicitly with source and date. Keep links usable if the page changes.

- **Find.** Search titles, domains, tags and personal notes locally. Match a phrase like “sample sizes” even if it never appeared on the website. Offer filters for this Space, other Spaces, unread, due, recently saved and no longer needed.
- **Return.** A valid reminder click opens an in-app preview with the reason, source domain and intended container, after profile access checks. Never load a saved site just because it became due. Offer open, snooze, done or archive. Completing a task leaves the bookmark.
- **Organize.** Support classic folders, multi-select, drag and keyboard move, tags, saved searches and a review queue. A duplicate prompt shows existing collections and allows another copy. Preserve query strings and fragments because they may identify different content.
- **Read later.** The reading list is every bookmark marked unread, not a second place to save. Opening an item keeps it unread until the person marks it read. Marking it read keeps the bookmark.
- **Leave.** Export standard bookmark HTML plus optional versioned JSON for notes, ordering, dates, labels and relationships. Explain what the HTML loses. Preview imports and collisions, allow undo, and never send private links to a remote duplicate checker.

**Example.** One paper belongs in both “Statistics” and “Thesis”. A Tuesday reminder links to the same paper. Deleting “Statistics” leaves the other collection and reminder intact. Deleting the paper offers to keep the task as plain text or remove both. Show exactly what remains.

## Focus mode

[People ask for fewer distractions](https://connect.mozilla.org/t5/ideas/total-focus-mode/idc-p/137421/highlight/true). [Windows Focus](https://support.microsoft.com/en-us/windows/experience/focus-stay-on-task-without-distractions-in-windows) also handles notifications. Keep Sennit’s controls local to the browser unless users explicitly choose an OS integration.

1. Start manually, from a timer or from a task. Choose one tab, two tabs, a split pair or a Space. Offer timed or open-ended sessions.
2. Collapse optional panels and hide badges, feeds and unrelated tabs. Preserve the site address, recording indicator, permissions, security warnings, downloads in progress and a visible exit. Avoid blocking urgent controls.
3. Offer a soft warning before visiting a chosen distraction. Allow an override. Never kill calls, mute all media or change system notification settings silently.
4. Exit restores the layout, preserving tabs opened during the session and edits made deliberately. After a crash, offer normal mode first. Test with multiple windows, screen readers, a full-screen video and an overdue reminder.

**Built so far.** “Focus” stands in the main menu, in the bar, in the menu of a task and beside a running timer on Home. It asks what you will do, with which pages, for how long and before which sites it should ask.

- **Tabs on the left or right.** The column keeps only the tabs of the work, tabs opened meanwhile, and tabs with sound, a call or a picture in picture. The words, the time and the way out stand above them. “5 other tabs” at its end shows the rest. Ctrl+Tab goes through the pages of the work, and through all of them while the rest is shown.
- **Tabs on top or at the bottom, and very narrow windows.** The tabs and most buttons go. The ground beside the page fills from below while time passes, and the words, the time and the way out stand under the page.
- **A site on the list.** The request waits and nothing is sent. “Stay here” cancels it, and “Open it” lets the same request go on, with what a form sent. Focus then does not ask again for this site. During a call the question never stands over the page.
- **Time.** It is the [one timer](home.md) of Sennit. A timer that runs already is used and goes on afterwards. When time is up, nothing closes.
- **Two pages.** Someone can choose a second page without a split view. Only pages that stand alone are offered. Both tabs stay in the column. With tabs on top, at the bottom or in a very narrow window, a button beside the time shows the other page.
- **Private windows.** Focus works there too. It counts with a clock of its own, in memory. It saves no words, sites or time, and shows no site that a normal window saved.
- **The end.** Focus never changes the saved layout or a tab, so its end only takes its marks away. After a restart the window is the normal one, and a message offers to go on with the same pages. Missed reminders open their list after the end.

Seen in Firefox for Linux in both designs, in five window sizes, in dark mode, with a contrast theme and from right to left. Both designs, the question before a site, the end and going on after a restart were seen in Windows on 26 December 2026. Untested with a real call, a real screen reader and full-screen video. A page that a service worker answers without the network may open without the question: unproven. Two chosen pages and private windows came on 1 January 2027, by the owner’s choice.

## Decisions to prototype

Test Essentials with people who have never used Zen. Check whether they notice that a different container brings a different set. Ask participants to predict where a link opens, which account they will see and what closing it removes. If their predictions fail, simplify the model before adding commands.
