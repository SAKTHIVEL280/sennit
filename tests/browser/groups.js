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
