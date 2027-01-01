# How to keep personalization from breaking the browser

[Review index](../README.md) · Proposed implementation and release gates

## One saved item, several ways to use it

Keep the [profile library](delivery.md) authoritative. A bookmark can have an optional follow-up containing a stable ID, bookmark reference, Space reference, action kind, validated action fields, ordered source references, next-step text, state, revision and optional task reference. Reuse existing task reminders. Store display preferences separately. Do not store a copy of personal content in layout files.

| Action | Required fields | Safe fallback |
| --- | --- | --- |
| Reopen a check | Test link, expected result, optional positive viewport width in the supported range | Open the source manually and show the intended width. Never run code supplied by the saved item. |
| Return to a question | Source, question, optional selected excerpt with permission | If location is ambiguous or changed, keep the question visible and offer find on page. |
| Compare two sources | Two distinct user-approved links with labels, optional criteria | If one fails or the window is too narrow, offer an ordered list. Keep the original pair. |

Save through one transaction. Use an opaque operation ID to suppress duplicate retries. A matching ID with different data or a deleted target must report a conflict. A receipt cannot silently stand in for current state. If the write fails, preserve the unsaved draft in the current window, label it clearly and keep the source open. An edit with an out-of-date revision must offer comparison. Never silently overwrite another window’s work.

An open item can be completed or archived. A completed item can also be archived. Reopening either returns it to open without an alert. Completing, archiving or deleting invalidates pending alerts for that item in the same transaction. Dismissing one alert leaves the item open. Snoozing replaces that occurrence with a new revision. For recurring plans distinguish completion of one occurrence from ending the series. Never reactivate an old alert on reopen. Deleting the source shows affected tasks and gives a choice to detach or delete them. Clearing all user-created data invalidates active callbacks and removes local indices and recovery copies under Sennit’s control. Queue cancellation of OS alerts and retry failures. Explain outstanding cleanup. Explain retention in exported copies. The first release has no private-session capture.

## Boundaries to enforce

- **Setup.** Resolve suggestions from explicit in-memory selections and a built-in catalog. No background classification or analytics payload. Keep only the chosen feature IDs, scope and completion state. Log validation codes without role, interests, notes, URLs or account labels.
- **Permissions.** Enabling a tool is separate from allowing access. A [353-person browser-extension survey](https://www.usenix.org/conference/soups2021/presentation/kariryaa) found gaps between information seeking and protective action. Request optional access at the moment of use, as in [Mozilla’s permission API](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/permissions/request). On denial or revocation, fall back to manual entry. Never install an extension as part of choosing a role.
- **Imported content.** Follow [OWASP input validation guidance](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html). Use a versioned schema, allowlisted identifiers, size and nesting bounds, and strict type checks. Reject active code, arbitrary commands and undeclared properties. Never fetch addresses during preview or import. Keep source notes plain text.
- **Opening a saved source.** Use normal trusted navigation with a visible destination. Only allow reviewed web schemes for this feature. Exclude embedded credentials. Let users inspect and edit URL parameters. Never attach session secrets. Reconfirm container conflicts, preserve engine warnings and avoid automatic form submission. Treat developer-local addresses as device-specific and exclude them from portable layouts.
- **Degraded operation.** If the suggestion catalog, scheduler or widget store fails, launch a normal window. Disable only the affected capability. Offer retry, diagnostics without content and access to intact records. Preserve a last-known-good layout and a keyboard route to recovery.

## Prove recovery with faults

[SQLite’s own tests](https://www.sqlite.org/testing.html) simulate failures at successive operations. Repeat that pattern around Sennit’s application transactions. Storage correctness alone cannot ensure Windows notifications and rendered views agree with the database.

| Drill | Release condition |
| --- | --- |
| Kill during initial setup, cancel or skip | Previous working layout or fully committed selection. No partial cards or repeated prompts. |
| Change or clear the suggested role after selecting a tool | User-selected tools remain. No account or layout changes. |
| Apply the same operation twice from different windows | One follow-up and one scheduled occurrence. Conflicting revisions remain recoverable. |
| Disk full during save or schema upgrade | Original records remain readable. No false success or automatic source closure. |
| Unsupported future version or corrupt field | Quarantine the affected record, preserve its original bytes locally and expose a recovery path. Do not overwrite a newer database. |
| Reopen under a missing profile, Space or container | Reject stale callbacks and missing profiles. For an existing record whose Space or container vanished, ask for an explicit destination on manual open. |
| Clear data with search, recent-items UI and another window open | All affected in-memory views and search results invalidate. Old notification actions reveal no content. |
| Revoke permission during capture | Stop capture, discard incomplete output and offer a typed note. |
| Disable the feature after an update | Ordinary browsing, exports and read-only access to saved work survive. |
| Restore a supported build after a failed update | Rehearse app and data recovery separately. [MSIX version behavior](https://learn.microsoft.com/en-us/windows/msix/desktop/managing-your-msix-deployment-downgrading) is only relevant if MSIX is selected. Never rely on package rollback to reverse a profile migration. |

**State on 31 December 2026.** These drills run as tests: `library-file.js` (writes that fail half way, a full disk, damage, a file from a newer Sennit), `library-kill.js` (the browser is killed while it saves), `library.js` and `two-notes.js` (the same request twice, two windows at once), `library-data.js` and `data.js` (clearing with drafts and other windows open), `lost-container.js` (a page whose container was deleted), `pick-up-close.js` (a save that fails closes nothing) and `find-tools.js` (chosen tools stay). All but the killed browser also ran in the installed Windows build. `markers.js` proves that what was deleted is in no file after a restart, see [leaks](engineering/leaks.md). Nothing can be captured from a page, so permission that is taken back during a capture does not apply yet. An update that turns a feature off has not happened yet.

**Added on 1 January 2027, by the owner’s wish to test everything with what should not happen.** Each of these is a test that runs again with every change:

| What is attacked | With what | Test |
| --- | --- | --- |
| The rules that read saved data | Thousands of damaged inputs, always the same ones for a seed | `tests/damaged.mjs` |
| Every setting of Sennit, and what it saves with a tab or a window | Nonsense, another type, then a restart | `damaged-settings.js` |
| The file of Spaces | It cannot be written, and it is gone at the start | `spaces-unsaved.js`, `spaces-gone.js` |
| Every form and list | Blanks, 5,000 letters, writing from right to left, signs of HTML, emoji | `odd-words.js` |
| Every command | 16 kinds of pages, such as one that does not exist or that changes its title all the time | `odd-pages.js` |
| Every panel and form | Something else happens before it is open, each pair of 416, and a window that closes. The same with 576 pairs in a private window | `interrupted.js`, `interrupted-private.js` |
| Every file that someone can bring | Empty, cut off, of another kind, 6,000 folders deep, not there | `odd-files.js` |
| The file of “Your data” that comes back | Damaged, foreign, from a newer Sennit, with scripts for names, with a container that belongs to somebody else here, twice, and with Undo | `data-import.js` |
| Downloads | Refused, stopped, without an answer, with a lost file, with names that nobody expects | `downloads-wrong.js` |
| A container | It is deleted while its pages are in 11 places, such as Peek, Focus and a second window | `container-gone.js` |
| The browser | It stops while Peek, Focus, a split view and a private window are open | `restart-busy.js` |
| Years of use | 3,000 bookmarks, 1,000 notes, 1,000 tasks, 500 blocks and 24 Spaces. On the development PC under Linux every screen opened in 12 to 222 ms | `much-data.js` |
| The smallest window | Every list of 27 pages and 6 screens scrolls | `scroll-strips.js` |
| Two windows | Both act at the same moment, each pair of 196 | `two-at-once.js` |
| A busy disk | It answers in the wrong order, or needs 0.9 seconds to save | `late-answers.js`, `two-notes.js` |
| Notes | More than can be saved | `note-full.js` |
| Undo | Pressed in another Space, and after random actions | `essential-undo.js`, `split-travels.js`, `peek-undo.js`, `monkeys.py` |

## Release process

1. On every change GitHub runs the schema fixtures, duplicate and conflict checks, and all role and interest combinations. In the Windows VM run the [96 layout states](field-tests.md) and migration tests from each supported prior version. Verify the clean path with every optional tool disabled.
2. Before any Windows pilot, test offline setup, network traces with application updates separated from personalization traffic, keyboard-only recovery, Narrator, NVDA, real DPI changes, and Windows sleep and wake. Publish the build ID, environment, evidence and unresolved defects internally.
3. Pilot on fictional records first. An opt-in cohort can then try real work with local export and a documented exit. Hold rollout for any confirmed privacy leak, irreversible data loss, blocked essential keyboard flow or unsafe update. Disable the offending capability while preserving read access.
4. Assign owners for browser patches, storage migration, accessibility and support. Record severity, affected build, last working build, reproduction using synthetic data, mitigation and regression test. Require a reviewed fix before resuming distribution.

The [audit](audit.md) identifies the implemented SQLite subset. The offline demo exercises suggestion and layout logic only. The repository has no Windows browser implementation, production migration or operating-system notification service to certify.
