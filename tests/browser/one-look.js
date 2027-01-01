// One look: the same kind of part has the same size, corner and lettering on every screen Sennit draws (docs/engineering/design-system.md, "Components").
const { Bookmarks: B } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
const L = gSennit.library.store, seen = {}, sheet = () => document.getElementById("sennit-sheet");
const KINDS = {
  button: [".sennit-button:not(.icon, .file, .close, .key)", ["height", "borderRadius", "fontSize", "fontWeight", "paddingInlineStart", "minWidth"]],
  key: ["button.key", ["height", "borderRadius", "fontSize", "fontWeight", "minWidth"]],
  tool: [".sennit-button.icon, button.tool", ["width", "height", "borderRadius"]],
  field: ["input.sennit-field, select.sennit-field", ["height", "borderRadius", "fontSize", "paddingInlineStart"]],
  tray: [".choice > div", ["borderRadius", "paddingInlineStart"]],
  chosen: [".choice input:checked + span", ["height", "borderRadius", "fontSize", "fontWeight"]],
  drawing: [".pictures .drawing", ["height", "borderRadius"]],
  card: [".sennit-list, .group, #sennit-home .card", ["borderRadius", "borderTopWidth"]],
  sign: [".sennit-sign", ["width", "height", "borderRadius"]],
  switch: ["input[type=checkbox].switch, .switch input", ["width", "height"]],
  statement: ["h1", ["fontFamily", "fontSize", "fontWeight"]],
  title: ["h2:not(.board > *, #sennit-missed > *, #sennit-missed .head > *)", // The names of days, and a plate in the column, are small headings.
    ["fontFamily", "fontSize", "fontWeight"]],
  name: ["legend, h3, label.name, .own > span, .places > span, .slider > span:first-child, .sennit-list .text > :first-child, .group > .line > span > b, .group > .tick > span, #sennit-home aside li b", ["fontSize", "fontWeight"]],
  note: [".sennit-list .note, .group .small", ["fontSize", "fontWeight"]],
  slider: ["input[type=range]", ["height"]],
};
const measure = (screen, ...roots) => {
  for (const root of roots) for (const [kind, [query, names]] of Object.entries(KINDS)) for (const e of root?.querySelectorAll(query) ?? []) {
    if (e.ownerDocument != document && !e.closest(".sennit-settings, #sennitTitle, [data-category^=paneSennit]")) continue; // Firefox has parts of its own on that page.
    const box = e.getBoundingClientRect(); if (!e.checkVisibility() || !box.height) continue;
    const css = e.ownerDocument.defaultView.getComputedStyle(e), look = names.map(n => n == "height" || n == "width" ? `${n} ${Math.round(box[n])}` : `${n} ${css[n]}`).join(", ");
    ((seen[kind] ??= {})[look] ??= new Set()).add(`${screen}: ${(e.getAttribute("aria-label") || e.textContent || e.placeholder || e.className).trim().slice(0, 24)}`);
  }
};
const gaps = new Set(), cut = [], margins = [];
const room = (screen, root) => {
  for (const e of root?.querySelectorAll(".sennit-button") ?? []) { const next = e.nextElementSibling, a = e.getBoundingClientRect(), b = next?.getBoundingClientRect(); if (next?.matches(".sennit-button:not(.close)") && a.width && b.width && Math.abs(a.top - b.top) < 2 && b.left > a.left && b.left - a.right < 40) { const space = Math.round(b.left - a.right); if (space != 8 && e.textContent) gaps.add(`${screen}: ${space} px after ${e.textContent}`); } }
  for (const e of root?.querySelectorAll(".sennit-button, .choice > div, .chips, .pictures, .blends") ?? []) if (e.clientWidth && e.scrollWidth > e.clientWidth + 1) cut.push(`${screen}: ${(e.textContent || e.className).slice(0, 30)} ${e.scrollWidth} in ${e.clientWidth}`);
};
const visit = async (name, go, root = sheet) => { await go(); await wait(500);
  if (root == sheet) { const page = sheet().getBoundingClientRect(), first = sheet().firstElementChild.getBoundingClientRect(); if (Math.round(first.top - page.top) != 32 || first.left - page.left < 48) margins.push(`${name}: ${first.top - page.top} above, ${first.left - page.left} beside`); }
  measure(name, root()); room(name, root()); await picture(`all-${name}`); };
await layout({ edge: "left" }, 1280, 800); S.edit(S.now, { theme: { colors: ["#2560b0", "#1d9a88"], strength: 30 } });
await PlacesUtils.bookmarks.eraseEverything(); const paper = await open("Sample sizes"); gBrowser.selectedTab = paper;
const add = async (title, more = {}) => PlacesUtils.bookmarks.insert({ parentGuid: PlacesUtils.bookmarks.unfiledGuid, url: url(title), title, ...more });
await add("Field trials in dry years"); await add("Seed order"); await L.add("collection", { title: "Thesis" }); await L.add("task", { title: "Order seeds" }); await L.add("note", { text: "Plot 4 needs water" });
await visit("bookmarks", () => gSennit.bookmarks.open()); const one = (await B.list())[0];
await visit("bookmark", () => gSennit.bookmarks.edit?.(one)); await visit("files", () => gSennit.bookmarks.files());
await visit("containers", () => S.openContainers()); await visit("container", () => S.openContainer());
await visit("space", () => S.openForm(S.now)); await visit("new-space", () => S.openForm());
await visit("data", () => gSennit.data.open()); await visit("tasks", () => gSennit.data.show("task")); await visit("clear", () => gSennit.data.askToClear()); S.closeForm();
await visit("shelf", () => gSennit.bookmarks.openShelf(), () => document.getElementById("sennit-shelf")); gSennit.bookmarks.closeShelf(); await L.add("step", { text: "Compare the prices", bookmarks: [], space: S.now.id });
await visit("pick-up", () => gSennit.pickUp.open(), () => document.getElementById("sennit-next")); gSennit.pickUp.close();
await visit("remind", () => (gSennit.remind.page(gBrowser.selectedTab), [...document.querySelectorAll("#sennit-remind .ready button")].at(-1).click()), () => document.getElementById("sennit-remind")); gSennit.remind.close();
for (const edge of ["left", "top"]) { await layout({ edge }, 1280, 800); await visit(`focus-${edge}`, () => gSennit.focus.open(), () => document.getElementById("sennit-focus-form")); gSennit.focus.close(); } await layout({ edge: "left" }, 1280, 800);
{ const { profiles, day, missed } = gSennit, today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  await visit("profile", () => profiles.show(profiles.form()), () => profiles.pop); profiles.close();
  await visit("day", () => day.open()); await visit("block", () => sheet().querySelector(".sennit-button.main").click(), () => document.getElementById("sennit-block")); day.closeForm(); S.closeForm();
  for (const title of ["Water the seedlings", "Call the lab"]) await L.add("task", { title, remind: { at: `${today}T00:01`, zone: null, repeat: "", told: 0 } });
  for (const edge of ["left", "top"]) { await layout({ edge }, 1280, 800); missed.toggle(true); await visit(`missed-${edge}`, () => {}, () => [...document.querySelectorAll("#sennit-missed, #sennit-missed-list")].find(e => e.checkVisibility())); } missed.toggle(false); await layout({ edge: "left" }, 1280, 800); }
await visit("customize", () => gSennit.customize.open(), () => document.getElementById("sennit-customize")); gSennit.customize.close();
const home = gSennit.home; if (!home.isOpen) BrowserCommands.home(); await wait(400);
await visit("home", () => {}, () => home.element); await visit("edit-home", () => home.edit(true), () => home.element);
await visit("card", () => document.querySelector('#sennit-home .card button[aria-haspopup], #sennit-home .card [data-key^="menu"]')?.click(), () => home.element); home.edit(false);
const { Shortcuts } = ChromeUtils.importESModule("resource:///modules/sennit/Shortcuts.sys.mjs"); Shortcuts.set(window, Shortcuts.all[0], { modifiers: "accel,alt", key: "G" }); // A changed line shows its tools.
const tab = gBrowser.addTrustedTab("about:preferences#sennitLook"); gBrowser.selectedTab = tab; await until("Settings opens", () => tab.linkedBrowser.contentDocument?.querySelector(".sennit-settings .group"));
const d = tab.linkedBrowser.contentDocument; for (const pane of ["Look", "Tabs", "Address", "Home", "Links", "Keys", "Spaces", "Data"]) await visit(`settings-${pane}`, () => d.defaultView.gotoPref(`paneSennit${pane}`), () => d.body);
{ const main = d.querySelector(".main-content").getBoundingClientRect(), field = d.getElementById("searchInput").getBoundingClientRect(); if (Math.round(field.top - main.top) != 32 || Math.abs(field.left - main.left - 48) > 2.5) margins.push(`settings: ${field.top - main.top} above, ${field.left - main.left} beside`); }
for (const [kind, looks] of Object.entries(seen)) is(`${kind}: one look`, Object.keys(looks).length == 1 ? [] : Object.entries(looks).map(([look, where]) => `${look} <- ${[...where].slice(0, 7).join(" | ")} (${where.size})`), []);
is("one page margin", margins, []); is("8 px between two buttons", [...gaps], []); is("nothing is cut off", cut, []);
// A Windows contrast theme takes away lifted colors and shadows. Then every card, tray and picture needs a line, and the chosen one a stronger one.
const line = e => { const css = e.ownerDocument.defaultView.getComputedStyle(e); return Math.max(css.outlineStyle == "none" ? 0 : parseFloat(css.outlineWidth), css.borderTopStyle == "none" ? 0 : parseFloat(css.borderTopWidth)); };
const bare = [], weak = [], look = async (name, root) => {
  await wait(500); await picture(`contrast-${name}`);
  for (const e of root.querySelectorAll(".sennit-list, .group, #sennit-home .card, #sennit-home .menu, .choice > div, .pictures .drawing, .sennit-choice, .sennit-button:not(.close), .sennit-field, .stage, .chips")) if (e.checkVisibility() && !line(e)) bare.push(`${name}: ${e.className}`);
  for (const e of root.querySelectorAll(".choice input:checked + span, .pictures input:checked + .drawing, .chips [aria-current]")) if (e.checkVisibility() && line(e) < 2) weak.push(`${name}: ${e.dataset.picture ?? e.textContent}`);
};
const page = tab.linkedBrowser.browsingContext; page.top.forcedColorsOverride = window.browsingContext.forcedColorsOverride = "active";
d.defaultView.gotoPref("paneSennitTabs"); await look("tabs", d.querySelector(".pane-container")); d.defaultView.gotoPref("paneSennitLook"); await look("look", d.querySelector(".pane-container"));
await gSennit.data.open(); await look("data", sheet()); S.openForm(S.now); await look("space", sheet()); S.closeForm(); BrowserCommands.home(); await look("home", home.element); home.edit(true); await look("edit-home", home.element); home.edit(false);
d.defaultView.gotoPref("paneSennitLook"); gBrowser.selectedTab = tab; await wait(500); const keeps = e => e.ownerDocument.defaultView.getComputedStyle(e).forcedColorAdjust;
is("contrast: a choice of colors shows them", [".swatches input", ".slot", ".blends button > :first-child"].map(q => keeps(d.querySelector(`.sennit-settings ${q}`))), ["none", "none", "none"]);
{ const tile = [...document.querySelectorAll("#sennit-spaces .on .sennit-tile, .sennit-dock .on .sennit-tile")].find(e => e.checkVisibility()), css = getComputedStyle(tile); is("contrast: the icon of the Space can be seen", css.color != css.backgroundColor && css.forcedColorAdjust == "none", true); }
is("contrast: Firefox draws no box behind the name of the selected tab", keeps(tab.querySelector(".tab-label-container")), "none"); await picture("contrast-colors");
page.top.forcedColorsOverride = window.browsingContext.forcedColorsOverride = "none"; is("contrast: nothing without a line", [...new Set(bare)], []); is("contrast: the chosen one stands out", [...new Set(weak)], []);
// Menus. Their shadow has 20 px of room and is cut in a straight line beyond that. Their rows are as high as every other control, in each spacing.
{ const probe = document.createElement("i"); probe.style.boxShadow = "var(--sennit-shadow-raised)"; document.body.append(probe); const cast = getComputedStyle(probe).boxShadow.split(/,(?![^(]*\))/).map(one => one.match(/-?[\d.]+px/g).map(parseFloat)); probe.remove();
  is("the shadow of a menu fits into its room", Math.max(...cast.map(([x, y, blur, spread]) => Math.abs(x) + Math.abs(y) + blur + spread)) <= 20, true);
  const high = new Set(); for (const [spacing, tall] of [["dense", 28], ["touch", 44], ["comfortable", 32]]) { await layout({ spacing }, 1280, 800); const note = (name, rows) => { for (const e of rows) { const r = e.getBoundingClientRect(); if (r.height && Math.abs(r.height - tall) > 0.5) high.add(`${spacing} ${name}: ${e.label || e.textContent} ${r.height}`); } };
  S.openMenu(S.now, S.name); await wait(500); note("Space", S.popup.querySelectorAll("menuitem")); S.popup.hidePopup(); await wait(300);
  const menu = document.getElementById("tabContextMenu"); menu.openPopup(paper, "after_start", 0, 0, true); await wait(500); note("tab", [...menu.children].filter(e => /^menu(item)?$/.test(e.localName) && e.checkVisibility() && e.label)); menu.hidePopup(); await wait(300);
  PanelUI.show(); await wait(800); note("main", document.querySelectorAll("#appMenu-mainView .subviewbutton:not(.toolbaritem-combined-buttons *)")); PanelUI.hide(); await wait(400); } is("rows of menus", [...high], []); }
// A note above a field on Home has the same air as everywhere
{ const button = document.getElementById("home-button"); if (button.getAttribute("aria-pressed") != "true") button.click(); await until("Home shows", () => document.querySelector("#sennit-home")?.checkVisibility()); const gaps = []; for (const kind of ["tasks", "habits"]) { gSennit.home.change(saved => (saved.cards = [ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs").HomeRules.makeCard(kind, { id: "one" })])); await wait(400);
  const form = document.querySelector("#sennit-home .card .adder"); gaps.push(`${kind} ${form && Math.round((form.getBoundingClientRect().top - form.previousElementSibling.getBoundingClientRect().bottom) * 100) / 100}`); } is("Home: the field of an empty card", gaps, ["tasks 8", "habits 8"]); }
