// "Alignment" in docs/engineering/design-system.md, measured in the real window with tabs on the left.
const bad = [];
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
return bad.length ? bad : `PASS ${bar.length} parts of the top bar and ${tabs.length} tabs on their lines`;
