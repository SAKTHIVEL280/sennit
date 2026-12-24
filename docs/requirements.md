# Feature priorities

[Overview](../README.md) · Checks for a daily browser

The [feature list](beta.md) sets the scope. This checklist supplements the [product behavior](product.md). The requirements below are proposed tests. They do not describe a working release.

## Required layout behavior

Support horizontal and vertical tabs, independent compact mode, readable labels, touch-friendly spacing, reversible customization and full command access in each configuration. Verify the [state matrix and transitions](field-tests.md) before treating one orientation as complete.

## Required motion quality

Every interface animation runs at 60 FPS or better and follows a smooth named curve. On battery a steady 30 is allowed, and flutter never is. The [motion requirement](motion.md) defines how to measure it. An animation that cannot pass ships without motion.

## Prototype with sample pages

| Need | What to demonstrate | Failure that blocks the next step |
| --- | --- | --- |
| Browse normally | Open, search, switch, pin, close and reopen tabs by mouse and keyboard. Keep Ctrl+L, Ctrl+T, Ctrl+W and Ctrl+Shift+T familiar. | A participant needs a tutorial for basic browsing. |
| Pause work | Save selected pages with an optional note. Allow save without closing. | A failed save closes a tab or discards a draft. |
| Resume selectively | Find by title, note or domain after restart. Open one page or the full set. | A missing site makes the rest inaccessible. |
| Maintain boundaries | Keep saves within their profile. Exclude private pages from persistence and suggestions. | A different profile can see a saved title. |
| Remain accessible | Provide named controls, visible focus, predictable focus return and zoom support. | Saving or restoring requires a pointer or drag gesture. |
| Stay responsive | Load the saved list without loading the websites. Measure startup, interaction delay and memory. | Viewing a list triggers background visits to saved sites. |

## Before asking someone to switch

| Area | Proposed minimum for a daily browser | How to check |
| --- | --- | --- |
| Migration and exit | Preview bookmark import, resolve duplicates, export bookmarks and saved work in documented formats. | Round-trip nested folders, Unicode and duplicate titles. Leave the source untouched. |
| Credentials and identity | Test password managers, passkeys, Windows Hello, work sign-in and profile switching. | Complete sign-in and sign-out using test accounts. Check cross-profile isolation. |
| Extensions and blocking | Identify indispensable extensions from interviews. Verify installation, updates, permissions, disable and removal. Provide per-site exceptions for blocking. | Try a password manager, content blocker and accessibility tool on representative sites. |
| Web compatibility | Support calls, file pickers, PDFs, print, downloads, media, captions, uploads and developer tools. | Run a Windows site matrix including conferencing, education, shopping and a local development server. Record DRM limits separately. |
| Privacy and trust | Clear site data, revoke permissions, inspect trackers and distinguish private windows. Explain diagnostic choices. | Check deletion after restart, microphone indicators and accurate origin display. |
| Reliability | Restore normal windows after a crash. Distinguish automatic recovery from explicitly saved tasks. | Interrupt a write, restart offline and recover the last complete save. |
| Speed and battery | Avoid loading dormant tabs. Allow exceptions for calls, edits and active transfers. | Compare idle CPU, peak memory, battery drain and wake delay against Edge on the same machine. |
| Choice and comfort | Search engine selection, bookmarks bar, shortcuts, readable themes, translation, reader view and per-site zoom. | Test two languages, high contrast, 200% scaling and a narrow snapped window. |
| Windows integration | Default-app registration, link opening, taskbar behavior, notifications and clean uninstall. | Test on a fresh standard account. Keep existing defaults until explicitly changed. |
| Maintenance | Assign ownership for engine patches, signed updates, crash handling and recovery from a failed release. | Rehearse an update failure and verify that a supported build can reopen the profile. |

## Priorities that depend on the audience

- **Phone and desktop continuity.** Ask which objects need to travel. Sending a link, syncing tabs and recovering credentials are separate commitments. If phone access blocks adoption, move it ahead of a public launch.
- **Additional customization.** Compare split view, gestures, multi-row tabs and remappable keys. Keep changes reversible. Support a basic layout throughout.
- **Teams and shared devices.** Investigate managed policies, guest sessions, shared collections and conflict handling before enabling collaboration.
- **Reading and research.** Test offline reading, annotations, citations, translation and source-linked comparison with students and researchers.
- **Optional automation.** Test whether saved routines reduce repeated setup. Collect no page content for model training. Require a separate review before introducing cloud processing.

A single serious data-loss, isolation or accessibility failure can block release even when few participants encounter it. Use observed frequency, impact and maintenance cost to order the remaining work.
