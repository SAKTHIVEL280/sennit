// SPC-01, ENG-02: a form stays while something is saved elsewhere, and goes with the page it belongs to.
await layout({ edge: "left" }, 1280, 800); const a = await open("Ash"), b = await open("Beech"); gBrowser.selectedTab = a; await wait(300);
const type = async (field, words) => { field.focus(); field.value = words; field.dispatchEvent(new window.Event("input", { bubbles: true })); await wait(100); }, there = id => !!document.getElementById(id)?.checkVisibility();
S.openForm(S.now); await wait(400); await type(document.getElementById("sennit-name"), "Garden");
Spaces.change(data => { data.home.look = { ...data.home.look }; }); await wait(500);
is("a save elsewhere leaves the form and its words", [there("sennit-sheet"), document.getElementById("sennit-name")?.value, document.activeElement?.id], [true, "Garden", "sennit-name"]);
document.querySelector("#sennit-sheet form, #sennit-sheet").requestSubmit?.(); await wait(600); is("saving it closes it", [there("sennit-sheet"), S.now.name], [false, "Garden"]);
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
