// SPC-01, ENG-02: a form stays while something is saved elsewhere, and goes with the page it belongs to.
const { SpaceRules } = ChromeUtils.importESModule("resource:///modules/sennit/SpaceRules.sys.mjs"); await layout({ edge: "left" }, 1280, 800); const a = await open("Ash"), b = await open("Beech"); gBrowser.selectedTab = a; await wait(300);
const type = async (field, words) => { field.focus(); field.value = words; field.dispatchEvent(new window.Event("input", { bubbles: true })); await wait(100); }, there = id => !!document.getElementById(id)?.checkVisibility();
S.openForm(S.now); await wait(400); await type(document.getElementById("sennit-name"), "Garden");
Spaces.change(data => { data.home.look = { ...data.home.look }; }); await wait(500);
is("a save elsewhere leaves the form and its words", [there("sennit-sheet"), document.getElementById("sennit-name")?.value, document.activeElement?.id], [true, "Garden", "sennit-name"]);
document.querySelector("#sennit-sheet form, #sennit-sheet").requestSubmit?.(); await wait(600); is("saving it closes it", [there("sennit-sheet"), S.now.name], [false, "Garden"]);
// Another window may change the same Space while the form is open. Only what was changed in the form is written.
S.openForm(S.now); await wait(300); await type(document.getElementById("sennit-name"), "Orchard"); S.edit(S.now, { icon: "leaf", container: 0, home: gSennit.home.copy() }); await wait(300);
document.getElementById("sennit-sheet").requestSubmit(); await wait(500); is("a form writes only what was changed in it", [S.now.name, S.now.icon, !!S.now.home], ["Orchard", "leaf", true]);
S.create({ name: "Shed", icon: "folder", color: "teal", container: 0, home: null, theme: {} }); await wait(500); const shed = S.now; S.openForm(shed); await wait(300); await type(document.getElementById("sennit-name"), "Barn");
Spaces.change(data => SpaceRules.removeSpace(data, shed.id)); await wait(500); document.getElementById("sennit-sheet")?.requestSubmit(); await wait(500);
is("a Space that was deleted meanwhile is not called changed", [Spaces.all.some(s => s.name == "Barn"), /Changed Barn/.test(document.getElementById("sennit-message")?.textContent)], [false, false]);
S.switchTo(Spaces.all[0]); await wait(400);
const { Containers } = ChromeUtils.importESModule("resource:///modules/sennit/Containers.sys.mjs"); const box = Containers.save(null, { name: "Club", icon: "user", color: "blue" });
const club = () => { const { name, icon, color } = Containers.all.find(c => c.id == box) ?? {}; return [name, icon, color]; };
S.openContainer(Containers.all.find(c => c.id == box)); await wait(300); await type(document.getElementById("sennit-name"), "Choir"); Containers.save(box, { name: "Club", icon: "leaf", color: "rose" }); await wait(300);
document.getElementById("sennit-sheet").requestSubmit(); await wait(500); is("and so does the form of a container", club(), ["Choir", "leaf", "rose"]); S.closeForm(); await wait(200);
const FORMS = { "sennit-remind": () => gSennit.remind.open({ title: "Water the beans", named: true, save: () => null }), "sennit-next": () => gSennit.pickUp.open(), "sennit-shelf": () => gSennit.bookmarks.toggleShelf(), "sennit-sheet": () => S.openForm(S.now), "sennit-profiles": () => gSennit.profiles.toggle() };
for (const [id, show] of Object.entries(FORMS)) {
  gBrowser.selectedTab = a; await wait(300); await show(); await wait(500); is(`${id}: open`, there(id), true);
  if (id != "sennit-shelf") { Spaces.change(data => { data.home.look = { ...data.home.look }; }); await wait(400); is(`${id}: a save leaves it`, there(id), true); }
  gBrowser.selectedTab = b; await wait(400); is(`${id}: another tab takes it away`, there(id), false);
}
// What is typed stays too, in Settings, Customize and the menu of a card, which draw all their parts again after a save.
openPreferences(); await until("the settings", () => gBrowser.selectedBrowser.contentDocument?.querySelector(".swatches")); await wait(500); const page = gBrowser.selectedBrowser.contentDocument, own = () => page.querySelector('[data-key="own"]');
is("there is a field for a color", !!own(), true);
if (own()) { const field = own(); field.focus(); field.value = "#4a8"; field.setSelectionRange(4, 4); field.dispatchEvent(new page.defaultView.Event("input", { bubbles: true })); Spaces.change(data => { data.home.look = { ...data.home.look }; }); await wait(500);
  is("a save leaves what is typed, and the cursor", [own()?.value, page.activeElement == own(), own()?.selectionStart], ["#4a8", true, 4]);
  own().value = own().defaultValue; own().focus(); own().setUserInput("#4a8c2a"); Spaces.change(data => { data.home.look = { ...data.home.look }; }); await wait(400); own().blur(); await wait(400);
  is("and it still counts when the field is left", S.now.theme.colors, ["#4a8c2a"]); }
