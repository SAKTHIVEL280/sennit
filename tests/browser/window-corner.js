// LAY-10: with everything in the column the page reaches the top, and the window buttons wait in the corner (design/top-strip.html, 2).
// Firefox for Linux draws no window buttons, so they get the size they have on Windows (browser/themes/windows/browser.css).
const style = document.createElementNS("http://www.w3.org/1999/xhtml", "style");
style.textContent = `.titlebar-buttonbox { display: flex !important; appearance: none !important; }
  .titlebar-button { display: flex !important; appearance: none !important; box-sizing: border-box; width: 46px !important; min-width: 46px !important; margin: 0 !important; border-radius: 0 !important; }
  .titlebar-button.titlebar-restore { display: none !important; }`;
if (AppConstants.platform == "linux") document.documentElement.append(style); document.documentElement.setAttribute("customtitlebar", "true"); document.getElementById("remote-control-box").style.display = "none"; // only there in tests
const point = (x, y) => window.synthesizeMouseEvent("mousemove", x, y, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
const root = document.documentElement, box = e => e.getBoundingClientRect(), W = () => innerWidth;
const strip = document.getElementById("TabsToolbar"), line = () => document.querySelector("#sennit-corner rect"), shown = () => !!line()?.checkVisibility();
/** What stands at a place, and what a person sees of the buttons */
const at = (x, y) => document.elementFromPoint(x, y), closeAt = (x, y) => !!at(x, y)?.closest(".titlebar-close"), seen = () => { const css = getComputedStyle(strip); return css.visibility == "visible" && css.opacity == "1" && css.display != "none"; };
const away = () => { gBrowser.selectedBrowser.focus(); point(500, 400); return wait(700); }, page = () => { const r = box(gBrowser.selectedBrowser); return [r.left, r.top, W() - r.right, innerHeight - r.bottom].map(Math.round); };
gBrowser.selectedTab = await open("Reading"); const column = { edge: "left", address: "column" };

await layout(column, 1280, 800); await away();
is("the page has 8 pixels of frame on the top, the right and below", page().slice(1), [8, 8, 8]);
is("no buttons at rest", [seen(), closeAt(W() - 1, 0)], [false, false]);
const holder = document.getElementById("sennit-corner"), tenth = n => Math.round(10 * n) / 10;
/** Five points along the line, in pixels from the end and the top of the window */
const points = () => { const css = getComputedStyle(line()), long = parseFloat(css.strokeDasharray), start = -parseFloat(css.strokeDashoffset), r = box(line().ownerSVGElement); return [0, .25, .5, .75, 1].map(t => { const p = line().getPointAtLength(start + long * t); return [W() - r.left - p.x, r.top + p.y]; }); };
/** How far they are from a page that begins 8 pixels inside the window with this corner */
const gap = radius => points().map(([x, y]) => tenth(Math.hypot(Math.max(0, 8 + radius - x), Math.max(0, 8 + radius - y)) - radius));
is("one line of 22 by 2.5 pixels with round ends", [parseFloat(getComputedStyle(line()).strokeDasharray), getComputedStyle(line()).strokeWidth, getComputedStyle(line()).strokeLinecap, getComputedStyle(holder).opacity, getComputedStyle(holder).transform], [22, "2.5px", "round", "1", "none"]);
is("it lies in the middle of the gap", [gap(14), points()[2].map(tenth)], [[4, 4, 4, 4, 4], [9.3, 9.3]]);
is("both halves are the same", points()[0].map(tenth), points()[4].map(tenth).reverse()); await picture("corner-rest");
for (const [corners, radius] of [["square", 3], ["round", 20]]) { await layout({ ...column, corners }, 1280, 800); await away(); is(`${corners} corners: the page and the line`, [getComputedStyle(gBrowser.tabpanels).borderStartEndRadius, gap(radius)], [`${radius}px`, [4, 4, 4, 4, 4]]); await picture(`corner-${corners}`); }
await layout(column, 1280, 800); await away();

// The page never opens them. Right beside the frame is the page.
for (const [x, y] of [[9, 20], [24, 8], [40, 9], [9, 47], [47, 8]]) { point(W() - x, y); await wait(150); is(`the page at ${x},${y} is the page`, [seen(), at(W() - x, y)?.localName], [false, "browser"]); }
point(W() - 9, 8); await wait(150); is("the round corner of the page does not either", seen(), false);
// The frame opens them, at once, and only in the corner.
for (const [x, y, want] of [[48, 7, true], [1, 0, true], [8, 47, true], [1, 47, true], [8, 9, true], [49, 4, false], [400, 0, false], [4, 49, false], [4, 400, false]]) {
  await away(); point(W() - x, y); is(`the frame at ${x},${y} opens at once`, root.hasAttribute("sennit-show-bar"), want); await wait(300); is(`and it stays at ${x},${y}`, seen(), want);
}
await away(); point(W() - 1, 0); await wait(300);
is("the buttons end in the corner", [closeAt(W() - 1, 0), box(strip).top, W() - box(strip).right, box(strip).height, Math.round(box(strip).width)], [true, 0, 0, 40, 138]);
is("the round corner cuts what lies in it", [getComputedStyle(strip).borderEndStartRadius, getComputedStyle(strip).overflowX, box(document.querySelector("#TabsToolbar .titlebar-min")).left - box(strip).left], ["14px", "clip", 0]);
is("with less movement the line only fades", [getComputedStyle(holder).opacity, getComputedStyle(holder).transform], ["0", "none"]);
is("the page did not move", page().slice(1), [8, 8, 8]); await picture("corner-open");
point(W() - 120, 38); await wait(500); is("they stay under the pointer", seen(), true);
point(W() - 120, 60); await wait(120); is("a moment after it left they are still there", root.hasAttribute("sennit-show-bar"), true); await wait(400); is("then they go", seen(), false);
// On the way back the buttons go first, then the line comes, and only the compositor has work.
const motion = "ui.prefersReducedMotion"; Services.prefs.setIntPref(motion, 0); await away(); point(W() - 1, 0); await wait(400);
is("the line slipped into the corner", [getComputedStyle(holder).opacity, getComputedStyle(holder).transform], ["0", "matrix(1, 0, 0, 1, 8, -8)"]);
point(500, 400); const frames = [], moved = new Set(), main = new Set(); for (const end = performance.now() + 900; performance.now() < end; await new Promise(requestAnimationFrame)) { frames.push([strip, holder].map(e => +getComputedStyle(e).opacity)); holder.getAnimations().forEach(a => { moved.add(a.transitionProperty); if (a.playState == "running" && a.currentTime > 150 && !a.isRunningOnCompositor) main.add(a.transitionProperty); }); }
is("line and buttons are never half visible together", frames.filter(f => Math.min(...f) > .1), []); is("the line glides back", [[...moved].sort(), frames.some(f => f[1] > .1 && f[1] < .9), frames.at(-1)], [["opacity", "transform"], true, [0, 1]]); is("on the compositor", [...main], []); Services.prefs.setIntPref(motion, 1);
// A click thrown into the corner is Close.
let closed = 0; const stop = event => { event.preventDefault(); event.stopPropagation(); closed++; }; const x = document.querySelector("#TabsToolbar .titlebar-close"); x.addEventListener("command", stop, true); x.addEventListener("click", stop, true);
point(W() - 1, 0); for (const type of ["mousedown", "mouseup"]) window.synthesizeMouseEvent(type, W() - 1, 0, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
await wait(200); is("a click thrown into the corner is Close", closed > 0, true); x.removeEventListener("command", stop, true); x.removeEventListener("click", stop, true);

// Always visible: by choice, and with the spacing for touch
await layout({ ...column, buttons: "strip" }, 1280, 800); await away(); is("the strip by choice", [seen(), closeAt(W() - 1, 0), page()[1], shown()], [true, true, 40, false]);
await layout({ ...column, spacing: "touch", compact: true }, 1280, 800); await away(); await wait(1200); is("touch: always there, also in compact mode", [seen(), closeAt(W() - 1, 0), shown()], [true, true, false]);
// On the right the buttons stand above the column, and the page reaches the top beside them.
await layout({ edge: "right", address: "column" }, 1280, 800); await away(); is("right: above the column", [seen(), closeAt(W() - 1, 0), box(strip).left, shown(), page()[1]], [true, true, box(document.getElementById("sidebar-container")).left, false, 8]); await picture("corner-right");
await layout({ edge: "right", address: "column", compact: true }, 1280, 800); await away(); await wait(1200); is("right, hidden: the corner", [seen(), shown(), gap(14)], [false, true, [4, 4, 4, 4, 4]]);
point(W() - 1, 400); await wait(600); is("and they come with the column", [root.hasAttribute("sennit-show-tabs"), seen(), box(strip).left], [true, true, box(document.getElementById("sidebar-container")).left]); await picture("corner-right-shown");
point(W() - 20, 20); await wait(900); is("the way up to them keeps the column", root.hasAttribute("sennit-show-tabs"), true);

// The first time a note says where they are.
Services.prefs.clearUserPref("sennit.corner.told"); await layout({ edge: "left" }, 1280, 800); const note = () => document.getElementById("sennit-corner-note"); is("no note without the corner", !!note(), false);
await layout(column, 1280, 800); await away(); is("the note", [note()?.checkVisibility(), W() - Math.round(box(note()).right), Math.round(box(note()).top), Math.round(box(note()).width)], [true, 16, 48, 296]); await picture("corner-note");
await layout({ ...column, width: 280 }, 1280, 800); is("it stays until it is answered", !!note(), true);
note().querySelector(".main").click(); await wait(300); is("Got it", [!!note(), shown(), Services.prefs.getBoolPref("sennit.corner.told")], [false, true, true]);
Services.prefs.clearUserPref("sennit.corner.told"); await layout({ ...column, width: 256 }, 1280, 800); [...note().querySelectorAll("button")].at(-1).click(); await wait(500);
is("Always show them", [!!note(), seen(), gSennit.Layout.get().buttons], [false, true, "strip"]); Services.prefs.setBoolPref("sennit.corner.told", true);

// A contrast theme takes the backgrounds away, not the line. Firefox's screen for the toolbar begins as high as the page.
window.browsingContext.forcedColorsOverride = "active"; await layout(column, 1280, 800); await away(); is("contrast: the line can be seen", getComputedStyle(line()).stroke == getComputedStyle(document.body).backgroundColor, false); window.browsingContext.forcedColorsOverride = "none";
gCustomizeMode.enter(); await until("the toolbar screen opens", () => document.getElementById("customization-container").checkVisibility()); await wait(1000); is("the toolbar screen begins at the top", box(document.getElementById("customization-container")).top, 8); gCustomizeMode.exit(); await wait(1000);

// While the address is open in the middle, the window buttons still work, and the note waits until it is closed.
Services.prefs.clearUserPref("sennit.corner.told"); await layout(column, 1280, 800); gSennit.address.open(); await wait(400);
is("the note is not under the dimmed ground", [gSennit.address.isOpen, note()?.checkVisibility()], [true, false]);
{ const press = new MouseEvent("mousedown", { bubbles: true, cancelable: true }); document.querySelector("#nav-bar .titlebar-close, #TabsToolbar .titlebar-close").dispatchEvent(press); is("a click on Close is one", press.defaultPrevented, false); }
gSennit.address.finish(); await wait(400); is("then the note comes", note()?.checkVisibility(), true); Services.prefs.setBoolPref("sennit.corner.told", true);
