// SPC-01, DSN-02: whatever opens for a page or a Space leaves with it. Here each small window takes the place of the one before.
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
await layout({ edge: "left" }, 1280, 800);
for (const [id, show] of Object.entries(FORMS)) for (const [next, other] of Object.entries(FORMS)) {
  if (id == next || (id == "sennit-sheet" && next == "sennit-block") || id == "sennit-block") continue;
  S.switchTo(home); S.leaveForms(); gSennit.focus.close(); gBrowser.selectedTab = a; await wait(100); await show(); await wait(150); await other(); await wait(250);
  const stays = id == "sennit-sheet" && !["sennit-shelf", "sennit-profiles"].includes(next); // A sheet is a page. What opens from it stands above it.
  is(`${id} ${stays ? "stays" : "leaves"} when ${next} opens`, [there(id), there(next)], [stays, true]);
}
