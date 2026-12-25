// CUS-10 and "One of each": Customize and the settings page change the same things, at once and with a way back.
const mouse = (el, view = window) => { el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); for (const type of ["mousemove", "mousedown", "mouseup"]) view.synthesizeMouseEvent(type, r.x + r.width / 2, r.y + r.height / 2, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); };
const panel = () => document.getElementById("sennit-customize"), key = (name, at = panel()) => at.querySelector(`[data-key="${name}"]`);
const label = (name, at) => { const input = key(name, at); return input.closest("label") ?? input; };
const drawn = id => { const s = getComputedStyle(document.getElementById(id)); return s.backgroundColor + s.backgroundImage; }, strip = () => drawn("TabsToolbar"), bar = () => drawn("nav-bar");
const theme = () => S.now.theme, L = gSennit.Layout;
await layout({ edge: "top" }, 1280, 800);
await open("Sample sizes");
const menu = document.getElementById("PanelUI-menu-button"); mouse(menu); const item = await until("Customize is in the main menu", () => { const b = document.getElementById("sennit-menu-customize"); return b?.getBoundingClientRect().height && PanelUI.panel.state == "open" && b; });
await wait(400); await picture("menu"); mouse(item); await until("the panel opens from the menu", panel); await wait(400);
is("nothing to undo looks like it", getComputedStyle(key("undo")).opacity, "0.4");
is("nothing to undo yet", key("undo").disabled, true);
// The field of colors. A point is pulled, pushed with the keys, added and taken away.
const inside = () => { const p = panel().getBoundingClientRect(); return p.left >= 0 && p.top >= 0 && p.right <= innerWidth && p.bottom <= innerHeight; };
const pad = () => panel().querySelector(".pad"), point = n => key(`point-${n}`), hand = (type, x, y) => { const r = pad().getBoundingClientRect(); window.synthesizeMouseEvent(type, r.x + r.width * x, r.y + r.height * y, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); };
const before = [strip(), bar()]; hand("mousemove", 0.3, 0.4); hand("mousedown", 0.3, 0.4); await wait(100); const held = point(0); for (const x of [0.4, 0.5, 0.6]) { hand("mousemove", x, 0.3); await wait(60); }
is("nothing is drawn again under the hand", held.isConnected, true); hand("mouseup", 0.6, 0.3); await wait(400);
const spot0 = () => { const a = point(0).getBoundingClientRect(), b = pad().getBoundingClientRect(); return [(a.x + a.width / 2 - b.x) / b.width, (a.y + a.height / 2 - b.y) / b.height].map(v => Math.round(v * 20) / 20); };
is("pulling the point colors tabs and bar", [strip() != before[0], bar() != before[1], theme().strength, theme().colors.length, spot0(), inside()], [true, true, 70, 1, [0.6, 0.3], true]); await picture("field");
mouse(key("undo")); await wait(500); is("one Undo for the whole pull", [strip(), bar(), theme().colors ?? null, key("undo").disabled], [...before, null, true]);
mouse(key("more")); await wait(400); mouse(key("more")); await wait(400); is("three points at most", [theme().colors.length, key("more").disabled, panel().querySelectorAll(".pad > button").length], [3, true, 3]); await picture("blend");
const third = theme().colors[2]; point(2).focus(); for (const type of ["keydown", "keyup"]) { const e = new KeyboardEvent("", { key: "ArrowRight", code: "ArrowRight", keyCode: 39 }), t = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor); t.beginInputTransactionForTests(window); t[type](e); } await wait(400);
is("the arrow keys move a point, which keeps its focus", [theme().colors[2] != third, document.activeElement?.dataset.key], [true, "point-2"]);
mouse(key("less")); await wait(300); is("a point is taken away", theme().colors.length, 2);
// The panel follows changes made elsewhere, also after a pull.
hand("mousedown", 0.2, 0.5); hand("mouseup", 0.2, 0.5); await wait(300); while (!key("undo").disabled) { mouse(key("undo")); await wait(200); } is("everything is undone and shown so", [theme().colors ?? null, point(1)], [null, null]);
gSennit.customize.close(); gSennit.customize.open(); await wait(300); is("opened again it has everything", [!!pad(), !!key("light-dark"), !!key("edge-left")], [true, true, true]);
mouse(label("light-dark")); await wait(600); is("dark is one click", [matchMedia("(prefers-color-scheme: dark)").matches, key("light-dark").checked], [true, true]); await picture("dark");
mouse(key("undo")); await wait(500); is("and one click back", matchMedia("(prefers-color-scheme: dark)").matches, false);
const keys = () => new Set([...panel().querySelectorAll("[data-key]")].map(e => e.dataset.key.split("-")[0]));
mouse(label("edge-left")); await wait(800); is("tabs move to the left", [L.get().edge, gSennit.root.getAttribute("sennit-edge"), inside()], ["left", "left", true]);
mouse(label("address-column")); await wait(800); is("the address moves into the column", gSennit.root.hasAttribute("sennit-column"), true); await picture("panel-small"); mouse(key("undo")); await wait(700);
is("Customize has the color, light or dark, the side of the tabs and the place of the address, and nothing else", [...keys()].sort(), ["address", "edge", "edit", "less", "light", "more", "point", "settings", "undo"]);
is("every drawing says its name", [...panel().querySelectorAll("input")].every(i => i.getAttribute("aria-label")), true);
mouse(label("edge-right")); await wait(800); is("it stands above the Spaces on the right too", [inside(), panel().getBoundingClientRect().right > innerWidth - 20], [true, true]); await picture("panel-right"); mouse(key("undo")); await wait(700);
mouse(key("edit-home")); await wait(600); const editor = document.querySelector("#sennit-home > aside");
is("Edit Home takes its place", [editor.querySelector("h2").textContent, panel()], ["Edit Home", null]); await picture("home-section");
gSennit.home.edit(false); gSennit.customize.open(); await wait(400);
gSennit.home.goBack(); await wait(400);
mouse(panel().querySelector(".close")); await wait(300); is("closed, nothing is left of it", [panel(), gSennit.root.hasAttribute("sennit-customize")], [null, false]);
await layout({ edge: "top" }, 1280, 800);

// Sennit Settings: the browser as a picture, and the settings of the part that was clicked beside it
openPreferences(); const tab = await until("settings open", () => gBrowser.currentURI.spec.startsWith("about:preferences") && gBrowser.selectedTab); const win = tab.linkedBrowser.contentWindow, d = win.document;
const pane = await until("on Look", () => d.querySelector('[data-category="paneSennitLook"]:not([hidden]) [data-key="blend-Harbor"]')); await wait(800); await picture("settings");
mouse(pane, win); await wait(500); is("the same colors change here", theme().colors?.length, 2);
is("the picture has the blend too", win.getComputedStyle(d.querySelector(".picture")).backgroundImage.includes("gradient"), true);
{ const part = d.querySelector('[data-category="paneSennitLook"]:not([hidden])'), slide = part.querySelector('[data-key="strength"]'); for (const v of [32, 44]) { slide.value = v; slide.dispatchEvent(new win.Event("input", { bubbles: true })); await wait(50); } slide.dispatchEvent(new win.Event("change", { bubbles: true })); await wait(300);
  is("after a slider the page still follows", [theme().strength, slide.isConnected], [44, false]);
  mouse(part.querySelector('[data-key="blend-Dawn"]'), win); await wait(400); is("and shows the next blend", [theme().colors.length, part.querySelectorAll('[data-key^="slot"]').length], [3, 3]); }
const root = d.documentElement, page = () => [root.getAttribute("sennit-page"), d.title], open_ = view => d.querySelector(`#mainPrefPane > [data-category="${view}"]:not([hidden])`);
const go = async (id, by = "section") => { mouse(d.querySelector(`.sennit-map [data-key="${by}-${id}"]`), win); await wait(700); return open_(`paneSennit${id[0].toUpperCase()}${id.slice(1)}`) ?? (bad.push(`${id} does not open by its ${by}`), d.body); };
const lk = await go("look");
mouse(label("pattern-" + gSennit.controls.pairs(ChromeUtils.importESModule("resource:///modules/sennit/Paint.sys.mjs").PATTERNS).at(-1)[0], lk), win); await wait(500); is("a pattern is drawn", getComputedStyle(document.getElementById("TabsToolbar")).backgroundImage.startsWith("url"), true); await picture("pattern"); mouse(key("reset-theme", lk), win); await wait(400); is("Reset colors", JSON.stringify(theme()), "{}");
mouse(label("corners-round", lk), win); await wait(400); is("round corners", gSennit.token("radius-control"), "12px");
for (const id of ["tabs", "address", "home", "spaces"]) { await go(id, "part"); is(`${id}: the part and its name are marked`, [...d.querySelectorAll('.sennit-map :is([aria-pressed="true"], [aria-current])')].map(e => e.dataset.key), [`part-${id}`, `section-${id}`]); }
const w = await go("tabs");
mouse(key("reset-layout", w), win); await wait(700); is("Reset the window works", [L.get().edge, L.get().corners], [L.DEFAULTS.edge, "soft"]);
mouse(key("undo", w), win); await wait(700); is("one Undo brings it all back", [L.get().edge, L.get().corners], ["top", "round"]); mouse(key("undo", w), win); await wait(400); is("the next one the corners", L.get().corners, "soft");
mouse(label("edge-right", w), win); await wait(800); is("the same layout changes here, and in the picture", [gSennit.root.getAttribute("sennit-edge"), d.querySelector(".picture").dataset.edge], ["right", "right"]); await picture("settings-tabs"); mouse(key("undo", w), win); await wait(700); is("with a way back", L.get().edge, "top");
const hm = await go("home"); mouse(label("design-open", hm), win); await wait(400); is("Home has the design that was chosen", [gSennit.home.saved.look.design, d.querySelector(".picture").dataset.design], ["open", "open"]); mouse(key("undo", hm), win); await wait(400); is("and Undo", gSennit.home.saved.look.design, "tiles");
const l = await go("links"); mouse(label("links-false", l), win); await wait(300); is("Peek can be turned off", Services.prefs.getBoolPref("sennit.peek.links"), false); mouse(key("undo", l), win); await wait(300);
const nav = d.getElementById("categories"), shows = e => e.getBoundingClientRect().height > 0, listed = () => [...nav.querySelectorAll("moz-page-nav-button:not([slot])")].filter(shows).map(b => b.getAttribute("view") ?? b.id);
is("Sennit Settings has no list beside the picture", [page(), shows(nav), shows(d.querySelector(".sennit-map"))], [["sennit", "Sennit Settings"], false, true]);
mouse(d.querySelector('.sennit-map [data-key="to-engine"]'), win); await wait(900); const views = listed();
is("one click leads to Engine Settings", [page(), views.some(v => v.startsWith("paneSennit")), views.includes("panePrivacy"), shows(d.querySelector(".sennit-map"))], [["engine", "Engine Settings"], false, true, false]); await picture("settings-engine");
is("no section of Firefox for the same things", views.filter(v => /sync|appearance|^paneAi|experimental|mozilla|help/i.test(v)), []);
const filled = () => [...d.querySelectorAll("#mainPrefPane > [data-category]:not([hidden])")].some(p => p.getBoundingClientRect().height > 60);
for (const v of views.filter(v => v.startsWith("pane"))) { mouse(d.querySelector(`#categories > [view="${v}"]`), win); await wait(900); is(`${v} is not empty`, filled(), true); await picture(`settings-${v}`); }
is("no switch of Firefox for tabs at a side", d.querySelectorAll("#browserLayoutRadioGroup, #browserContainersbox").length, 0);
mouse(nav.querySelector('[data-key="to-sennit"]'), win); await wait(900); is("and one click back", page(), ["sennit", "Sennit Settings"]);
for (const id of ["look", "tabs", "address", "home", "links", "spaces", "data"]) { const part = await go(id); is(`${id} is not empty`, filled(), true); is(`${id}: Undo is on the line of the heading`, Math.abs((([a, b]) => a.top + a.height / 2 - b.top - b.height / 2)([part.querySelector("h1"), key("undo", part) ?? part.querySelector("h1")].map(e => e.getBoundingClientRect()))) <= 0.5, true); await picture(`settings-${id}`); }
// A search that is cleared leads back to where it began.
await go("links"); const search = d.getElementById("searchInput"); search.value = "Peek"; search.dispatchEvent(new win.Event("input", { bubbles: true })); await wait(1200); is("a search finds Sennit's settings", shows(d.querySelector('[data-category="paneSennitLinks"]')), true); await picture("settings-search");
search.value = ""; search.dispatchEvent(new win.Event("input", { bubbles: true })); await wait(1200); is("cleared, the section before is there again", [!!open_("paneSennitLinks"), !!open_("paneSennitLook")], [true, false]);
// Every width: beside each other where there is room, below each other where not, and never out of the page.
for (const [width, beside] of [[1900, true], [1440, true], [900, false], [700, false]]) { await layout({ edge: "left" }, width, 900); await go("look"); const [a, b] = [d.querySelector(".sennit-map"), open_("paneSennitLook")].map(e => e.getBoundingClientRect()); is(`${width}: the picture and its settings`, [a.right < b.left, a.bottom <= b.top + 1, b.right <= win.innerWidth, d.documentElement.scrollWidth <= win.innerWidth], [beside, !beside, true, true]); await picture(`settings-${width}`); }
await layout({ edge: "top" }, 1280, 800);
Services.prefs.setIntPref("ui.systemUsesDarkTheme", 1); await go("look"); await picture("settings-dark"); Services.prefs.clearUserPref("ui.systemUsesDarkTheme");
const site = await open("A website"); gBrowser.selectedTab = site; await wait(300);
const { Pages } = ChromeUtils.importESModule("resource:///modules/sennit/Pages.sys.mjs"); is("the page style is on", typeof Pages.start, "function");
// After making a Space a person types an address at once.
S.openForm(); await wait(300); document.getElementById("sennit-name").value = "Garden"; document.getElementById("sennit-name").dispatchEvent(new Event("input", { bubbles: true })); { const main = document.querySelector("#sennit-sheet .sennit-button.main"); main.scrollIntoView(); await wait(200); mouse(main); } await wait(500);
is("a new Space is ready for typing", [S.now.name, gURLBar.focused, !!document.getElementById("sennit-sheet")], ["Garden", true, false]);
// Nothing of Firefox's changes the same things from its menus or shortcuts.
await layout({ edge: "top" }, 1280, 800);
const bars = document.getElementById("toolbar-context-menu"), spot = document.getElementById("nav-bar").getBoundingClientRect(); const rightClick = (x, y) => { for (const type of ["mousedown", "mouseup", "contextmenu"]) window.synthesizeMouseEvent(type, x, y, { button: 2, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); };
rightClick(spot.right - 90, spot.y + 3); await until("the menu of the toolbar opens", () => bars.state == "open"); await wait(300); await picture("toolbar-menu");
const seen = [...bars.children].filter(i => i.getBoundingClientRect().height && i.localName != "menuseparator").map(i => i.id); is("no vertical tabs or bookmarks bar of Firefox in it", seen.filter(id => /vertical|PersonalToolbar|bookmark/i.test(id)), []); bars.hidePopup(); await wait(300);
const place = S.button.getBoundingClientRect(); rightClick(place.x + 10, place.y + 10); await wait(500); is("a right click on the Space opens its own menu", [bars.state, document.getElementById("sennit-space-menu").state], ["closed", "open"]); await picture("space-menu"); document.getElementById("sennit-space-menu").hidePopup(); await wait(300);
document.getElementById("viewBookmarksToolbarKb").doCommand(); await wait(500); is("Ctrl+Shift+B opens the shelf", !!document.getElementById("sennit-shelf"), true); document.getElementById("viewBookmarksToolbarKb").doCommand(); await wait(500); is("and closes it", document.getElementById("sennit-shelf"), null);
