# Home, widgets and reminders

[Review index](../README.md) · Proposed behavior and implementation tests

## A useful empty window

An optional **Pick up here** card shows one chosen next step in this Space. A blank Home always wins. Hiding the card preserves the bookmark and leaves it accessible by local search.

**Built so far.** The card shows the newest step of the Space with its pages. **Open the page** brings them back, **Mark done** takes the step away and keeps the bookmarks, and **Show another** goes through the older ones. Without a step the card is not there and the cards below move up. Edit Home always shows it. Seen in Windows on 26 December 2026.

When the current Space has no open pages, show its local Home by default. Keep the address bar ready for typing. Rotating the tab strip or entering compact mode must preserve typed notes, active timers, widget ordering and keyboard focus. Reflow the grid temporarily without replacing the saved layout. A background widget must never steal focus.

[Feedback on Firefox widgets](https://connect.mozilla.org/t5/discussions/feedback-on-new-tab-experimentation-with-widgets/m-p/120507) asks for resizing, rearrangement, notes and a timer people can still find while working. [Vivaldi tasks](https://help.vivaldi.com/calendar/calendar-advanced/tasks-panel/) show how tasks and calendar views can share records. This supports testing flexible placement and a shared data model. It does not establish that everyone wants a dashboard.

The interface says “card” for a widget.

| Widget | First usable version | Later options and traps |
| --- | --- | --- |
| Clock | Local time, date, 12/24-hour choice, optional seconds. Smaller than the next step while one is showing. | Meeting overlap. Follow system changes. |
| World clock | Up to six chosen cities | Label the zone and the day when it differs. City names ship with Sennit. |
| Notes | Plain text, autosave, undo, pin, search and export | Optional selected text and source link. Show save failure immediately. Never overwrite two concurrent edits silently. |
| Timer | Start, pause, resume, reset, named presets and remaining time in the sidebar | Repeating focus and rest cycles, sound selection and a quiet finish. Never start another timer by rendering the same card twice. |
| Tasks | Quick add, complete, reopen, due date, reorder, link to a tab or bookmark | Subtasks, tags, priorities and repeat rules. A due date alone need not trigger an alert. |
| Reminders | Choose date, local time, repeat, snooze, dismiss, reschedule or cancel. Missed list and generic notification text. | Quiet hours. Dismiss and complete are different actions. |
| Scheduler | Today and week views, time blocks, agenda, conflicts and keyboard editing | External calendar integration after separate consent. Event duration differs from task deadline. Never send an invitation while editing a local block. |
| Quick tools | Pinned sites, saved tasks, calculator and reading list available on demand | Offline weather fallback, RSS, calendar and device cards remain optional. See [widget catalog](customization.md). |

### Cards, styles and sizes

**Owner decision, 24 December 2026.** Home offers more cards, and each can look different. Every card below is built into Sennit, stores its data on the computer and makes no network request.

**Proposed set.** Try all of them under **Edit Home** in the [clickable designs](../design/screens.html).

| Card | Styles |
| --- | --- |
| Pick up here | With its pages, words only |
| Clock | Digits, dial, words such as “Half past two” |
| Tasks | List, one at a time, by day |
| Notes | Plain, lined, paper |
| Timer | Digits, ring, bar |
| Today | List, blocks, next only |
| Calendar | Month, week |
| Countdown to a date | Number, bar |
| World clock | Digits, day and night |
| Shortcuts | Icons, names |
| Reading list | List, one at a time |
| Calculator | One line, keys |
| Other Spaces | Next steps, names only |
| Recently closed | List |
| Habits | This week, days in a row |

- **Every card also has** its own size and five backgrounds: none, outline, gray, solid or any of 24 colors. The same card can be added more than once in different styles.
- **Changing one.** **Owner decision, 25 December 2026:** cards change only in **Edit Home**. Outside it nothing can be moved, resized or removed by accident. There, use the buttons on the card or right-click it. Every change can be undone.
- **Any place.** **Owner decision, 25 December 2026:** a card stands anywhere on the eight columns. Gaps stay as the person left them, and cards never overlap. Drag a card by its name: it follows the pointer, and a dashed outline shows where it will land. The arrow keys on its handle and the four buttons in its menu do the same. A card in the way takes the place that became free if it fits there, else it moves down. A new card takes the first free cells. Homes saved before this keep the look they had.
- **Any size.** Home has eight columns. Drag the corner of a card, use the arrow keys on that corner, or use the two sliders in its menu, from the smallest size that works up to eight wide and eight high. Undo brings the old size back.
- **The content uses the size.** Clock, timer, countdown and calendar grow with their card. Lists show more rows and scroll when there are too many. A card never cuts words. If they need more room, it becomes higher.
- **Cards keep their size.** People who prefer no gaps can choose **Cards grow to fill them**. The real gaps then show only while a card is being moved.
- **Windows.** Rows become a little higher to use a tall page. When the cards have less than 560 pixels, they follow each other in fewer columns, from top to bottom as they stood, and grow to fill them. Moving one there changes its place in that order. The chosen places and sizes come back with the room.
- Styles change how records look, never what is stored. Habits and countdowns are new kinds of records, so the data manager must list, export and clear them.
- Recently closed never lists private pages and forgets when history is cleared.
- The calculator reads arithmetic only. It never runs what is typed as code.

### The look of Home

**Owner decision, 24 December 2026.** Home can be styled as freely as a Space, with colors, blends and more.

**Proposed.** **Edit Home** opens these choices beside the page. Every change shows at once.

| Part | Choices |
| --- | --- |
| Design | Tiles, Open or Joined |
| Background | Like the window, its own [colors or blend](customization.md), or a picture from this computer. Like the window means its pattern too. With its own background Home is a rounded card, as a page is. |
| Pattern | None or one of seven, in three strengths |
| Lettering of large text | Hanken Grotesk, Segoe UI, a serif or a typewriter face. When other [letters](customization.md) are chosen for the window, they take the place of the first two. |
| Size of large text | Normal, large, extra large |
| Space between cards | Little, normal, much |
| Width | Whole page or a centered column |
| Empty places | Cards keep their size, or grow |
| All cards | One background for every card, names shown or hidden |

- **Three designs (owner decision, 25 December 2026).** The owner found all three good, so each person chooses, by small drawings at the top of Edit Home and in Sennit Settings. **Tiles** gives every card a tile of its own. **Open** has no boxes: names and the clock are larger, and room separates the cards. **Joined** lets cards that touch grow into one sheet: they are square where they touch and round elsewhere. A background chosen for one card wins over the design. Tiles is the first choice, **Proposed**.
- A picture is copied into the profile and never sent anywhere. Every card then gets a solid background, because no color of text is readable on every picture.
- Cards with a color or a solid background keep the normal text colors, also on a dark blend.
- Reset returns to the plain look, keeps the cards and can be undone.
- A Space with its own Home has its own look too.
- A new profile starts with a large clock and shortcuts above tasks and notes, the last two on solid cards, so the page is balanced and not empty. **Proposed**, changed on 25 December 2026. An entirely blank Home stays possible.

### The Home button

The top bar has a Home button beside Reload. It shows Home over the current page, and pressing it again goes back to the page. No tab is created or closed. It can be hidden, and Alt+Home always works. If the person has set their own Home site, the button opens that site in a tab as the table below says.

### What “Home” means in each window

A Space can have sleeping tabs, open tabs attached to pins and shortcuts without an open page. Count the first two as open tabs. Ignore shortcuts without a page. An Essential belongs to a container and never to a Space. A live one therefore counts as Elsewhere and never as Here, so closing the last ordinary tab still reveals Home. Count only the active Space in this window for the empty view. Check all Spaces in this window before honoring the optional last-tab exit preference. A closed window must never strand an open draft in a hidden Space.

The **empty view** occupies no tab and creates no session-history entry. **Home** with an existing tab can display an overlay over it. Escape or Ctrl+W dismisses the overlay and leaves the underlying tab open. On the empty view Ctrl+W does nothing. A page created with **Ctrl+T** or a configured site opened by the Home button is a real, closable tab, even when it looks like Home. Honor unsaved edits and close warnings before removing any page or dismissing an editor. A failed save never counts as a successful close.

The table below governs the four events after resolving any higher-priority editor, modal or close warning.

- **enter** shows a Space after any explicit startup or restore action. **closed** means a tab actually closed. **home** means the user invoked Home. **new** means Ctrl+T.
- **Here** describes remaining tabs in this Space. Any awake page means awake. Otherwise open sleeping pages mean asleep. **Elsewhere** counts remaining open tabs in other Spaces of this window. **Last exit** is off by default.
- **Target** is the configured destination for the invoked command. A dash means the command has no destination. An asterisk matches any value. Exactly one row must match.
- **tabs** keeps the remaining list available. Follow normal selection rules without waking all pages. **exit** closes this window. **empty**, **overlay** and **tab** identify the three surfaces above. **local** uses the current Home layout, which can itself be blank. **blank** omits personal content. **site** opens a separate tab through normal account, URL and permission checks. Canceling navigation leaves the existing tabs untouched.

| Event | Here | Elsewhere | Private | Last exit | Target | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| enter | awake | * | * | * | - | tabs |
| enter | asleep | * | * | * | - | tabs |
| enter | empty | * | yes | * | - | empty-blank |
| enter | empty | * | no | * | - | empty-local |
| closed | awake | * | * | * | - | tabs |
| closed | asleep | * | * | * | - | tabs |
| closed | empty | no | * | yes | - | exit |
| closed | empty | yes | yes | yes | - | empty-blank |
| closed | empty | yes | no | yes | - | empty-local |
| closed | empty | * | yes | no | - | empty-blank |
| closed | empty | * | no | no | - | empty-local |
| home | * | * | no | * | site | tab-site |
| home | empty | * | no | * | local | empty-local |
| home | awake | * | no | * | local | overlay-local |
| home | asleep | * | no | * | local | overlay-local |
| home | empty | * | yes | * | * | empty-blank |
| home | awake | * | yes | * | * | overlay-blank |
| home | asleep | * | yes | * | * | overlay-blank |
| new | * | * | yes | * | * | tab-blank |
| new | * | * | no | * | blank | tab-blank |
| new | * | * | no | * | local | tab-local |
| new | * | * | no | * | site | tab-site |

When Ctrl+W arrives, use the current surface rather than the page title. Resolve any active editor or modal first. Capture the target before dispatch. If the active window, Space, tab instance or surface changes while a prompt is pending, cancel that request. Never send a delayed close to a replacement page.

| Surface | Stable target | Replaced target |
| --- | --- | --- |
| empty-blank | stay | cancel |
| empty-local | stay | cancel |
| overlay-blank | dismiss | cancel |
| overlay-local | dismiss | cancel |
| tab-blank | request-close | cancel |
| tab-local | request-close | cancel |
| tab-site | request-close | cancel |
| tabs | request-close | cancel |

A close request still honors page warnings and the [save and close checks](design.md). Only a successful close sends the **closed** event. After **exit** this window no longer accepts commands.

In private windows, keep a visible private indicator. Do not inherit normal Home shortcuts, notes, suggested sources, automatic destinations or network widgets. The user may still enter a site address directly. Exiting a private session clears its transient controls.

### Layout and storage

Every Space uses the shared Home unless the person chose **Its own Home** when creating the Space or later. Keep the default sparse. Offer an entirely blank Home. Edit mode exposes add, resize, move, duplicate, remove, undo and reset. Use a stable reading order and snap to fewer columns on narrow windows. A keyboard menu offers the same operations. Preview small and large screens before saving.

Store widget placement separately from content. A second Tasks card can filter the same records by Space. Removing one card does not delete tasks or cancel reminders. A separate data manager lists hidden records, scheduled alerts and export options. A presentation switch hides sensitive content, including notification previews.

**Your data comes back (owner decision, 1 January 2027).** **Sennit Settings → Your data → Open → Export** writes one file with everything made in Sennit, and **Import** reads it, on this computer or another one. First a preview counts what is in it, and each part has a tick.

- **What you wrote** and **Spaces**, with their pins and Essentials, are added. Nothing that is here is changed. An entry that differs from yours comes in beside it.
- **Layout and Home** take the place of yours, so this tick is off at first.
- Containers are found by their name, because their numbers differ in every profile. One that is missing is made, without any login. Files from before alpha 13 name no containers, so their Spaces come without one.
- Logins, tabs, history, bookmarks and the pictures behind Home are not in the file. Bookmarks have an export of their own.
- **Undo** takes back all of it.

### The timer

**Built so far.** Home has one timer. Every Timer card in every window shows it, as digits, a ring or a bar. It offers 5, 25 and 50 minutes, and can be paused, resumed and reset. Sennit counts with a clock that includes sleep and that nobody can set, and saves the time of the end for a restart. When it is over, the window in use says so once. If Sennit was closed, it says when that was at the next start. On Windows it also schedules an alert with the words “Time is up”, which can show while Sennit is closed. After someone sets the clock of the PC back or forward, that alert can be wrong for up to a minute.

Tests cover sleep and a changed clock with an invented clock, and windows and a restart in Firefox for Linux. When the timer ends while the person is in another program, the alert of Windows stays until Sennit has told it. In Windows the alert came once, at its time, behind another program (26 December 2026). Real sleep is untested.

**Lengths with a name.** Edit Home, then the options of the Timer card: up to six lengths of one’s own, such as “Tea, 4 min”, each up to a day. They stand on the card beside 5, 25 and 50. The name shows while the timer runs, and the message at its end says it: “Tea is over”.

**In the tab column.** While the timer runs, a line above the Spaces shows its name and the time left. A click opens Home. It is not there while the timer is paused, during Focus, which shows the time itself, in the icon rail, or with tabs along the top or bottom. Used by hand in Windows on 31 December 2026.

### How reminders should work

[Microsoft’s scheduling documentation](https://learn.microsoft.com/en-us/windows/apps/develop/notifications/app-notifications/app-notifications-scheduled) describes a five-minute delivery window for scheduled app notifications. A computer asleep beyond that can miss an alert. Do not promise guaranteed alarms. Make the difference between “saved”, “scheduled with Windows” and “visible in the app only” clear.

1. Save the task or event, time zone, recurrence rule, occurrence ID and pending notification request together in a local transaction. Represent date-only tasks separately.
2. After commit, schedule eligible alerts through the Windows adapter. Use an opaque tag tied to a profile lifetime, item lifetime, occurrence and revision. Reuse it only for retries of that exact request. Confirm OS registration before claiming it will alert while closed. If unsupported or disabled, show in-app-only status and keep the item.
3. On edit or cancellation invalidate the previous revision and cancel the stale notification. Before registration, on late success and on click, check the full tag against the current armed record in the accessible profile. A deleted and recreated record must receive a new lifetime ID even if its name and revision match. Cancel stale registrations. Ignore stale clicks without showing any record. Treat failure to reach the store as unavailable. Use generic OS text without titles or notes because cancellation can race delivery.
4. On launch, wake, clock change and permission change, reconcile pending items with the OS queue. Show unresolved past-due entries in one quiet list. Never assume absence from the queue proves the user read an alert.
5. Store recurring local times with their named zone. For a skipped clock time offer the next valid time with a preview. For a repeated time choose one occurrence and label it. Distinguish “every day at 9 here” from a meeting fixed to another city.
6. For countdowns use elapsed time while running and a persisted deadline for recovery. Count sleep toward the duration. A paused timer remains paused. Test manual clock changes explicitly.

| Failure drill | Required result |
| --- | --- |
| Two windows show the same timer and one closes | One logical countdown and one completion record. Deduplicate retries. OS notification delivery remains best effort. |
| PC sleeps through seven reminders | One missed-items view and no burst of stale alerts |
| User removes the Tasks widget | Tasks remain searchable. Active alerts are discoverable. |
| User deletes a profile or uninstalls | Invalidate actions first, request OS cleanup and verify on reinstall. Old callbacks must never resolve to new data. |
| Focus session overlaps a reminder | Honor delivery preferences and Windows quiet settings. Preserve the unread item. |
| Offline, disk full or two simultaneous edits | Offline local features work. Failed writes stay visibly unsaved. Preserve conflicting versions for review. |
| Screen sharing or lock screen | Always use generic OS text. Require normal profile access for details. |

**Built so far.** A task or a bookmark can carry one reminder. “Remind me” offers ready times that take one click: in 1 hour, this evening, tomorrow morning and next Monday. “Another time” asks for a day, a time and a repeat. It stands in the menu of a task, in the form of a bookmark, in the menu of a tab and in the main menu. A page becomes a task that knows its address. When clocks go forward, a time that does not exist becomes the next one that does. When they go back, the first of the two counts. The form says so in both cases.

What came due is one list, the oldest first, and one line for each reminder, however often it was missed. In a wide tab column it stands above the Spaces. In every other layout it is a small list beside a bell with their number. It opens by itself once for each reminder and never takes the keyboard. Closed, the number stays. A line opens its page, moves the reminder to tomorrow at 9, or marks the task done. A repeating one is only done for this time. “Dismiss all” leaves the tasks open.

The reminder is a field of its record, so finishing, deleting, undoing, exporting and clearing always include it, and an alert cannot belong to something else. A finished task that is opened again has no reminder. Undo brings it back. After every change Sennit compares the alerts that Windows holds for this profile with the records, adds what is missing and takes back what does not belong there. One that is due this minute stays when the person is in another program, because Windows needs a moment to show it. Each says only “Reminder”. A repeating one is given to Windows seven times ahead, for when Sennit stays closed. If Windows does not allow alerts, the message after saving says that the reminder shows while Sennit is open.

Tests cover this in Node.js and in Firefox for Linux, with an invented Windows. In Windows an alert came at its time with Sennit closed and behind another program. A click on it opened the profile that set the reminder and showed the list (26 December 2026). Real sleep, a repeating reminder and the alerts of a deleted profile are untested there. Left out by the owner’s decision of 1 January 2027: choosing a city in the form, and hiding titles while the screen is shown to others. The rules know cities already.

### Your day

**Built so far.** “Your day” in the main menu opens a board: hours down, today and tomorrow or a whole week across. It shows time blocks and the times of reminders. A block has a name, a day, a start and an end, takes the color of its Space and shows what the clock on the wall shows, wherever the PC is. Blocks move with the pointer or the arrow keys in steps of 15 minutes. Left and right change the day, and Shift with up or down changes the length. A double click on a free hour or “Add to the day” makes a new one. A block may end after midnight. It then stands on both days as one block with one time. It can come again every day, workday, week, month or year, until a last day if one is given. “Save changes” counts for every time it comes, and “Only this day” gives that one day a block of its own. “Delete this day” leaves one day out, and “Delete all” takes the block away. Tasks with a date stand above their day and can be ticked there. Two blocks at the same time stand beside each other, their names say so, and the form warns before saving. Both may stay. A reminder on the board moves like a block, by pointer or arrow keys, and never to a time that is over. The board shows 7 to 21 o’clock and more hours when something stands outside them.

Seen in Firefox for Linux in five window sizes, in dark mode, with a contrast theme and from right to left. A new block, dragging, Undo and the week were seen in Windows on 26 December 2026. Untested by touch and with a real screen reader. Blocks past midnight, repeats and tasks came on 1 January 2027, by the owner’s choice. A last day, changing one day alone and moving reminders followed the same day, seen in Firefox for Linux.

The card **Today** shows the plan of the day on Home: as a list with times, as blocks in the colors of their Spaces, or only what is next. What goes on now is bold and what is over is quieter. It counts the tasks that are due, and every line opens “Your day”.

**Prototype boundary.** Build local tasks, notes, time blocks and a Windows scheduling experiment first. Account linking, shared calendars and background services need explicit decisions about operating cost, privacy and battery use.
