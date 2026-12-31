# A browser that fits different desks

[Review index](../README.md) · Design proposals grounded in user reports and product documentation

A student working on a small laptop, a researcher with 90 tabs and a person navigating by keyboard can all want a less crowded browser. Their preferred layouts may be completely different. Let users change one part without having to adopt an entire theme or workflow.

**Beta scope.** This chapter explores more than the first beta contains. Tree-style tabs, repeatable actions, websites in panels, sync, device tabs, and calendar, email, weather or feed cards are outside it. The [feature list](beta.md) decides.

Use the [layout specification](layouts.md) for the required combinations. Compact mode controls what stays visible. Density controls spacing independently.

## One place to change things

**Owner decision, 24 December 2026.** Sennit offers plenty of customization, and each Space can have its own theme.

**Owner decision, 25 December 2026.** **Customize** in the main menu opens a small window just above the Spaces. With tabs on top it stands in the top corner. A field of colors comes first: the point is dragged sideways for the color and upwards for its strength, and a second and third point make a blend. The arrow keys move a point too. Below it are light or dark, the side of the tabs and the place of the address, each as small drawings that say their names. Two buttons lead on to **Sennit Settings**, which has everything, and to **Edit Home**. Every change shows at once in the real browser, and each can be taken back with Undo. One pull is one step.

| Part | What can be changed |
| --- | --- |
| Space | Name, icon, logins, up to three theme colors with direction and strength, pattern, a picture behind the window, light or dark |
| Window | Letters, tab position, address in the tab column, [floating address bar](layouts.md), compact mode and what it hides, spacing, corners, less movement, width of the tab column, Essentials look and names, close button, Home and Pick up here buttons |
| Home | [Background, pattern, lettering, spacing and width](home.md), and every card with its style, size and color |
| Links | Whether links open in [Peek](product.md), and where Peek appears |

**Two settings pages (owner decision, 25 December 2026).** **Settings** in the main menu opens **Sennit Settings**. It shows the browser as a small picture with its tabs, address, Home and Spaces where they stand in the window and in its real colors. A click on a part opens its settings beside the picture. The picture stands on the Space’s color at its full strength. Buttons below it name every section: Look, Tabs, Address, Home, Links, Keys, Spaces and Your data. A link leads to **Engine Settings** with Firefox’s sections for search, privacy, passwords, downloads, languages and permissions in Sennit’s colors, and from there a link leads back. Nothing stands in both: Firefox’s own choices for things that Sennit already offers are taken out, see [One of each](engineering/architecture.md). Both are one document inside, so the search field finds the settings of both. A search that is cleared leads back to the section it began in (`settings.js`). A private window has no Space, so there it shows no picture, and its sections for Spaces, Home and your data say that they are in a normal window (SPC-10).

Below 1000 pixels the settings stand under the picture. Undo is beside the heading.

**Built so far.** Everything in the table. The name, icon and logins of a Space open in the form for that Space. Firefox’s own screen for dragging buttons stays, without its choices for things Sennit has itself.

- **Essentials** are gray, take the color of their site’s icon, or have no fill. One or two can show their names, three or more have no room for them. The color of a site is drawn weaker if its name would be hard to read. A site with an icon in black, white and gray keeps the gray tile.
- **The close button** is on the open tab and on the one under the pointer, or always on every tab. Tabs too narrow for it show it on the open one only.

The buttons of the bar are arranged in the section Address, see [Edit Layout](layouts.md). [Layouts can be saved and shared](layouts.md).

### The side panel

One panel beside the page shows bookmarks, the reading list, history, downloads or notes (CUS-05). It keeps nothing itself. Each list is the same one that the rest of Sennit shows.

| Question | Answer |
| --- | --- |
| How does it open? | **Side panel** in the main menu, **View → Sidebar**, Ctrl+B for bookmarks and Ctrl+H for history. The same key closes it. Its button waits in **Customize Toolbar**. |
| Which side? | Away from the tabs at first. A button in the panel moves it to the other side, for every window. |
| How wide? | 304 pixels at first, and 256 to 480 by pulling its edge or with the arrow keys. A double click brings the first width back. |
| What does the page do? | It makes room once. A page that would get narrower than 400 pixels keeps its size, and the panel lies over it. |
| When is it away? | In full screen, during Focus and in private windows. After a restart it is back with the same list. |
| What do the lists offer? | A search field, a click opens the page in a new tab, and a menu with what else can be done. A page can go on the reading list and leave it again, with Undo. |
| Is a blocked download safe here? | The panel says that it may be dangerous and never opens it. A click leads to Firefox’s page for downloads, which asks first. |
| And the sidebar of an extension? | It keeps Firefox’s place. Only one of both is open at a time. |

History shows the last 90 days, and its search finds everything Firefox still has.

### Keys, mouse and gestures

The section **Keys** in Sennit Settings lists every command with its key (CUS-04). Firefox keeps the changed keys in the profile (`customKeys.json`) and puts them on every window. Its own page for them, `about:keyboard`, reads the same file.

| Question | Answer |
| --- | --- |
| How is a key changed? | Click it and press the new one. Escape, a click elsewhere or another tab leaves it as it was. |
| What if the keys are taken? | The line says what they do now and asks. **Use it here** takes them away there. Nothing changes before that. |
| Which keys are refused? | Those for writing, such as Ctrl+C. Those of Windows, such as Alt+F4. Ctrl+Tab and Ctrl+Page up and down. A letter without Ctrl or Alt. The keys of an extension, which are changed under Extensions. Each refusal says why. |
| How does it come back? | Each changed line has **Reset**. **Reset all shortcuts** stands at the end, and Undo takes back any step. |
| Which of Sennit’s commands have a key? | None at first, so that no key is taken from anybody: next and previous Space, New Space, Focus, Pick up here, the side panel and its lists, compact mode, split view, Search all tabs, Customize and the settings. |
| Do hints follow? | Menus, tooltips and hints name the key of now. |

**The mouse.** The wheel over the tabs scrolls them or changes the tab. A double click on a tab does nothing or closes it. Both are Firefox’s settings.

**Gestures** are off at first. When they are on, the right button is held on a page and the mouse moves left, right, up or down. At first that means Back, Forward, New tab and Close the tab, and each direction can have another command or none. A sign in the middle of the page says what will happen when the button is let go. Moving back to the start, Escape or a slanted move takes it back. A plain right click still opens the menu, also when the hand shakes less than 16 pixels. In a split view the gesture belongs to the page under the pointer.

### A theme for each Space

- **One piece (owner decision, 25 December 2026).** The color is mixed into white in light mode and into near-black in dark mode. Tab column, bars, Home and Sennit’s forms draw this one ground, and its blend and pattern run through all of them. Tab column and top bar look the same. A thin veil lets Home and the forms differ a little from them, with a contrast of about 1.08 (owner decision, later the same day). The veil goes away from the color of the text, so nothing gets harder to read (`Color.sys.mjs`, `veil`). Home stands in a rounded card as a web page does. The open tab, cards, fields and menus lie one step above it. Sennit’s own pages, such as Settings, Extensions and Downloads, carry the blend too. The pattern shows only on those whose safety rules allow it, which Settings does and Extensions does not. Only web pages stay out. Permission prompts and warnings follow the same colors. What protects them is that their words always keep their contrast, and that a theme can change nothing about them but the color.
- **Color.** One of 24, or any color the person picks. The first seven also color the Space’s icon and its container.
- **Blends.** Up to three colors can be mixed into each other, straight in any direction or outward from a corner. Twelve blends are ready-made. A blend is always the person’s choice. Sennit’s own controls stay flat.
- **Strength.** 0 to 100%, starting at a soft 16% for one color and 60% for a blend.
- **Always readable.** If a color would make text hard to read, Sennit draws it weaker and says so. Text keeps a contrast of at least 4.5 to 1 and outlines at least 3 to 1, whatever is chosen. On a blend this holds at every point, with the pattern and a pointed-at row on top.
- **Pattern.** None, braid, lines, dots, grid, waves, checks or crosses, in three strengths.
- **Picture.** A PNG, JPEG, WebP, AVIF or GIF lies behind tabs, bars and Home, in the middle of the window and as large as the window. Sennit copies it into the profile, and one larger than 3840 pixels is kept smaller. The color of the Space lies over it as a veil. How much shows can be faint, clear or strong. Sennit knows the darkest and the lightest values in the picture and lets less of it through when a word on it could be hard to read. First a strong color gives way, then the picture. Settings, Extensions and the other pages of the browser show the color alone, because their safety rules allow no files.
- **Light or dark** can follow Windows or be fixed for one Space. Its pages follow it where a website offers both.
- **Use in every Space** copies the theme to all of them. **Reset theme** returns to the soft color of the Space’s icon. Both can be undone.
- A Windows contrast theme always wins, and then no Space color is drawn.
- Color is never the only sign of a Space. Its icon and name stay visible.
- Setup asks for the color, and for light or dark, of the first Space.

### Letters

Everything Sennit draws can be set in Verdana, Calibri, Trebuchet MS, Comic Sans MS, Bahnschrift, Georgia or Cascadia Mono instead of its own letters. All of them come with Windows, and one that is missing is not offered. Every one has corrected measures in `design/tokens.css`, so capitals stay on the line of the icons beside them. Websites keep their own letters, which **Engine Settings** can change. The size of text follows Windows.

## Choosing where tabs live

[Vertical-tab users](https://www.reddit.com/r/browsers/comments/1frhank) describe the value of readable labels on wide displays. [Other users](https://www.reddit.com/r/browsers/comments/1yoik6v/what_is_the_single_most_important_thing_a_browser/) want to keep their page width and dislike controls that disappear. [Firefox supports switching orientations](https://support.mozilla.org/en-US/kb/use-sidebar-access-tools-and-vertical-tabs). [Zen’s compact mode](https://docs.zen-browser.app/user-manual/compact-mode) offers another approach to freeing space. These are reasons to prototype several layouts. They do not establish which one should be the default.

| Situation | Proposed behavior | What would make it fail |
| --- | --- | --- |
| Six tabs on a laptop | Horizontal top strip, pinned icons, overflow menu, optional scrolling and minimum width | The active tab scrolls out of view or controls jump as tabs close |
| Fifty similarly named pages | Left or right vertical list with resizable width, full title on focus, domain, audio and unread indicators | A narrow window forces horizontal page scrolling |
| Several research trails | Optional tree showing opener relationships, collapsible branches, group names and counts | Closing a parent unexpectedly closes its children |
| Writing with limited space | Docked icon rail or explicit hide and reveal command, with optional hover delay | Keyboard users cannot reveal tabs or accidental edge hits obscure text |
| Split comparison | Open two tabs side by side, resize, swap, focus either pane and return to separate tabs | The displayed address or permission prompt belongs to the wrong pane |
| Moving a window between monitors | Remember width per window, offer a temporary compact option | Windows silently rearranges the user’s chosen layout |
| Touch or limited dexterity | Larger controls, alternatives to dragging, undo close, fixed close targets | A tight icon rail is the only way to navigate |

[Tree requests](https://connect.mozilla.org/t5/ideas/enhance-vertical-tabs-by-letting-tabs-spawn-sub-tabs-instead-of/idi-p/103638) and [split-view feedback](https://connect.mozilla.org/t5/ideas/split-screen-tab-in-tab-feature-view-more-than-one-tab-at-once/idc-p/122310/highlight/true) motivate separate experiments. Tree structure answers “where did this come from?” A group answers “what belongs together?” A workspace answers “what should be visible now?” A profile answers “whose data is this?” Changing the layout must preserve all four distinctions.

**Round-trip test.** Start with pinned tabs, duplicate addresses, a collapsed group, a muted video and a draft. Switch horizontal → vertical right → compact → horizontal. Check order, selected tab, group state, focus, audio, draft and scroll position. Switch without reloading pages. Repeat after restarting and with keyboard alone.

## How much control to offer

[Toolbar editing in Firefox](https://support.mozilla.org/en-US/kb/customize-firefox-controls-buttons-and-toolbars), [spacing complaints](https://connect.mozilla.org/t5/discussions/157-0-made-bookmarks-sparce-again-how-to-restore-high-density/m-p/139601/highlight/true) and [Vivaldi command chains](https://help.vivaldi.com/desktop/shortcuts/command-chains/) show different depths of customization. Offer a short path for simple changes and a deeper editor for enthusiasts.

| Layer | Controls to explore | Recovery and constraints |
| --- | --- | --- |
| Appearance | System, light, dark and high contrast, accent, per-profile colors, background, corner style, interface font, independent page and interface scale, reduced motion | Check contrast and focus visibility. Offer reset for each section. |
| Density | Dense, comfortable and touch layouts, bookmark spacing, labels or icons, title bar and status display | Let people preview before applying. Retain Windows window controls and visible origin. |
| Toolbars | Move buttons, pin extensions, reorder overflow, choose bookmark bar visibility and show home, history, downloads or translation | Keep permissions, identity and warnings outside editable regions. |
| Navigation | Address bar shortcuts, keyboard remapping, mouse gestures, wheel switching, middle-click behavior, recent-tab or visual order | Detect conflicts, show effective shortcuts and provide keyboard equivalents. |
| Panels | Bookmarks, history, downloads, notes, reading list or an opt-in website on either side, overlay or docked | Make identity and site permissions visible. Allow unload on close. See [Vivaldi panels](https://help.vivaldi.com/desktop/panels/web-panels/). |
| Repeatable actions | Name a sequence such as open reading view, set zoom and hide distractions | Preview each step. Stop on failure and allow restoring the previous layout. |
| Portability | Export a versioned layout file, import a preview, select settings to sync | Exclude credentials, browsing history, private notes, executable scripts and site grants. Support safe startup with stock controls. |

## Home, startup and new tabs are separate decisions

A user may want to restore yesterday’s windows on launch, open a company site with the Home button and get an empty tab with Ctrl+T. Set these independently. In a normal window a configured Home site opens only on that explicit command. Closing the last page never loads the company site. Follow the [Home decision table](home.md). Identify extensions or workplace policies that override a choice and provide a route back.

[People describe blank pages, custom HTML and bookmark boards](https://www.reddit.com/r/browsers/comments/1xf77cq/whats_actually_on_your_new_tab_page_right_now/). [Firefox widgets](https://support.mozilla.org/en-US/kb/firefox-new-tab-widgets) include lists, weather and timers. [Vivaldi’s dashboard](https://help.vivaldi.com/desktop/tools/start-page-dashboard/) supports configurable widgets, including more than one instance. These are useful precedents. Popularity of specific widgets remains unknown.

**Proposed starting choices**

- **Blank** opens immediately with focus in the address bar. No content feed, history tiles, background fetches or suggested cards.
- **Shortcuts** adds user-pinned sites and optional search. Allow folders, labels, keyboard numbers, custom icons and an optional local wallpaper. Keep frequently visited sites separate from deliberate pins.
- **Cards** opens a grid with an edit mode. Add, duplicate, resize, move, lock or remove widgets by keyboard or pointer. Offer per-profile arrangements, restore defaults and undo. Never add a module after an update without consent.

| Widget family | User value | Data and behavior to test |
| --- | --- | --- |
| Clock, time zones, timer, calculator | Quick utilities without a web search | Work offline. One timer survives opening multiple tabs without duplicate alerts. |
| Tasks, notes, scratchpad | Remember a detail before switching context | Store locally, export and clear. Provide a hide switch for shared screens. |
| Saved work, reading list, pinned groups | Return to something intentionally saved | Reveal titles only when enabled. No private-window entries. |
| Bookmarks, recent downloads, device tabs | Reach frequently used resources | Explicitly enable sensitive lists. Show device and last sync time. |
| Calendar and email | See the next appointment or unread count | Request minimum access only after setup. Hide details, revoke access and purge cache. |
| Weather, feeds, exchange rates | Glance at chosen information | Manual city before location, named provider, refresh limit, stale timestamp and offline fallback. |
| Website panels and extension widgets | Keep a preferred tool close | Defer until origin, sign-in, isolation, memory use and permission controls are proven. |

**Card test.** Open twenty new tabs while offline and then reconnect. Check that typing works immediately, widgets share refreshes, hidden cards stop rendering and fetching, and disabled providers receive no requests. Profile-level timers and alerts continue independently of card visibility. Test at 200% scaling and with all network widgets removed. A custom page that slows every new tab has failed its primary job.

## Three Windows exercises

1. On a small screen, give a participant a Home full of cards and ask them to get back to an empty new tab, keeping their pinned sites saved.
2. On a wide screen, ask them to put tabs on the right, retain a visible bookmarks panel on the left and compare two listings. Observe whether the page remains usable.
3. With keyboard only, ask them to recreate a favorite setup, export it, import it into a clean profile and undo it. Record lost settings, misclicks and surprises.
