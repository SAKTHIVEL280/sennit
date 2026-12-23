# Home, widgets and reminders

[Review index](../README.md) · Proposed behavior and implementation tests

## A useful empty window

An optional **Pick up here** card shows one chosen next step in this Space. A blank Home always wins. Hiding the card preserves the bookmark and leaves it accessible by local search.

Home is a view of the current Space whenever it has no live tabs in this window. A deliberate Home command can also show it over existing tabs. Escape returns to the previous tab if one exists. A new tab can independently open Home, a blank page or a chosen destination. Keep the address bar ready for typing. Rotating the tab strip or entering compact mode must preserve typed notes, active timers, widget ordering and keyboard focus. Reflow the grid temporarily without replacing the saved layout. A background widget must never steal focus.

[Feedback on Firefox widgets](https://connect.mozilla.org/t5/discussions/feedback-on-new-tab-experimentation-with-widgets/m-p/120507) asks for resizing, rearrangement, notes and a timer people can still find while working. [Vivaldi tasks](https://help.vivaldi.com/calendar/calendar-advanced/tasks-panel/) show how tasks and calendar views can share records. This supports testing flexible placement and a shared data model. It does not establish that everyone wants a dashboard.

| Widget | First usable version | Later options and traps |
| --- | --- | --- |
| Clock | Local time, date, 12/24-hour choice, optional seconds | Multiple cities, meeting overlap. Follow system changes and label the zone. |
| Notes | Plain text, autosave, undo, pin, search and export | Optional selected text and source link. Show save failure immediately. Never overwrite two concurrent edits silently. |
| Timer | Start, pause, resume, reset, named presets and remaining time in the sidebar | Repeating focus and rest cycles, sound selection and a quiet finish. Never start another timer by rendering the same card twice. |
| Tasks | Quick add, complete, reopen, due date, reorder, link to a tab or bookmark | Subtasks, tags, priorities and repeat rules. A due date alone need not trigger an alert. |
| Reminders | Choose date, local time, snooze, dismiss, reschedule or cancel | Recurring alerts, quiet hours, private notification text, missed list. Dismiss and complete are different actions. |
| Scheduler | Today and week views, time blocks, agenda, conflicts and keyboard editing | External calendar integration after separate consent. Event duration differs from task deadline. Never send an invitation while editing a local block. |
| Quick tools | Pinned sites, saved tasks, calculator and reading list available on demand | Offline weather fallback, RSS, calendar and device cards remain optional. See [widget catalog](customization.md). |

### Layout and storage

Keep the default sparse. Offer an entirely blank Home. Edit mode exposes add, resize, move, duplicate, remove, undo and reset. Use a stable reading order and snap to fewer columns on narrow windows. A keyboard menu offers the same operations. Preview small and large screens before saving.

Store widget placement separately from content. A second Tasks card can filter the same records by Space. Removing one card does not delete tasks or cancel reminders. A separate data manager lists hidden records, scheduled alerts and export options. A presentation switch hides sensitive content, including notification previews.

### How reminders should work

[Microsoft’s scheduling documentation](https://learn.microsoft.com/en-us/windows/apps/develop/notifications/app-notifications/app-notifications-scheduled) describes a five-minute delivery window for scheduled app notifications. A computer asleep beyond that can miss an alert. Do not promise guaranteed alarms. Make the difference between “saved”, “scheduled with Windows” and “visible in the app only” clear.

1. Save the task or event, time zone, recurrence rule, occurrence ID and pending notification request together in a local transaction. Represent date-only tasks separately.
2. After commit, schedule eligible alerts through the Windows adapter. Use a stable tag per occurrence. Confirm OS registration before claiming it will alert while closed. If unsupported or disabled, show in-app-only status and keep the item.
3. On edit or cancellation invalidate the previous revision and cancel the stale notification. A late click checks the current revision, profile and completion state before displaying anything.
4. On launch, wake, clock change and permission change, reconcile pending items with the OS queue. Show unresolved past-due entries in one quiet list. Never assume absence from the queue proves the user read an alert.
5. Store recurring local times with their named zone. For a skipped clock time offer the next valid time with a preview. For a repeated time choose one occurrence and label it. Distinguish “every day at 9 here” from a meeting fixed to another city.
6. For countdowns use elapsed time while running and a persisted deadline for recovery. Count sleep toward the duration. A paused timer remains paused. Test manual clock changes explicitly.

| Failure drill | Required result |
| --- | --- |
| Two windows show the same timer and one closes | One countdown and at most one completion alert |
| PC sleeps through seven reminders | One missed-items view and no burst of stale alerts |
| User removes the Tasks widget | Tasks remain searchable. Active alerts are discoverable. |
| User deletes a profile or uninstalls | Cancel registered notifications and clear pending actions for the removed profile. Verify after reinstall. |
| Focus session overlaps a reminder | Honor delivery preferences and Windows quiet settings. Preserve the unread item. |
| Offline, disk full or two simultaneous edits | Offline local features work. Failed writes stay visibly unsaved. Preserve conflicting versions for review. |
| Screen sharing or lock screen | Generic reminder text by default. Require normal profile access for details. |

**Prototype boundary.** Build local tasks, notes, time blocks and a Windows scheduling experiment first. Account linking, shared calendars and background services need explicit decisions about operating cost, privacy and battery use.
