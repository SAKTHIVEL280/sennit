// SPC-01, DSN-02: whatever opens for a page or a Space leaves with it. Every small window against everything that brings something else.
const L = gSennit.library.store, by = id => document.getElementById(id), there = e => !!(typeof e == "string" ? by(e) : e)?.checkVisibility();
const FORMS = {
  "sennit-remind": () => gSennit.remind.open({ title: "Water the beans", named: true, save: () => null }),
  "sennit-next": () => gSennit.pickUp.open(),
  "sennit-shelf": () => gSennit.bookmarks.toggleShelf(),
  "sennit-sheet": () => S.openForm(S.now),
  "sennit-profiles": () => gSennit.profiles.toggle(),
  "sennit-focus-form": () => gSennit.focus.open(),
  "sennit-block": async () => { await gSennit.day.open(); await wait(300); document.querySelector('#sennit-sheet [data-key="add"]').click(); },
};
const home = Spaces.all[0]; S.create({ name: "Garden", icon: "leaf", color: "leaf", container: 0, home: null, theme: {} }); await wait(400); const garden = S.now; await open("Beans"); S.switchTo(home); await wait(300);
const a = await open("Ash"), b = await open("Beech"); await wait(300);
const COMES = {
  "another tab": () => (gBrowser.selectedTab = b),
  "another Space": () => S.switchTo(garden),
  "Home": () => by("home-button").click(),
  "Settings": () => openPreferences(),
  "a new layout": () => gSennit.Layout.set({ edge: gSennit.now.edge == "right" ? "left" : "right" }),
};
for (const how of [{ edge: "left" }, { edge: "top" }]) {
  await layout(how, 1280, 800);
  for (const [id, show] of Object.entries(FORMS)) for (const [what, act] of Object.entries(COMES)) {
    if (what == "a new layout" && ["sennit-sheet", "sennit-block"].includes(id)) continue; // A sheet stands where the page is, in every layout.
    S.switchTo(home); gBrowser.selectedTab = a; await wait(150); await show(); await wait(250);
    if (!there(id)) { bad.push(`${how.edge} ${id}: did not open for ${what}`); continue; }
    await act(); await wait(350);
    is(`${Object.values(how).join(" ")}, ${id}: leaves when ${what} comes`, there(id), false);
    is(`${Object.values(how).join(" ")}, ${id}: no button stays pressed after ${what}`, [...document.querySelectorAll('[aria-expanded="true"], #nav-bar [open], #sennit-focus-button[open]')].filter(e => e.checkVisibility() && !e.closest("tab-group, .tab-group-label-container")).map(e => e.id || e.className), []);
    for (const tab of gBrowser.tabs.filter(t => /Settings/.test(t.label))) gBrowser.removeTab(tab);
    by(id) && by(id).remove(); gSennit.Layout.set(how);
  }
}
