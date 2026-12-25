// The menus that Alt brings can be seen in every layout. Nothing covers them and they cover nothing.
await until("Spaces are ready", () => S.row);
const bar = document.getElementById("toolbar-menubar"), box = e => e.getBoundingClientRect(), tabs = document.getElementById("sidebar-container");
gBrowser.selectedTab = await open("One");
for (const how of [{ edge: "top" }, { edge: "bottom" }, { edge: "left" }, { edge: "right" }, { edge: "left", address: "column" }, { edge: "right", address: "column" }, { edge: "left", address: "column", bookmarks: true }, { edge: "left", address: "column", compact: true }]) {
  const name = Object.values(how).join(" ");
  await layout(how, 1280, 800); await wait(how.compact ? 1500 : 400);
  const before = box(gBrowser.selectedBrowser).top;
  for (const always of [false, true]) {
    if (always) bar.removeAttribute("autohide"); else bar.removeAttribute("inactive");
    await wait(250);
    const first = box(bar.querySelector("menu")), at = document.elementFromPoint(first.x + first.width / 2, first.y + first.height / 2);
    is(`${name}, always ${always}: the first menu can be clicked`, !!at?.closest("#toolbar-menubar"), true);
    is(`${name}, always ${always}: the page starts below it`, box(gBrowser.selectedBrowser).top >= Math.round(box(bar).bottom), true);
    is(`${name}, always ${always}: the page ends with the window`, box(gBrowser.selectedBrowser).bottom <= innerHeight, true);
    if (how.address && !how.compact) is(`${name}, always ${always}: the column too`, [box(document.getElementById("nav-bar")).top >= Math.round(box(bar).bottom), Math.round(box(tabs).bottom)], [true, innerHeight]);
    const middle = b => (b.top + b.bottom) / 2, text = bar.querySelector("menu > label.menubar-text, menu > .menu-text, menu > label") ?? bar.querySelector("menu");
    is(`${name}, always ${always}: the menus stand in the middle of the bar`, Math.abs(middle(first) - middle(box(bar))) <= 0.5, true);
    const below = how.edge == "top" ? document.querySelector("#TabsToolbar .sennit-space-button .sennit-tile") : how.address && !how.compact && how.edge == "left" && !how.bookmarks ? document.querySelector("#PanelUI-menu-button .toolbarbutton-icon") : null;
    if (below) is(`${name}, always ${always}: the first menu starts where the icons below it do`, Math.round(box(text).left), Math.round(box(below).left));
    if (!always) await picture(`menu-${name}`);
  }
  bar.setAttribute("autohide", "true"); bar.setAttribute("inactive", "true"); await wait(200);
  is(`${name}: afterwards the page is back in its place`, box(gBrowser.selectedBrowser).top, before);
}
