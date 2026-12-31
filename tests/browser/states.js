// DSN-02: every control Sennit draws answers the pointer, gives under a press, and shows where the keyboard is.
const { Bookmarks: B } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs"), I = InspectorUtils;
const L = gSennit.library.store, sheet = () => document.getElementById("sennit-sheet"), done = new Set(), none = { "readable words": new Set(), hover: new Set(), pressed: new Set(), focus: new Set() };
const LOOK = ["color", "backgroundColor", "backgroundImage", "borderTopColor", "borderTopWidth", "borderBottomColor", "outlineStyle", "outlineColor", "outlineWidth", "boxShadow", "opacity", "scale", "transform", "textDecorationLine", "fill", "visibility", "filter"];
const LINES = ["borderTopWidth", "outlineStyle", "outlineWidth", "opacity", "scale", "visibility"]; // All that a contrast theme leaves. Its colors for the pointer are those of the ground.
let theme = "";
const paint = box => { const win = box.ownerDocument.defaultView, all = [box, ...box.querySelectorAll("*")]; for (const a of box.getAnimations({ subtree: true })) a.finish(); return JSON.stringify(all.flatMap(e => [null, "::before", "::after", ...(e.type == "range" ? ["::-moz-range-thumb"] : [])].map(p => { const css = win.getComputedStyle(e, p); return p && css.content == "none" ? 0 : (theme == "contrast " ? LINES : LOOK).map(n => css[n]); }))); };
const lock = (box, el, ...names) => { for (const e of new Set([box, el])) for (const n of names) I.addPseudoClassLock(e, n); const look = paint(box); for (const e of new Set([box, el])) I.clearPseudoClassLocks(e); return look; };
// Words and drawings in one color stay readable on what lies behind them, also under the pointer.
const rgb = text => { const { r, g, b, a } = I.colorToRGBA(text); return [r, g, b, a]; }, light = c => c.slice(0, 3).map(v => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const faint = box => { const win = box.ownerDocument.defaultView, out = []; for (const e of [box, ...box.querySelectorAll("*")]) { const words = [...e.childNodes].some(n => n.nodeType == 3 && n.data.trim()), globe = e.localName == "img" && e.matches("[src^='page-icon:']"); if ((!words && !globe) || !e.checkVisibility()) continue; let ground = null; for (let up = e; up && !ground; up = up.parentElement) { const css = win.getComputedStyle(up); if (css.backgroundImage != "none") break; const c = rgb(css.backgroundColor); if (c[3] > 0.95) ground = c; } if (!ground) continue;
  const [a, b] = [light(rgb(win.getComputedStyle(e)[globe ? "fill" : "color"])), light(ground)].sort((x, y) => y - x), ratio = (a + 0.05) / (b + 0.05); if (ratio < (globe ? 3 : 4.5)) out.push(`${globe ? "globe" : e.textContent.trim().slice(0, 16)} ${ratio.toFixed(1)}`); } return out; };
const check = (screen, root) => {
  for (const el of root?.querySelectorAll("button, input:not([type=hidden]), select, textarea, a[href], summary, [tabindex='0']") ?? []) {
    if (el.ownerDocument != document && !el.closest(".sennit-settings, #sennitTitle")) continue; const box = el.closest("label") ?? el;
    if (el.ownerDocument.activeElement == el) el.blur(); if (!box.checkVisibility() || !box.getBoundingClientRect().height || el.matches(":disabled")) continue;
    const kind = `${el.localName}${el.type ? `[${el.type}]` : ""}.${el.className} in ${el.parentElement.localName}.${el.parentElement.className}`, on = el.checked || el.getAttribute("aria-pressed") == "true" || el.hasAttribute("aria-current") ? " chosen" : ""; if (done.has(theme + kind + on)) continue; done.add(theme + kind + on);
    const name = `${screen}: ${kind}${on} "${(el.getAttribute("aria-label") || el.textContent || box.textContent || "").trim().slice(0, 20)}"`, rest = paint(box), over = lock(box, el, ":hover"); for (const at of [[], [":hover"]]) { for (const p of at) for (const e of new Set([box, el])) I.addPseudoClassLock(e, p); for (const a of box.getAnimations({ subtree: true })) a.finish(); for (const word of faint(box)) none["readable words"].add(`${name} ${at} ${word}`); for (const e of new Set([box, el])) I.clearPseudoClassLocks(e); }
    const writes = /^(text|search|number|url|date|time|datetime-local|textarea|select-one)$/.test(el.type) || el.isContentEditable;
    if (over == rest && !on && !writes && el.type != "checkbox" /* drawn by Firefox, with its own answer */) none.hover.add(name); if (el.localName == "button" && lock(box, el, ":hover", ":active") == over) none.pressed.add(name); if (el.tabIndex >= 0 && lock(box, el, ":focus", ":focus-visible") == rest) none.focus.add(name);
  }
};
const visit = async (name, go, root = sheet) => { await go(); await wait(500); check(theme + name, root()); };
await layout({ edge: "left" }, 1280, 800); await PlacesUtils.bookmarks.eraseEverything(); const paper = await open("Sample sizes"); gBrowser.selectedTab = paper;
await PlacesUtils.bookmarks.insert({ parentGuid: PlacesUtils.bookmarks.unfiledGuid, url: url("Seed order"), title: "Seed order" }); await L.add("collection", { title: "Thesis" }); await L.add("task", { title: "Order seeds" }); await L.add("note", { text: "Plot 4 needs water" }); await L.add("habit", { title: "Stretch", days: [] }); for (const text of ["Ask Ines about plot 4", "Order the tape"]) await L.add("step", { text, bookmarks: [(await B.save({ url: url("Seed prices"), title: "Seed prices" })).bookmark.id], space: S.now.id });
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs"), home = gSennit.home, one = (await B.list())[0];
for (theme of ["", "dark ", "contrast "]) {
S.edit(S.now, { theme: { colors: ["#2560b0", "#1d9a88"], strength: 30, look: theme == "dark " ? "dark" : "light" } }); const contrast = theme == "contrast "; window.browsingContext.forcedColorsOverride = contrast ? "active" : "none"; await wait(300); gBrowser.selectedTab = paper; await wait(300);
await visit("window", () => {}, () => document.getElementById("sennit-spaces")); 
await visit("bookmarks", () => gSennit.bookmarks.open()); await visit("bookmark", () => gSennit.bookmarks.edit?.(one)); await visit("files", () => gSennit.bookmarks.files());
await visit("containers", () => S.openContainers()); await visit("container", () => S.openContainer()); await visit("space", () => S.openForm(S.now)); await visit("new-space", () => S.openForm());
await visit("data", () => gSennit.data.open()); await visit("tasks", () => gSennit.data.show("task")); await visit("clear", () => gSennit.data.askToClear()); S.closeForm();
await visit("shelf", () => gSennit.bookmarks.openShelf(), () => document.getElementById("sennit-shelf")); gSennit.bookmarks.closeShelf(); await visit("pick up here", () => gSennit.pickUp.open(), () => document.getElementById("sennit-next")); gSennit.pickUp.close(); await visit("message", () => gSennit.say("Saved", () => {}), () => document.getElementById("sennit-message"));
await visit("customize", () => gSennit.customize.open(), () => document.getElementById("sennit-customize")); gSennit.customize.close();
await visit("peek", async () => { gSennit.peek.next = paper; gBrowser.addTrustedTab(url("Asks")); await wait(900); }, () => document.getElementById("sennit-peek-bar")); await gSennit.peek.close(); await wait(400);
if (!home.isOpen) BrowserCommands.home(); await wait(400);
for (const kind of Object.keys(HomeRules.CARDS).filter(k => gSennit.cards[k])) await visit(`card ${kind}`, () => home.change(saved => (saved.cards = [HomeRules.makeCard(kind, { id: "one" })])), () => home.element);
await visit("edit-home", () => home.edit(true), () => home.element); await visit("card menu", () => document.querySelector('#sennit-home .card button[aria-haspopup], #sennit-home .card [data-key^="menu"]')?.click(), () => home.element); home.edit(false);
const tab = gBrowser.addTrustedTab("about:preferences#sennitLook"); if (contrast) tab.linkedBrowser.browsingContext.top.forcedColorsOverride = "active"; gBrowser.selectedTab = tab; await until("Settings opens", () => tab.linkedBrowser.contentDocument?.querySelector(".sennit-settings .group")); const d = tab.linkedBrowser.contentDocument;
for (const pane of ["Look", "Tabs", "Address", "Home", "Links", "Keys", "Spaces", "Data"]) await visit(`settings-${pane}`, () => d.defaultView.gotoPref(`paneSennit${pane}`), () => d.body);
gBrowser.removeTab(tab);
}
window.browsingContext.forcedColorsOverride = "none"; is("enough kinds of controls were looked at", done.size > 120, true); for (const [state, names] of Object.entries(none)) is(`shows: ${state}`, [...names], []);
