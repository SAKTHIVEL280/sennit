// Two windows editing one note never lose text (HOM-05), with two real windows and two real fields.
await until("Spaces are ready", () => S.row);
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs"), { home } = gSennit, store = gSennit.library.store;
const field = win => win.document.querySelector("#sennit-home textarea"), says = win => win.document.querySelector("#sennit-home .under [role=status]").textContent;
const type = (win, text) => { field(win).focus(); field(win).value = text; field(win).dispatchEvent(new win.InputEvent("input", { bubbles: true })); };
const kept = async () => (await store.list("note")).map(n => n.text).sort();
const here = window; home.change(saved => (saved.cards = [HomeRules.makeCard("notes", { id: "n", w: 4, h: 4 })])); await wait(400);
if (!field(here)) { home.toggle?.(); await wait(500); }
const other = OpenBrowserWindow(); await wait(3000);
is("both windows show the card", [!!field(here), !!field(other)], [true, true]);

type(here, "Milk"); await wait(900); is("one note, seen in both", [await kept(), field(here).value, field(other).value], [["Milk"], "Milk", "Milk"]);
type(other, "Milk and eggs"); await wait(900); is("in turns it stays one note", [await kept(), field(here).value], [["Milk and eggs"], "Milk and eggs"]);
type(here, "Milk and eggs, bread"); type(other, "Milk and eggs, rice"); await wait(1500);
is("at the same moment both stay", await kept(), ["Milk and eggs, bread", "Milk and eggs, rice"]);
is("each field keeps what was typed in it", [field(here).value, field(other).value], ["Milk and eggs, bread", "Milk and eggs, rice"]);
is("one of them says why there are two", [says(here), says(other)].filter(text => /another window/.test(text)).length, 1); await picture("two-notes");
type(here, "Milk and eggs, bread, tea"); await wait(900); type(other, "Milk and eggs, rice, soap"); await wait(900);
is("they go on apart", await kept(), ["Milk and eggs, bread, tea", "Milk and eggs, rice, soap"]);
for (let i = 1; i <= 12; i++) { type(here, `Here ${i}`); type(other, `There ${i}`); await wait(i % 3 ? 40 : 400); } const settles = async (name, want) => { for (let i = 0; i < 100 && (await kept()).join() != want.join(); i++) await wait(100); await wait(600); is(name, await kept(), want); }; // A busy computer saves later, but it may not lose anything.
await settles("fast typing in both", ["Here 12", "There 12"]);
// A disk that needs 0.9 seconds for each save
{ const { change } = store; store.change = async (...all) => { await wait(900); return change.apply(store, all); }; for (let i = 13; i <= 24; i++) { type(here, `Here ${i}`); type(other, `There ${i}`); await wait(i % 3 ? 40 : 400); } is("while the disk is slow, the fields keep what was typed", [field(here).value, field(other).value], ["Here 24", "There 24"]); await settles("with a slow disk the last words are saved too", ["Here 24", "There 24"]); store.change = change; }
for (const win of [here, other]) { win.focus(); await until("in front", () => Services.focus.activeWindow == win); await wait(300); field(win).focus(); field(win).blur(); await wait(400); } is("after writing both show the note of the card", field(here).value, field(other).value);
is("and leaving a field changes no note", await kept(), ["Here 24", "There 24"]);
field(other).focus(); const shown = field(other).value; type(other, "Last words"); other.close(); await wait(1200); is("the last words of a closed window are kept", await kept(), [shown == "Here 24" ? "There 24" : "Here 24", "Last words"]);
