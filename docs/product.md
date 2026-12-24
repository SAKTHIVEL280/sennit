# What happens when you open Skein?

[Review index](../README.md) · Product specification for Windows

**Owner requirements.** Deep customization, a quiet interface, horizontal and vertical tabs, compact mode, separate Spaces, Focus mode, containers, Essentials, pinned tabs, a better way to use bookmarks and a homepage whenever there are no open tabs. Include clock, notes, timers, tasks, reminders and scheduling. Every animation runs at [60 FPS or better with smooth curves](motion.md). The engine is Gecko and the [first beta](beta.md) contains the full feature list. Windows only for this phase. Revisit Linux and macOS after measuring adoption.

**Proposed defaults.** Everything below is a design recommendation for review. The owner has not prescribed exact shortcuts, widget placements or storage behavior.

## First launch

Offer [optional role and interest suggestions](personalization.md). The address bar works immediately. Skipping finishes setup. The proposed [Pick up here](identity.md) action works with or without personalization.

## Imagine an ordinary morning

Skein opens to Home. In this example the student has chosen vertical tabs. A narrow left column shows the current Space and four Essentials. The page has a clock, today's next task and a button to add a widget. Press Ctrl+L and start typing immediately. Open a website and Home gives way to the page. The sidebar now shows live tabs. Nothing else has to move.

Switch from Personal to Study. The chosen container opens the university site. Check the signed-in account on the page. A saved article carries the note “Compare the sample sizes”. Turn that into a task for 4 pm. Start a 25-minute focus session with the article and a PDF side by side. When the final tab closes, Study Home shows that task and its source if the student enabled the Tasks card. Returning to Personal restores its previous active tab.

## Define the objects before drawing the interface

| Object | Scope and lifetime | Action on click | Closing and deletion |
| --- | --- | --- | --- |
| Profile | Separate local library, settings, credentials and browsing data | Switch to a clearly labeled window | Closing leaves data. Deleting requires a data preview and confirmation. |
| Space | Named project view inside a profile | Restore its tabs, layout and Home | Archive first. Moving or removing tabs must be explicit. |
| Container | Engine-enforced site session within a profile | Open an isolated site session whose login may change | Deleting removes the local container and its session data. It cannot promise remote logout. List dependent shortcuts and open tabs first. |
| Essential | A profile shortcut visible across Spaces, optionally restricted by Space | Offer a context-matched tab or open its saved destination | Closing the tab keeps the shortcut. Removing the shortcut leaves live tabs alone. |
| Pin | Shortcut tied to one Space, with a remembered launch address | Focus its live tab or launch it | Close unloads the page. Unpin removes the anchor. Updating its launch address is explicit. |
| Tab | One live page or sleeping page in a window and Space | Focus it, preserving its current navigation | Close follows normal draft warnings and undo. |
| Bookmark | Long-lived reference in the profile library | Open in the selected context | Removing a Space removes a label, never the only copy of a bookmark. |

[Zen’s workspace model](https://docs.zen-browser.app/user-manual/workspaces) and [reports of missing or unexpected pins across windows](https://www.reddit.com/r/zen_browser/comments/1ik4gej) illustrate why these rules need to be visible. [Firefox containers](https://support.mozilla.org/en-US/kb/how-use-firefox-containers) provide a precedent for using different logins. Spaces alone confer no privacy boundary. A shared Windows account is unsuitable for keeping secrets from someone with access to that account.

### Resolve competing rules predictably

- Each window has one active Space. Two windows in the same Space share shortcut definitions and saved records, with separate live tab lists. Show “Open in other window” before moving focus across windows.
- Resolve the destination before looking for duplicates. Never expose a saved-work match from a different profile or private session. For the same exact address, require the intended container and a still-valid browsing context. If identity is uncertain, request confirmation without revealing another account’s tab contents. A container name cannot establish who is logged in. Switching Space or window requires an explicit choice. Never switch silently.
- For new navigation use explicit user choice, then a confirmed site rule, then the shortcut’s saved container, then the Space default. When identities disagree, show both names before navigation. Cancel leaves the original page alone.
- Links opened from a page inherit its container. When a site rule conflicts, offer to reopen the destination in the other container. Never transfer a submitted form, session token or cookies between contexts. Stop redirect loops and let the person decide.
- Moving a live tab between Spaces keeps its identity and visible badge. Changing identity opens a fresh tab. Never imply that moving a page logs the person out.
- External links open in the selected profile. Offer a chooser for ambiguous work and personal destinations. Private sessions cannot leave persistent widget history or reminders. Keep saving from private windows unavailable in the first build.
- Closing the final open page in this Space reveals local Home by default. Sleeping pages still count. Shortcuts alone do not. No placeholder enters tab history. Ctrl+Shift+T restores only an eligible tab in its original context. If the original Space or container is missing, stop and ask before opening a fresh page. Deleted profiles and closed private sessions have no recovery path through normal undo. Ctrl+W on an empty view does nothing, on a Home overlay dismisses it, and on a real new tab requests a normal close. Follow the [Home decision table](home.md) for each case. Alt+F4 requests a window close. Last-tab exit is optional and requires every Space in this window to be empty, reflecting [last-tab feedback](https://connect.mozilla.org/t5/ideas/when-closing-the-last-open-tab-firefox-could-default-to-a-home/idi-p/116).

## Bookmarks that answer “why did I save this?”

[Firefox tags](https://support.mozilla.org/en-US/kb/categorizing-bookmarks-make-them-easy-to-find?redirectlocale=en-US&redirectslug=Bookmark+Tags) support lookup beyond folders. [Bookmark users](https://www.reddit.com/r/browsers/comments/1d8dyip/years_of_bookmarks_how_do_you_keep_them_organized/) describe pruning old links and relying on search. [Duplicate bookmark feedback](https://connect.mozilla.org/t5/ideas/avoid-duplicate-bookmarks-saved-urls/idc-p/4365) and [source-linked notes](https://help.vivaldi.com/desktop/panels/notes/) suggest a library where the reason to return survives filing mistakes.

**Proposed interaction.** Ctrl+D saves an eligible ordinary web address directly. Reject embedded credentials and ineligible contexts. Show a local review for potentially sensitive links before saving. A small optional row offers “Add a reason”, “Remind me” and “Add to collection”. No form is required. A bookmark can appear in several collections while retaining one editable record. A selected passage may be attached explicitly with source and date. Keep links usable if the page changes.

- **Find.** Search titles, domains, tags and personal notes locally. Match a phrase like “sample sizes” even if it never appeared on the website. Offer filters for this Space, other Spaces, unread, due, recently saved and no longer needed.
- **Return.** A valid reminder click opens an in-app preview with the reason, source domain and intended container, after profile access checks. Never load a saved site just because it became due. Offer open, snooze, done or archive. Completing a task leaves the bookmark.
- **Organize.** Support classic folders, multi-select, drag and keyboard move, tags, saved searches and a review queue. A duplicate prompt shows existing collections and allows another copy. Preserve query strings and fragments because they may identify different content.
- **Leave.** Export standard bookmark HTML plus optional versioned JSON for notes, ordering, dates, labels and relationships. Explain what the HTML loses. Preview imports and collisions, allow undo, and never send private links to a remote duplicate checker.

**Example.** One paper belongs in both “Statistics” and “Thesis”. A Tuesday reminder links to the same paper. Deleting “Statistics” leaves the other collection and reminder intact. Deleting the paper offers to keep the task as plain text or remove both. Show exactly what remains.

## Focus mode

[People ask for fewer distractions](https://connect.mozilla.org/t5/ideas/total-focus-mode/idc-p/137421/highlight/true). [Windows Focus](https://support.microsoft.com/en-us/windows/experience/focus-stay-on-task-without-distractions-in-windows) also handles notifications. Keep Skein’s controls local to the browser unless users explicitly choose an OS integration.

1. Start manually, from a timer or from a task. Choose one tab, a split pair or a Space. Offer timed or open-ended sessions.
2. Collapse optional panels and hide badges, feeds and unrelated tabs. Preserve the site address, recording indicator, permissions, security warnings, downloads in progress and a visible exit. Avoid blocking urgent controls.
3. Offer a soft warning before visiting a chosen distraction. Allow an override. Never kill calls, mute all media or change system notification settings silently.
4. Exit restores the layout, preserving tabs opened during the session and edits made deliberately. After a crash, offer normal mode first. Test with multiple windows, screen readers, a full-screen video and an overdue reminder.

## Decisions to prototype

Compare a shortcut-only Essential against an always-live Essential. Compare a shared dashboard against per-Space overrides. Ask participants to predict where a link opens, which account they will see and what closing it removes. If their predictions fail, simplify the model before adding commands.
