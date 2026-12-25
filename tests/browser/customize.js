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
const page = document.getElementById("tabbrowser-tabpanels").getBoundingClientRect(); is("the page stays beside the panel", page.right <= panel().getBoundingClientRect().left + 0.5, true);
is("nothing to undo looks like it", getComputedStyle(key("undo")).opacity, "0.4");
is("nothing to undo yet", key("undo").disabled, true);
const before = [strip(), bar()]; mouse(key("blend-Dawn")); await wait(500);
is("a blend shows on the tabs and on the bar", [strip() != before[0], bar() != before[1], theme().colors.length], [true, true, 3]); await picture("blend");
mouse(key("undo")); await wait(500); is("Undo brings the old colors back", [strip(), bar(), theme().colors ?? null, key("undo").disabled], [...before, null, true]);
mouse(label("light-dark")); await wait(600); is("dark is one click", [matchMedia("(prefers-color-scheme: dark)").matches, key("light-dark").checked], [true, true]); await picture("dark");
mouse(key("undo")); await wait(500); is("and one click back", matchMedia("(prefers-color-scheme: dark)").matches, false);
const keys = () => new Set([...panel().querySelectorAll("[data-key]")].map(e => e.dataset.key.split("-")[0]));
mouse(label("edge-left")); await wait(800); is("tabs move to the left", [L.get().edge, gSennit.root.getAttribute("sennit-edge")], ["left", "left"]);
mouse(label("address-column")); await wait(800); is("the address moves into the column", gSennit.root.hasAttribute("sennit-column"), true); await picture("panel-small"); mouse(key("undo")); await wait(700);
is("Customize has the color, light or dark, the side of the tabs and the place of the address, and nothing else", [...keys()].sort(), ["address", "blend", "edge", "edit", "light", "more", "own", "paint", "settings", "slot", "strength", "undo"]);
// Edit Home is a panel of its own on the same place.
const ground = drawn("sennit-customize"), stood = panel().getBoundingClientRect().x;
mouse(key("edit-home")); await wait(600); const editor = document.querySelector("#sennit-home > aside");
is("the panel has the color of Home beside it", ground, drawn("sennit-home"));
is("Edit Home takes its place", [editor.querySelector("h2").textContent, panel(), Math.abs(editor.getBoundingClientRect().x - stood) <= 1], ["Edit Home", null, true]); await picture("home-section");
gSennit.home.edit(false); gSennit.customize.open(); await wait(400);
gSennit.home.goBack(); await wait(400);
mouse(panel().querySelector(".close")); await wait(300); is("closed, the page has the room again", [panel(), Math.round(document.getElementById("tabbrowser-tabpanels").getBoundingClientRect().right)], [null, window.innerWidth - 8]);
await layout({ edge: "top" }, 1280, 800);

// The settings page
openPreferences(); const tab = await until("settings open", () => gBrowser.currentURI.spec.startsWith("about:preferences") && gBrowser.selectedTab); const win = tab.linkedBrowser.contentWindow, d = win.document;
const pane = await until("on Look", () => d.querySelector('[data-category="paneSennitLook"]:not([hidden]) [data-key="blend-Harbor"]')); await wait(800); await picture("settings");
mouse(pane, win); await wait(500); is("the same colors change here", theme().colors?.length, 2);
const go = async view => { if (view.startsWith("paneSennit") != (d.documentElement.getAttribute("sennit-page") == "sennit")) { mouse(d.querySelector(".sennit-other"), win); await wait(900); } mouse(d.querySelector(`#categories > [view="${view}"]`), win); await wait(900); return d.querySelector(`#mainPrefPane > [data-category="${view}"]:not([hidden])`) ?? (bad.push(`${view} does not open`), d.body); };
const lk = await go("paneSennitLook");
mouse(label("pattern-" + gSennit.controls.pairs(ChromeUtils.importESModule("resource:///modules/sennit/Paint.sys.mjs").PATTERNS).at(-1)[0], lk), win); await wait(500); is("a pattern is drawn", getComputedStyle(document.getElementById("TabsToolbar")).backgroundImage.startsWith("url"), true); await picture("pattern"); mouse(key("reset-theme", lk), win); await wait(400); is("Reset colors", JSON.stringify(theme()), "{}");
const w = await go("paneSennitWindow"); mouse(label("corners-round", w), win); await wait(400); is("round corners", gSennit.token("radius-control"), "12px");
mouse(key("reset-layout", w), win); await wait(700); is("Reset the window works", [L.get().edge, L.get().corners], [L.DEFAULTS.edge, "soft"]); mouse(key("undo", w), win); await wait(700); mouse(key("undo", w), win); await wait(400); is("and can be undone", L.get().corners, "soft");
mouse(label("edge-right", w), win); await wait(800); is("the same layout changes here", gSennit.root.getAttribute("sennit-edge"), "right"); mouse(key("undo", w), win); await wait(700); is("with a way back", L.get().edge, "top");
const l = await go("paneSennitLinks"); mouse(label("links-false", l), win); await wait(300); is("Peek can be turned off", Services.prefs.getBoolPref("sennit.peek.links"), false); mouse(key("undo", l), win); await wait(300);
const listed = () => [...d.querySelectorAll("#categories > moz-page-nav-button:not([slot])")].filter(b => b.getBoundingClientRect().height).map(b => b.getAttribute("view") ?? b.id), other = d.querySelector(".sennit-other"), headed = () => [d.title, d.getElementById("categories").shadowRoot.querySelector("h1").textContent, other.querySelector("b").textContent];
const mine = listed(); is("Sennit Settings lists only Sennit's sections", [mine.every(v => v.startsWith("paneSennit")), mine.length, headed()], [true, 5, ["Sennit Settings", "Sennit Settings", "Engine Settings"]]);
mouse(other, win); await wait(900); const theirViews = listed();
is("one click leads to Engine Settings", [theirViews.some(v => v.startsWith("paneSennit")), theirViews.includes("panePrivacy"), headed()], [false, true, ["Engine Settings", "Engine Settings", "Sennit Settings"]]); await picture("settings-engine");
mouse(other, win); await wait(900); is("and one click back", [listed(), headed()[0]], [mine, "Sennit Settings"]); await picture("settings-sennit");
const views = [...mine, ...theirViews];
is("no section of Firefox for the same things", views.filter(v => /sync|appearance|^paneAi|experimental|mozilla|help/i.test(v)), []);
for (const v of views.filter(v => v.startsWith("pane"))) { await go(v); const now = [...d.querySelectorAll("#mainPrefPane > [data-category]:not([hidden])")]; is(`${v} is not empty`, now.some(p => p.getBoundingClientRect().height > 60), true); await picture(`settings-${v}`); }
// A wide window shows everything about colors at once, with the same left and right edges in both columns.
window.resizeTo(1900, 1000); await go("paneSennitLook"); await wait(500); const look = d.querySelector('[data-category="paneSennitLook"]'), lefts = new Set([...look.querySelectorAll(".sennit-settings > *")].filter(e => e.getBoundingClientRect().height).map(e => Math.round(e.getBoundingClientRect().left)));
is("two columns in a wide window", lefts.size, 2); const boxes = [...look.querySelectorAll(".sennit-settings > *")].map(e => e.getBoundingClientRect()).filter(r => r.height); is("the same gap between all groups", [...new Set(boxes.slice(1).map((r, i) => [r.left - boxes[i].left, Math.round(r.top - boxes[i].bottom)]).filter(([aside]) => Math.abs(aside) < 1).map(([, gap]) => gap))], [24]); is("and nothing to scroll", look.getBoundingClientRect().bottom <= win.innerHeight + 48, true); await picture("settings-wide"); const middle = e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; };
const field = () => { const r = d.getElementById("searchInput").getBoundingClientRect(); return [r.left, r.width].map(Math.round).join(); }; const wideField = field();
const title = middle(look.querySelector("h1")); is("Undo is on the line of the heading", Math.abs(title - middle(key("undo", look))) <= 0.5, true); await go("paneSearch"); const theirs = d.querySelector("setting-pane[data-category=paneSearch]").pageHeaderEl?.shadowRoot.querySelector(".heading") ?? bad.push("Firefox's heading moved"); is("every heading is at the same height", Math.round(middle(theirs) - title), 0); is("the search field stays as it is", field(), wideField);
await go("paneSennitWindow"); await picture("settings-wide-window"); window.resizeTo(1280, 800); await wait(400);
is("no switch of Firefox for tabs at a side", d.querySelectorAll("#browserLayoutRadioGroup, #browserContainersbox").length, 0);
Services.prefs.setIntPref("ui.systemUsesDarkTheme", 1); await go("paneSennitLook"); await picture("settings-dark"); Services.prefs.clearUserPref("ui.systemUsesDarkTheme");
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
document.getElementById("viewBookmarksToolbarKb").doCommand(); await wait(500); is("Ctrl+Shift+B changes the layout", L.get().bookmarks, true); document.getElementById("viewBookmarksToolbarKb").doCommand(); await wait(500); is("and back", L.get().bookmarks, false);
