// LAY-11: no bookmarks bar. A ribbon beside the Spaces opens the shelf, in every layout and by keyboard.
const { Bookmarks: B } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
const F = PlacesUtils.bookmarks, L = gSennit.library.store, shelf = () => document.getElementById("sennit-shelf"), tiles = () => [...shelf().querySelectorAll(".tiles > button")], names = () => tiles().map(t => t.innerText.trim());
const ribbon = () => [...document.querySelectorAll(".sennit-ribbon")].filter(b => b.checkVisibility()), said = () => document.getElementById("sennit-message")?.querySelector("span").textContent;
const mouse = (el, more = {}) => { const r = el.getBoundingClientRect(); for (const type of ["mousemove", "mousedown", "mouseup", ...(more.button == 2 ? ["contextmenu"] : [])]) window.synthesizeMouseEvent(type, r.x + r.width / 2, r.y + r.height / 2, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE, ...more }, { isDOMEventSynthesized: false }); };
const press = async (name, code) => { const key = new KeyboardEvent("", { key: name, code: name, keyCode: code }), tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor); tip.beginInputTransactionForTests(window); tip.keydown(key); tip.keyup(key); await wait(300); };
await F.eraseEverything(); const paper = await open("Sample sizes"); gBrowser.selectedTab = paper; await layout({ edge: "left" }, 1280, 800);
const whole = () => { const r = shelf().getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.height > 150; };

mouse(ribbon()[0]); await wait(500); is("an empty shelf says how to fill it", [tiles().length, shelf().querySelector(".note").textContent.includes("Drag a tab")], [0, true]); await picture("shelf-empty");
mouse(ribbon()[0]); await wait(300); is("a second click closes it", [shelf(), ribbon()[0].getAttribute("aria-expanded")], [null, "false"]);
// A tab dropped on the ribbon
{ const data = new DataTransfer(); data.mozSetDataAt("application/x-moz-tabbrowser-tab", paper, 0); for (const type of ["dragover", "drop"]) ribbon()[0].dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data })); await until("the save is told", said); }
is("a tab dropped on it is saved", [(await B.list()).map(b => b.title), said()], [["Sample sizes"], "Saved to your bookmarks"]);
const thesis = (await L.add("collection", { title: "Thesis" })).record;
for (const [title, more] of [["Field trials in dry years", {}], ["Seed order with a very long name that never ends", {}], ["Train times", { parentGuid: F.toolbarGuid }], ["Mira, plots 4 to 9", {}], ["Weather", {}]]) await F.insert({ parentGuid: F.unfiledGuid, url: `${url(title.split(" ")[0])}`, title, ...more });
const [first] = await B.list({ search: "Field" }); await B.change(first, { collections: [thesis.id], reason: "Compare the plots" }); await wait(400);
for (const [name, saved] of Object.entries({ left: { edge: "left" }, right: { edge: "right" }, column: { edge: "left", address: "column" }, top: { edge: "top" }, bottom: { edge: "bottom" } })) {
  await layout(saved, 1280, 800); await wait(400); is(`${name}: one ribbon`, ribbon().length, 1); mouse(ribbon()[0]); await wait(600);
  const r = shelf().getBoundingClientRect(), b = ribbon()[0].getBoundingClientRect(); is(`${name}: the whole shelf, beside its ribbon`, [whole(), Math.min(Math.abs(b.top - r.bottom), Math.abs(r.top - b.bottom)) < 24], [true, true]); await picture(`shelf-${name}`);
  is(`${name}: what stood in a bar before comes first`, [names()[0], names().length], ["Train times", 6]); await press("Escape", 27); is(`${name}: Escape closes it`, shelf(), null);
}
await layout({ edge: "left" }, 700, 600); await wait(400); is("narrow: one ribbon", ribbon().length, 1); mouse(ribbon()[0]); await wait(500); is("narrow: all of it", whole(), true); await picture("shelf-narrow"); await press("Escape", 27); await layout({ edge: "left" }, 1280, 800);
// By keyboard
const command = document.getElementById("viewBookmarksToolbarKb"); command.doCommand(); await wait(500); const find = shelf().querySelector("input"); is("Ctrl+Shift+B, and the field is ready", document.activeElement, find);
find.setUserInput("plots"); await wait(400); is("typing finds titles and reasons", names().sort(), ["Field trials in dry years", "Mira, plots 4 to 9"]);
find.setUserInput(""); await wait(400); await press("ArrowDown", 40); is("Down leads to the tiles", document.activeElement, tiles()[0]); await press("ArrowRight", 39); await press("ArrowDown", 40); is("the arrows move in rows of four", document.activeElement, tiles()[5]); await press("ArrowUp", 38); await press("ArrowUp", 38); is("and back to the field", document.activeElement, find);
find.setUserInput("weather"); await wait(400); const before = gBrowser.tabs.length; await press("Enter", 13); await wait(500); is("Enter opens the first one", [shelf(), gBrowser.tabs.length, gBrowser.currentURI.spec.includes("Weather")], [null, before + 1, true]);
// Collections, and what stays in front
command.doCommand(); await wait(500); mouse([...shelf().querySelectorAll(".kinds > button")].find(b => b.textContent == "Thesis")); await wait(400); is("a collection", names(), ["Field trials in dry years"]); mouse(shelf().querySelector(".kinds > button")); await wait(400);
const weather = () => tiles().find(t => t.innerText.trim() == "Weather"), menu = document.getElementById("sennit-space-menu"); mouse(weather(), { button: 2 }); await until("its menu", () => menu.state == "open"); await picture("shelf-menu"); is("the shelf stays open under it", !!shelf(), true);
menu.activateItem([...menu.children].find(i => i.label == "Keep in front")); await wait(700); is("kept in front", names().slice(0, 2).sort(), ["Train times", "Weather"]);
mouse(document.getElementById("tabbrowser-tabpanels")); await wait(300); is("a click elsewhere closes it", shelf(), null);
is("nothing of a bar is left", [document.getElementById("PersonalToolbar").getBoundingClientRect().height, "bookmarks" in gSennit.Layout.get()], [0, false]);
Services.prefs.setIntPref("ui.systemUsesDarkTheme", 1); await wait(300); mouse(ribbon()[0]); await wait(600); await picture("shelf-dark"); Services.prefs.clearUserPref("ui.systemUsesDarkTheme"); gSennit.bookmarks.closeShelf();
await F.eraseEverything();
// The ribbon stays dark under the mouse, in both places it can stand.
for (const edge of ["left", "top"]) { await layout({ edge }, 1280, 800); await wait(300); const ribbon = [...document.querySelectorAll(".sennit-ribbon")].find(e => e.checkVisibility()), dark = getComputedStyle(gSennit.root).getPropertyValue("--sennit-color-action"); InspectorUtils.addPseudoClassLock(ribbon, ":hover"); ribbon.click(); await wait(600); const now = [...document.querySelectorAll(".sennit-ribbon")].find(e => e.checkVisibility()); InspectorUtils.addPseudoClassLock(now, ":hover"); await wait(400); const probe = document.createElement("i"); probe.style.color = dark; document.body.append(probe); is(`${edge}: the open ribbon has the color of the Space, also under the mouse`, getComputedStyle(now).backgroundColor, getComputedStyle(probe).color); probe.remove(); InspectorUtils.clearPseudoClassLocks(now); now.click(); await wait(400); }

// A tile takes the color of its icon. Several colors that cancel each other out leave it plain, not muddy gray.
{ const icon = (...fills) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fills.length} 1" width="16" height="16" preserveAspectRatio="none">${fills.map((fill, i) => `<rect x="${i}" width="1" height="1" fill="${fill}"/>`).join("")}</svg>`)}`;
  const one = await gSennit.siteColor(icon("#0a66c2")); is("one color is taken", one?.map(Math.round), [10, 102, 194]);
  is("two shades of one color are too", !!(await gSennit.siteColor(icon("#e2231a", "#8f1410"))), true);
  is("red, blue and green give no color", await gSennit.siteColor(icon("#990000", "#006699", "#339966")), null);
  is("neither do the four of a search engine", await gSennit.siteColor(icon("#4285f4", "#ea4335", "#fbbc05", "#34a853")), null); }
