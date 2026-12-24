# Design system

How Sennit looks and behaves, for anyone who writes or reviews interface code. Raw values live in [`design/tokens.css`](../../design/tokens.css). Motion rules live in [motion](../motion.md).

**Status.** Version 0. The accent is the logo’s green. The other colors come from the old review page. The owner has not approved the palette on a real screen. That review is part of M1.

## Direction

Sennit should feel like a well-made tool: calm at rest, exact in use and recognizable without its logo. The owner’s test is simple. It must never look generated.

**What makes it ours**

- **The page is the largest and brightest thing on screen.** Sennit’s own surfaces sit back.
- **Rows line up like stitches.** Tabs, pins and cards share one grid and one row height, so changing layout feels like turning the same fabric.
- **One color, used rarely.** The brand color marks where you are and what comes next.
- **Next steps in the person’s own words.** The most prominent text on Home is what they wrote.
- **Real depth only.** A shadow means something floats above the page. Nothing else has one.

**What gives a generated design away.** Reject any screen that shows these:

| Avoid | Do instead |
| --- | --- |
| Gradient washes, glows, glass blur and sparkles | Flat color and good spacing |
| Every item in an identical rounded, shadowed card | Plain rows. A card only for something a person can move. |
| Cream paper, serif headlines and clay accents, or black with one neon color | Neutral surfaces and the brand color |
| Small capital-letter labels above headings | A clear heading |
| Emoji as icons, or a decorative icon beside every line | An icon only where it speeds up recognition |
| Slogans and cheerful filler | Short facts and verbs |
| Everything fades and slides upward | Motion only where something actually moved |

Each new screen is designed, compared with two alternatives and approved by the owner before it is built.

## Logo

A sennit is braided cord. The mark is four strands, plaited, with the right side half a step lower. See it on [one page](../../design/logo.html). The files are in `design/logo/`.

| File | Use |
| --- | --- |
| `logo-light.svg`, `logo-dark.svg` | Mark and name together, on light or dark backgrounds |
| `mark-light.svg`, `mark-dark.svg` | The mark alone at 24 pixels and above |
| `mark-16-light.svg`, `mark-16-dark.svg` | The mark at 16 pixels, drawn to that grid |
| `mark-mono.svg` | One color, such as print. Recolor the whole mark. |

- Keep clear space of a quarter of the mark’s width on every side.
- Use the files as drawn, without rotating, outlining, stretching or adding effects.
- Keep the stagger. The first version had level sides, which looked too much like the Chevron oil company’s logo.
- The name is set in [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk), under the SIL Open Font License, and saved as shapes.

**Similarity check, 24 December 2026.** The mark was compared by eye with the Chevron and Citroën logos, and web searches found no close match. This was not a trademark or image-database search.

## Principles

1. **Quiet.** The web page is the subject. Color marks state, never decoration.
2. **Predictable.** A control keeps its place, name and behavior in every layout.
3. **Recoverable.** Every change can be undone, and the way back is visible.
4. **Honest.** Say what happened. A failed save says it failed.

## Tokens

| Need | Use | Rule |
| --- | --- | --- |
| Window background | `color-frame` | Behind tabs and toolbars |
| Menus, cards, fields | `color-surface` | One level above the frame |
| Text | `color-text`, `color-text-muted` | Muted is for secondary facts. Never for errors or the only label. |
| Interactive outline | `color-control-border` | Fields, checkboxes and anything a person must locate |
| Decorative line | `color-divider` | Never the only sign that something is a control |
| Main action, selection marker | `color-accent` with `color-on-accent` | One accent-filled button per view |
| Keyboard focus | `color-focus-ring`, `focus-width` | Always visible, never clipped |
| Problems | `color-warning`, `color-danger` | Always with an icon or words |

All names carry the `--sennit-` prefix.

**Adding a token.** Add one only when two components need the same value and no existing token has that meaning. Name it for its purpose, never its appearance. Set light, dark and contrast values together, and add its text pairing to `checks/repo.py`.

**Themes.** A user theme may override color, type, radius and wallpaper tokens. It cannot restyle the surfaces listed under Protected surfaces, and it cannot win over a Windows contrast theme.

## Components

Build from these. A new component needs a reason the existing ones cannot serve.

| Component | Use | Details that are easy to miss |
| --- | --- | --- |
| Button | An action | Verb label. Filled for the main action, outlined for the rest. |
| Icon button | Toolbar action | Accessible name and tooltip with the shortcut |
| Field | Text entry | Visible label. An error keeps the typed text. |
| Tab | One open page | Selected, audio, recording and sleeping states each work without color |
| Menu | Commands | Full keyboard movement. Focus returns to the opener. |
| Card | One item on Home | Heading, content, one menu. The card is a view, so removing it keeps the data. |
| Panel | Side content | Resizable, has a close button, never covers the address bar |
| Dialog | A decision that must be made now | States the consequence. The safe choice has focus. |
| Message | Result of an action | Announced once to screen readers. Offers Undo where undo exists. |

**Required states.** Default, hover, pressed, keyboard focus, disabled, selected, loading, empty, error and long content. If a state cannot occur, say so in the pull request.

**Signature mark.** “Pick up here” uses a continuous line with two open endpoints: the source and the next action. Use it only for that feature and always beside its text label. See [identity](../identity.md).

## Icons

- **Interface icons** come from Firefox’s own set where one fits, so familiar actions look familiar.
- **The icon collection** for containers and Spaces is [Tabler Icons](https://github.com/tabler/tabler-icons), outline style. On 24 December 2026 it held 5,654 icons under the MIT license. Ship one pinned version with its license notice. Never load icons from the network.
- **Color and icon are separate choices.** A container is always recognizable by its name and icon without its color.
- **The picker** searches names and tags, groups by topic, shows recent choices and draws only the visible rows so scrolling holds 60 FPS.
- **Extensions see less.** Firefox’s [container interface](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/contextualIdentities) accepts a fixed set of icons. Store Sennit’s icon separately and give Firefox the closest standard one.

## Size and layout

- Spacing uses the `space` tokens. Density changes control size, never which controls exist.
- Click targets are at least 24 × 24 px. In touch spacing they are at least 44 × 44 px.
- Check every interface at 100%, 150% and 200% display scaling, in all four tab positions and with compact mode on and off.
- Use logical properties such as `margin-inline-start` so right-to-left languages work.
- When space runs out, move optional controls into the overflow menu. The site address and window buttons always stay.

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

The address, site identity, permission prompts, recording indicators, certificate warnings and window buttons use Firefox’s own behavior. Sennit may position the toolbar that contains them. Themes, widgets and imported layouts can never hide, cover, imitate or animate them.

## Before you open a pull request

1. All values come from tokens and `python3 checks/repo.py` passes.
2. Every required state is shown in screenshots, in light, dark and a contrast theme.
3. The keyboard path works from start to finish.
4. New animations have a row in the [motion catalog](../motion.md) and a frame-rate result.
