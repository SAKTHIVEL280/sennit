# Three optional experiments

[Overview](../README.md) · Concepts to test

**Beta scope.** The first concept ships as part of Pick up here. The comparison table and recorded routines stay outside the [first beta](beta.md) unless the owner adds them.

The [core layout editor](layouts.md) comes first. These experiments extend ordinary controls and remain optional.

## 1. Leave a task and come back to it

**First signature experiment.** Use the [same follow-up record](resilience.md) as Pick up here. A renter has twelve tabs open. Two listings look promising. They have five minutes before a meeting.

1. Select the two listings and a map. Choose **Pick up here** from the tab menu or keyboard command search.
2. Review the three page titles and domains. Accept a suggested title based on the active tab or rename it “Shortlist”. Optionally add “Check the late bus home from Oak Street.”
3. Choose **Save**. The tabs stay open. After commit, offer **Review tabs to close**. Recheck each original tab instance, navigation, unchanged contents and context after warnings and again at final dispatch. A changed, busy or unverifiable tab stays open. Require explicit consent and honor all page warnings. Where changes cannot be reliably detected, leave closing to the user.
4. On Monday, type “late bus” into local saved-work search. The note and three links appear together. Open just the map or reopen all three in order.
5. Mark the task done, archive it separately or delete it. Explain that deleting a saved task leaves normal browsing history intact. Offer a separate control to clear both.

### Example of the return view

```text
Pick up here                                         Search saved work

Shortlist                                            Friday, 3 pages
Check the late bus home from Oak Street.

  Oak Street flat                         homes.example       Open
  Station Road flat                       homes.example       Open
  Evening bus timetable                   transit.example     Open

Open all 3      Edit      Mark done      Delete
```

Start with an ordinary browser window. Show the return view only when requested. Keep the address, site identity and permission prompts within reach in every layout, under the [conditions for hiding them](adr/0005-compact-mode-may-hide-the-address.md). Saved-work search runs locally without forwarding notes to a web search provider.

### What if a warning stays open?

A page can reload at the same address while the user considers a warning. A queued close can also reach a replacement tab after the warning is accepted. Bind each decision to the original tab lifetime, document and edit revisions, profile and container. Validate all of them together with current activity in the same serialized engine action that closes that page. A navigation, new upload, edit, revoked consent or loss of reliable state cancels that close. Keep the saved links and list the skipped tabs. If the engine cannot guarantee the final check and close as one action, the review offers manual closing only.

**As built (31 December 2026).** Firefox has no action that asks a page and closes it in one step. The page answers from its own process, and the tab closes right after the answer, with nothing in between in the window. A page that changes itself in that moment can still be closed. The owner chose the list with a closing button on 26 December 2026, and Undo opens the tabs again.

### The promise has limits

A saved item contains a title, optional note, timestamp and ordered page titles and addresses in one profile. It cannot guarantee a page will still exist, a login will survive or a draft will return. Explain this before closing. Never capture form values, cookies or page contents automatically. A user may separately attach an explicit excerpt in the reading workflow. Addresses themselves can contain sensitive data. Show full addresses on inspection, allow exclusions and decline private windows, local files and internal pages in the prototype.

If saving fails, keep every tab open. If a page refuses to close, show which tabs remain. If a page disappears, keep its original address and note available. Use the [context checks](product.md) before offering a matching tab. Resolve each source independently, even during Open all. A missing or conflicting destination stays closed pending confirmation. Never silently merge tabs with different page state.

## 2. Compare a few pages without losing the evidence

A shopper selects three laptop listings and pins price, warranty and weight as rows. They highlight a value on each page to fill a cell. Each entry links back to its source and records when it was captured. Missing values remain blank. A later visit can flag stale entries for manual review.

Test this with a paper mockup first. Count errors and time against two side-by-side windows. Drop the idea if filling the table takes longer than the decision itself. Prices, units and variants make automatic comparison risky.

## 3. Let users teach Sennit a routine

A student wants “study mode”. They choose a reading layout, a split view and a larger zoom level, preview the result and save it as one command. Undo returns the previous layout. A reset remains reachable by keyboard.

Start with a short list of reversible interface actions. If users struggle to discover them, compare a searchable command list with an optional natural-language interface. Show every proposed change before applying it. Exclude account access, browsing data, permission changes, arbitrary scripts and actions on websites.

## How to choose

After testing core customization, compare these ideas as additions to the browser. Show all three concepts in varied order during interviews. If participants consistently prefer another direction and can describe recent examples, raise it with the owner as a change to the [beta scope](beta.md).
