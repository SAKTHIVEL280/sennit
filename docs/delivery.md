# Windows build sequence and release checks

[Review index](../README.md) · Planning only

## Sequence the work around the biggest uncertainties

The [beta scope](beta.md) now sets the working order, milestones M0 to M10. The stages below explain the evidence each step needs. The owner has decided that every listed feature ships in the first beta and that each part is tested before the next begins.

| Stage | Deliverable | Required evidence before advancing |
| --- | --- | --- |
| 0. Review | Confirm which options are required, especially full uBO, offline scheduling and sync. Gecko, 60 FPS motion, and horizontal, vertical and compact layouts are required | Signed-off scope, explicitly deferred features, decisions recorded with reasons |
| 1. Engine experiment | Clean build for Windows, two test accounts, one extension, a Windows toast and an update rehearsal | Reproduce the build in a clean environment. Demonstrate real isolation, filtering and patch delivery. Stop if a required capability fails. |
| 2. Interface prototype | [Setup window](product.md), [optional suggestions](personalization.md), fictional pages, [four tab positions with independent compact mode](layouts.md), Home, Essentials, pins, Space switcher and reset | First-time users can predict where pages open, undo changes and recover a missing panel. No credentials required. |
| 3. Browser foundation | Trusted navigation, permissions, downloads, profile selection, crash recovery and private windows | Verify site identity, restore after a forced exit, profile separation, file handling and screen-reader operation. |
| 4. Daily work | [Pick up here](identity.md), bookmarks with reasons, collections, tasks, notes, reminders, timers, Focus and local agenda | Run the Home failure drills and round-trip exports. Verify keyboard and touch alternatives. |
| 5. Closed Windows pilot | Import previews, extension compatibility report, installer that is signed if free signing is available, diagnostics choices and recovery guide | Test a real week of browsing with consent. Track abandoned switches and missed workflows. Resolve launch blockers before widening access. |
| 6. Public Windows decision | Supported Windows versions, known issues, privacy statement, update ownership and exit path | Rehearse urgent updates and rollback on fresh and upgraded profiles. Defer other operating systems until adoption and maintenance capacity justify them. |

See [engineering and field tests](field-tests.md) for implementation details and release blockers.

Review [failure handling](resilience.md) before integrating personal data.

## Proposed technical boundaries

- **Browser engine** owns rendering, sandboxing, site permissions, network stack, downloads, extension integration and credential handling. Keep upstream changes small. Record every patch, its owner, purpose and upstream version.
- **Window controller** owns active Space, selected tab, pane focus and temporary Focus state. Share commands across menus, keyboard, mouse gestures and accessible controls. Route each command to an explicit window, profile and container.
- **Layout service** combines stock defaults, profile preferences, Space overrides and temporary window state, in that order. Validate input, preview changes, preserve a last-known-good version and provide a safe startup bypass that disables customizations.
- **Profile library** uses transactional local storage such as SQLite for user-created records, separate from engine-managed site data. Version migrations and verify backups before switching schemas. Keep authentication secrets in supported platform or engine stores.
- **Scheduling adapter** persists notification requests with task edits, then reconciles with Windows. One scheduler per profile serves all windows. Treat widget views as clients.
- **Import and export** stage data in a temporary area, validate references, preview counts and conflicts, apply as one operation and record an undo point. Never execute imported markup, scripts or commands.

## Relationships to test before implementing storage

| Record | Key fields | Invariant |
| --- | --- | --- |
| Space | Stable ID, profile, name, default container, layout overrides | Renaming it leaves all references intact. |
| Tab snapshot | Window, Space, container, order, URL, group, selected state | Never persist private sessions or form bodies. Skip unsafe restore destinations. |
| Shortcut | Scope, target, container, order, optional Space | Essentials and pins survive unloading their page. |
| Bookmark | ID, original URL, title, reason, labels, collection memberships | Removing a collection keeps the underlying bookmark. |
| Task or note | ID, revision, profile, optional Space, source reference, content | Concurrent edits never silently replace unsaved work. |
| Event or reminder | Owner, due time, zone, recurrence, occurrence key, revision, status | Cancellation invalidates stale actions and repeated dispatch attempts do not create duplicate alerts. |
| Widget placement | Instance, type, layout, size, filter, referenced records | Removing a view leaves its records intact. |

## How to collect evidence

Use the same Windows build and sample data for each comparison. Keep a results sheet with scenario, participant type, baseline, outcome, error, recovery time, build ID and decision. Never record real notes, URLs or credentials by default. The following are proposed exercises, not completed tests.

1. **Discoverability.** Ask a newcomer to use vertical tabs, then return to horizontal tabs, put the clock on the right, remove every widget and recover the original layout.
2. **Identity.** Open work and personal accounts on one service. Pin one, change Spaces, follow an external link and restart. Require correct identity in every case.
3. **Return.** Save a bookmark, schedule a follow-up, close every tab and reopen the task from Home. Compare against ordinary bookmarks plus a calendar. Measure both setup effort and return time.
4. **Resilience.** Interrupt saves and migrations, fill the disk, disable notifications, suspend the PC and disconnect the network. Verify visible failure, no unintended deletion and a documented recovery path.
5. **Leaving.** Export a profile library, inspect excluded fields and restore it to a fresh installation. Compare item counts, link targets, ordering and reminders. Do not register duplicate alerts.
6. **Accessibility.** Repeat the main flows with keyboard, screen reader, high contrast, touch, mixed DPI and reduced motion. Any essential action requiring precise dragging blocks readiness.

## Unresolved risks and release authority

Before distribution name the owners for engine updates, data migrations, accessibility, privacy review, installer signing and support. A solo maintainer may cover several roles. Record backup coverage and what happens if an update cannot ship. Do not launch with unresolved data loss, isolation failures, misleading security UI or an unmaintained engine.

Define support lifetime, funding, diagnostics retention and a security reporting address before inviting public users. Verify third-party notices and branding requirements before distributing any build. Keep the encrypted sync service, third-party widget marketplace, autonomous agents and cross-platform ports outside the initial delivery commitment. Revisit each with observed demand, cost and a named maintainer.
