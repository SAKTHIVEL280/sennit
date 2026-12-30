// "Alignment" in docs/engineering/design-system.md, measured in the real window with tabs on the left.
const names = [["Mail", "teal"], ["Calendar", "firebrick"], ["Library", "olive"], ["Reading list", "chocolate"], ["Sample size and drift in long field trials", "purple"], ["Trial data, 2019 to 2026", "slategray"]];
S.create({ name: "Garden plans", icon: "plant-2", color: "leaf", container: 0 });
S.create({ name: "Thesis", icon: "school", color: "violet", container: 0 });
const all = [];
for (const [name, color] of names) {
  all.push(await open(name, {}, color));
}
gBrowser.selectedTab = all[4];
all.slice(0, 3).forEach(tab => gBrowser.pinTab(tab));
S.pin(all[3]); await wait(500);
document.getElementById("sennit-message")?.remove();
const box = (of, inside) => {
  const element = typeof of == "string" ? document.querySelector(of) : of;
  const r = (inside ? element.querySelector(inside) : element).getBoundingClientRect();
  return { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2, left: r.left, right: r.right, width: r.width };
};
const near = (what, got, want) => Math.abs(got - want) <= 0.5 || bad.push(`${what}: ${got.toFixed(2)}, wanted ${want}`);
const column = box("#sidebar-container");
const tabs = gBrowser.visibleTabs.filter(t => !t.pinned);
for (const chosen of [tabs[0], gBrowser.selectedTab]) {
  gBrowser.selectedTab = chosen; await wait(300);
  for (const tab of tabs) {
    const icon = box(tab, ".tab-icon-image"), text = box(tab, ".tab-label"), row = box(tab, ".tab-background");
    near(`icon of ${tab.label}`, icon.x - column.left, 24);
    near(`title of ${tab.label}`, text.left - column.left, 40);
    near(`icon and row of ${tab.label}`, icon.y, row.y);
    Number.isInteger(icon.y) || bad.push(`half pixels in ${tab.label}: ${icon.y}`);
  }
  near("close", column.right - box(chosen, ".tab-close-button").x, 24);
  near("close and row", box(chosen, ".tab-close-button").y, box(chosen, ".tab-background").y);
}
const rect = tab => tab.getBoundingClientRect();
near("room between the pins and the tabs", rect(tabs.find(t => t != all[3])).top - rect(all[3]).bottom, 18);
const shot = (await capture.canvas(window, window.browsingContext, 0, 0, innerWidth, innerHeight)).getContext("2d"), dot = (x, y) => shot.getImageData(Math.round(x * devicePixelRatio), Math.round(y * devicePixelRatio), 1, 1).data.join();
is("a line stands in it", new Set(Array.from({ length: 18 }, (_, i) => dot(120, Math.round(rect(all[3]).bottom) + i))).size, 2);
is("only the last pin ends them", gBrowser.visibleTabs.filter(t => t.hasAttribute("sennit-last-pin")).length, 1);
const plus = "#tabs-newtab-button", find = [...document.querySelectorAll(".sennit-find")].find(b => b.getBoundingClientRect().width);
near("plus", box(plus, ".toolbarbutton-icon").x - column.left, 24);
const words = document.querySelector(plus + " .toolbarbutton-text"); // It draws its value itself, so there is no text to measure.
near("New Tab", box(words).left + parseFloat(getComputedStyle(words).paddingInlineStart) - column.left, 40);
near("search", column.right - box(find).x, 24);
near("search and plus", box(find).y, box(plus, ".toolbarbutton-icon").y);
near("name of the Space", box("#sennit-space-name span").left - column.left, 16);
near("first Space", box(".sennit-space .sennit-tile").x - column.left, 24);
near("new Space", column.right - box(".sennit-add").x, 24);
near("Spaces and plus", box(".sennit-space .sennit-tile").y, box(".sennit-add").y);
const icons = gBrowser.visibleTabs.filter(t => t.pinned).map(t => box(t, ".tab-background"));
near("first Essential", icons[0].left - column.left, 8);
near("last Essential", column.right - icons.at(-1).right, 8);
icons.slice(1).forEach((r, i) => near("gap of Essentials", r.left - icons[i].right, 4));
icons.forEach(r => near("width of an Essential", r.width, icons[0].width));
const bar = [...document.querySelectorAll("#nav-bar .toolbarbutton-icon, #urlbar")].filter(e => e.getBoundingClientRect().width);
bar.forEach(e => near(`top bar: ${e.closest("toolbarbutton")?.id || e.id}`, box(e).y, box(bar[0]).y));
is("parts of the top bar were found", bar.length >= 5, true);
await picture("column");
await layout({ edge: "top" });
const strip = [...document.querySelectorAll("#TabsToolbar .tab-icon-image, #TabsToolbar .sennit-space-button .sennit-tile, #tabs-newtab-button .toolbarbutton-icon, #alltabs-button .toolbarbutton-icon")].filter(e => e.getBoundingClientRect().width);
strip.forEach(e => near(`strip on top: ${e.closest("[id]")?.id || e.className}`, box(e).y, box(strip[0]).y));
// Windows draws the title bar this way. A window that is not maximized then gets room to drag before its tabs.
is("the window is not maximized", window.windowState, window.STATE_NORMAL);
document.documentElement.toggleAttribute("customtitlebar", true); await wait(300);
near("the Space above the Back button", box("#TabsToolbar .sennit-space-button .sennit-tile").x, box("#back-button .toolbarbutton-icon").x);
// "Reset layout" takes Firefox's own button from before the tabs. The strip stays where it was.
CustomizableUI.reset(); await wait(300);
near("also after the layout was reset", box("#TabsToolbar .sennit-space-button .sennit-tile").x, box("#back-button .toolbarbutton-icon").x);
await picture("top");
// The window buttons are in the top bar when the tabs are at the bottom, and nowhere twice.
const buttons = () => [...document.querySelectorAll(".titlebar-close")].filter(e => e.getBoundingClientRect().width && e.checkVisibility({ visibilityProperty: true }) && e.closest("toolbar").getBoundingClientRect().height > 10).map(e => e.closest("toolbar").id);
is("window buttons with tabs on top", buttons(), ["TabsToolbar"]);
await layout({ edge: "bottom" }); is("and at the bottom", buttons(), ["nav-bar"]); near("on the line of the top bar", box("#nav-bar .titlebar-close").y, box(bar[0]).y); await picture("bottom");
document.getElementById("toolbar-menubar").removeAttribute("autohide"); await wait(200); is("a menu bar that is always open has them", buttons(), ["toolbar-menubar"]); document.getElementById("toolbar-menubar").setAttribute("autohide", ""); await layout({ edge: "left" }); is("and at the left", buttons(), ["nav-bar"]);

// The close buttons, also beside the mark of a sleeping tab.
{
  const a = await open("Awake"), b = await open("Asleep"); gBrowser.selectedTab = a; await wait(300); gBrowser.discardBrowser(b, true); await wait(300);
  for (const how of [{ edge: "left" }, { edge: "top" }]) { await layout({ ...how, close: "always" }, 1280, 800); await wait(300);
    const end = t => Math.round(t.getBoundingClientRect().right - t.querySelector(".tab-close-button").getBoundingClientRect().right);
    is(`${how.edge}: asleep`, b.hasAttribute("sennit-asleep"), true); is(`${how.edge}: the close buttons stand in one line`, end(b), end(a)); await picture("close-" + how.edge); }
}

// One column: each window button fills its strip, its sign is in the middle of it, and that is the line of the Back button. Windows draws these buttons, so they get their Windows size here. The signs in them have no box there.
{
  const style = document.createElementNS("http://www.w3.org/1999/xhtml", "style");
  style.textContent = `.titlebar-buttonbox { display: flex !important; appearance: none !important; } .titlebar-button { display: flex !important; appearance: none !important; margin: 0 !important; width: 46px !important; } .titlebar-button.titlebar-restore, #remote-control-box { display: none !important; }`;
  if (AppConstants.platform == "linux") document.documentElement.append(style); document.getElementById("remote-control-box").style.display = "none";
  const middle = selector => { const r = document.querySelector(selector).getBoundingClientRect(); return r.top + r.height / 2; };
  for (const spacing of ["dense", "comfortable", "touch"]) {
    for (const edge of ["left", "right"]) {
      await layout({ edge, address: "column", spacing }, 1280, 800); await wait(300);
      for (const name of AppConstants.platform == "linux" ? ["min", "max", "close"] : []) near(`${edge} ${spacing}: ${name} is in the middle of its button`, middle(`#TabsToolbar .titlebar-${name} .toolbarbutton-icon`), middle(`#TabsToolbar .titlebar-${name}`));
      if (edge == "left") { near(`${spacing}: on the line of Back`, middle("#TabsToolbar .titlebar-close"), middle("#back-button .toolbarbutton-icon")); }
    }
    if (spacing == "comfortable") { document.querySelector("#TabsToolbar .titlebar-min").style.background = "color-mix(in srgb, currentColor 12%, transparent)"; await layout({ edge: "left", address: "column", spacing }, 1280, 800); await picture("window-buttons"); }
  }
  style.remove();
}
