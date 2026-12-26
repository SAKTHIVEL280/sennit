// DSN-02, HOM-05: a click beside a field takes the cursor and the ring out of it, as on every page.
await layout({ edge: "left" }, 1280, 800); await wait(600);
const press = (e, x = 0.5, y = 0.5) => { const r = e.getBoundingClientRect(); for (const type of ["mousedown", "mouseup"]) window.synthesizeMouseEvent(type, r.left + r.width * x, r.top + r.height * y, { button: 0, buttons: type == "mousedown" ? 1 : 0, clickCount: 1 }, { isDOMEventSynthesized: false }); return wait(200); };
const home = document.getElementById("sennit-home"), note = home.querySelector('[data-key="note"]'), task = home.querySelector('.card[data-kind="tasks"] input');
is("Home has a note", !!note, true); const calm = getComputedStyle(note.closest(".card")).outlineStyle;
for (const [name, away] of Object.entries({ "another card": home.querySelector('.card[data-kind="clock"]'), "the free room": home.querySelector(".page"), "the tab column": document.getElementById("sennit-spaces") })) {
  await press(note); is(`${name}: the note has the cursor`, document.activeElement, note);
  await press(away, name == "the free room" ? 0.995 : 0.9, name == "the free room" ? 0.5 : 0.9);
  is(`${name}: a click there takes it away`, [document.activeElement == note, getComputedStyle(note).outlineStyle, note.matches(":focus-within")], [false, "none", false]);
}
await press(note); await press(note, 0.8, 0.8); is("a click in the note leaves it there", document.activeElement, note);
if (task) { await press(task); is("the next field takes it over", document.activeElement, task); await press(home.querySelector('.card[data-kind="clock"]'), 0.9, 0.9); is("and loses it too", document.activeElement == task, false); }
await picture("click-away");
for (const [name, away] of Object.entries({ "beside the cards": home.querySelector(".page"), "the tab column": document.getElementById("sennit-spaces") })) { gURLBar.focus(); await wait(100); await press(away, 0.995, 0.5); is(`address field, ${name}: a click there takes the cursor out`, [gURLBar.focused, gURLBar.hasAttribute("focused")], [false, false]); }
// Escape closes a form also after a click on its words, which takes the cursor out of the field.
const escape = () => { const tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor); tip.beginInputTransactionForTests(window); const key = new window.KeyboardEvent("", { key: "Escape", code: "Escape", keyCode: 27 }); tip.keydown(key); tip.keyup(key); return wait(400); };
const tab = await open("Ash"); gBrowser.selectedTab = tab; await wait(300);
const FORMS = { "sennit-remind": () => gSennit.remind.open({ title: "Water the beans", named: true, save: () => null }), "sennit-next": () => gSennit.pickUp.open(), "sennit-shelf": () => gSennit.bookmarks.toggleShelf(), "sennit-customize": () => gSennit.customize.open(), "sennit-sheet": () => S.openForm(S.now), "sennit-focus-form": () => gSennit.focus.open() };
for (const [id, show] of Object.entries(FORMS)) {
  await show(); await wait(700); const form = document.getElementById(id); is(`${id}: it opens`, !!form, true); if (!form) continue;
  await press(form.querySelector("h2, h3") ?? form, 0.5, 0.5); is(`${id}: a click on its name leaves it open`, form.isConnected, true); await escape();
  is(`${id}: Escape closes it`, form.isConnected && form.checkVisibility(), false); document.getElementById(id)?.hidePopover?.();
}
