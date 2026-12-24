# A layout you can change without starting over

[Review index](../README.md) · Windows interaction specification

**Required.** Horizontal tabs, vertical tabs and compact mode all ship as core capabilities. Compact works with either orientation. Comfortable and touch spacing remain available. Everything below describes proposed behavior to test.

## A ten-second change

A writer has a small screen and wants more room for a draft. They open **View → Layout**, select **Compact** and see the effect immediately. They can still find all their tabs. At a desk they move the strip to the right, widen the titles and choose **Save for this Space**. Back on the laptop, **Use profile layout** removes that override. Their open tabs, signed-in accounts, drafts and reading positions stay put.

Three independent choices keep the menus short.

| Choice | Visible options | What stays unchanged |
| --- | --- | --- |
| Tab position | Top, bottom, left, right | Open pages, group hierarchy, active item and reading order |
| Compact mode | Off, on | Pointer target preference, page zoom, account, pins and shortcuts |
| Spacing | Comfortable, dense, touch | Which controls exist and what they do |

Offer an optional label for each saved layout, a thumbnail drawn from generic shapes, and a **Try in this window** action. No screenshot of a real page should enter a layout file. The [setup window](product.md) asks people to choose vertical or horizontal tabs from two pictures. Skipping without choosing gives horizontal top tabs. Both start with comfortable spacing. No evidence establishes a universal default.

Every layout change follows the [motion requirement](motion.md): 60 FPS or better, smooth curves and at most one page resize.

## Four equally supported experiences

| Mode | Visible by default | How to handle 60 tabs |
| --- | --- | --- |
| Horizontal | Scrollable strip, readable minimum width, group labels, new tab and all-tabs search | Keep the selected item visible. Show overflow direction and counts. Offer fit-to-width down to a chosen floor. |
| Horizontal compact | One short row with an active title, pinned icons and a count for remaining pages | Open a searchable list anchored to the count. Return focus to its trigger on dismissal. Allow a scrolling icon strip instead. |
| Vertical | Resizable list on either side, titles, indentation, audio and group controls | Keep pinned items reachable without letting them consume the list. Scroll to selection and remember each Space’s position. |
| Vertical compact | Icon rail, selected marker and a button to expand temporarily | Repeated icons get accessible names and a title list on command. Offer a click-open overlay without moving page content. |

A click or keyboard command always works. Optional hover expansion has separate open and close delays, a preview and an off switch. Avoid opening during edge resizing, drag operations or pointer travel toward window controls. A touch user never has to hover. An expanded rail stays open while focus is inside. Escape closes it and returns to the activating control.

**Parity means capability.** All four support create, find, reorder, multiselect, close, undo, duplicate, mute, pin, group, move to Space, open in another container, split, detach and reopen. Every hidden command has a visible route from the selected tab or all-tabs list. Offer menu actions for “Move before”, “Move after” and “Move to window” alongside dragging.

## Make customization discoverable

1. **Change this.** Through a context menu or a keyboard-accessible Edit Layout command, select a toolbar, tab, panel or card. Show only relevant choices and an Advanced link. Use ordinary words like “show names” and “move to the right”.
2. **Find a missing control.** Searching settings for “where are downloads?” finds the command, explains its current location and offers to reveal or pin it. Use local aliases. Include controls hidden by compact mode.
3. **Borrow one thing.** Someone likes a shared layout’s tab strip but wants to keep their colors, shortcuts and Home. Import only the strip. Preview the exact fields being replaced, flag unavailable buttons and offer undo. Start with local files.
4. **Compare with my setup.** Toggle between saved and proposed arrangements with the same sample tabs. Show a plain-language change list with scope. Apply, cancel or save a copy. A timeout must never erase an edit for someone reading slowly.
5. **Get back home.** Keep a stable menu entry for layout reset. Offer undo last change, reset one area, temporarily open with defaults, and restore a saved revision. Distinguish settings inherited from the profile from deliberate Space overrides.

These are design hypotheses. Measure whether a person can recover a missing control without assistance and whether borrowing one change causes fewer unintended edits than applying a whole theme.

## Control inventory

| Surface | Editable properties | Limits that protect the user |
| --- | --- | --- |
| Tabs | Position, width, titles, close-button placement, active underline, audio badge, hover preview, pinned area, scrolling, group colors and opening order | Keep selected, recording and audio states perceivable without color. Never activate or close a page merely by hovering. |
| Navigation | Button order, optional Home and reload controls, flexible gaps, search box, bookmark bar, extension buttons, toolbar labels and overflow order | Preserve real origin, warnings, permissions, recording indicators and Windows controls. Prevent user content from posing as browser prompts. |
| Mouse and keys | Tab cycling order, wheel action, double-click, middle-click, gestures, key chords and menu access keys | Show collisions and per-action reset. Preserve text entry, assistive technology and OS shortcuts. |
| Visual style | Font, scale, spacing, accent, active and inactive windows, opacity, animations, wallpaper, theme schedule and profile markers | Honor contrast themes and reduced motion. Animations can be shortened or turned off, and always meet the [motion requirement](motion.md). Provide text alternatives for badges. |
| Work area | Panel side, width, docked or overlay, split ratio, Space switcher, Essentials order, focus exclusions | Show the focused pane and account. Constrain sizes and keep a visible way out. |
| Home | Grid, size, ordering, filters, per-Space overrides and blank state | Removing a card leaves its data. Disable network cards until the user enables them. |

## What people actually asked for

- [Requests for dynamic horizontal sizing](https://connect.mozilla.org/t5/ideas/dynamically-sized-tabs/idc-p/8219) describe unwanted scrolling. [Multi-row experiments](https://connect.mozilla.org/t5/discussions/userchrome-js-multiple-rows-of-tabs/td-p/82420) show another tradeoff. Prototype wrapping only after testing how much page height people will give up and whether rows shift when closing tabs.
- [Firefox sidebar users](https://connect.mozilla.org/t5/ideas/vertical-tab-sidebar-expand-on-hover-adjustable-wait-time/idc-p/95562) describe slow expansion. [Zen users](https://www.reddit.com/r/zen_browser/comments/1sgcpvl) describe accidental expansion. Test both time to reach a tab and unintended openings. A shorter delay can improve one while harming the other.
- [A tab-use study](https://www.researchgate.net/publication/221515310_A_Study_of_Tabbed_Browsing_Among_Mozilla_Firefox_Users) followed 21 Firefox users and found frequent tab switching. Its age and sample limit generalization. Measure repeated switching as well as first-time setup.
- [Personalization research](https://www.sciencedirect.com/science/article/pii/S1071581909001566) describes the tension between reducing visual complexity and discovering features. Test with both newcomers and people returning to a heavily edited layout.
- [Vivaldi’s toolbar editor](https://help.vivaldi.com/desktop/appearance-customization/edit-toolbars/) establishes a useful comparison. Have participants move a command, recover it and then reuse only part of the layout in a second context.
