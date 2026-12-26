// LAY-10: with everything in the column the page reaches the top, and the window buttons wait in the corner (design/top-strip.html, 2).
// Firefox for Linux draws no window buttons, so they get the size they have on Windows (browser/themes/windows/browser.css).
const style = document.createElementNS("http://www.w3.org/1999/xhtml", "style");
style.textContent = `.titlebar-buttonbox { display: flex !important; appearance: none !important; }
  .titlebar-button { display: flex !important; appearance: none !important; box-sizing: border-box; width: 46px !important; min-width: 46px !important; margin: 0 !important; border-radius: 0 !important; }
  .titlebar-button.titlebar-restore { display: none !important; }`;
document.documentElement.append(style); document.documentElement.setAttribute("customtitlebar", "true"); document.getElementById("remote-control-box").style.display = "none"; // only there in tests
const point = (x, y) => window.synthesizeMouseEvent("mousemove", x, y, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
const root = document.documentElement, box = e => e.getBoundingClientRect(), W = () => innerWidth;
const strip = document.getElementById("TabsToolbar"), dots = () => [...document.querySelectorAll("#sennit-corner > i")];
/** What stands at a place, and what a person sees of the buttons */
const at = (x, y) => document.elementFromPoint(x, y), closeAt = (x, y) => !!at(x, y)?.closest(".titlebar-close"), seen = () => { const css = getComputedStyle(strip); return css.visibility == "visible" && css.opacity == "1" && css.display != "none"; };
const away = () => { gBrowser.selectedBrowser.focus(); point(500, 400); return wait(700); }, page = () => { const r = box(gBrowser.selectedBrowser); return [r.left, r.top, W() - r.right, innerHeight - r.bottom].map(Math.round); };
gBrowser.selectedTab = await open("Reading"); const column = { edge: "left", address: "column" };

await layout(column, 1280, 800); await away();
is("the page has 8 pixels of frame on the top, the right and below", page().slice(1), [8, 8, 8]);
is("no buttons at rest", [seen(), closeAt(W() - 1, 0)], [false, false]);
const middles = () => dots().map(d => { const r = box(d); return [Math.round(10 * (W() - r.left - r.width / 2)) / 10, Math.round(10 * (r.top + r.height / 2)) / 10, r.width, r.height]; });
is("three dots, where the owner put them", middles(), [[24, 4, 4, 4], [6, 6, 4, 4], [4, 24, 4, 4]]);
is("each dot can be seen", dots().map(d => getComputedStyle(d).opacity), ["1", "1", "1"]); await picture("corner-rest");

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
is("each dot went to its button", dots().map((d, i) => { const b = box(strip.querySelector([".titlebar-min", ".titlebar-max", ".titlebar-close"][i])), r = box(d); return [Math.round(r.left + r.width / 2 - b.left - b.width / 2), Math.round(r.top + r.height / 2 - b.top - b.height / 2), getComputedStyle(d).opacity]; }), [[0, 0, "0"], [0, 0, "0"], [0, 0, "0"]]);
is("the page did not move", page().slice(1), [8, 8, 8]); await picture("corner-open");
point(W() - 120, 38); await wait(500); is("they stay under the pointer", seen(), true);
point(W() - 120, 60); await wait(120); is("a moment after it left they are still there", root.hasAttribute("sennit-show-bar"), true); await wait(400); is("then they go", seen(), false);
// A click thrown into the corner is Close.
let closed = 0; const stop = event => { event.preventDefault(); event.stopPropagation(); closed++; }; const x = document.querySelector("#TabsToolbar .titlebar-close"); x.addEventListener("command", stop, true); x.addEventListener("click", stop, true);
point(W() - 1, 0); for (const type of ["mousedown", "mouseup"]) window.synthesizeMouseEvent(type, W() - 1, 0, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
await wait(200); is("a click thrown into the corner is Close", closed > 0, true); x.removeEventListener("command", stop, true); x.removeEventListener("click", stop, true);

// Always visible: by choice, and with the spacing for touch
await layout({ ...column, buttons: "strip" }, 1280, 800); await away(); is("the strip by choice", [seen(), closeAt(W() - 1, 0), page()[1], dots().some(d => d.checkVisibility())], [true, true, 40, false]);
await layout({ ...column, spacing: "touch", compact: true }, 1280, 800); await away(); await wait(1200); is("touch: always there, also in compact mode", [seen(), closeAt(W() - 1, 0), dots().some(d => d.checkVisibility())], [true, true, false]);
// On the right the buttons stand above the column, and the page reaches the top beside them.
await layout({ edge: "right", address: "column" }, 1280, 800); await away(); is("right: above the column", [seen(), closeAt(W() - 1, 0), box(strip).left, dots().some(d => d.checkVisibility()), page()[1]], [true, true, box(document.getElementById("sidebar-container")).left, false, 8]); await picture("corner-right");
await layout({ edge: "right", address: "column", compact: true }, 1280, 800); await away(); await wait(1200); is("right, hidden: the corner", [seen(), middles()[0]], [false, [24, 4, 4, 4]]);
point(W() - 1, 400); await wait(600); is("and they come with the column", [root.hasAttribute("sennit-show-tabs"), seen(), box(strip).left], [true, true, box(document.getElementById("sidebar-container")).left]); await picture("corner-right-shown");
point(W() - 20, 20); await wait(900); is("the way up to them keeps the column", root.hasAttribute("sennit-show-tabs"), true);

// The first time a note says where they are.
Services.prefs.clearUserPref("sennit.corner.told"); await layout({ edge: "left" }, 1280, 800); const note = () => document.getElementById("sennit-corner-note"); is("no note without the corner", !!note(), false);
await layout(column, 1280, 800); await away(); is("the note", [note()?.checkVisibility(), W() - Math.round(box(note()).right), Math.round(box(note()).top), Math.round(box(note()).width)], [true, 16, 48, 296]); await picture("corner-note");
await layout({ ...column, width: 280 }, 1280, 800); is("it stays until it is answered", !!note(), true);
note().querySelector(".main").click(); await wait(300); is("Got it", [!!note(), dots()[0].checkVisibility(), Services.prefs.getBoolPref("sennit.corner.told")], [false, true, true]);
Services.prefs.clearUserPref("sennit.corner.told"); await layout({ ...column, width: 256 }, 1280, 800); [...note().querySelectorAll("button")].at(-1).click(); await wait(500);
is("Always show them", [!!note(), seen(), gSennit.Layout.get().buttons], [false, true, "strip"]); Services.prefs.setBoolPref("sennit.corner.told", true);

// A contrast theme takes the backgrounds away, not the dots. Firefox's screen for the toolbar begins as high as the page.
window.browsingContext.forcedColorsOverride = "active"; await layout(column, 1280, 800); await away(); is("contrast: the dots can be seen", new Set(dots().map(d => getComputedStyle(d).backgroundColor)).has(getComputedStyle(document.body).backgroundColor), false); window.browsingContext.forcedColorsOverride = "none";
gCustomizeMode.enter(); await until("the toolbar screen opens", () => document.getElementById("customization-container").checkVisibility()); await wait(1000); is("the toolbar screen begins at the top", box(document.getElementById("customization-container")).top, 8); gCustomizeMode.exit(); await wait(1000);

// While the address is open in the middle, the window buttons still work, and the note waits until it is closed.
Services.prefs.clearUserPref("sennit.corner.told"); await layout(column, 1280, 800); gSennit.address.open(); await wait(400);
is("the note is not under the dimmed ground", [gSennit.address.isOpen, note()?.checkVisibility()], [true, false]);
{ const press = new MouseEvent("mousedown", { bubbles: true, cancelable: true }); document.querySelector("#nav-bar .titlebar-close, #TabsToolbar .titlebar-close").dispatchEvent(press); is("a click on Close is one", press.defaultPrevented, false); }
gSennit.address.finish(); await wait(400); is("then the note comes", note()?.checkVisibility(), true); Services.prefs.setBoolPref("sennit.corner.told", true);
