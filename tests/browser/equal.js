// LAY-05: every command of a tab is in its menu, in the same words, in each of the five modes. Moving one works without dragging.
const menu = document.getElementById("tabContextMenu"), move = document.getElementById("moveTabOptionsMenu");
const a = await open("Ash"), b = await open("Beech"), c = await open("Cedar"), d = await open("Date");
const entries = popup => [...popup.children].filter(e => !e.hidden && e.localName != "menuseparator");
const show = async tab => {
  const r = tab.getBoundingClientRect(), at = [r.left + r.width / 2, r.top + r.height / 2];
  for (const type of ["mousedown", "contextmenu"]) { synthesizeMouseEvent(type, ...at, { button: 2, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); }
  await until("the menu opens", () => menu.state == "open"); };
const hide = async () => { menu.hidePopup(); await until("the menu closes", () => menu.state == "closed"); };
const say = async (tab, label) => {
  await show(tab); move.openPopup(document.getElementById("context_moveTabOptions"), "end_before"); await until("Move opens", () => move.state == "open");
  const entry = entries(move).find(e => e.label.startsWith(label)); const off = !entry || entry.disabled; if (!off) { entry.doCommand(); } move.hidePopup(); await hide(); await wait(300); return !off;
};
const order = () => gBrowser.tabs.filter(t => [a, b, c, d].includes(t)).map(t => t.label[0]).join("");
const modes = { horizontal: {}, "horizontal, titles hidden": { compact: true, hide: "titles" }, vertical: { edge: "left" }, "vertical, titles hidden": { edge: "left", compact: true, hide: "titles" }, "one column": { edge: "left", address: "column" } };
let first;
for (const [name, mode] of Object.entries(modes)) {
  await layout(mode, 1280, 800); await show(c); const found = entries(menu).map(e => e.id || e.label).join(); await hide(); first ??= found;
  is(`${name}: the same menu`, found, first);
  for (const id of ["context_openANewTab", "context_duplicateTab", "context_toggleMuteTab", "context_pinTab", "sennit-pin-tab", "context_moveTabToNewGroup", "context_moveTabOptions", "context_selectAllTabs", "context_closeTab", "context_undoCloseTab"]) { is(`${name}: ${id}`, found.includes(id), true); }
}
await layout({ edge: "left" }, 1280, 800);
await show(c); const letters = entries(menu).filter(e => e.accessKey).map(e => [e.accessKey.toLowerCase(), e.label]); await hide();
is("each letter belongs to one command", letters.filter(([key], i) => letters.findIndex(l => l[0] == key) != i), [["m", "Close multiple tabs"]]); // Firefox's own, beside "Mute Tab"
is("moving has letters too", entries(move).map(e => e.accessKey), ["b", "a", "S", "E", "W"]);
is("before", [await say(c, "Move before"), order()], [true, "ACBD"]); is("after", [await say(c, "Move after"), order()], [true, "ABCD"]);
is("the last has nothing after it", [await say(d, "Move after"), order()], [false, "ABCD"]);
is("a tab that is not selected keeps the selection", gBrowser.selectedTab == c, false);
const group = gBrowser.addTabGroup([b, c], { label: "Trees", insertBefore: d }); await wait(300);
await say(a, "Move after"); is("into a group", [a.group == group, order()], [true, "ABCD"]);
await say(a, "Move before"); is("and out of it", [a.group?.label ?? null, order()], [null, "ABCD"]);
group.collapsed = true; await wait(200); await say(a, "Move after"); is("past a closed group", [a.group?.label ?? null, order()], [null, "BCAD"]); group.collapsed = false;
S.pin(d); await wait(300); is("a pinned tab is no neighbor", await say(a, "Move after"), false);
is("without a second window", await say(a, "Move to “"), false);
const other = OpenBrowserWindow(); await until("a second window", () => other.gBrowserInit?.delayedStartupFinished && other.gSennit?.spaces?.on); await wait(500);
const count = other.gBrowser.tabs.length; is("to the other window", await say(a, "Move to “"), true); await wait(800);
is("it is there and still itself", [other.gBrowser.tabs.some(t => t.label == "Ash"), gBrowser.tabs.some(t => t.label == "Ash"), other.gBrowser.tabs.length - count], [true, false, 1]);
other.close(); await wait(300);
