// FOC-04: up to four pages beside each other. A tab is dropped on a page or on another tab, and the address belongs to the page in front.
const X = gSennit.split, box = e => e.getBoundingClientRect(), strip = gBrowser.tabContainer, panels = gBrowser.tabpanels;
const panel = tab => gBrowser.getPanel(tab.linkedBrowser), names = tab => tab.splitview?.tabs.map(t => t.label) ?? null, words = () => document.getElementById("sennit-drag").textContent, said = () => document.querySelector("#sennit-message span")?.textContent;
const place = tab => { const a = box(panels), b = box(panel(tab)); return [b.left - a.left, b.top - a.top, b.width, b.height].map(Math.round); };
const middle = e => [box(e).x + box(e).width / 2, box(e).y + box(e).height / 2];
/** Drags a tab through Firefox's own code to a point, rests there and lets go. */
const drag = async (tab, [x, y], { drop = true, rest = 500 } = {}) => {
  const dataTransfer = new DataTransfer(), [x0, y0] = middle(tab);
  const send = (type, on, x, y) => on.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, composed: true, dataTransfer, clientX: x, clientY: y, screenX: x + window.mozInnerScreenX, screenY: y + window.mozInnerScreenY }));
  const at = (x, y) => document.elementsFromPoint(x, y).find(e => e != tab && !tab.contains(e)) ?? strip;
  window.dispatchEvent(new MouseEvent("mousedown", { screenX: x0, screenY: y0 })); send("dragstart", tab, x0, y0); await wait(60);
  for (let n = 1; n <= 8; n++) { const [px, py] = [x0 + (x - x0) * n / 8, y0 + (y - y0) * n / 8]; send("dragover", at(px, py), px, py); await wait(30); }
  for (let n = 0; n < rest / 50; n++) { send("dragover", at(x, y), x, y); await wait(50); }
  const shown = { words: words(), land: !!document.querySelector(".sennit-land")?.checkVisibility() };
  if (drop) send("drop", at(x, y), x, y);
  send("dragend", tab, x, y); await wait(500); return shown;
};
const side = (tab, x, y) => { const b = box(panel(tab)); return [b.left + b.width * x, b.top + b.height * y]; };
const clear = async () => { gBrowser.removeTabs(S.tabs.filter(t => !t.pinned)); await wait(300); };

for (const edge of ["left", "top"]) {
  await layout({ edge }, 1280, 800);
  const [ash, beech, cedar, date, elder] = [await open("Ash"), await open("Beech"), await open("Cedar"), await open("Date"), await open("Elder")];
  gBrowser.selectedTab = ash; await wait(300);
  // On the page
  let did = await drag(beech, side(ash, 0.8, 0.5)); is(`${edge}: it says where the page goes`, did, { words: "Show beside it", land: true }); is(`${edge}: right of the page`, names(ash), ["Ash", "Beech"]);
  const wide = box(panels).width; is(`${edge}: two halves, 8 px apart`, [place(ash), place(beech)], [[0, 0, (wide - 8) / 2, box(panels).height], [(wide + 8) / 2, 0, (wide - 8) / 2, box(panels).height]].map(p => p.map(Math.round)));
  is(`${edge}: the new page is in front, and the address is its own`, [gBrowser.selectedTab.label, gBrowser.currentURI.filePath], ["Beech", "/Beech"]); is(`${edge}: no tab stays where the drag pushed it`, gBrowser.visibleTabs.filter(t => t.style.transform).length, 0); is(`${edge}: both tabs lie in one row`, box(ash).top, box(beech).top); await picture(`split-two-${edge}`);
  did = await drag(cedar, side(ash, 0.2, 0.5)); is(`${edge}: left of the first`, names(ash), ["Cedar", "Ash", "Beech"]);
  // On a tab
  did = await drag(date, middle(beech), { rest: 900 }); is(`${edge}: a tab on a tab`, [did.words, names(ash)?.length, names(ash)?.includes("Date"), gBrowser.tabGroups.length], ["Open side by side", 4, true, 0]); await picture(`split-four-${edge}`);
  did = await drag(elder, side(ash, 0.8, 0.5)); is(`${edge}: no fifth page, and the tab stays in the window`, [did.words, names(ash).length, !!elder.splitview, elder.isConnected, [...Services.wm.getEnumerator("navigator:browser")].length], ["Four pages at most", 4, false, true, 1]);
  did = await drag(elder, middle(beech)); is(`${edge}: also not on a tab`, [did.words, names(ash).length, elder.splitview], ["Four pages at most", 4, null]);
  await clear();
}

// Every arrangement, and its lines
await layout({ edge: "left" }, 1280, 800); let tabs = []; for (const name of ["Ash", "Beech", "Cedar", "Date"]) tabs.push(await open(name));
X.join(tabs.slice(1), tabs[0], { way: "grid" }); gBrowser.selectedTab = tabs[0]; await wait(400);
const [w, t] = [box(panels).width, box(panels).height], near = (got, want) => got.every((v, i) => Math.abs(v - want[i]) <= 1);
is("a grid of four", near(place(tabs[3]), [(w + 8) / 2, (t + 8) / 2, (w - 8) / 2, (t - 8) / 2]), true); X.arrange("rows"); await wait(300); is("one above the other", tabs.every((tab, i) => near(place(tab), [0, i * (t + 8) / 4, w, (t - 24) / 4])), true); await picture("split-rows");
X.arrange("columns"); await wait(300); is("side by side", tabs.every((tab, i) => near(place(tab), [i * (w + 8) / 4, 0, (w - 24) / 4, t])), true); const lines = () => [...document.querySelectorAll(".sennit-split-line")].filter(e => e.checkVisibility()); is("three lines", lines().map(e => [e.getAttribute("role"), Math.round(box(e).width)]), Array(3).fill(["separator", 8]));
lines()[0].focus(); const before = place(tabs[0])[2]; for (let n = 0; n < 3; n++) lines()[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); lines()[0].dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowRight", bubbles: true })); await wait(200); is("the keyboard moves a line until a page has 240 px", place(tabs[0])[2] > before && near([place(tabs[1])[2]], [240]) && near([place(tabs[3])[2]], [(w - 24) / 4]), true);
lines()[0].dispatchEvent(new MouseEvent("dblclick", { bubbles: true })); await wait(200); is("a double click makes them equal", Math.abs(place(tabs[0])[2] - before) <= 1, true);
// Closing one, taking one out, one alone
gBrowser.selectedTab = tabs[1]; await wait(200); gBrowser.removeTab(tabs[1]); await wait(500); is("the others move together", [names(tabs[0]), near(place(tabs[3]), [2 * (w + 8) / 3, 0, (w - 16) / 3, t]), !!gBrowser.selectedTab.splitview], [["Ash", "Cedar", "Date"], true, true]);
X.leave(tabs[2]); await wait(400); is("one is taken out", [names(tabs[0]), tabs[2].splitview], [["Ash", "Date"], null]); gBrowser.selectedTab = tabs[2]; await wait(400); is("and is seen alone", [near(place(tabs[2]), [0, 0, w, t]), panel(tabs[2]).checkVisibility({ visibilityProperty: true }), lines().length], [true, true, 0]);
gBrowser.selectedTab = tabs[0]; await wait(400); is("the pair is there again", near(place(tabs[3]), [(w + 8) / 2, 0, (w - 8) / 2, t]), true); X.alone(tabs[3]); await wait(400); is("one alone", [tabs[0].splitview, gBrowser.selectedTab.label, near(place(tabs[3]), [0, 0, w, t]), said()], [null, "Date", true, "Date is shown alone"]);
document.querySelector("#sennit-message button").click(); await wait(400); is("and back", names(tabs[0]), ["Ash", "Date"]);
// The tools come when the pointer reaches the top of a page, and work by keyboard
const tools = tab => panel(tab).querySelector(".sennit-split-tools"); is("the tools wait", getComputedStyle(tools(tabs[0])).opacity, "0"); tools(tabs[0]).querySelector("button").focus(); await until("the keyboard shows them", () => getComputedStyle(tools(tabs[0])).opacity == "1"); is("what a page can do", [...tools(tabs[0]).querySelectorAll("button")].map(b => b.getAttribute("aria-label")), ["Move Ash to another place", "Show one above the other", "Show Ash alone", "Close Ash"]);
tools(tabs[0]).querySelector("button").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); await wait(400); is("the arrow keys swap", names(tabs[0]), ["Date", "Ash"]);
// Narrow: one page at a time
const fir = await open("Fern"); X.join([fir], tabs[0]); gBrowser.selectedTab = fir; await wait(300); const seen = () => { const { x, y } = box(panels), shown = new Set(); for (let at = 5; at < box(panels).width; at += 40) shown.add(document.elementFromPoint(x + at, y + 200)?.closest(".browserSidebarContainer")); return [fir, tabs[0], tabs[3]].map(t => shown.has(panel(t))); }; is("three with room", seen(), [true, true, true]);
await layout({ edge: "left", compact: false }, 640, 700); is("a narrow window shows the page in front", [seen(), Math.round(box(panel(fir)).width) == Math.round(box(panels).width), lines().length], [[true, false, false], true, 0]); await picture("split-narrow"); gBrowser.selectedTab = tabs[0]; await wait(300); is("its tab brings another one", seen(), [false, true, false]);
await layout({ edge: "left" }, 1280, 800); is("with room all are back", [seen(), lines().length], [[true, true, true], 2]);
await clear();

// What cannot stand beside another page
tabs = [await open("Fir"), await open("Gorse"), await open("Hazel")]; gBrowser.pinTab(tabs[0]); await wait(300); gBrowser.selectedTab = tabs[1]; await wait(200);
is("an Essential stays an Essential", [X.join([tabs[0]], tabs[1]), tabs[0].pinned, !!tabs[1].splitview], [false, true, false]); gBrowser.selectedTab = tabs[0]; await wait(200); let did = await drag(tabs[2], side(tabs[0], 0.8, 0.5)); is("and takes no page beside it", [did.words, !!tabs[2].splitview, tabs[2].isConnected], ["Essentials stand alone", false, true]);
gBrowser.selectedTab = tabs[1]; await wait(200); did = await drag(tabs[2], side(tabs[1], 0.8, 0.5), { drop: false }); is("without letting go nothing changes", [names(tabs[1]), words(), !!document.querySelector(".sennit-land")?.checkVisibility()], [null, "", false]);
// The tab in front is dragged: the page used before it takes it.
gBrowser.selectedTab = tabs[1]; await wait(200); gBrowser.selectedTab = tabs[2]; await wait(200); await drag(tabs[2], side(tabs[2], 0.8, 0.5)); is("the tab in front goes beside the one before it", names(tabs[2]), ["Gorse", "Hazel"]);
gBrowser.unpinTab(tabs[0]); await clear();

// A hand is never exact. Under a split view, from below and from above, short of the middle and past it, and between two tabs.
for (const edge of ["left", "top"]) {
  await layout({ edge }, 1280, 800); const row = edge == "left" ? "y" : "x", up = [await open("Up"), await open("Vetch")]; X.join([up[1]], up[0]); const [oak, pine, rowan] = [await open("Oak"), await open("Pine"), await open("Rowan")];
  const length = () => Math.abs(middle(pine)[+(row == "y")] - middle(oak)[+(row == "y")]), off = part => { const m = middle(pine); m[+(row == "y")] += part * length(); return m; };
  for (const [from, name] of [[rowan, "from behind"], [oak, "from before"]]) for (const part of [-0.2, 0, 0.2]) {
    gBrowser.selectedTab = up[0]; await wait(200); const did = await drag(from, off(part), { rest: 700 }); is(`${edge}, ${name}, ${part} off the middle`, [did.words, names(pine)?.length], ["Open side by side", 2]); if (pine.splitview) X.apart(pine.splitview); gBrowser.moveTabToEnd(oak); gBrowser.moveTabToEnd(pine); gBrowser.moveTabToEnd(rowan); await wait(300);
  }
  const did = await drag(rowan, off(-0.5), { rest: 700 }); is(`${edge}, between two`, [did.words, names(pine), gBrowser.visibleTabs.map(t => t.label).slice(-3)], ["", null, ["Oak", "Rowan", "Pine"]]); await clear();
}
await layout({ edge: "left" }, 1280, 800);

// A pin keeps its place in the list of pins
tabs = [await open("Ivy"), await open("Juniper"), await open("Kale")]; S.pin(tabs[0]); S.pin(tabs[1]); await wait(300); const pins = () => Spaces.get(S.now.id).pins.map(p => p.title); is("two pins", pins(), ["Ivy", "Juniper"]);
X.join([tabs[2]], tabs[0]); gBrowser.selectedTab = tabs[2]; await wait(500); is("a pin stands beside a page", [names(tabs[0]), pins(), S.describe(tabs[0]).pin], [["Ivy", "Kale"], ["Ivy", "Juniper"], true]); X.alone(tabs[2]); await wait(500); is("and goes back to its place", [gBrowser.visibleTabs.map(t => t.label), pins()], [["Ivy", "Juniper", "Kale"], ["Ivy", "Juniper"]]);
for (const tab of tabs) { if (S.describe(tab).pin) S.unpin(tab); } await clear();

// In a group, and several at once
tabs = [await open("Larch"), await open("Maple"), await open("Nettle"), await open("Oak")]; const group = gBrowser.addTabGroup([tabs[0], tabs[1]], { insertBefore: tabs[0] }); await wait(300); X.join([tabs[2]], tabs[0]); await wait(400); is("a page joins one in a group", [names(tabs[0]), tabs[2].group == group, tabs[1].group == group], [["Larch", "Nettle"], true, true]); await clear();
tabs = [await open("Pine"), await open("Quince"), await open("Rowan")]; gBrowser.selectedTab = tabs[0]; gBrowser.selectedTabs = tabs; await wait(200); X.join(tabs.slice(1), tabs[0]); await wait(400); is("several tabs at once", names(tabs[0]), ["Pine", "Quince", "Rowan"]); await clear();

// A page that is not in front asks. The question waits until its page is in front.
tabs = [await open("Sage"), await open("Thyme")]; X.join([tabs[1]], tabs[0]); gBrowser.selectedTab = tabs[0]; await wait(500);
window.PopupNotifications.show(tabs[1].linkedBrowser, "geolocation", "Thyme asks", "geo-notification-icon", { label: "Allow", accessKey: "a", callback() {} }, [{ label: "Block", accessKey: "b", callback() {} }], { persistent: true });
await wait(400); const asks = () => panel(tabs[1]).querySelector(".sennit-split-asks"); is("nothing opens over the wrong address", [window.PopupNotifications.isPanelOpen, asks()?.textContent], [false, "Asks for your location"]); await picture("split-asks"); asks()?.click(); await until("its question opens", () => window.PopupNotifications.isPanelOpen); is("now its address is shown", [gBrowser.currentURI.filePath, !!asks()], ["/Thyme", false]);
window.PopupNotifications.panel.hidePopup(); await clear();
