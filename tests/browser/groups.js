// "Tab groups" in docs/product.md: a group belongs to one Space and keeps its tabs, their order and their logins.
const { ContextualIdentityService: C } = ChromeUtils.importESModule("resource://gre/modules/ContextualIdentityService.sys.mjs");
const shown = () => gBrowser.visibleTabs.map(t => t.label);
const label = group => group.labelElement.getBoundingClientRect().height > 0;
const box = C.create("Work", "fingerprint", "toolbar").userContextId;
const personal = S.now;
gBrowser.selectedTab = await open("Start"); gBrowser.removeTab(gBrowser.tabs[0]);
const [one, two, three] = [await open("One"), await open("Two", { userContextId: box }), await open("Three")];
let group = gBrowser.addTabGroup([one, two, three], { label: "Field trials", color: "purple" }); await wait(200);
is("tabs with different logins share a group", group.tabs.map(t => t.userContextId), [0, box, 0]);

const other = S.create({ name: "Thesis", icon: "school", color: "violet", container: 0 }); await wait(200);
is("another Space shows neither its tabs nor its name", [shown(), label(group)], [[], false]);
S.switchTo(personal); await wait(200);
is("and it is there again", [shown(), label(group)], [["Start", "One", "Two", "Three"], true]);

gBrowser.selectedTab = two; await wait(200);
group.collapsed = true; await wait(300);
is("collapsing selects a tab outside", gBrowser.selectedTab.label, "Start");
S.switchTo(other); S.switchTo(personal); await wait(300);
is("a collapsed group stays collapsed and keeps its tabs", [group.collapsed, group.tabs.length, gBrowser.selectedTab.label], [true, 3, "Start"]);
group.collapsed = false; await wait(200);

S.pin(one); await wait(300);
is("a pin leaves the group", [!!one.group, group.tabs.length], [false, 2]);
gBrowser.moveTabToExistingGroup(one, group); await wait(300);
is("and cannot join one", [!!one.group, group.tabs.length, S.describe(one).pin], [false, 2, true]);
S.unpin(one); await wait(200);
gBrowser.moveTabToExistingGroup(one, group); await wait(200);

gBrowser.selectedTab = three; await wait(200);
gBrowser.tabGroupMenu.openEditModal(group);
await until("the group's panel opens", () => document.getElementById("sennit-move-group").getBoundingClientRect().height);
document.getElementById("sennit-move-group").doCommand();
await until("the list of Spaces opens", () => S.popup.state == "open");
is("it lists the other Spaces", [...S.popup.children].map(i => i.label), ["Thesis"]);
S.popup.activateItem(S.popup.firstElementChild); await wait(400);
is("moving a group takes all of its tabs away", shown(), ["Start"]);
S.switchTo(other); await wait(300);
is("and never changes a login", [group.tabs.length, group.tabs.map(t => t.userContextId).sort(), label(group)], [3, [0, 0, box], true]);
document.querySelector("#sennit-message button").click(); await wait(300);
is("one Undo brings it back", [shown().length, S.tabsOf(personal).length], [0, 4]);

S.switchTo(personal); await wait(200);
const order = shown();
await S.delete(personal); await wait(400);
is("deleting the Space closes them", gBrowser.tabGroups.length, 0);
document.querySelector("#sennit-message button").click(); await wait(800);
[group] = gBrowser.tabGroups;
is("one Undo brings back the group in order", [shown(), group?.label, group?.color, group?.tabs.length], [order, "Field trials", "purple", 3]);

is("with their pages", await until("the pages load", () => gBrowser.selectedTab.label == "Start" && gBrowser.currentURI.spec), url("Start"));

for (const edge of ["top", "right", "bottom", "left"]) {
  await layout({ edge });
  is(`tabs ${edge}: the group is whole`, [shown(), gBrowser.tabGroups[0].tabs.length], [order, 3]);
}

// The tab in use is never inside a closed group, however it came to be used.
const undo = async () => { document.querySelector("#sennit-message button").click(); await wait(300); };
const inside = () => { const g = gBrowser.tabGroups[0]; return g.tabs.map(t => t.label); };
[group] = gBrowser.tabGroups;
const start = gBrowser.visibleTabs[0];
gBrowser.selectedTab = start; group.collapsed = true; await wait(200);
gBrowser.selectedTab = group.tabs[1]; await wait(200);
is("choosing a tab of a closed group opens the group", group.collapsed, false);
gBrowser.selectedTab = start; group.collapsed = true; await wait(200);
const elsewhere = Spaces.all.find(s => s.id != S.now.id), here = S.now;
gBrowser.removeTab(start); await wait(400);
is("so does closing the last tab outside", [gBrowser.selectedTab.group == group, group.collapsed], [true, false]);
S.switchTo(elsewhere); await wait(200); group.collapsed = true; S.switchTo(here); await wait(300);
is("and coming back to a Space with nothing else", [gBrowser.selectedTab.group == group, group.collapsed], [true, false]);

const dragged = gBrowser.selectedTab;
group.labelElement._dragData = {}; group.collapsed = true; group.collapsed = false; delete group.labelElement._dragData;
is("dragging a group keeps the tab in use", gBrowser.selectedTab == dragged, true);

// Undo is exact
const was = inside(), middle = group.tabs[1];
S.moveTo(middle, elsewhere); await wait(300); await undo();
is("a moved tab returns to its place in the group", inside(), was);
S.pin(middle); await wait(300); await undo();
is("so does a pinned one", [inside(), S.describe(middle).pin], [was, false]);
for (const tab of [...group.tabs].slice(1)) { gBrowser.ungroupTab(tab); }
const [last] = group.tabs;
S.moveTo(last, elsewhere); await wait(300); await undo();
is("a group that lost its only tab returns too", gBrowser.tabGroups.map(g => [g.label, g.color, g.tabs.length]), [["Field trials", "purple", 1]]);

// Delete Space chosen twice, and two at once
const all = Spaces.all.length, open1 = S.tabsOf(here).length;
await Promise.all([S.delete(here), S.delete(here)]); await wait(300); await undo(); await wait(500);
is("deleting twice deletes once, and Undo works", [Spaces.all.length, S.tabsOf(Spaces.get(here.id)).length], [all, open1]);
await Promise.all(Spaces.all.map(s => S.delete(s))); await wait(300);
is("one Space always stays", [Spaces.all.length, S.now?.id == Spaces.all[0].id], [1, true]);
