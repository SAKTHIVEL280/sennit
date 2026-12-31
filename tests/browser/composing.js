// LAY-12, HOM-02, CUS-05: an input method such as Japanese. A word is composed over several keys, and nothing Sennit draws or saves meanwhile may break it, send the form or lose a letter.
await until("Spaces are ready", () => S.row); const L = gSennit.library.store, by = id => document.getElementById(id), P = gSennit.panel; await L.clear(); await layout({ edge: "left", address: "bar" }, 1440, 900);
const process = (name, keyCode) => new KeyboardEvent("", { key: name, code: name == "a" ? "KeyA" : name, keyCode }); // Firefox reports each of them as Process while a word is composed, here (TextInputProcessor.cpp) and in Windows (KeyboardLayout.cpp).
/** Types 日本 as an input method does: two sounds, a pause as long as saving takes, the choice of a word and Enter. */
const compose = async (what, find) => {
  const field = await until(`${what}: the field is there`, find); field.focus(); await wait(200); const before = field.value, tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor); if (!tip.beginInputTransactionForTests(window)) return bad.push(`${what}: no input method`);
  const step = async (text, how) => { tip.setPendingCompositionString(text); tip.appendClauseToPendingComposition(text.length, how); tip.flushPendingComposition(process("a", 65)); await wait(500); };
  let ends = 0; field.addEventListener("compositionend", () => ends++);
  await step("に", tip.ATTR_RAW_CLAUSE); await step("にほ", tip.ATTR_RAW_CLAUSE); await wait(1200);
  is(`${what}: half a word stays`, [find() == field, document.activeElement == field, field.value, ends], [true, true, before + "にほ", 0]);
  await step("日本", tip.ATTR_SELECTED_CLAUSE); tip.commitComposition(process("Enter", 13)); await wait(600);
  is(`${what}: Enter takes the word and nothing else`, [find() == field, document.activeElement == field, field.value, ends], [true, true, before + "日本", 1]);
};
const inHome = key => () => document.querySelector(`#sennit-home [data-key=${key}]`);
await compose("a note on Home", inHome("note")); await wait(1200); is("the note is saved", (await L.list("note")).map(n => n.text), ["日本"]); await compose("a task", inHome("add")); is("the task waits for its own Enter", (await L.list("task")).length, 0);
S.openForm(); await compose("the name of a Space", () => by("sennit-name")); S.closeForm(); await wait(400);
const tab = await open("Kyoto"); gBrowser.selectedTab = tab; await wait(400);
gSennit.pickUp.open(); await compose("the next step", () => by("sennit-next-words")); is("its form is still open", !!by("sennit-next"), true); gSennit.pickUp.close(); await wait(400);
gSennit.bookmarks.openShelf(); await compose("find a bookmark", () => document.querySelector("#sennit-shelf input[type=search]")); is("the bookmarks are still open", by("sennit-shelf").matches(":popover-open"), true); gSennit.bookmarks.closeShelf(); await wait(400);
gSennit.focus.open(); await compose("what a Focus is for", () => by("sennit-focus-words")); gSennit.focus.close(); await wait(400);
P.toggle("bookmarks"); await compose("find in the side panel", () => document.querySelector("#sennit-panel input[type=search]"));
P.toggle("notes"); await wait(400); P.write(); await compose("a note in the side panel", () => document.querySelector("#sennit-panel textarea")); await wait(1200); is("that note is saved", (await L.list("note")).some(n => n.text.includes("日本")), true); P.close(); await wait(400);
gSennit.remind.open({ title: "", named: true, save: () => {} }); await compose("a reminder", () => document.querySelector('[aria-label="What about"]')); gSennit.remind.close();
