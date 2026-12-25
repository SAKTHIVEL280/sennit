// Ctrl+Shift+T brings a tab back where it was. See "Resolve competing rules predictably" in docs/product.md.
const personal = S.now;
gBrowser.selectedTab = await open("Start"); gBrowser.removeTab(gBrowser.tabs[0]);
const thesis = S.create({ name: "Thesis", icon: "school", color: "violet", container: 0 }); await wait(200);
await open("Stays");
const close = async name => { const tab = await open(name); await wait(300); gBrowser.removeTab(tab); await wait(500); };
const shown = () => [S.now.name, gBrowser.selectedTab.label, gBrowser.visibleTabs.includes(gBrowser.selectedTab)];

await close("Oak");
SessionWindowUI.undoCloseTab(window); await wait(800);
is("in the same Space", shown(), ["Thesis", "Oak", true]);
gBrowser.removeTab(gBrowser.selectedTab); await wait(500);
S.switchTo(personal); await wait(300);
SessionWindowUI.undoCloseTab(window); await wait(800);
is("from another Space it opens that Space", shown(), ["Thesis", "Oak", true]);

gBrowser.removeTab(gBrowser.selectedTab); await wait(500);
S.switchTo(personal); await S.delete(thesis); await wait(500);
let back = null;
for (let i = 0; i < 3 && back?.label != "Oak"; i++) { back = SessionWindowUI.undoCloseTab(window); await wait(800); }
is("a tab whose Space is gone still shows, and the message says why",
  [...shown(), document.getElementById("sennit-message")?.textContent.includes("Its Space was deleted")], ["Personal", "Oak", true, true]);

// The only tab of a group takes the group with it, and brings it back.
const alone = await open("Ferry"); await wait(300);
gBrowser.addTabGroup([alone], { label: "Trips", color: "blue", insertBefore: alone }); await wait(300);
const was = alone.group.id;
gBrowser.removeTab(alone); await wait(600);
is("the group is gone with its only tab", gBrowser.tabGroups.some(g => g.id == was), false);
SessionWindowUI.undoCloseTab(window); await wait(800);
const { group } = gBrowser.selectedTab;
is("the tab comes back in its group", [gBrowser.selectedTab.label, group?.label, group?.color, group?.tabs.length], ["Ferry", "Trips", "blue", 1]);
is("under the same number", group.id, was);
group.label = "Ferries"; await wait(200); gBrowser.removeTab(gBrowser.selectedTab); await wait(600);
SessionWindowUI.undoCloseTab(window); await wait(800);
is("with the name it had last", gBrowser.selectedTab.group?.label, "Ferries");
gBrowser.ungroupTab(gBrowser.selectedTab); await wait(200); gBrowser.removeTab(gBrowser.selectedTab); await wait(600);
SessionWindowUI.undoCloseTab(window); await wait(800);
is("a tab that had left its group stays out", [gBrowser.selectedTab.label, gBrowser.selectedTab.group], ["Ferry", null]);
// A whole group that is reopened comes back once.
const two = [await open("Boat"), await open("Cabin")]; await wait(300);
const whole = gBrowser.addTabGroup(two, { label: "Lake", color: "green", insertBefore: two[0] }), { id } = whole; await wait(300);
await gBrowser.removeTabGroup(whole); await wait(800);
SessionStore.undoCloseTabGroup(window, id, window); await wait(1000);
is("a whole group comes back once", gBrowser.tabGroups.filter(g => g.label == "Lake").map(g => g.tabs.map(t => t.label)), [["Boat", "Cabin"]]);
