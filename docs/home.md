# Home, widgets and reminders

[Review index](../README.md) · Proposed behavior and implementation tests

## A useful empty window

An optional **Pick up here** card shows one chosen next step in this Space. A blank Home always wins. Hiding the card preserves the bookmark and leaves it accessible by local search.

When the current Space has no open pages, show its local Home by default. Keep the address bar ready for typing. Rotating the tab strip or entering compact mode must preserve typed notes, active timers, widget ordering and keyboard focus. Reflow the grid temporarily without replacing the saved layout. A background widget must never steal focus.

[Feedback on Firefox widgets](https://connect.mozilla.org/t5/discussions/feedback-on-new-tab-experimentation-with-widgets/m-p/120507) asks for resizing, rearrangement, notes and a timer people can still find while working. [Vivaldi tasks](https://help.vivaldi.com/calendar/calendar-advanced/tasks-panel/) show how tasks and calendar views can share records. This supports testing flexible placement and a shared data model. It does not establish that everyone wants a dashboard.

| Widget | First usable version | Later options and traps |
| --- | --- | --- |
| Clock | Local time, date, 12/24-hour choice, optional seconds. Smaller than the next step while one is showing. | Multiple cities, meeting overlap. Follow system changes and label the zone. |
| Notes | Plain text, autosave, undo, pin, search and export | Optional selected text and source link. Show save failure immediately. Never overwrite two concurrent edits silently. |
| Timer | Start, pause, resume, reset, named presets and remaining time in the sidebar | Repeating focus and rest cycles, sound selection and a quiet finish. Never start another timer by rendering the same card twice. |
| Tasks | Quick add, complete, reopen, due date, reorder, link to a tab or bookmark | Subtasks, tags, priorities and repeat rules. A due date alone need not trigger an alert. |
| Reminders | Choose date, local time, repeat, snooze, dismiss, reschedule or cancel. Missed list and generic notification text. | Quiet hours. Dismiss and complete are different actions. |
| Scheduler | Today and week views, time blocks, agenda, conflicts and keyboard editing | External calendar integration after separate consent. Event duration differs from task deadline. Never send an invitation while editing a local block. |
| Quick tools | Pinned sites, saved tasks, calculator and reading list available on demand | Offline weather fallback, RSS, calendar and device cards remain optional. See [widget catalog](customization.md). |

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

**Prototype boundary.** Build local tasks, notes, time blocks and a Windows scheduling experiment first. Account linking, shared calendars and background services need explicit decisions about operating cost, privacy and battery use.
