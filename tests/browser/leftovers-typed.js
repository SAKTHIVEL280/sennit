// DSN-02: words that were typed into a small window can be brought back when something else took the window away.
const by = id => document.getElementById(id), there = id => !!by(id)?.checkVisibility();
const again = () => [...document.querySelectorAll("#sennit-message button")].find(b => b.textContent == "Open them again");
const type = async (field, text) => { field.focus(); field.select?.(); field.setUserInput(text); await wait(100); };
await layout({ edge: "left" }, 1280, 800); const a = await open("Ash"), b = await open("Beech"); await wait(300);
const FORMS = {
  "sennit-remind": [() => gSennit.remind.open({ title: "Water the beans", named: true, save: () => null }), () => by("sennit-remind").querySelector("input")],
  "sennit-focus-form": [() => gSennit.focus.open(), () => by("sennit-focus-words")],
  "sennit-block": [async () => { await gSennit.day.open(); await wait(300); document.querySelector('#sennit-sheet [data-key="add"]').click(); }, () => by("sennit-block").querySelector("input")],
};
for (const [id, [show, field]] of Object.entries(FORMS)) {
  gBrowser.selectedTab = a; await wait(300); by("sennit-message")?.remove(); await show(); await wait(400);
  gBrowser.selectedTab = b; await wait(400); is(`${id}: nothing typed, nothing said`, [there(id), !!again()], [false, false]);
  gBrowser.selectedTab = a; await wait(300); await show(); await wait(400); await type(field(), "Prune the pear tree");
  gBrowser.selectedTab = b; await wait(400); is(`${id}: gone with its page, and it says so`, [there(id), !!again()], [false, true]);
  again()?.click(); await wait(500); is(`${id}: the words are back, with the cursor in them`, [there(id), field()?.value, document.activeElement == field()], [true, "Prune the pear tree", true]);
  gBrowser.selectedTab = a; await wait(400); is(`${id}: they are still not lost`, [there(id), !!again()], [false, true]);
}
gSennit.focus.open(); await wait(300); await type(by("sennit-focus-words"), "Read"); by("sennit-message")?.remove(); by("sennit-focus-form").requestSubmit(); await wait(600);
is("Start keeps them, so nothing is said", !!again(), false); gSennit.focus.end(); await wait(300);
