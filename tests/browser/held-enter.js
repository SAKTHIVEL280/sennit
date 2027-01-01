// Enter held down a little too long counts as one, as a double click does: one question, one saved layout. (CUS-06, CUS-07, HOM-07)
await until("Spaces are ready", () => S.row);
const tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor);
const hold = async () => {
  tip.beginInputTransactionForTests(window);
  const enter = repeat => new KeyboardEvent("", { key: "Enter", code: "Enter", keyCode: 13, repeat });
  for (let i = 0; i < 6; i++) {
    tip.keydown(enter(i > 0));
    await wait(120);
  }
  tip.keyup(enter(false));
  await wait(400);
};
gSennit.setUp();
await until("the first question", () => document.querySelector("#sennit-setup footer .main"));
await wait(500);
document.querySelector("#sennit-setup footer .main").focus();
await hold();
is("held on the button it goes on by one question", gSennit.setup.step, 1);
document.querySelector("#sennit-setup h1").focus();
await hold();
is("held on the question too", gSennit.setup.step, 2);
gSennit.setup.close?.();

// The field for the name of a layout
const { Layouts } = ChromeUtils.importESModule("resource:///modules/sennit/Layouts.sys.mjs");
document.getElementById("sennit-setup")?.remove();
document.body.inert = false;
openPreferences("sennitLook");
const field = () => gBrowser.selectedBrowser.contentDocument?.querySelector('[data-key="layout-name"]');
await until("the settings", field);
await wait(500);
const press = async repeat => {
  field().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, repeat }));
  await wait(200);
};
field().setUserInput("Reading");
await press(false);
await press(true);
await press(true);
is("one layout is saved", Layouts.list().length, 1);
const one = Layouts.list()[0];
Layouts.save(Array.from({ length: 40 }, (_, i) => ({ ...one, id: `full-${i}`, name: `Layout ${i}` })));
await until("the list is full", () => gBrowser.selectedBrowser.contentDocument.querySelector('[data-key="layout-save"]').disabled);
document.getElementById("sennit-message")?.remove();
await press(false);
const undo = gBrowser.selectedBrowser.contentDocument.querySelector('[data-key="layout-name"]');
is("a full list has no field that seems to save", [Layouts.list().length, undo.disabled], [40, true]);

// A button in a list whose next entry takes its place and the keyboard
const L = gSennit.library.store;
for (const title of ["One", "Two", "Three", "Four"]) await L.add("task", { title });
await gSennit.data.show("task");
await wait(400);
[...document.querySelectorAll("#sennit-sheet li button")][0].focus();
await hold();
await wait(500);
is("held on Delete it deletes one", (await L.list("task")).length, 3);
