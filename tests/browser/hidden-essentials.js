// SPC-04: Essentials of other logins are pinned and hidden. Firefox counted them as if they stood in the row,
// so everything that is placed or dragged in another Space went too far.
const row = () => gBrowser.visibleTabs.filter(t => !t.pinned).map(t => t.label).join(" ");
for (const name of ["One", "Two", "Three", "Four", "Five"]) { gBrowser.pinTab(await open(name)); }
const userContextId = ContextualIdentityService.create("Club", "tree", "green").userContextId;
S.create({ name: "Plot", icon: "school", color: "leaf", container: userContextId }); await wait(300);
gBrowser.pinTab(await open("Own", { userContextId })); await wait(300);
const [ash, beech, cedar, date] = [await open("Ash", { userContextId }), await open("Beech", { userContextId }), await open("Cedar", { userContextId }), await open("Date", { userContextId })];
is("five Essentials of other logins do not show, its own does", [gBrowser.pinnedTabCount, gBrowser.visibleTabs.length, row()], [6, 5, "Ash Beech Cedar Date"]);
gBrowser.selectedTab = ash; await wait(300);

const copy = gBrowser.duplicateTab(ash, true); await wait(900);
is("a copy stands beside its tab", row(), "Ash Ash Beech Cedar Date"); gBrowser.removeTab(copy, { animate: false }); await wait(300);
const link = gBrowser.addTrustedTab("http://127.0.0.1:8765/Link?teal", { relatedToCurrent: true, ownerTab: ash }); await wait(900);
is("and so does a link", row(), "Ash Link Beech Cedar Date"); gBrowser.removeTab(link, { animate: false }); await wait(300);

const menu = document.getElementById("tabContextMenu"), start = document.getElementById("context_moveToStart");
for (const [tab, off] of [[ash, true], [beech, false]]) {
  const { x, y } = tab.getBoundingClientRect();
  for (const type of ["mousedown", "contextmenu"]) { synthesizeMouseEvent(type, x + 30, y + 12, { button: 2, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); }
  await until("the menu opens", () => menu.state == "open"); is(`"Move to start" for ${tab.label}`, start.disabled, off); menu.hidePopup(); await wait(300);
}

// Dragging the last tab over the first moves the others aside
for (const [name, where] of [["column", { edge: "left", address: "column" }], ["row", { edge: "top" }]]) {
  await layout(where, 1300, 800); await wait(400);
  const data = new DataTransfer(), to = ash.getBoundingClientRect(), from = date.getBoundingClientRect();
  const fire = (type, on, { x, y }) => on.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data, clientX: x + 30, clientY: y + 6, screenX: window.mozInnerScreenX + x + 30, screenY: window.mozInnerScreenY + y + 6 }));
  fire("dragstart", date, from); await wait(100);
  for (const part of [0.3, 0.6, 0.9, 1]) { fire("dragover", gBrowser.tabContainer, { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part }); await wait(150); }
  is(`${name}: the first tab makes room`, date._dragData?.dropElement?.label, "Ash"); await picture(`drag-${name}`);
  fire("dragend", date, to); await wait(400);
}
