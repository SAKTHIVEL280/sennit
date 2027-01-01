// LAY-04: with 100 tabs the chosen one stays in view, and New Tab and the search of all tabs stay in reach.
gBrowser.pinTab(await open("Mail"));
const many = []; for (let i = 1; i <= 100; i++) { many.push(gBrowser.addTrustedTab(url(`Plot ${i}`), { createLazyBrowser: true, lazyTabTitle: `Plot ${i}, a page about seasons` })); }
const shown = e => { const r = e?.getBoundingClientRect(); return !!r && r.width > 8 && r.height > 8 && r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5; };
const onTop = e => { const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!hit && (e.contains(hit) || hit.contains(e)); };
const one = q => [...document.querySelectorAll(q)].find(shown);
const modes = { top: {}, bottom: { edge: "bottom" }, left: { edge: "left" }, right: { edge: "right" }, column: { edge: "left", address: "column" }, titles: { edge: "left", compact: true, hide: "titles" }, dense: { spacing: "dense" }, touch: { edge: "left", spacing: "touch" } };
for (const [name, mode] of Object.entries(modes)) for (const [w, h] of [[1280, 800], [640, 500]]) {
  await layout(mode, w, h); const at = `${name} ${w}`;
  for (const i of [0, 99, 50]) {
    gBrowser.selectedTab = many[i]; await wait(500); const back = many[i].querySelector(".tab-background");
    is(`${at}: tab ${i + 1} is in view`, [shown(back), onTop(many[i])], [true, true]);
  }
  is(`${at}: New Tab in reach`, !!one("#tabs-newtab-button, #vertical-tabs-newtab-button, #new-tab-button"), true);
  is(`${at}: search in reach`, !!one(".sennit-find, #alltabs-button"), true);
  is(`${at}: the Space in reach`, !!one(".sennit-space-button, #sennit-spaces .sennit-space, #sennit-spaces .sennit-more"), true);
  is(`${at}: the Essential in reach`, shown(gBrowser.tabs.find(t => t.pinned)), true);
  const column = document.getElementById("sidebar-container").getBoundingClientRect(), glass = one(".sennit-find")?.getBoundingClientRect(), plus = one("#vertical-tabs-newtab-button")?.getBoundingClientRect();
  if (glass && plus) {
    if (column.width < 100) { is(`${at}: the search stands in the middle`, glass.left + glass.right, plus.left + plus.right); }
    else { is(`${at}: the search shares the row of New Tab`, [(glass.top + glass.bottom) / 2, column.right - (glass.left + glass.right) / 2], [(plus.top + plus.bottom) / 2, 24]); }
  }
  await picture(`many-${name}-${w}`);
}
const middle = e => { const r = e.getBoundingClientRect(); return (r.left + r.right) / 2; };
for (const full of [true, false]) {
  if (!full) { gBrowser.removeTabs(many.slice(5), { animate: false }); }
  for (const spacing of ["comfortable", "dense", "touch"]) {
    await layout({ edge: "left", spacing }, 1280, 800); gBrowser.selectedTab = many[2]; await wait(400);
    const at = `${spacing}${full ? ", full" : ""}`, plus = one("#vertical-tabs-newtab-button .toolbarbutton-icon, #tabs-newtab-button .toolbarbutton-icon"), text = one("#vertical-tabs-newtab-button .toolbarbutton-text, #tabs-newtab-button .toolbarbutton-text");
    await until(`${at}: the icon is loaded`, () => many[2].querySelector(".tab-icon-image").getBoundingClientRect().width);
    is(`${at}: icons on the first line`, [many[2].querySelector(".tab-icon-image"), plus, one("#sennit-spaces .sennit-space")].map(middle), [24, 24, 24]);
    is(`${at}: search and plus on the second`, [one(".sennit-find .toolbarbutton-icon"), one(".sennit-add")].map(middle), [232, 232]);
    if (!full) { is(`${at}: and the close button`, middle(many[2].querySelector(".tab-close-button")), 232); }
    is(`${at}: texts begin together`, text.getBoundingClientRect().left + parseFloat(getComputedStyle(text).paddingInlineStart), many[2].querySelector(".tab-label").getBoundingClientRect().left);
  }
}
await layout({}, 1280, 800); gBrowser.selectedTab = many[0]; await wait(300);
one("#alltabs-button").click(); await wait(900); const panel = document.getElementById("allTabsMenu-allTabsView"); is("the list opens", !!panel?.getBoundingClientRect().height, true); await picture("many-list");
