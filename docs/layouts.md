# A layout you can change without starting over

[Review index](../README.md) · Windows interaction specification

**Required.** Horizontal tabs, vertical tabs and compact mode all ship as core capabilities. Compact works with either orientation. Comfortable and touch spacing remain available. The owner decided on 24 December 2026 that both the tabs and the top bar can hide and come back on hover. They also decided on a layout with everything in one column, as in Zen, and that setup asks about all of it. Everything else below describes proposed behavior to test.

## A ten-second change

A writer has a small screen and wants more room for a draft. They open **View → Layout**, select **Compact** and see the effect immediately. They can still find all their tabs. At a desk they move the strip to the right, widen the titles and choose **Save for this window**. Back on the laptop, **Use profile layout** removes that override. Their open tabs, signed-in accounts, drafts and reading positions stay put.

**Built so far (LAY-06).** **Only this window**, in the section **Tabs** of Sennit Settings and in **View → Layout**, gives a window its own layout.

| Question | Answer |
| --- | --- |
| What happens at once? | Nothing. The window looks as before until something is changed in it. |
| What stays in this window? | Every choice of the layout that is changed there: left or right, the place of the address, width, compact mode, corners, spacing, Essentials and the close button |
| What still follows the other windows? | Everything that was not changed there |
| What is the same in all windows? | Movement, letters, and whether tabs are in a strip or in a column. Firefox keeps that last one once for the whole browser (`updateTabStripOrientation` in `CustomizableUI.sys.mjs`), so such a window can change from left to right, but not from left to top. |
| What if the other windows change from a column to a strip? | This one goes with them. Its own side waits and is back when they return. |
| Does it survive a restart? | Yes, it is saved with the window. A new window starts like the others. |
| How does it end? | Turn it off, and the window looks like the others again. Undo brings its own layout back. |

The layout is the same in every Space of a window (owner decision, 26 December 2026).

Five choices keep the menus short. The first one limits the second, the rest are independent.

| Choice | Visible options | What stays unchanged |
| --- | --- | --- |
| Tab position | Top, bottom, left, right | Open pages, group hierarchy, active item and reading order |
| Address | In a bar on top, or in the tab column when tabs are on the left or right | The address, its buttons, warnings and Ctrl+L |
| Compact mode | Off, on, and what it hides | Pointer target preference, page zoom, account, pins and shortcuts |
| Spacing | Comfortable, dense, touch | Which controls exist and what they do |

Offer an optional label for each saved layout, a thumbnail drawn from generic shapes, and a **Try in this window** action. No screenshot of a real page should enter a layout file. The [setup window](product.md) asks people to choose from three pictures: tabs on the left, all in one column, or tabs on top. It then asks what stays on screen. Skipping without choosing gives horizontal top tabs with everything visible. All start with comfortable spacing. No evidence establishes a universal default.

Every layout change follows the [motion requirement](motion.md): 60 FPS or better, smooth curves and at most one page resize.

### Width of the tab column

**Owner decision, 24 December 2026.** The tab column can be made wider and narrower, within a minimum and a maximum.

| Width | Pixels |
| --- | --- |
| Smallest | 200 |
| At first | 256 |
| Largest | 360 |

These are the numbers of the approved [clickable design](../design/screens.html).

- **Pointer.** Drag the line between the column and the page. The column stops at both limits and never closes by dragging.
- **Keyboard.** Focus the line and press the left or right arrow. Each press changes 8 pixels.
- **Back to the first width.** Double-click the line.
- The width holds for the left and the right side and for one column. One drag is one step to undo.
- The icon rail has one fixed width. The chosen width returns when the titles do.

## One column: only a vertical bar

**Owner decision, 24 December 2026.** One layout puts everything in the tab column, as in Zen. Zen calls this its single toolbar.

**Proposed.** From top to bottom the column holds the navigation buttons and menu, the address, the Essentials, the Space’s name, its tabs and the row of Spaces.

**The window buttons wait in the corner (owner decision, 26 December 2026).** A strip along the top only for three buttons was wasted room, so the page reaches the top now, with the same 8 pixels of frame around it as on the other sides. [The design](../design/top-strip.html) is number 2, “Only the corner”.

- **One curved line** stands for them (owner decision, 26 December 2026, in place of three dots). It lies in the middle of the gap between the window and the page, 4 pixels from both, and follows the round corner of the page with every choice of **Corners**. It is 22 pixels long and 2.5 pixels thick, with round ends. The owner asked for it a bit shorter and thicker than the 28 and 2 pixels in the design file, which stays as it was.
- **Its motion.** When the buttons come, the line slips 8 pixels into the corner and fades. When they have gone, it glides back to its place. Line and buttons are never half visible together on the way back. With less movement it only fades.
- **Only the frame brings the buttons, never the page.** The frame does it 48 pixels along the top and 48 pixels down the side, so everything a page has in its corner can be clicked. They come at once and leave 200 ms after the pointer.
- The corner itself is Close, so a click thrown there closes the window.
- The first time, a note beside the line says where the buttons are, with **Got it** and **Always show them**.
- **Sennit Settings → Address → Window buttons** and View → Layout offer **In the corner** (already selected) and **Always visible**, which brings the strip back.
- With the spacing for touch the buttons are always visible, also in compact mode, because a finger has no pointer that finds a hidden corner.
- With the column on the right they stand above it, as wide as the column, and nothing hides while the column is there.
- **Proposed.** The window is moved by the free ground of the column and by the frame around the page, as with the free strip after the tabs when they are on top. Above the page the outer third of the frame resizes a window that is not maximized, and the rest moves it. A double click on the frame makes it large. On the column it opens a new tab, as in Firefox’s own column. In full screen there is no frame, so the last row of pixels at the corner brings the buttons.

- **The address in the column (owner decision, 25 December 2026).** It shows only the site, as in Zen: `example.org` in place of `https://www.example.org/letters/2026?page=3`. A click, Ctrl+L or typing brings all of it, and resting the pointer on it shows it too. `http://` stays in front of a site that is not protected. Zen shows the whole address there. An address that is no website, such as `about:config`, stays whole.
- If the site’s name alone is too long, its start is cut and its end stays, because the end says whose site it is.
- The star and a button that copies the address come with the pointer or the keyboard. The shield and the mark of a container always stay.
- **The buttons are always one row (owner decision, 25 December 2026).** When the column gets too narrow, the last ones go behind a » at its end. A click on it opens a small popup with their names. Home goes first and Forward after it. Back, Reload, the menu and the extensions always stay. They come back when there is room. A new profile has seven buttons, which fit from 252 pixels on. In a narrower column Pick up here leaves first and stays in the menu, and below 228 pixels the » appears.
- Everything stands on the two lines of the tabs. The shield is above the site icons, the name of the site above the titles, and the star or the mark of the container above the close buttons. The first button stands on the same line, and a full row ends on the other one at every width.
- The address field keeps Sennit’s own colors on every Space color.
- Pick up here is an icon without words here, and the menu, prompts and site information open beside the column.
- In a window narrower than 720 pixels the address returns to a bar on top and the tabs become the icon rail. The saved choice does not change.
- With the column on the right and the buttons always visible, the strip goes over the column. The same holds for the top bar when the address stands there.

**The X is in the corner (owner decision, 25 December 2026).** In every layout the window buttons end exactly where the window ends, so a pointer thrown into the corner closes the window. In one column they come there when the pointer does. The menu, the buttons and the address share one flow, so none can cover another one.

**No bookmarks bar (owner decision, 25 December 2026).** The owner does not want bookmarks to look like a bar across the top. A **ribbon** beside the Spaces opens the **shelf** instead: every bookmark as a tile in the color of its site, with a field that searches titles, addresses, reasons and tags, and one button for each collection. With tabs on top or at the bottom the ribbon stands beside the button of the Space, so it has one place in every layout. **Ctrl+Shift+B** opens the shelf too, also while everything is hidden. Enter opens the first tile found, the arrow keys move between the tiles, and Esc or a click elsewhere closes it. A tab dropped on the ribbon is saved. A right click keeps a bookmark in front, edits or deletes it. What stood in the bar of another browser comes first. A closed shelf takes no room. The owner left its shape to the agent on 26 December 2026, so it stays.

### The floating address bar

**Owner decision, 24 December 2026.** In one column, clicking the address opens it large in the middle of the window. The column is too narrow to read or edit a long address.

**Confirmed by the owner on 25 December 2026.** For an hour a click widened the address where it stands, as Zen 1.26 does with its first settings (`UrlbarInputBase.mjs`, `floating-on-type`). The owner tried it and wants the bar in the middle, for a click as well as for Ctrl+L.

**Proposed.** Zen offers [three choices](https://docs.zen-browser.app/user-manual/urlbar) for this. Sennit offers them under **Sennit Settings → Address**: when room is short (already selected), always, or never. Room is short in one column and in a window narrower than 720 pixels, where the list below the address would be too narrow to read. With **Never**, the address is edited where it stands.

| Action | Result |
| --- | --- |
| Click the address, or press Ctrl+L | The bar opens with the whole address selected |
| Nothing typed yet | It lists Essentials, open tabs of this Space and bookmarks |
| Typing | The first row searches, or goes to the address if it looks like one. Below it are matching tabs from every Space, bookmarks and visited pages. |
| Arrow keys or Tab, then Enter | Opens the marked row. An open tab is shown again, never opened twice. |
| Escape | Closes the bar and forgets what was typed |
| Click outside | Closes the bar and keeps the typed words for that tab until the window closes. Words for a new tab are forgotten. |

- **Only the bar lies over the page (owner decision, 1 January 2027).** The window around it stays as it is, and what is behind the bar shines through a little. Until then the whole window darkened, which no web page can do, so the dark also said that the bar is real. That sign is gone. What is left: the bar opens only when the person asks for it, and it can reach over the tabs. See [ADR 5](adr/0005-compact-mode-may-hide-the-address.md).
- The field stays in the same place while the list below it grows and shrinks.
- It shows the container whose logins the next page will use, by icon and name.
- **A new tab begins with its address (owner decision, 25 December 2026), as in Zen.** Ctrl+T or the plus opens the empty bar over the page. Enter opens the tab, with the logins of the Space, which the bar names. Escape, a click outside or Ctrl+T once more leaves no tab behind. Where the bar does not float, a new tab shows Home.
- In compact mode it opens without bringing the hidden column back.
- **A permission prompt that arrives while an address is typed** waits until the typing ends, as in Firefox (`browser/base/content/browser.js`, `shouldSuppress`), so an Enter meant for the address never answers it. Decided by the owner on 1 January 2027.
- It is Firefox’s own address bar in another place, so search settings, warnings and private windows work as they do there. There is one address field, so the lock moves with it to the middle. Decided by the owner on 1 January 2027.

## Compact mode: hide it, then bring it back

Compact mode gives the space to the page. The person chooses what hides, as in [Zen’s compact mode](https://docs.zen-browser.app/user-manual/compact-mode).

| Compact mode hides | What stays |
| --- | --- |
| Tabs and top bar (already selected) | Only the page |
| Tabs | The top bar |
| Top bar | The tabs |
| Tab titles | An icon rail on the side, or one short row on top |

In the short row the tab in front keeps its title, and so do both halves of a split view in front. Every other tab is its icon, as wide as it is high, and a tab with sound keeps its button for it. With many tabs the row scrolls, and the arrow at its end opens the list of all of them. Used by hand in Windows on 26 December 2026. Sound and split views in the short row were seen in Firefox for Linux only.

With everything in one column, compact mode hides the column. Only when the window buttons are always visible does it hide their strip too. Hiding tab titles is not offered, because the address needs the width.

**Bringing a bar back.** It slides over the page, which never moves or resizes.

- **Order.** A tab column slides in below a top bar that stays. If both are hidden, each comes at its own edge, and the top edge brings the bar also where the column stands. The bar then lies over the top of the column, buttons and address together, as wide as the window in every frame. The column stays still beneath it. Owner decision of 1 January 2027, after a day with a bar that ended beside the column.
- **Pointer.** Move to the window edge where the bar lives. It opens after 120 ms and closes 300 ms after the pointer leaves. Passing over the edge quickly opens nothing. Both delays can be changed.
- **Keyboard.** A hidden bar appears as soon as the focus enters it, for example with F6 or Tab, and leaves with the focus. Ctrl+L brings the address the same way, or opens the floating address bar where that is on.
- **Finger and pen.** Pull the bar in from that edge. The stroke starts within 20 pixels of it and goes inward for at least 8, so scrolling along the edge brings nothing. The bar stays until something else is touched, because a finger does not hover. At the left edge of the screen Windows takes a finger for its Widgets when it starts within about the first 20 pixels (18 did, 22 did not, measured on 31 December 2026). So when Sennit fills the screen, the stroke may start within 40.
- A bar stays open while its menu is open, while someone types in it and while a tab is dragged.
- Turning compact mode on says which edge to use and offers Undo.
- With tabs on the left or right a button at the end of the row with the Space’s name turns compact mode on and off. The owner asked for it on 27 December 2026. Its name says what it does here, such as “Hide the tabs” or “Always show the tabs and the top bar”. In the icon rail it stands above the tabs. A window narrower than 720 pixels always has the rail, so the button is not there. With tabs on top or at the bottom, **View → Layout** and Sennit Settings have the switch.

**What hiding may never do.** See the [decision record](adr/0005-compact-mode-may-hide-the-address.md).

- The address appears for 1.6 seconds whenever the page changes to another site or tab. In one column, the whole column appears. After a click at the top of a hidden tab column that is out, where the bar would come under the pointer, it waits until the pointer has left that place.
- A permission prompt, a certificate warning or a download that needs an answer opens the bar that holds the address and keeps it open until it is answered.
- In the tab column the site keeps at least 72 pixels of the address field. Buttons that find no room beside it wait, the star first, then copying the address. Ctrl+D and Ctrl+C in the address do the same, and the keyboard focus brings a waiting button into view. Seen in Firefox for Linux, not yet in Windows.
- A notice, such as “this page wanted to open a new window”, stands above the page in every layout, as wide as the page, and is never hidden with a bar. The page, Home and forms make room for it. A film in full screen hides it, as in Firefox. Seen in Windows with tabs on top and with F11 on 26 December 2026.
- The list of downloads opens under its button in every layout. A hidden bar comes with it and stays until the list closes. When the button has no room, the list opens under the ». Seen in Windows with the button in the bar on 26 December 2026, the other places in Firefox for Linux only.
- A camera, microphone or screen recording indicator stays visible while a bar is hidden.
- The window buttons are always on top, and the top edge leads to them, or the corner in one column. While they are hidden Windows no longer looks for them on the page below, where it still took a click for Close until 26 December 2026.
- Setup shows hidden bars only while it asks about them. No website, theme or imported layout can turn it on.

In a window narrower than 720 pixels, a tab column that is not hidden becomes the icon rail.

## Five equally supported experiences

| Mode | Visible by default | How to handle 60 tabs |
| --- | --- | --- |
| Horizontal | Scrollable strip, readable minimum width, group labels, new tab and all-tabs search | Keep the selected item visible. Show overflow direction and counts. Offer fit-to-width down to a chosen floor. |
| Horizontal, titles hidden | One short row with an active title, pinned icons and a count for remaining pages | Open a searchable list anchored to the count. Return focus to its trigger on dismissal. Allow a scrolling icon strip instead. |
| Vertical | Resizable list on either side, titles, indentation, audio and group controls | Keep pinned items reachable without letting them consume the list. Scroll to selection and remember each Space’s position. |
| Vertical, titles hidden | Icon rail, selected marker and a button to expand temporarily | Repeated icons get accessible names and a title list on command. Offer a click-open overlay without moving page content. |
| One column | The vertical list, with the address and its buttons above it | As in Vertical. The address and the Spaces stay in place while the tabs scroll. |

A click or keyboard command always works. Hover has separate open and close delays and an off switch. Avoid opening during edge resizing or pointer travel toward window controls. Dragging a tab to the edge does open the bar, so it can be dropped there. A touch user never has to hover. An expanded rail stays open while focus is inside. Escape closes it and returns to the activating control.

**Parity means capability.** All five support create, find, reorder, multiselect, close, undo, duplicate, mute, pin, group, move to Space, open in another container, split, detach and reopen. Every hidden command has a visible route from the selected tab or all-tabs list. Offer menu actions for “Move before”, “Move after” and “Move to window” alongside dragging.

## Make customization discoverable

1. **Change this.** Through a context menu or a keyboard-accessible Edit Layout command, select a toolbar, tab, panel or card. Show only relevant choices and an Advanced link. Use ordinary words like “show names” and “move to the right”.
   **Built so far (CUS-01).** The section **Address** of Sennit Settings lists the buttons of the bar in their order, those behind the », and the ones not in use. Each line has buttons for earlier, later, behind the » and taking out, so the mouse, the keyboard and a finger can all do it. A line can be dragged too. Undo takes back every step. The address, Back, Forward and Extensions can be moved and never taken out, and the line says why. The signs of the connection and of permissions are parts of the address, so no button can cover or replace them. **Drag them in the window** opens Firefox’s own screen for the same buttons.
2. **Find a missing control.** Searching settings for “where are downloads?” finds the command, explains its current location and offers to reveal or pin it. Use local aliases. Include controls hidden by compact mode.
   **Built so far.** The search field of both settings pages also knows 29 controls of the window, each with the words people use for it. A row says where the control is, also when compact mode hides it or it waits behind the ». **Show** gives it the keyboard focus, which brings a hidden bar. A gray button cannot take the focus and gets the same ring for three seconds. **Add** puts back a button that was taken out, and Undo takes it out again. The words are English only so far. The search and **Show** were seen in Windows on 26 December 2026, **Add** in Firefox for Linux only.
   **Saved and shared layouts, built so far (CUS-06).** The section **Look** of Sennit Settings keeps up to 40 layouts with a name. One click uses one, and Undo takes it back. **Export** writes one to a file, **Open a layout file** reads one.

   | Question | Answer |
   | --- | --- |
   | What is in it? | Where tabs and address stand, width, Essentials, close button, what compact mode hides, corners, spacing, letters, the buttons of the bar and the colors of the Space |
   | What is never in the file? | Names of Spaces, addresses, pictures, extensions, shortcuts, Home, less movement and compact mode itself |
   | What happens with a file from someone? | A preview shows the window now and with the layout as two small drawings, and every change in words. Each part has a tick, so one thing can be borrowed. Nothing changes before **Use it**, and Undo takes all of it back. **Only save it** keeps it for later. |
   | What if it holds something else? | Only choices Sennit knows are used. The rest is named as left out, also buttons this browser does not have. A file larger than 64 KB, a damaged one and one of a newer Sennit open nothing and say why. Nothing in a file is run, opened or fetched. |
   | What stays as it is? | The person’s picture behind the window, extension buttons, and compact mode, which no file can turn on |

3. **Borrow one thing.** Someone likes a shared layout’s tab strip but wants to keep their colors, shortcuts and Home. Import only the strip. Preview the exact fields being replaced, flag unavailable buttons and offer undo. Start with local files.
4. **Compare with my setup.** Built as two drawings and a list, not as a switch in the real window. Toggle between saved and proposed arrangements with the same sample tabs. Show a plain-language change list with scope. Apply, cancel or save a copy. A timeout must never erase an edit for someone reading slowly.
5. **Get back home.** Keep a stable menu entry for layout reset. Offer undo last change, reset one area, temporarily open with defaults, and restore a saved revision. Distinguish settings inherited from the profile from deliberate overrides of one window. A Space has no layout of its own (owner decision, 26 December 2026).

These are design hypotheses. Measure whether a person can recover a missing control without assistance and whether borrowing one change causes fewer unintended edits than applying a whole theme.

## Control inventory

| Surface | Editable properties | Limits that protect the user |
| --- | --- | --- |
| Tabs | Position, width, titles, close-button placement, active underline, audio badge, hover preview, pinned area, scrolling, group colors and opening order | Keep selected, recording and audio states perceivable without color. Never activate or close a page merely by hovering. |
| Navigation | Button order, optional Home, reload and Pick up here buttons, flexible gaps, search box, bookmark bar, extension buttons, toolbar labels and overflow order | Preserve real origin, warnings, permissions, recording indicators and Windows controls. Prevent user content from posing as browser prompts. |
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
