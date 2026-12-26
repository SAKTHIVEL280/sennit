// SPC-04: the entries of a tab's menu for Essentials, used through the menu itself, with one window and with two.
const menu = document.getElementById("tabContextMenu"), said = () => document.getElementById("sennit-message")?.textContent ?? "";
const choose = async (tab, id) => {
  let press; tab.addEventListener("contextmenu", e => { press = e; e.preventDefault(); e.stopPropagation(); }, { once: true, capture: true }); tab.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
  menu.openPopup(tab, { position: "after_start", isContextMenu: true, triggerEvent: press }); await until("the menu opens", () => menu.state == "open");
  is(`the menu is for ${tab.label}`, TabContextMenu.contextTab == tab, true); menu.activateItem(document.getElementById(id)); await until("the menu closes", () => menu.state == "closed"); await wait(500);
};
await layout({ edge: "left" }, 1280, 800);
const names = ["Rake", "Spade", "Hose", "Barrow", "Trowel"], tabs = []; for (const n of names) tabs.push(await open(n)); await open("Start");
for (const tab of tabs) await choose(tab, "context_pinTab");
is("five Essentials", tabs.map(t => t.pinned), names.map(() => true));
await choose(tabs[3], "context_unpinTab"); is("one window: it is removed, and that is said", [tabs[3].pinned, said().includes("Removed from Essentials")], [false, true]);
const other = OpenBrowserWindow(); await until("the second window is ready", () => other.gSennit?.spaces?.on); await wait(1200); window.focus(); await wait(300);
await choose(tabs[2], "context_unpinTab"); is("two windows: it is removed, and that is said", [tabs[2].pinned, said().includes("Removed from Essentials")], [false, true]);
gBrowser.discardBrowser(tabs[1], true); await wait(300); await choose(tabs[1], "context_unpinTab"); is("one that sleeps too", [tabs[1].pinned, said().includes("Removed from Essentials")], [false, true]);
other.close(); await wait(400);
await choose(tabs[1], "context_pinTab"); document.querySelector("#sennit-message button").click(); await wait(500); is("Undo of Add takes it out again", tabs[1].pinned, false);
// What cannot be an Essential stays where it was.
{ const order = () => gBrowser.visibleTabs.filter(t => !t.pinned).map(t => t.label), own = gBrowser.addTrustedTab("about:license"); await open("Last"); await wait(600); const before = order(), at = before.indexOf(own.label);
  is("it stands between others", at > 0 && at < before.length - 1, true); await choose(own, "context_pinTab"); is("refused with a reason", [own.pinned, said().includes("Only web pages can be Essentials")], [false, true]); is("and it stays in its place", order(), before); 
  // Dragged onto the Essentials, Firefox pins it and then moves it beside the tab it was let go over.
  gBrowser.pinTab(own); gBrowser.moveTabsBefore([own], gBrowser.visibleTabs.find(t => !t.pinned), gBrowser.TabMetrics.userTriggeredContext(gBrowser.TabMetrics.METRIC_SOURCE.DRAG_AND_DROP)); await wait(500);
  is("dropped there it is refused and goes back too", [own.pinned, order()], [false, before]); }
