# Design system

How Sennit looks and behaves, for anyone who writes or reviews interface code. Raw values live in [`design/tokens.css`](../../design/tokens.css). Motion rules live in [motion](../motion.md).

**Status.** Version 1, 24 December 2026. The owner asked for Sennit’s own rules instead of following another browser. They have used Chrome, Zen, Edge, Brave and Helium and find them good, but none premium. These rules were tried in rough still pictures, in light and dark, with tabs on the left and on top. [Clickable designs](../../design/screens.html) of the browser window, Home, New Space and first launch were approved by the owner on 24 December 2026. The owner looked at the first round on 24 December 2026: good overall, but parts still feel generic and need refining along the way. Setup was then redrawn as a window of its own at their request. Later rounds the same day added full rows of Essentials, Spaces as icons, bars that hide, Space themes, more cards, Peek, everything in one column, blends, cards of any size and the floating address bar. Nothing has been seen in the real browser on Windows.

**Approved with the clickable designs, 24 December 2026.** Rows still marked Proposed in the [beta scope](../beta.md) stay open.

- The active Space is a filled icon in the bottom row, with its name in bold above its tabs. The Home button is pressed while Home shows.
- An open Essential in the full column takes the color of the open tab.
- A Space’s color is the ground of the whole window. This was changed by the owner on 25 December 2026, see rule 1. The clickable designs still show the earlier three shades.
- Cards on Home have no box unless the person chooses one. They keep the size they were given, and numbers grow with them.
- A corner mark on a card appears on pointing, on keyboard focus and while editing. It is the handle for resizing.
- Three things may lie over a website: Peek, the floating address bar, and a hidden bar while it is open. Peek darkens the page. The floating address bar darkens nothing and lets a little of what is behind it shine through, with every word at 4.5:1 or more over black and white.
- A person can color a Space and Home with one of 24 colors or a blend. Icons and containers use the first seven. Each has a light and a dark value with at least 3 to 1 contrast. They need tokens before M3.
- Below 720 pixels, tabs on the left become the icon rail, an address in the tab column returns to the top, and tabs on top use two rows even in compact mode. The saved layout does not change.
- A dragged tab carries a short label that says what letting go will do. A thin accent line shows where it will land.
- Setup shows the person’s real browser beside each question instead of an illustration.
- “Pick up here” and extension buttons leave the toolbar below 900 pixels. “Pick up here” stays in the menu.

## Direction

Sennit should feel like a well-made tool: calm at rest, exact in use and recognizable without its logo. It must never look generated. Premium here means precision, never decoration.

### Nine rules that make it Sennit

1. **The window is one piece.** Tab column, bars and Home share one ground in the Space’s color, with its blend and pattern running through and no line between them. Tab column and top bar look the same, and a thin veil makes Home differ a little from them. The open tab, cards, fields and menus are lifted from it by one step of the same color. The title of the open tab is also bold, so the state never depends on color. Owner decision, 25 December 2026.
2. **The page is a rounded card.** The ground shows around it, 8 pixels wide at the edges of the window. Beside the tab column and under a bar their own room is there already. In full screen the page has the whole screen. No shadow. Owner decision, 25 December 2026. It replaces the rule that the page reaches the window edge.
3. **Everything nested moves by half a step.** The logo’s right side sits half a step lower than its left. Grouped tabs are indented by `half-step`, which is half a tab’s height. The gap between groups of rows is the same half step.
4. **Their words are the largest text.** On Home, the next step the person wrote uses `text-statement`. The clock, date and headings start smaller while a next step is showing. A person can enlarge any card.
5. **The Space’s own color means “you are here” or “do this next”.** The one filled button of a view, the chosen section, picture, switch and slider, today in the calendar, and the keyboard focus ring all have it. Sennit makes it darker or lighter until it can be read. Everything else is a tone of the ground. The owner asked for this look on 25 December 2026. It replaces black buttons and choices, and its details are proposed.
6. **Two voices.** Segoe UI Variable for every control, so Sennit reads like part of Windows. Hanken Grotesk, the logo’s typeface, only for text of 20 pixels and above: on Home, in setup and in the headings of Sennit’s own pages.
7. **Room is used.** Nothing is squeezed, cut or scrolled while there is room next to it. See “Using space” below.
8. **Space separates, lines rarely do.** Try spacing first, then a change of surface, then a line. Never use two of them for the same job.
9. **Things are lifted or sunk, not outlined.** Related rows lie together on one lifted card with a soft shadow. Fields on the ground are lifted too. What stands in a card, such as a field, a button or a row of choices, is sunk into it. Menus, dialogs and dragged items float and have the larger shadow. There are no other shadows, and an outline is only for the chosen picture, the focus ring and contrast themes. Asked for by the owner on 25 December 2026, details proposed.

**One bold thing.** The Pick up here line on Home is the only signature drawing. Everything around it stays quiet.

### What gives a generated design away

Reject any screen that shows one of these. `checks/repo.py` blocks the ones marked with a star.

| Avoid | Do instead |
| --- | --- |
| Gradients, glows, glass blur, gradient text ★ | Flat color and good spacing. The only exception is a blend that a person mixes for a Space or for Home. |
| Capital-letter labels above headings ★ | A clear heading, or none |
| `transition: all`, or a removed focus outline ★ | Named properties and a visible focus ring |
| Every item in a rounded, shadowed card of its own | Related rows together on one card, with room between them instead of lines |
| Cream paper with serif headlines, or black with one neon color | The neutral surfaces in `tokens.css` |
| A colored stripe down one side of a box | Position, weight or an icon |
| “Good morning”, slogans and cheerful filler | The person’s own words, or facts |
| A huge clock over a landscape photo | Rule 4. Wallpaper is the person’s choice and starts off. |
| Emoji as icons, sparkles, or an icon beside every line | An icon only where it speeds up recognition |
| Facts joined with dots, such as “Fri · 3 pages” | Separate columns or a short phrase |
| Everything fades and slides upward | Motion only where something actually moved |

### Designing a screen

Do these in order for every new or restyled screen. Load the skill named in each step. **This page wins** when a skill disagrees, because skills give general advice and these are Sennit’s decisions.

1. **State the job.** Write one sentence saying who opens this screen, what they need first and what they do next. Done when one item is clearly the most important.
2. **Look at real work.** Study at least three existing solutions, including two that are not browsers. Note what works and what everyone copies. Take ideas and proportions, never artwork, text or exact colors. Skill: `craftwork-design`. Its search needs the Craftwork connection. Without it, study public products directly and say so. Ask the owner before spending money or paid credits.
3. **Draw three different answers.** They differ in structure, not in color. Skill: `frontend-design`. Done when each could be described in one sentence without mentioning style.
4. **Choose one and say why the others lost.** Render all three at real size, in light and dark, and look at the pictures.
5. **Add motion last.** Only rows in the [motion catalog](../motion.md). Skill: `emil-design-eng`.
6. **Try to break it.** Long titles, one letter, right-to-left text, nothing at all, 100 tabs, 200% scaling and the smallest window. Skill: `break-ui`.
7. **Run the seven tests below**, fix what fails, then show the owner.

| Test | Passes when |
| --- | --- |
| Hidden logo | With the logo covered, it could not be mistaken for Chrome, Edge, Brave, Zen or Helium in another color |
| Squint | Blurred, the most important item is still the first thing seen |
| Gray | Without color, every state can still be told apart |
| Removal | Nothing can be taken away without losing meaning. Remove one thing and look again. |
| Room | None of the five faults under “Using space” is visible at any of its widths |
| Ruler | `checks/design/align.cjs` finds nothing, and enlarged pictures show no edge or center that almost meets another |
| Next day | It still looks right after a break, with fresh eyes |

An agent that has not looked at a rendered picture reports the design as unseen. The owner approves each new screen before it is built.

## Logo

A sennit is braided cord. The mark is four strands, plaited, with the right side half a step lower. See it on [one page](../../design/logo.html). The files are in `design/logo/`.

| File | Use |
| --- | --- |
| `logo-light.svg`, `logo-dark.svg` | Mark and name together, on light or dark backgrounds |
| `mark-light.svg`, `mark-dark.svg` | The mark alone at 24 pixels and above |
| `mark-16-light.svg`, `mark-16-dark.svg` | The mark at 16 and 32 pixels, drawn to that grid |
| `mark-mono.svg` | One color, such as print. Recolor the whole mark. |

- Keep clear space of a quarter of the mark’s width on every side.
- Use the files as drawn, without rotating, outlining, stretching or adding effects.
- Keep the stagger. The first version had level sides, which looked too much like the Chevron oil company’s logo.
- The name is set in [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk), under the SIL Open Font License, and saved as shapes.
- The browser carries the maker’s own file for the one weight it uses, `sennit/content/hanken-grotesk-medium.woff2`, with its license beside it. It holds Latin with Vietnamese, and Greek. Other scripts use the letters of Windows.

**Similarity check, 24 December 2026.** The mark was compared by eye with the Chevron and Citroën logos, and web searches found no close match. This was not a trademark or image-database search.

## Principles

1. **Quiet.** The web page is the subject. Color marks state, never decoration.
2. **Predictable.** A control keeps its name and behavior in every layout, and its place within one.
3. **Recoverable.** Every change can be undone, and the way back is visible. A double click counts as one: a form saves once (`form.inert`), and a button that brings the next entry to its own place is made with `gSennit.once`. So does Enter that is held: `controls.js` sees to it for every button, and a field that acts on Enter looks at `event.repeat`.
4. **Honest.** Say what happened. A failed save says it failed.

## Tokens

| Need | Use | Rule |
| --- | --- | --- |
| The ground of the window | `color-frame` | Behind tabs, bars, Home, Customize and forms. `space-bar.js` mixes the Space’s color into it. |
| Menus, cards, fields | `color-surface` | One step above the ground |
| The drawing on the color of a Space or container | `color-on-mark` | The same in every theme |
| Text | `color-text`, `color-text-muted` | Muted is for secondary facts. Never for errors or the only label. |
| Interactive outline | `color-control-border` | Checkboxes and other small things a person must locate |
| Set into a card or the ground | `color-sink`, under the pointer `color-sink-hover` | Buttons, trays of choices, fields in a card |
| The chosen one in a tray | `color-raised` with `shadow-soft` and `weight-strong` | Never by color alone |
| Behind a chosen picture or a sign | `color-action-soft` | `color-text` and `color-action` can be read on it |
| Shadow | `shadow-soft` for what lies on the ground, `shadow-raised` for what floats. It reaches 20 px at most, because a menu cuts off the rest in a straight line. | None in contrast themes |
| Decorative line | `color-divider` | Never the only sign that something is a control |
| Under the pointer, the chosen row of a list | `color-hover`, on the ground `color-frame-hover` | It differs from what it lies on in both themes. In dark mode one value cannot do both. |
| Selected tab | `color-selected` with `weight-strong` | Always equal to `color-surface` |
| Main action, chosen | `color-action` with `color-on-action` | The Space’s own color, made readable by `Color.sys.mjs`. One filled button per view. |
| Links, the loading mark | `color-accent` with `color-on-accent` | Small marks only, never a background |
| Text size | `text-small`, `text-body`, `text-title`, `text-statement` with the matching `line` token | The first three follow the [Windows type sizes](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/typography). No sizes in between. |
| Nesting and gaps between groups | `half-step` | Follows the tab height in every spacing mode |
| Keyboard focus | `color-focus-ring`, `focus-width` | Always visible, never clipped |
| Problems | `color-warning`, `color-danger` | Always with an icon or words |

All names carry the `--sennit-` prefix.

**Adding a token.** Add one only when two components need the same value and no existing token has that meaning. Name it for its purpose, never its appearance. Set light, dark and contrast values together, and add its text pairing to `checks/repo.py`.

**Themes.** A user theme may override color, type, radius and wallpaper tokens. It cannot restyle the surfaces listed under Protected surfaces, and it cannot win over a Windows contrast theme.

## Components

Build from these. A new component needs a reason the existing ones cannot serve.

| Component | Use | Details that are easy to miss |
| --- | --- | --- |
| Button | An action | Verb label. In the Space’s color for the main action, sunk for the rest. 32 px high, 16 px at the sides, 8 px between two of them. It gives a little while pressed. |
| Icon button | Toolbar action | Accessible name and tooltip with the shortcut |
| Tooltip | The name of an icon | Also appears on keyboard focus. Waits 400 ms, then the next one is instant. Never holds the only copy of an instruction. |
| Choice row | One of two to five short options | Real radio buttons in one sunk tray. The chosen one is lifted and bold. If the words are too long for the line of the name, the tray takes the next line. |
| Picture choice | One of a few things that look different, such as corners or patterns | A drawing of each, 64 px high, with its name below. What it changes has the Space’s color in every drawing. |
| List | Rows of the same kind: bookmarks, containers, files | One card. Each row has a sign, a bold name, one line of explanation and its buttons at the end. An empty list is one row that says what fills it. |
| Peek | A linked page over the current one | Its own address bar. Escape closes it, Undo returns it. |
| Field | Text entry | Visible label. An error keeps the typed text. Lifted on the ground, sunk in a card. |
| Floating address bar | The address, opened large | Firefox’s own field, 720 pixels wide at most. The field stays still while its list changes. |
| Tab | One open page | Selected, audio, recording and sleeping states each work without color |
| Menu | Commands | Full keyboard movement. Focus returns to the opener. A row is as high as `control-height`, in each spacing. |
| Card | One item on Home | Heading, content, one menu. The card is a view, so removing it keeps the data. |
| Panel | Side content | Resizable, has a close button, never covers the address bar |
| Dialog | A decision that must be made now | States the consequence. The safe choice has focus. |
| Small window | One thing about the page or the Space, such as Remind me or the shelf | One at a time, with the class `sennit-pop`. Leaves when another page or Space comes, and offers typed words again. |
| Message | Result of an action | Announced once to screen readers. Offers Undo where undo exists. |

**Required states.** Default, hover, pressed, keyboard focus, disabled, selected, loading, empty, error and long content. If a state cannot occur, say so in the pull request.

Under the pointer a control gets a stronger ground, or a ring when its own color is what it shows. A press puts a veil of the text color over it, and a button also shrinks a little unless the person wants less movement. In a contrast theme a line in the highlight color answers the pointer and a wider one the press. `tests/browser/states.js` forces hover, press and keyboard focus on every kind of control on every screen of Sennit, in light, dark and a contrast theme, and fails when nothing changes or words fall under 4.5:1.

**Signature mark.** “Pick up here” uses a continuous line with two open endpoints: the source and the next action. Use it only for that feature and always beside its text label. See [identity](../identity.md).

## Icons

- **Interface icons** come from Firefox’s own set where one fits, so familiar actions look familiar.
- **The icon collection** for containers and Spaces is [Tabler Icons](https://github.com/tabler/tabler-icons), outline style. On 24 December 2026 it held 5,654 icons under the MIT license. Ship one pinned version with its license notice. Never load icons from the network.
- **Color and icon are separate choices.** A container is always recognizable by its name and icon without its color.
- **The picker** searches names and tags, groups by topic, shows recent choices and draws only the visible rows so scrolling holds 60 FPS.
- **Extensions see less.** Firefox’s [container interface](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/contextualIdentities) accepts a fixed set of icons. Store Sennit’s icon separately and give Firefox the closest standard one.

## Using space

**Owner decision, 24 December 2026.** Every screen uses the space it has, in the same way everywhere. This is what makes a screen look finished instead of slightly wrong. The order, measures and faults below are proposed.

**Spend room in this order.** Stop when the content has what it needs.

1. Give it to what the person came for: a larger picture, more rows, longer text before it is cut.
2. Set related things side by side instead of one long column.
3. Leave the rest as one calm margin. Decoration never fills it, and nothing is stretched that has no more to show.

**Be consistent.**

- One kind of gap has one size on every screen. The gap between groups is at least twice the gap inside a group.
- Things in one column share a left edge. Things side by side share a top edge, and a height if they are the same kind.
- The same control has the same size and the same place on every screen.
- Text lines stay below about 75 characters. In a wide window, add a second column before making lines longer.

**Look for these five faults** in pictures at 1920, 1280 and 760 pixels wide and at the smallest window. The screen is done when none is left.

1. A large empty area beside something small, cut or scrolling
2. Choices squeezed into one row with empty room below, or into one column with empty room beside
3. A box much larger than what is in it
4. Gaps of the same kind that differ
5. Edges that almost line up

## Alignment

**Owner decision, 24 December 2026.** Everything is aligned perfectly. Two things that look as if they belong on one line are on exactly the same line, within half a pixel. The rules below say how.

- **One bar, one line.** Every icon, title and button in a bar shares one center line, and so do the window buttons.
- **Letters too.** Segoe UI stands about 1 px below the middle of its line in Windows. `design/tokens.css` corrects its measures once, as “Sennit UI”, so no part lifts its own text. Text in the interface always uses `--sennit-font-ui`, never `font: menu`.
- **One column, one center.** Icons above each other share a center: close, pin, search and plus on one side, site icons and Back on the other.
- **Bars above each other** start and end on the same icon line.
- **The page margin** is 48 px at the sides and 32 px on top on every page, and 16 px and 24 px when the page is narrower than 680 px.
- **Align what the eye sees.** A round color, a swatch or a button without a border starts where its visible part starts, not where its invisible box starts.
- **Miss on purpose or not at all.** A difference is zero, or at least one `space` step. Anything from half a pixel to 4 px is a fault.
- **At every state.** A selected, hovered, focused or renamed row keeps its text and icons where they were.
- **Every sign, also Firefox’s own.** A sign that shows only now and then, such as the language of a translated page, is brought out and measured before a bar counts as finished. `tests/browser/signs.js` does it for the address field and `tests/browser/tab-signs.js` for tabs. A new sign is added there.

`checks/design/align.cjs` measures the bars, columns, colors and margins of the clickable designs at four widths in both engines. It cannot judge menus, cards or the shape of letters, so look at enlarged pictures too. `tests/browser/one-look.js` opens every screen Sennit draws and fails if two buttons, fields, headings, cards, gaps or margins of the same kind differ. `tests/browser/align.js` measures the same in the built window: site icons and plus stand 24 px in from one edge of the tab column, close, search and plus 24 px from the other.

## Size and layout

- Icons and text share one left edge from the first tab to the last row. Numbers that change or line up use equal-width digits.
- A rounded box inside another uses the outer radius minus the gap between them.
- Spacing uses the `space` tokens. Density changes control size, never which controls exist.
- Click targets are at least 24 × 24 px. In touch spacing they are at least 44 × 44 px.
- Check every interface at 100%, 150% and 200% display scaling, in all four tab positions, with the address on top and in the column, and with compact mode on and off.
- Use logical properties such as `margin-inline-start` so right-to-left languages work.
- When space runs out, move optional controls into the overflow menu. The site address and window buttons always stay, unless the person hides the top bar with compact mode, or the window buttons wait in the corner of one column.

## Accessibility

- Text contrast is at least 4.5 to 1. Control outlines and focus rings are at least 3 to 1. `checks/repo.py` measures the token pairs.
- Every drag has a menu or keyboard alternative.
- Hover may reveal extra detail. It is never the only route.
- State changes are announced once. Timers never announce each second.

## Words

- Sentence case. Short, common words. No exclamation marks.
- Buttons say what happens: “Save bookmark”, not “OK”.
- Errors say what happened, what is safe and what to do next: “The note was not saved. Your text is still here. Try again.”
- Use the names in the [glossary](../../GLOSSARY.md) exactly.

## Protected surfaces

The address, site identity, permission prompts, recording indicators, certificate warnings and window buttons use Firefox’s own behavior. Sennit may position the toolbar that contains them. Themes, widgets and imported layouts can never hide, cover, imitate or animate them. Only the person can hide the bar that holds them, with compact mode, under the conditions in [ADR 5](../adr/0005-compact-mode-may-hide-the-address.md). One exception, decided by the owner on 26 December 2026: with everything in one column the window buttons wait behind a curved line in the corner of the frame, and nothing of a page can bring, cover or imitate them there. A prompt that needs an answer appears at once, without sliding.

## Before you open a pull request

1. All values come from tokens and `python3 checks/repo.py` passes.
2. The seven tests under “Designing a screen” pass.
3. Every required state is shown in screenshots, in light, dark and a contrast theme.
4. The keyboard path works from start to finish.
5. New animations have a row in the [motion catalog](../motion.md) and a frame-rate result.
