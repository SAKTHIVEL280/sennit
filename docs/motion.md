# Motion that never stutters

[Review index](../README.md) · Required behavior and how to prove it

**Owner requirement, 24 December 2026.** Every animation runs at 60 frames per second or better and follows a clean, smooth curve. On battery it may drop to a steady 30. It never flutters, on any supported PC, plugged in or not.

This covers everything Sennit draws in its own interface: tabs, sidebar, menus, panels, Home, widgets and Focus. Websites control their own animations.

## What the requirement means

| Term | Definition |
| --- | --- |
| 60 FPS | A new frame at every refresh of a 60 Hz display. Each frame has 16.7 ms. Mozilla’s [front-end performance guide](https://source.firefox.dev/docs/performance/bestpractices.html) budgets 16 ms for all script, style, layout and paint work. |
| Or better | Match the display. The main test laptop runs at 144 Hz, which leaves 6.9 ms for each frame. Plugged in, 60 is the floor on any supported PC. |
| On battery | Aim for 60 here too. If the PC cannot hold it, use a lower rate that stays even and never falls below 30. Never switch rate in the middle of an animation. |
| No flutter | Every frame stays on screen for the same time. Nothing flashes, jumps, tears or appears half drawn. Switching between 60 and 30 is flutter, even with a high average. |
| Smooth curve | One of the three named curves below. They start and stop without a jump and never overshoot. |
| Pass | Plugged in, no missed frame in ten consecutive runs on both reference setups at 60 Hz. On battery, ten runs at an even 30 or better. No flutter in either. At 144 Hz record the result and never fall below 60. An average of 60 hides stutter and does not count. |
| Fail | Simplify the animation until it passes. If it still fails, ship that change without animation. |

**Limits outside our control.** A display running below 60 Hz, including some battery-saving modes, caps the frame rate. There the animation must keep up with the display. Other programs can also starve the PC. Record those runs as invalid and repeat them. Never record them as passes.

## Curves

Values live in `design/tokens.css`. Interface code uses the names.

| Token | Curve | Use |
| --- | --- | --- |
| `--sennit-ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Anything that appears, leaves or answers an action. Fast start, soft landing. |
| `--sennit-ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Something already visible that moves to another place |
| `--sennit-ease-fade` | `cubic-bezier(0.25, 0.1, 0.25, 1)` | Color and opacity changes that do not move |

Linear motion is reserved for progress that represents real time or real work, such as a download bar.

## Durations

| Token | Value | Use |
| --- | --- | --- |
| `--sennit-duration-fast` | 100 ms | Hover, press, fades |
| `--sennit-duration-base` | 160 ms | Menus, popovers, tabs opening and closing |
| `--sennit-duration-moderate` | 220 ms | Sidebar, panels, Space changes |
| `--sennit-duration-slow` | 320 ms | The longest allowed. Whole-layout changes only. |

Leaving uses the next shorter duration than arriving.

## Animation catalog

Every animation in the beta appears here. Add a row before adding an animation.

| Surface | What the person sees | Animated properties | Duration and curve |
| --- | --- | --- | --- |
| Button or tab hover, press | Background changes | background-color | fast, fade |
| Tab opens by a click | Tab fades in as neighbors slide aside | opacity, transform | base, out |
| Tab closes by a click | The tab is gone at once and neighbors close the gap | transform | base, out |
| Tab dragged | Tab follows the pointer exactly, then settles on release. One that is let go among the Essentials, or taken out of them, settles from the pointer while the others make room. | transform | base, out |
| Site chosen in setup | Its icon travels to its place in the small browser | transform | moderate, out |
| Setup ends | The small browser grows into the real window | transform | slow, out |
| Menu or popover, also a panel of Firefox | Grows from the place that was clicked. After a key it only fades, over fast. A panel of Firefox fades away over fast. | opacity, transform | base, out |
| Screen over the page, such as New Space or Bookmarks | It comes up 8 pixels as it fades in. After a key it only fades, over fast. | opacity, transform | base, out |
| Whatever a click closes: a small window, a screen, Customize, a note | It fades away. It is closed at once and takes no more clicks. | opacity | fast, fade |
| Sign of a gesture | It fades in when the direction is clear, and is gone when the button is let go | opacity | fast, fade |
| Edit Home closes | The panel slides out to its side. Home has its room at once. | transform | base, out |
| Tab group opens or shuts by a click | Its tabs fade in, and what stands below slides | opacity, transform | base, out |
| Find bar | The page makes room once and the bar fades in, and out again | opacity | base, out. Leaving: fast, fade |
| Another tab is chosen | The page is there at once. Only the color of the two tabs changes softly. | background-color | fast, fade |
| Section of the settings | The same. A search changes nothing but the results. | opacity, transform | base, out |
| Floating address bar opens or closes with the mouse | The bar fades in. It never moves, and the window around it stays as it is. | opacity | base then fast, out |
| Compact rail expands | Overlay slides from the window edge. The page stays still. | transform | moderate, out |
| Hidden tabs or top bar come back | The bar slides in over the page from its edge, and out again. The address moves with it. The top bar comes over the tabs, and neither starts again when the other one comes or leaves | transform | moderate then base, out |
| Window buttons in the corner | The buttons fade in while the curved line slips into the corner and fades. When they have faded, the line glides back. | opacity, transform | fast, fade for the buttons and the leaving line, base, out for its way. Back: base, fade and moderate, out, after a wait of fast |
| Peek opens | It grows from the link that was pressed while the page behind darkens | opacity, transform | moderate, out |
| Peek closes | It fades | opacity | fast, out |
| Tooltip | The first one fades in after a short wait. The next ones appear at once. | opacity | fast, fade |
| Docked sidebar or panel opens | Panel slides in. The page resizes once. | transform | moderate, out |
| Tabs or top bar are hidden for good, or come back for good, by a click | Page, tabs, bar and address have their new places at once and glide there together. The page has its new size once. | transform | hiding: base, out. Coming back: moderate, out |
| Tab position or address place changes | Old strip fades out, layout changes once, new strip fades in | opacity | fast each way, fade |
| Space changes by a click | Its tabs slide in from the side of the chosen Space. Essentials stay and the page changes immediately. | transform, opacity | moderate, in-out |
| Pages of a split view change places, or one joins or leaves | Each page has its new size at once and slides to its place. One that joins fades in. | transform, opacity | moderate, out. Joining: base, out |
| Tools on a page in split view, and the grip of the line between two pages | They fade in as the pointer comes near | opacity | fast, fade |
| Where a dragged tab will open as a page | A colored area is there at once and glides from one half to the other | transform | base, out |
| Home appears, also with a Space that has no tabs | Cards fade in together | opacity | base, fade |
| Home card moved or resized | Other cards slide to their new places | transform | base, in-out |
| Focus begins or ends | Panels fade, layout changes once | opacity | slow, fade |
| Saved confirmation | Short message comes up 8 pixels as it fades in, and fades out | opacity, transform | base, out. Leaving: fast, fade |

These stay instant:

- **The page of another tab, and typing in the address bar.** People do both hundreds of times a day.
- **The window itself.** Windows draws how it is minimized, maximized, restored and closed, for every program and by its own setting. A program can only turn that off, and Sennit does not: `tests/windows/window-motion.ps1` saw 6 to 11 pictures on the way of each, over 330 to 390 ms.
- **Commands run from the keyboard.** The result appears at once.
- **Permission prompts, certificate warnings and recording indicators.** A security signal must never be delayed or half visible.
- **Clock and timer digits, rings and bars.** They step once a second without sliding. A display that moves every second is a distraction.
- **Theme, spacing and corner changes in Customize and Sennit Settings.** The person is comparing, so the result must be there at once.

## Rules for building an animation

1. **Animate only what the compositor can draw.** Use `transform`, `translate`, `scale`, `rotate`, `opacity` or `background-color`. Mozilla lists these, along with the `offset-*` properties, as able to run on the compositor, away from the main thread.
2. **Resize the web page at most once per animation.** Animating the width of a sidebar makes the page lay itself out again on every frame. Slide the sidebar with `transform` and commit the new page width once, at the start or the end.
3. **Watch for silent fallbacks.** Mozilla documents cases where a transform drops back to the main thread, including large elements partly off screen, an `!important` override and some SVG content. Background color falls back with `currentColor` and on the root or body element.
4. **Change state first, animate second.** The tab is already closed when it starts to fade. Input is accepted during every animation.
5. **Allow interruption.** Reversing an open panel continues from its current position. It never jumps or queues.
6. **Separate reading from writing.** Measure layout with `promiseDocumentFlushed` before the animation, then write in `requestAnimationFrame`.

## Reduced motion

Follow the Windows animation setting and offer the same choice inside Sennit: **Movement** under Sennit Settings → Look and under View → Layout, with **Like Windows**, **Full** and **Less**. Full moves even when Windows shows no animations, and Less leaves only short fades. Websites hear of the choice too, and smooth scrolling follows it. When Windows shows no animations, a note says once that Sennit stands still for that reason, with **Let Sennit move** and **Keep it still**.

With less movement, remove all movement. Keep fades of 100 ms or less so changes are still noticeable. Every action must finish with the same result. A custom theme can shorten or remove motion. It cannot add curves or exceed 320 ms.

## How to prove it

| Check | Method | When |
| --- | --- | --- |
| Correct values | `checks/repo.py` rejects unnamed curves and durations | Every change |
| Runs on the compositor | `tests/browser/motion.js` rejects a movement or fade that the compositor does not play | Every change |
| No repeated layout | `tests/browser/frames.js` counts how often the window is laid out during each animation of Sennit. More than three fails. Firefox’s find bar failed it with ten and has Sennit’s motion since 31 December 2026. | Every change |
| The check itself | The same test makes an animation slow on purpose and must catch it, by its missed frames and by its layouts | Every change |
| Only the catalog | `tests/browser/motion.js` records every animation of tabs, Spaces and the side of the tabs, and rejects other properties, curves and times, movement after a key and work off the compositor | Every change |
| What a click closes | `tests/browser/leave.js` checks that it fades, is out of use at once, and can be opened again meanwhile | Every change |
| What a click opens | `tests/browser/arrive.js` checks that it grows from the click, only fades after a key, and that Full moves when Windows does not | Every change |
| Less movement | `tests/browser/reduced-motion.js` does the everyday actions twice, records every animation in the window, and compares how each action ended | Every change |
| Real frame rate and evenness | Record presented frames, the time each one stays on screen and a Gecko profile on Windows for each catalog row | Each milestone and release |
| Feel | Slow playback, interruption, reduced motion and a second person’s review | Each new animation |

**Reference setups**

| Setup | What it is |
| --- | --- |
| Fast | The owner’s 144 Hz laptop in Windows on mains power, tested at 144 Hz and again at 60 Hz |
| Modest | The same laptop with Windows power saving, integrated graphics and memory limited to 8 GB, tested plugged in and again on battery |

The modest setup is a stand-in. Its processor is still faster than a budget laptop’s, so a borrowed 8 GB PC must pass before the beta, plugged in and on battery, tested by the owner. A virtual machine never counts.

Run the frame-rate check on both setups. Repeat it with 1, 20 and 100 tabs, while a video plays and on the first run after launch.

**Measured on the main test laptop, 31 December 2026.** With `python3 tests/smooth/make.py --screen`, on its own 144 Hz display and Intel graphics, plugged in, other programs open. It ran Firefox 153.9.0 for Linux with Sennit’s scripts and styles, so it proves Sennit’s movements on this hardware and not yet the Windows build.

| | 1 tab | 20 tabs | 100 tabs |
| --- | --- | --- | --- |
| Kinds of movement, ten runs each | 18 | 20 | 20 |
| Usual time of a frame | 7 ms | 7 ms | 7 ms |
| Longest frame | 25 ms, tabs hidden with the button | 18 ms, a group opens | 22 ms, Peek closes |

- Every other movement stayed below 17 ms, which is 60 frames a second.
- The late frame of Peek falls after its fade has ended and before the message begins, so nothing moves in it.
- The 25 ms frame came once. In 84 more runs of hiding and showing it did not come back. By the letter of the rule above it is still a miss.
- A dragged tab was drawn 143 times a second for two seconds at a time, through the list, into the Essentials and out again. The longest frame was 21 ms, once in ten runs. One move of the pointer takes Sennit and Firefox at most 3 ms.

**Status, 31 December 2026.** Built: hover and press colors, both rows of setup, Home, the message, Customize, Edit Home and its cards, Peek, the floating address bar, and hidden tabs and top bar. No frame rate has been measured in Windows on real hardware. The curves and durations are engineering proposals that meet the requirement on paper. The frame check (DSN-05) uses Firefox’s own record of the frames that reached the screen. It runs in Firefox for Linux without a screen, where its frame rates say nothing about Windows. On a real PC one file measures it: `python3 tests/smooth/make.py` writes `dist/Sennit-smoothness.cmd`. Install Sennit, plug the PC in, double-click the file and leave the PC alone for about fifteen minutes, then again on battery. It plays 19 kinds of movement, a dragged tab and the scrolling of the icons ten times each, with 1, 20 and 100 tabs, then starts Sennit and Edge with ten pages, all in empty profiles, and writes the result to the desktop. In the test PC, whose screen shows only 32 pictures a second, 11 of 1769 frames missed that rhythm. That proves the file, not the frame rate. `python3 tests/browser/run.py --pictures <folder> frames` writes the numbers to `frames.txt`.

Tabs, Spaces and the side of the tabs follow the catalog since 26 December 2026. Sennit turns Firefox’s own scripted motion off with `gReduceMotionOverride` and moves the tabs itself. Only while a tab is dragged does Firefox move the others, over 200 ms, and that has not been checked against the catalog.
