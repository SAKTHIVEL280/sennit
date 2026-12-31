# Build one reliable path through the browser

[Review index](../README.md) · Windows engineering plan and field checks

## First engineering decision

The engine is Gecko. Start with a Windows Firefox-based build that proves full uBlock Origin and containers. Use a clean upstream version, document the exact tag and patch count, and repeat the build after an upstream update. Use [Windows build guidance](windows.md) and the [extension acceptance tests](privacy.md). Neither a mockup nor an unpacked extension test establishes a shippable browser.

| Work item | Implementation boundary | Proof required |
| --- | --- | --- |
| One tab model, several layouts | Keep live tab objects in the engine. Render one active representation per window using stable identifiers. Reuse the same command handlers and selection state. | Switching placement never navigates, changes the owning container or creates another live page. Count navigation and tab events in tests. |
| Toolbar editing | Inspect Firefox’s [CustomizeMode](https://firefox-source-docs.mozilla.org/browser/components/customizableui/docs/customize-mode.html) and [overflow handling](https://firefox-source-docs.mozilla.org/browser/components/customizableui/docs/overflowable-toolbar.html) before changing them. Track stable control IDs. Keep built-in extension ownership and privilege checks. | Remove an extension while editing. No dangling live button or replacement action inherits its position without consent. |
| Restore | Separate engine session data from layout revisions. [Firefox restoration](https://firefox-source-docs.mozilla.org/toolkit/components/sessionstore/restoredata.html) includes navigation before page state is restored. Never use a session reload to change layout. | After a crash, show recovering items without activating every tab. Test slow pages, pinned redirects and unsubmitted forms. |
| Identity | Verify [contextual identities](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/contextualIdentities) in the selected build. Keep credentials and site data engine-owned. Treat Space filters as presentation. | Demonstrate distinct sessions on one test site, including after moving a tab and restoring a window. |
| Test automation | Follow [browser chrome tests](https://firefox-source-docs.mozilla.org/testing/browser-chrome/writing.html) for privileged UI. Keep model and migration tests separate from end-to-end Windows tests. | A clean Windows virtual machine executes one fixture for all positions, both compact states and every spacing choice. |

## Settings resolution and recovery

Store fields by stable key, separate from their rendered positions. An absent field inherits its parent. An explicit false remains false. **Reset this field** removes the override. Keep separate width preferences for side tabs and minimum title widths for horizontal tabs. Switching modes should not erase a dormant preference.

Resolve built-in defaults, profile, Space, temporary window preview and temporary Focus changes in that order. Enforce mandatory policies, safety controls and accessibility constraints on the result. Explain why a setting is locked. Recompute from the latest preferences when leaving Focus so an intentional edit made during the session survives.

1. Read the stored revision. Stage the requested fields and calculate a preview for the chosen scope. Report affected windows and fields.
2. Validate schema, enum values, size bounds, required navigation paths, duplicate commands, shortcut collisions and imported file limits. Reject executable content and external resource loading. Preview unsupported fields without executing them.
3. Apply only after confirmation of scope. In one transaction compare the base revision and stage a pending change with its own increasing submission revision and scope lifetime ID. Preserve the last confirmed value separately. On a conflict merge independent edits and ask about competing edits to the same field.
4. Render affected windows, preserving selected tab and keyboard focus. If the original control moved into overflow, focus the overflow button and announce its new location. Verify access to the address bar, permissions, layout menu and exit controls.
5. After all affected windows render successfully, confirm the pending edit atomically. A failure, timeout or restart rejects pending edits. A response can settle only its own pending submission in the original scope lifetime. A late or conflicting callback to an already settled edit does nothing.
6. For each field, show the highest successfully confirmed submission revision. Failure must never restore another pending value. A reset is a new revision recording inheritance. Undo checks the original scope lifetime and field revision before submitting a new change. Recreated Spaces receive fresh lifetime IDs. Revalidate merged settings before showing them. Offer a temporary safe layout if a combination fails.

**Two failures in a row.** Start with top tabs. Window A tries left, then B tries right. Both renders fail. Saving the previous on-screen value would restore A’s failed left layout when B fails. Instead both submissions become ineligible and top stays confirmed. If B succeeds first, a late success from A cannot supersede it. Run `python3 checks/concept.py` for a two-connection SQLite exercise with these cases, reset and restart. It tests the order of writes to one field. Multi-field validation and actual engine rendering remain integration tests.

On repeated startup failure bypass custom layouts and offer a known working revision. [Firefox Troubleshoot Mode](https://support.mozilla.org/en-US/kb/diagnose-firefox-issues-using-troubleshoot-mode) is a useful recovery precedent. Never use profile deletion as a layout repair.

**The example in Sennit.** It runs with right in place of top, because Firefox has a strip or a column once for all windows (risk R-21). `tests/layout.mjs` and `tests/browser/own-layout.js` run it. Whether that is enough for LAY-06 is for the owner to decide.

**Worked example.** The profile has left-side tabs. One window overrides them to top. A preview changes that window to right while the other window remains left. Another window changes only theme. Canceling the preview keeps the new theme and restores top for that window. Removing its override then reveals left. If something else changed its position at the same time, present both values before saving.

## Windows details that can break an attractive layout

- [Snap Layouts](https://learn.microsoft.com/en-us/windows/apps/desktop/modernize/ui/apply-snap-layout-menu). Preserve maximize-button behavior and Win+Z with custom title bars. Check drag regions, double-click maximize, window resizing and close targets. When space runs out, move optional controls to overflow before clipping origin or window buttons.
- [Per-monitor DPI](https://learn.microsoft.com/en-us/windows/desktop/hidpi/high-dpi-desktop-application-development-on-windows). Move a partly visible window between 100%, 150% and 200% displays. Detach a monitor while a menu is open. Restore within the remaining work area. Never save a temporary display constraint as the user’s preferred width.
- [Keyboard commands](https://learn.microsoft.com/en-us/windows/apps/design/input/keyboard-accelerators). Check Ctrl+L, Ctrl+T, Ctrl+W, Ctrl+Shift+T, tab cycling, menu keys and Escape in every mode. Test international layouts, AltGr, IME composition and right-to-left labels. During composition Enter must not accidentally submit a navigation.
- [Windows contrast themes](https://learn.microsoft.com/en-us/windows/apps/design/accessibility/high-contrast-themes). Test real OS contrast modes, inactive windows and selected tabs without relying on accent color. In [touch targeting](https://learn.microsoft.com/en-us/windows/apps/develop/input/guidelines-for-targeting) tests include shaky pointer motion, a pen and a convertible laptop.
- Use [WAI tabs guidance](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) and [toolbar patterns](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/examples/toolbar/) as interaction references for suitable controls. Verify actual Windows accessibility output. Within a focused tab strip use directional navigation matching its axis. Avoid activating slow or sleeping pages on every arrow press. After closing, focus the next item, then the previous one if necessary, then Home.
- [WCAG 2.2](https://www.w3.org/TR/wcag/) and its [dragging guidance](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements?trk=article-ssr-frontend-pulse_little-text-block) inform the review. Every drag must have a click or tap alternative plus keyboard operation. Test visible focus under overlays, zoom, pointer targets, reduced motion and screen-reader labels. These references do not certify the browser.

## A practical test matrix

Automate all 24 combinations of four edges, two compact states and three spacing preferences. Run each with 0, 1, 12 and 100 live tabs, giving 96 base states. Repeat the left and right states with the address in the tab column, and the compact states once for each thing compact mode can hide. In addition test transitions that simple screenshots miss.

| Scenario | Expected behavior | Evidence to save |
| --- | --- | --- |
| Change edge during video, upload and editing | Media, transfer and draft survive. A page may reflow. No reload. | Page IDs, event counts and fixture assertions |
| Close the last tab of a collapsed group | Keep sleeping pages. Reveal Home when this Space is empty. Exit only on the final tab across the whole window when the user explicitly chose that behavior. Undo respects the original context. | Tab order, group state and focus |
| Narrow a split view until it cannot fit | Offer a switch between panes. Preserve both histories and show the correct active origin. | Window dimensions and selected pane |
| Drag across containers or two windows | Preserve identity. Prompt before deliberately reopening under another account. | Test account labels and page state |
| Import a layout referencing a missing module | Explain the missing part, preserve data and offer partial import or cancel. | Before and after settings diff |
| Kill the process during layout commit | Recover either complete previous or complete next revision. Keep regular pages recoverable. | Revision IDs and migration result |
| Toggle Focus while a screen reader is active | Announce the change once, retain context and provide keyboard exit. | Manual results for NVDA and Narrator |
| Run every catalog animation with 1, 20 and 100 tabs | No missed frame plugged in, an even 30 or better on battery, and no flutter on either reference setup. See [motion](motion.md). | Presented-frame record and engine profile |
| Reverse an animation halfway | It continues from its current position and ends in the right state. Reduced motion gives the same result. | Browser test and slow-motion review |
| Disable every optional surface | Address, navigation recovery and warnings stay reachable. Home can remain blank. | Keyboard recording on fictional data |

## Field plan before wider distribution

Observe people using their existing browsers first. Recruit across default-browser users, keyboard-heavy researchers, users of assistive technology, bilingual typists, people sharing a PC and people on lower-powered hardware. Include participants who dislike customization. Each round should include different experience levels. Pay attention to who cannot finish a task, even when average time improves.

1. Ask participants to locate a missing download, shrink the interface without shrinking targets, compare two pages and resume a personal task after switching accounts. Avoid naming the commands.
2. Alternate the starting orientation and task order. Record first successful action, assistance, wrong-account choices, unintended panel openings, recovery time and stated confidence. Ask which customization they would keep after a week.
3. Run a follow-up after seven days. Have each person undo a forgotten change and recover a saved item. Compare the observed outcome with their original prediction.
4. Keep anonymized findings with build, device, scenario, observed difficulty, impact, proposed fix, owner and retest result. No real URLs, private titles or recordings without explicit consent.

**Proposed stop conditions.** Any data loss, identity leak, inaccessible essential workflow, failed security update or unrecoverable layout stops expansion. If two people independently miss the same core action, revise and retest its placement. Report raw counts alongside times. This is a usability decision rule, not a population estimate. No participant tests or Windows runs have taken place.

## Websites (DLY-04)

`python3 tests/sites/run.py` opens 26 public websites in Sennit and in Firefox on the test PC, in a fresh profile, without an account and without typing. It asks each page for one thing that only works when the page does, such as a playing video or a field to sign in. A difference between the two browsers would be Sennit’s fault, because both have the same engine.

On 31 December 2026, with build 20261231095001 of `4104ce1` and Firefox 153.9.0esr:

| Kind | Websites | Result |
| --- | --- | --- |
| Education | Wikipedia, Khan Academy, Coursera | The same |
| Search | DuckDuckGo | Results in Sennit in the first run. It answered Firefox once, and both later, with an error of its own. |
| Maps | OpenStreetMap, Google Maps | The same |
| Video | YouTube, Vimeo | Play in Sennit. In Firefox they did not start within 45 seconds on this PC. The cause was not looked for. |
| News | BBC News | The same |
| Shopping | IKEA, Amazon | The same |
| Shopping | eBay | “Something went wrong on our end” in both, twice. **Untested.** |
| Calls | Jitsi Meet, Google Meet, Microsoft Teams, Zoom | The first page is the same. **No call was made.** |
| Messages | WhatsApp, Discord | The page to sign in is the same |
| Social | Reddit, Bluesky | The same |
| Work | Outlook, Google and Figma | The page to sign in is the same |
| Development | GitHub, VS Code in the browser | The same |
| Protected video | A public test page for Widevine | Sennit gets Google’s part for it and can make keys, like Firefox. The video itself was not played. |

No website called Sennit an unsupported browser or asked for a check against robots.

**Limits.** Nothing behind a sign-in was tried, so calls, shops and paid video need a person with an account. Netflix, Prime Video and others decide themselves which browsers they serve, and in what quality.

**YouTube Shorts, one gesture.** `tests/windows/shorts.ps1` on `v0.1.0-alpha.5`, 31 December 2026. How many videos the page moved:

| Gesture | Sennit | Zen | Firefox 153.9.0 |
| --- | --- | --- | --- |
| Wheel, 1 notch | 1 | 1 | half of one |
| Wheel, 3 notches | 1 | 1 | the other half |
| Wheel, 6 and 12 notches | 1 | 1 | 1 |
| Touchpad, 200 pixels | 1 | 1 | 1 |
| Touchpad, 2,000 pixels | 1 | 5 | 3 |
| Touchpad, 6,000 pixels | 1 | 8 | 8 |

The touchpad here is Firefox’s own touchpad events, not a finger on a real one.
