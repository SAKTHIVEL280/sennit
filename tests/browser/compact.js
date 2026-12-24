// LAY-09, measured on the screen: what compact mode hides is gone, what it shows is whole, and the page never moves.
const point = (x, y) => window.synthesizeMouseEvent("mousemove", x, y, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
await PlacesUtils.bookmarks.insert({ parentGuid: PlacesUtils.bookmarks.toolbarGuid, url: url("Kept"), title: "Kept" });
gBrowser.selectedTab = await open("Reading"); await wait(2000); // The address shows itself for a new page.
const PARTS = { tabs: () => document.getElementById(["left", "right"].includes(gSennit.now.edge) ? "sidebar-container" : "TabsToolbar"), bar: () => document.getElementById("nav-bar"), bookmarks: () => document.getElementById("PersonalToolbar") };
/** "gone" also when another bar covers it. */
const seen = part => {
  const bar = PARTS[part](), r = bar.getBoundingClientRect();
  const wide = Math.min(r.right, innerWidth) - Math.max(r.left, 0), high = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
  if (wide <= 1 || high <= 1 || !bar.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))) {
    return "gone";
  }
  return wide >= r.width - 1 && high >= r.height - 1 ? "whole" : "cut";
};
/** The address is a layer of its own in Firefox, so it can lose its bar. */
const inBar = name => {
  if (gSennit.isShown("bar") || !gSennit.now.hideBar) {
    const [field, bar] = [gURLBar, PARTS.bar()].map(e => e.getBoundingClientRect());
    is(`${name}: nothing lies between the address and its bar`, [2, field.width - 2].map(x => gURLBar.closest("#nav-bar").contains(document.elementFromPoint(field.left + x, bar.top + 2))), [true, true]);
    is(`${name}: the address is in the middle of its bar`, Math.abs(field.top + field.bottom - bar.top - bar.bottom) <= 2, true);
  }
};
const page = () => { const r = gBrowser.selectedBrowser.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round).join(); };
const edges = { top: [640, 0], bottom: [640, 799], left: [0, 400], right: [1279, 400] };
for (const edge of ["top", "bottom", "left", "right"]) for (const hide of ["both", "tabs", "bar"]) for (const bookmarks of hide == "both" ? [false, true] : [true]) {
  const name = `${edge}, hides ${hide}${bookmarks ? ", bookmarks" : ""}`;
  await layout({ edge, compact: true, hide, bookmarks }, 1280, 800); gBrowser.selectedBrowser.focus(); point(640, 400); await wait(700);
  const { hideTabs, hideBar } = gSennit.now, want = [hideTabs ? "gone" : "whole", hideBar ? "gone" : "whole", ...(bookmarks ? [hideBar ? "gone" : "whole"] : [])];
  const parts = ["tabs", "bar", ...(bookmarks ? ["bookmarks"] : [])], before = page();
  is(`${name}: at rest`, parts.map(seen), want);
  is(`${name}: the address`, getComputedStyle(gURLBar).opacity, hideBar ? "0" : "1");
  if (hideTabs) { point(edges[edge][0], Math.min(edges[edge][1], innerHeight - 1)); await wait(500); is(`${name}: the tabs come`, seen("tabs"), "whole"); is(`${name}: the page stays`, page(), before); inBar(name); await picture(`${edge}-${hide}-${bookmarks}-tabs`); point(640, 400); await wait(700); }
  if (hideBar) { point(640, 0); await wait(500); is(`${name}: the bar comes`, parts.slice(1).map(seen), parts.slice(1).map(() => "whole")); is(`${name}: with its address`, getComputedStyle(gURLBar).opacity, "1"); is(`${name}: the page stays under it`, page(), before); inBar(name); await picture(`${edge}-${hide}-${bookmarks}-bar`); if (bookmarks) { const [a, b] = ["bar", "bookmarks"].map(p => PARTS[p]().getBoundingClientRect()); is(`${name}: both in one color`, getComputedStyle(PARTS.bookmarks()).backgroundColor, getComputedStyle(PARTS.bar()).backgroundColor); is(`${name}: bookmarks under the bar`, Math.round(b.top - a.bottom), 0); } point(640, 400); await wait(700); }
}
// The bookmarks bar follows the spacing, and its first icon stands under the one of Back.
for (const [spacing, high] of [["comfortable", 32], ["dense", 28], ["touch", 44]]) for (const edge of ["top", "bottom", "left"]) {
  await layout({ edge, spacing, bookmarks: true }, 1280, 800); await wait(700);
  const middle = e => { const r = e.getBoundingClientRect(); return Math.round(r.left + r.width / 2); };
  const first = document.querySelector("#PersonalToolbar :is(#import-button, .bookmark-item)");
  is(`${edge}, ${spacing}: under Back`, middle(first.querySelector(".toolbarbutton-icon")), middle(document.querySelector("#back-button .toolbarbutton-icon")));
  is(`${edge}, ${spacing}: height of a bookmark and of Back`, ["#PlacesToolbarItems > .bookmark-item", "#back-button .toolbarbutton-icon"].map(q => Math.round(document.querySelector(q).getBoundingClientRect().height)), [high, high]);
  if (edge != "left") is(`${edge}, ${spacing}: the Space and Back`, middle(document.querySelector("#TabsToolbar .sennit-tile")), middle(document.querySelector("#back-button .toolbarbutton-icon")));
  if (edge == "top") await picture(`spacing-${spacing}`);
}
await layout({}, 1280, 800);
