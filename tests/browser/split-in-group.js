// SPC-06: a page that stands in a split view and in a group leaves both when it is pinned. To another Space the split view goes as a whole, because it belongs to one Space.
const other = S.create({ name: "Other", icon: "book", color: "teal" }); S.switchTo(Spaces.all[0]); await wait(300);
const views = () => [...new Set(gBrowser.tabs.map(t => t.splitview).filter(Boolean))].map(v => v.tabs.map(t => t.label)), undo = () => [...document.querySelectorAll("#sennit-message button")].find(b => b.textContent.trim() == "Undo").click();
const both = async (name, n) => {
  const tabs = []; for (let i = 1; i <= n; i++) { tabs.push(await open(`${name} ${i}`)); } const more = await open(`${name} more`);
  gBrowser.selectedTab = tabs[0]; gSennit.split.join(tabs.slice(1), tabs[0]); await wait(400); const group = gBrowser.addTabGroup([tabs[0].splitview, more], { label: name }); await wait(400); gBrowser.selectedTab = tabs[0]; await wait(300);
  is(`${name}: together`, [tabs[0].splitview?.tabs.length, tabs[0].group == group], [n, true]); return { tabs, more, group };
};
for (const n of [2, 3]) {
  const name = `${n} pinned`, { tabs, more, group } = await both(name, n); S.pin(tabs[0]); await wait(700);
  is(`${name}: it stands alone`, [!!tabs[0].splitview, !!tabs[0].group, gBrowser.selectedBrowser.checkVisibility()], [false, false, true]);
  is(`${name}: the others stay`, [views(), group.tabs.length], [n > 2 ? [[`${name} 2`, `${name} 3`]] : [], n]);
  gBrowser.selectedTab = more; await wait(200); is(`${name}: other pages open`, gBrowser.selectedBrowser.checkVisibility(), true); gBrowser.removeTabs(group.tabs); await wait(300);
}
for (const n of [2, 3]) {
  const name = `${n} moved`, { tabs, more, group } = await both(name, n); S.moveTo(tabs[1], other); await wait(700);
  is(`${name}: all of them are in the other Space, side by side`, [tabs.map(t => S.describe(t).space == other.id), tabs.map(t => t.hidden), views(), group.tabs.length], [tabs.map(() => true), tabs.map(() => true), [tabs.map(t => t.label)], 1]);
  is(`${name}: a page of this Space is there`, [S.now.name, gBrowser.selectedTab.hidden, gBrowser.selectedBrowser.checkVisibility()], ["Personal", false, true]);
  S.switchTo(other); await wait(500); is(`${name}: there they stand side by side`, [tabs.every(t => t.linkedBrowser.checkVisibility()), gBrowser.selectedTab.splitview?.tabs.length], [true, n]); S.switchTo(Spaces.all[0]); await wait(400);
  undo(); await wait(700); is(`${name}: Undo brings them back into the group`, [tabs.map(t => S.describe(t).space == other.id), group.tabs.map(t => t.label), views().length], [tabs.map(() => false), [...tabs, more].map(t => t.label), 1]);
  gBrowser.removeTabs(gBrowser.tabGroups.flatMap(g => g.tabs)); await wait(300);
}
// A pin beside a page stays where it belongs.
const [pin, page] = [await open("Pin"), await open("Page")]; await S.pin(pin); await wait(300); gBrowser.selectedTab = page; gSennit.split.join([pin], page); await wait(500);
S.moveTo(page, other); await wait(700); is("the pin stays, the page goes", [pin.splitview, page.splitview, S.describe(pin).pin, S.describe(pin).space == other.id, S.describe(page).space == other.id, gBrowser.selectedBrowser.checkVisibility()], [null, null, true, false, true, true]);
