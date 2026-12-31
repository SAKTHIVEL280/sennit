// FOC-04, the worst cases: names, narrow pages, Peek, full screen, the find bar, right to left, contrast, a second window. Look at the pictures too.
const X = gSennit.split, box = e => e.getBoundingClientRect(), panels = gBrowser.tabpanels, panel = tab => gBrowser.getPanel(tab.linkedBrowser);
const names = tab => tab.splitview?.tabs.map(t => t.label) ?? null, tools = tab => panel(tab).querySelector(".sennit-split-tools");
const clear = async () => { gBrowser.removeTabs(S.tabs.filter(t => !t.pinned)); await wait(300); };
/** Which pages can be seen, measured on the screen. */
const seen = tabs => { const { x, y, width, height } = box(panels), shown = new Set(); for (let a = 6; a < width; a += 30) for (let b = 100; b < height; b += 60) shown.add(document.elementFromPoint(x + a, y + b)?.closest(".browserSidebarContainer")); return tabs.map(t => shown.has(panel(t))); };
const inside = (what, e, frame) => { const [a, b] = [box(e), box(frame)]; is(`${what} stays inside`, a.left >= b.left - 0.5 && a.right <= b.right + 0.5 && a.width > 0, true); };

const strip = gBrowser.tabContainer, words = () => document.getElementById("sennit-drag").textContent, middle = e => [box(e).x + box(e).width / 2, box(e).y + box(e).height / 2];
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

await layout({ edge: "left" }, 1280, 800);
let tabs = []; for (const name of ["Donaudampfschifffahrtsgesellschaftskapitänswitwe-Rente-Antragsformular", "x", "مراجعة الميزانية السنوية للمكتب الرئيسي", "<b>(1,284)</b> Inbox & bartholomew.fitzgerald@northwind-industries-holdings.example.com"]) tabs.push(await open(name));
X.join(tabs.slice(1), tabs[0]); gBrowser.selectedTab = tabs[0]; await wait(400);
const ask = (tab, id) => PopupNotifications.show(tab.linkedBrowser, id, "asks", "geo-notification-icon", { label: "Allow", accessKey: "a", callback() {} }, [{ label: "Block", accessKey: "b", callback() {} }], { persistent: true });
ask(tabs[1], "webRTC-shareDevices"); ask(tabs[2], "something-new"); await wait(300);
for (const tab of tabs) { inside(`the tools of ${tab.label.slice(0, 8)}`, tools(tab), panel(tab)); tools(tab).toggleAttribute("near", true); const asks = panel(tab).querySelector(".sennit-split-asks"); if (asks) { inside("the question", asks, panel(tab)); is("and is one line", Math.round(box(asks).height), 36); } }
is("each question has words", tabs.map(t => panel(t).querySelector(".sennit-split-asks")?.textContent ?? ""), ["", "Asks for the camera or microphone", "Has a question", ""]);
is("a name is text, never markup", [tools(tabs[3]).querySelector("b"), tools(tabs[3]).lastChild.getAttribute("aria-label").startsWith("Close <b>(1,284)</b>")], [null, true]);
await wait(200); await picture("split-worst"); PopupNotifications.getNotification("webRTC-shareDevices", tabs[1].linkedBrowser).remove(); await wait(200); is("a question that is taken back is gone", !!panel(tabs[1]).querySelector(".sennit-split-asks"), false);
PopupNotifications.getNotification("something-new", tabs[2].linkedBrowser)?.remove();
is("icons of the same width", new Set(tabs.map(t => Math.round(box(t).width))).size, 1); is("each tab keeps its name for a screen reader", tabs[2].getAttribute("aria-label"), `${tabs[2].label}, page 3 of 4 in split view`);
// Sound in a small tab: its sign stays
tabs[1].toggleAttribute("soundplaying", true); await wait(200); inside("a tab with sound", tabs[1].querySelector(".tab-content"), tabs[1]); await picture("split-sound"); tabs[1].removeAttribute("soundplaying");
// The find bar belongs to the page in front and fits
const find = await gBrowser.getFindBar(tabs[0]); find.startFind(0); await wait(400); inside("the find bar", find, panel(tabs[0])); is("in one page only", panels.querySelectorAll("findbar:not([hidden])").length, 1); await picture("split-find"); find.close(); await wait(300);
// Zoom belongs to one page
FullZoom.enlarge(); await until("zoom", () => tabs[0].linkedBrowser.fullZoom > 1); is("the others keep their size", tabs[1].linkedBrowser.fullZoom, 1); FullZoom.reset(); await wait(200);
await clear();

// Peek over one of the pages: both stay in view under it, and both are back after it
tabs = [await open("Ash"), await open("Beech"), await open("Cedar")]; X.join([tabs[1]], tabs[0]); gBrowser.selectedTab = tabs[0]; await wait(400); gSennit.peek.next = tabs[0]; const over = gBrowser.addTrustedTab(url("Peeked")); await until("Peek", () => gSennit.peek.shown); await wait(500); await picture("split-peek");
const shows = tab => { const p = panel(tab), { width, height } = box(p); return width > 100 && height > 100 && p.checkVisibility({ visibilityProperty: true }); }; is("the pages stay under Peek", [shows(tabs[0]), shows(tabs[1]), shows(over)], [true, true, true]); is("and both are out of reach", tabs.slice(0, 2).map(t => panel(t).getAttribute("aria-hidden")), ["true", "true"]); is("both are still drawn, and their row stays as it was", [tabs.slice(0, 2).map(t => t.linkedBrowser.docShellIsActive), tabs[0].splitview.hasActiveTab], [[true, true], true]);
gSennit.peek.bar.querySelector(".sennit-peek-beside").click(); await wait(500); is("Open beside this page", [names(tabs[0]), gBrowser.selectedTab == over, gSennit.peek.shown], [["Ash", "Peeked", "Beech"], true, null]);
X.leave(over); await wait(200); gBrowser.removeTab(over); gBrowser.selectedTab = tabs[0]; await wait(300); gSennit.peek.next = tabs[0]; gBrowser.addTrustedTab(url("Again")); await until("Peek", () => gSennit.peek.shown); await wait(300); await gSennit.peek.close(); await wait(500); is("closed, both are there", seen([tabs[0], tabs[1]]), [true, true]);
gSennit.peek.next = tabs[0]; gBrowser.addTrustedTab(url("Third")); await until("Peek", () => gSennit.peek.shown); await wait(300); gBrowser.selectedTab = tabs[2]; await wait(500); is("another tab covers all of them", [seen(tabs), panel(tabs[1]).hasAttribute("aria-hidden"), tabs[1].linkedBrowser.docShellIsActive, tabs[1].splitview.hasActiveTab], [[false, false, true], false, false, false]); gBrowser.selectedTab = tabs[0]; await wait(400); await gSennit.peek.close(); await wait(400);
gBrowser.selectedTab = tabs[0]; await wait(300); gSennit.peek.next = tabs[0]; const fourth = gBrowser.addTrustedTab(url("Fourth")); await until("Peek", () => gSennit.peek.shown); await wait(400); gSennit.peek.toTab(); await wait(500); is("Open as a tab shows it alone", [seen([...tabs.slice(0, 2), fourth]), tabs[0].splitview.hasActiveTab, panels.hasAttribute("sennit-split"), tabs[1].linkedBrowser.docShellIsActive], [[false, false, true], false, false, false]); gBrowser.removeTab(fourth); await wait(300);
// Home and another Space leave nothing behind, and coming back brings both
gBrowser.selectedTab = tabs[0]; await wait(300); const first = S.now, second = S.create({ name: "Plot", icon: "school", color: "leaf", container: 0 }); await wait(500); is("nothing stays over another Space", [document.getElementById("sennit-split").checkVisibility(), panels.hasAttribute("sennit-split")], [false, false]); S.switchTo(first); await wait(500); is("both are back", seen([tabs[0], tabs[1]]), [true, true]); S.delete && Spaces.change(d => d.spaces.splice(d.spaces.findIndex(s => s.id == second.id), 1));
// Full screen shows one page, and all return
gBrowser.selectedTab = tabs[0]; await wait(200); document.documentElement.toggleAttribute("inDOMFullscreen", true); await wait(200); const full = box(panel(tabs[0])); is("a film fills the area", [Math.round(full.width) == Math.round(box(panels).width), document.getElementById("sennit-split").checkVisibility()], [true, false]); document.documentElement.removeAttribute("inDOMFullscreen"); await wait(200); is("and gives it back", seen([tabs[0], tabs[1]]), [true, true]);
// A page that crashes or closes by itself
gBrowser.removeTab(tabs[1]); await wait(400); is("one page left is an ordinary tab", [tabs[0].splitview, seen([tabs[0]]), panels.querySelectorAll(".sennit-split-tools").length], [null, [true], 0]);

// Closing them all with Firefox's command never closes a page that was taken out
tabs = [tabs[0], await open("Fern"), await open("Gorse"), await open("Hazel")]; X.join(tabs.slice(1), tabs[0]); await wait(200); X.leave(tabs[2]); await wait(200); tabs[0].splitview.close(); await wait(400); is("the one taken out stays", tabs.map(t => t.isConnected && !t.closing), [false, false, true, false]); await clear();

// Right to left and a contrast theme
tabs = [await open("Ivy"), await open("Juniper"), await open("Kale")]; X.join(tabs.slice(1), tabs[0], { way: "grid" }); gBrowser.selectedTab = tabs[1]; await wait(300);
Services.prefs.setStringPref("intl.l10n.pseudo", "bidi"); await wait(200); await wait(400); is("the first page is on the right", box(panel(tabs[0])).left > box(panel(tabs[1])).left, true); tabs.forEach(t => inside("tools", tools(t), panel(t))); await picture("split-rtl"); Services.prefs.clearUserPref("intl.l10n.pseudo"); await wait(300);
Services.prefs.setIntPref("ui.useAccessibilityTheme", 1); Services.prefs.setIntPref("browser.display.document_color_use", 2); await wait(400); tools(tabs[0]).toggleAttribute("near", true); await wait(200); await picture("split-contrast"); Services.prefs.clearUserPref("ui.useAccessibilityTheme"); Services.prefs.clearUserPref("browser.display.document_color_use"); await wait(300);
// Quick changes
for (let n = 0; n < 30; n++) gBrowser.selectedTab = tabs[n % 3]; await wait(400); is("quick changes end well", [seen(tabs), panels.querySelectorAll(".sennit-split-tools").length], [[true, true, true], 3]);
for (let n = 0; n < 6; n++) { X.arrange(["rows", "columns", "grid"][n % 3]); } await wait(300); is("and so do quick arrangements", [X.read(tabs[0].splitview).way, seen(tabs)], ["grid", [true, true, true]]);

// A tab of another window comes over
const other = OpenBrowserWindow(); await new Promise(done => other.addEventListener("load", done, { once: true })); await until("the other window", () => other.gBrowserInit?.delayedStartupFinished); const far = other.gBrowser.addTrustedTab(url("Larch")); await until("Larch", () => far.label == "Larch"); X.join([far], tabs[0]); await wait(600);
is("a tab of another window", names(tabs[0]), ["Ivy", "Juniper", "Kale", "Larch"]); is("it belongs to this Space", tabs[0].splitview.tabs.map(t => S.describe(t).space == S.now.id), [true, true, true, true]); other.close(); await wait(300);

// Dragging: a rest and Escape, a tab that sleeps, Home in front, a tab on itself
{
  const [oak, pine, rowan] = [await open("Oak"), await open("Pine"), await open("Rowan")], land = () => document.querySelector(".sennit-land").checkVisibility(); gBrowser.selectedTab = oak; await wait(300);
  await drag(pine, side(oak, 0.8, 0.5), { drop: false }); /* Pressing a tab brings it to the front, as always. */ is("Escape leaves everything", [names(oak), land(), words(), gBrowser.selectedTab.label, [...Services.wm.getEnumerator("navigator:browser")].length], [null, false, "", "Pine", 1]);
  await drag(oak, side(oak, 0.8, 0.5), { drop: false }); is("also with the tab in front", [names(oak), gBrowser.selectedTab == oak], [null, true]);
  gBrowser.discardBrowser(rowan, true); await wait(300); is("it sleeps", rowan.hasAttribute("pending"), true); await drag(rowan, middle(pine), { rest: 900 }); await until("a tab that sleeps wakes up", () => !rowan.hasAttribute("pending")); await until("its page is there", () => rowan.linkedBrowser.currentURI?.filePath == "/Rowan"); is("beside the other", [names(pine), seen([pine, rowan])], [["Pine", "Rowan"], [true, true]]);
  X.apart(pine.splitview); await wait(300); gBrowser.selectedTab = oak; BrowserCommands.home(); await until("Home is there", () => gSennit.home.isOver); const did = await drag(pine, [box(panels).x + 300, box(panels).y + 300]); is("pressing a tab leaves Home, so it goes beside the page used before", [did.words, names(pine), gSennit.home.isOver], ["Show beside it", ["Pine", "Oak"], false]); X.apart(pine.splitview); await wait(300);
  // Focus
  X.join([pine], oak); gBrowser.selectedTab = oak; await wait(400); const F = gSennit.focus; is("Focus offers both", F.choices().map(c => c[1]), ["This page", "These 2 pages", "Whole Space"]);
  F.start({ text: "Write", what: "page", minutes: 25, sites: [] }); await wait(400); is("on this page only this one", seen([oak, pine]), [true, false]); F.end(); await wait(400); is("and both after it", seen([oak, pine]), [true, true]);
  F.start({ text: "Write", what: "pair", minutes: 25, sites: [] }); await wait(400); is("on both", seen([oak, pine]), [true, true]); F.end(); await wait(400);
  gBrowser.removeTabs([oak, pine, rowan]); await wait(400);
}

gBrowser.selectedTab = tabs[0]; await wait(300);
// For the restart: three pages with their own sizes
X.leave(tabs[0].splitview.tabs[3]); await wait(200); X.arrange("columns"); X.keep(tabs[0].splitview, { columns: [0.5, 0.25, 0.25] }); gBrowser.selectedTab = tabs[1]; await wait(600);
