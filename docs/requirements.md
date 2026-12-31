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

## Bringing things from another browser

**Built so far (DLY-01).** **Sennit Settings → Your data → Another browser** opens one screen for all of it. Every command of Firefox for an import leads there too.

| What | Comes along | Stays there, and is listed with its reason |
| --- | --- | --- |
| Bookmarks | All web addresses, in their folders. One that is here already is not doubled. **Take back** removes them again. | Pages of that browser, files and scripts |
| History | Pages of the last 180 days, 2,000 at most, as Firefox’s code reads them | Older pages |
| Passwords | Those Firefox’s code can read. They are not ticked at first. | Passwords that browser locks for other programs (Chrome does so since version 127), passwords of an account there, passwords of apps, and those that could not be read |
| Everything else | Nothing | Extensions by name, payment cards by number, open tabs, sign-ins, forms and settings |

- **Before copying** the screen counts what is new and lists what stays. **Afterwards** it says what came. A password counts as copied only when it is found in Sennit.
- **The other browser is only read.** Its databases are opened read-only and without a lock. `tests/browser/other-browsers.js` compares every file of an invented profile before and after.
- **While that browser runs**, its newest entries can be missing, so the screen asks to close it first.
- **Passwords from a file** reads the CSV file of a browser or a password manager, and says to delete that file afterwards.
- **What stays is listed** for Chrome, Edge, Brave, Opera, Vivaldi and Chromium. Of any other browser only the kinds are known before.
- Not tried yet: a real Chrome, Edge or Brave profile on Windows.

## Signing in

**Tested so far (DLY-02).** Sennit uses Firefox’s passwords and passkeys and changes nothing about how they work. `tests/browser/sign-in.js` types and clicks as a person does, on an invented site, in Firefox for Linux:

- Two accounts sign in to one site in two containers. Each stays signed in after loading again, and signing out in one leaves the other.
- A password is saved only after a yes. Saved passwords belong to the profile, so both are offered in every container. The sign-in itself belongs to the container.
- A passkey is made and used in each container. Without the person’s confirmation nobody is signed in. The passkeys are kept by a device that Firefox plays for tests.

**Unproven:** Windows Hello itself, and a security key. Both need a real computer that has them, so this check belongs to the owner. Windows shows those dialogs, not Sennit.

## Priorities that depend on the audience

- **Phone and desktop continuity.** Ask which objects need to travel. Sending a link, syncing tabs and recovering credentials are separate commitments. If phone access blocks adoption, move it ahead of a public launch.
- **Additional customization.** Compare split view, gestures, multi-row tabs and remappable keys. Keep changes reversible. Support a basic layout throughout.
- **Teams and shared devices.** Investigate managed policies, guest sessions, shared collections and conflict handling before enabling collaboration.
- **Reading and research.** Test offline reading, annotations, citations, translation and source-linked comparison with students and researchers.
- **Optional automation.** Test whether saved routines reduce repeated setup. Collect no page content for model training. Require a separate review before introducing cloud processing.

A single serious data-loss, isolation or accessibility failure can block release even when few participants encounter it. Use observed frequency, impact and maintenance cost to order the remaining work.
