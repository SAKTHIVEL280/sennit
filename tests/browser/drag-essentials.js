// SPC-05: a tab goes to the place among the Essentials where it is let go, a line shows that place, and it settles there from the pointer.
const labels = () => gBrowser.visibleTabs.map(t => t.label), box = e => e.getBoundingClientRect(), middle = e => [box(e).x + box(e).width / 2, box(e).y + box(e).height / 2];
const strip = gBrowser.tabContainer, mark = () => document.getElementById("sennit-drop-place"), essentials = () => gBrowser.visibleTabs.filter(t => t.pinned).map(t => t.label);
/** A whole drag through Firefox's own code: dragstart on the tab, dragover on the way, and drop. */
const drag = async (tab, [x, y], { drop = true, name } = {}) => {
  const dataTransfer = new DataTransfer(), [x0, y0] = middle(tab);
  const send = (type, on, x, y) => on.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, composed: true, dataTransfer, clientX: x, clientY: y, screenX: x + window.mozInnerScreenX, screenY: y + window.mozInnerScreenY }));
  const at = (x, y) => document.elementsFromPoint(x, y).find(e => e != tab && !tab.contains(e) && strip.contains(e)) ?? strip;
  window.dispatchEvent(new MouseEvent("mousedown", { screenX: x0, screenY: y0 })); send("dragstart", tab, x0, y0);
  for (let n = 1; n <= 8; n++) { const [px, py] = [x0 + (x - x0) * n / 8, y0 + (y - y0) * n / 8]; send("dragover", at(px, py), px, py); await wait(40); }
  await wait(300); if (name) await picture(name);
  const shown = { line: mark() && !mark().hidden ? box(mark()) : null, words: document.getElementById("sennit-drag").textContent };
  if (drop) send("drop", at(x, y), x, y); else send("dragleave", strip, -9, -9);
  const moves = []; for (let n = 0; n < 4; n++) { await new Promise(requestAnimationFrame); moves.push(...tab.getAnimations().map(a => a.effect.getKeyframes()[0].transform)); }
  send("dragend", tab, x, y); await wait(500); return { ...shown, moves: moves.filter(Boolean) };
};
Services.prefs.setIntPref("ui.prefersReducedMotion", 0);
for (const edge of ["left", "top"]) {
  await layout({ edge }, 1280, 800); const tabs = {}; for (const name of ["Ash", "Beech", "Cedar", "Date", "Elder"]) tabs[name] = await open(name);
  for (const name of ["Ash", "Beech", "Cedar"]) { gBrowser.pinTab(tabs[name]); await wait(150); } gBrowser.selectedTab = tabs.Elder; await wait(300);
  const between = (a, b) => [(box(tabs[a]).right + box(tabs[b]).left) / 2, middle(tabs[a])[1]];
  const there = between("Ash", "Beech")[0], did = await drag(tabs.Elder, between("Ash", "Beech"), { name: `drag-essential-${edge}` });
  is(`${edge}: it says what will happen`, did.words, "Add to Essentials"); is(`${edge}: it lands where it was let go`, essentials(), ["Ash", "Elder", "Beech", "Cedar"]);
  is(`${edge}: a line stood there`, !!did.line && Math.abs(did.line.x + did.line.width / 2 - there) < 2, true); is(`${edge}: it settles from the pointer`, did.moves.length > 0, true); await picture(`drag-essential-after-${edge}`);
  const out = await drag(tabs.Beech, [middle(tabs.Date)[0] - 8, middle(tabs.Date)[1] - 6], { name: `drag-essential-out-${edge}` }); is(`${edge}: out of the Essentials`, [out.words, essentials(), !!out.line, out.moves.length > 0], ["Remove from Essentials", ["Ash", "Elder", "Cedar"], true, true]);
  await drag(tabs.Ash, [middle(tabs.Date)[0] + (edge == "left" ? 0 : 40), middle(tabs.Date)[1] + 10]); is(`${edge}: below the tab it was let go under`, labels().slice(2), ["Beech", "Date", "Ash"]); await drag(tabs.Ash, [box(tabs.Elder).x + 4, middle(tabs.Elder)[1]]);
  await drag(tabs.Date, [box(tabs.Cedar).right - 3, middle(tabs.Cedar)[1]]); is(`${edge}: after the last one`, essentials(), ["Ash", "Elder", "Cedar", "Date"]);
  await drag(tabs.Date, middle(tabs.Ash)); is(`${edge}: they also change places`, essentials()[0], "Date");
  for (const tab of Object.values(tabs)) { if (tab.pinned) gBrowser.unpinTab(tab); gBrowser.removeTab(tab); } await wait(400);
}
// Two rows: the end of the first one is not the start of the second.
await layout({ edge: "left" }, 1280, 800); const many = {}; for (const name of ["A", "B", "C", "D", "E", "F", "G", "H", "Oak", "Fir"]) many[name] = await open(name);
for (const name of "ABCDEFGH") { gBrowser.pinTab(many[name]); await wait(100); } await wait(300);
const rows = Map.groupBy([..."ABCDEFGH"], name => box(many[name]).top), first = [...rows.values()][0].at(-1), second = [...rows.values()][1]; is("there are two rows", rows.size, 2);
const end = await drag(many.Oak, [box(many[first]).right - 4, middle(many[first])[1]], { name: "drag-essential-rows" }); is("the end of a row", [Math.abs(end.line.top - 8) < 8, essentials().indexOf("Oak")], [true, essentials().indexOf(first) + 1]);
const last = await drag(many.Fir, middle(many.H).map((at, i) => at + (i ? 0 : 6))); is("after the last one of the second", [last.line.top > end.line.top + 20, essentials().at(-1)], [true, "Fir"]);
// The label of a group is no tab
const group = gBrowser.addTabGroup([await open("Grouped")], { insertBefore: null }); await wait(400); const label = await drag(group.labelElement, middle(many.B)); is("a group gets no line", [label.line, essentials().length], [null, 10]);
Services.prefs.setIntPref("ui.prefersReducedMotion", 1);
