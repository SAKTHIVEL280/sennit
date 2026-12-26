// DLY-07: every control Sennit draws has a name that a screen reader can say, read from Firefox's own accessibility tree.
// It proves the names, not how Narrator or NVDA read them.
const acc = Cc["@mozilla.org/accessibilityService;1"].getService(Ci.nsIAccessibilityService), by = id => document.getElementById(id); await wait(500);
const CONTROLS = "button, input, select, textarea, a, toolbarbutton, summary, [role=button], [role=slider], [contenteditable=true], [tabindex='0']";
const look = (name, where, least) => {
  const all = [...where.querySelectorAll(CONTROLS)].filter(e => e.checkVisibility({ visibilityProperty: true }) && !e.closest("[aria-hidden=true], [inert]"));
  is(`${name}: controls without a name`, all.filter(e => !acc.getAccessibleFor(e)?.name?.trim()).map(e => `${e.localName}#${e.id}.${e.className}`), []); is(`${name}: at least ${least} were looked at, not ${all.length}`, all.length >= least, true);
};
const page = await open("Ash"), WINDOWS = [
  ["sennit-customize", () => gSennit.customize.open(), 12], ["sennit-shelf", () => gSennit.bookmarks.toggleShelf(), 5], ["sennit-profiles", () => gSennit.profiles.toggle(), 5], ["sennit-next", () => gSennit.pickUp.open(), 3],
  ["sennit-remind", () => gSennit.remind.open({ title: "Water the beans", named: true, save: () => null }), 5], ["sennit-focus-form", () => gSennit.focus.open(), 5],
  ["sennit-sheet", () => S.openForm(S.now), 10], ["sennit-sheet", () => gSennit.day.open(), 5], ["sennit-sheet", () => gSennit.bookmarks.open(), 5],
];
for (const how of [{ edge: "top" }, { edge: "left", address: "column" }]) { await layout(how, 1280, 800); gBrowser.selectedTab = page; await wait(300); look(`${how.edge}, the window`, document.documentElement, 12); }
for (const [id, show, least] of WINDOWS) { gBrowser.selectedTab = page; await show(); await wait(500); by(id) ? look(id, by(id), least) : bad.push(`${id} did not open`); S.leaveForms(); gSennit.customize.close(); await wait(150); }
by("home-button").click(); await wait(600); look("Home", by("sennit-home"), 4); gSennit.home.customize(); await wait(700); look("Edit Home", document.documentElement, 40); gSennit.home.edit(false); await wait(300);
openPreferences(); await until("Sennit Settings", () => gBrowser.selectedBrowser.contentDocument?.querySelector(".swatches")); await wait(500); look("Sennit Settings", gBrowser.selectedBrowser.contentDocument, 40);
