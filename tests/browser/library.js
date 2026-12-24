// The Library's records in a real window. The runner gives wait(ms).
const bad = [];
const is = (what, got, want) => (window.sennitStep = what, JSON.stringify(got) == JSON.stringify(want) || bad.push(`${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`));
const { Library } = ChromeUtils.importESModule("resource:///modules/sennit/Library.sys.mjs");
const L = Library.for(window);
const fails = async (what, work, name) => { try { await work(); bad.push(`${what}: nothing was refused`); } catch (e) { is(what, e.name, name); return e; } };
const titles = async state => (await L.list("task", { state })).map(t => t.title);
const message = () => document.querySelector("#sennit-message span")?.textContent;

const heard = []; const stop = L.listen(c => heard.push(c.kind));
const a = await L.add("task", { title: "Call the lab" });
const b = await L.add("task", { title: "Mail Ines", due: "2027-01-08" });
const c = await L.add("task", { title: "Sort photos" });
is("tasks keep their order", await titles(), ["Call the lab", "Mail Ines", "Sort photos"]);
const moved = await L.move(c.record, a.record.id);
is("a task moves up", await titles(), ["Sort photos", "Call the lab", "Mail Ines"]);
await moved.undo();
is("and back", await titles(), ["Call the lab", "Mail Ines", "Sort photos"]);
const changed = await L.change(b.record, { title: "Mail Ines and Tom" });
is("a change keeps the other fields", [changed.record.title, changed.record.due, changed.record.revision], ["Mail Ines and Tom", "2027-01-08", 2]);
await changed.undo();
is("undo brings the old title back", (await L.get(b.record.id)).title, "Mail Ines");
const done = await L.change(a.record, { state: "done" });
is("a finished task leaves the open ones", await titles("open"), ["Mail Ines", "Sort photos"]);
await done.undo();
is("undo opens it again", await titles("open"), ["Call the lab", "Mail Ines", "Sort photos"]);
const gone = await L.remove(await L.get(b.record.id));
is("a deleted task is gone", await titles(), ["Call the lab", "Sort photos"]);
await gone.undo();
is("undo puts it back in its place", await titles(), ["Call the lab", "Mail Ines", "Sort photos"]);
is("listeners heard every change", heard.length, 11);
stop();

const twice = await Promise.all([1, 2, 3].map(() => L.add("task", { title: "Once" }, { operation: "op-1" })));
is("one request sent three times makes one record", new Set(twice.map(t => t.record.id)).size, 1);
await fails("the same request with other words is refused", () => L.add("task", { title: "Other" }, { operation: "op-1" }), "Conflict");
await L.remove(twice[0].record);
await fails("and a deleted one does not come back", () => L.add("task", { title: "Once" }, { operation: "op-1" }), "Conflict");
is("nor does a wrong state get in", (await fails("an archived task cannot be done", async () => { const t = (await L.change(await L.get(c.record.id), { state: "archived" })).record; await L.change(t, { state: "done" }); }, "Invalid"))?.name, "Invalid");
await fails("a wrong field is refused", () => L.add("task", { title: "x", evil: 1 }), "Invalid");

// Two windows
const old = await L.get(a.record.id);
const first = await L.change(old, { title: "First window" });
const clash = await fails("the slower window is refused", () => L.change(old, { title: "Second window" }), "Conflict");
is("and is given the newer record", clash?.current?.title, "First window");
const late = await gSennit.library.did("Renamed the task", L.change(first.record, { title: "Third" }));
is("a message says what happened", message(), "Renamed the task");
await L.change(late.record, { title: "First window" });
document.querySelector("#sennit-message button").click(); await wait(300);
is("an undo that comes too late says so", message(), "This was changed in another window, so it stays as it is there");
is("and changes nothing", (await L.get(a.record.id)).title, "First window");

// Undo in the less usual cases
const paid = (await L.add("task", { title: "Pay rent" })).record;
const finished = (await L.change(paid, { state: "done" })).record;
await (await L.change(finished, { state: "archived" })).undo();
is("undoing an archived task makes it done again", (await L.get(paid.id)).state, "done");
const deleted = await L.remove(await L.get(paid.id));
const back = await deleted.undo();
await L.change(back.record, { title: "Pay rent and power" });
await fails("a second undo of the same delete is refused", () => deleted.undo(), "Conflict");
is("and does not touch the newer text", (await L.get(paid.id)).title, "Pay rent and power");
await L.remove(await L.get(paid.id));

// Drafts
const note = (await L.add("note", { text: "one" })).record;
const left = await L.edit(note.id), right = await L.edit(note.id);
left.set("one two");
is("typing waits", left.state, "waiting");
await wait(900);
is("then saves by itself", [left.state, (await L.get(note.id)).text], ["saved", "one two"]);
is("and shows in the other window", right.text, "one two");
left.set("left words"); right.set("right words");
await Promise.all([left.flush(), right.flush()]); await wait(300);
is("two edits at once lose nothing", (await L.list("note")).map(n => n.text).sort(), ["left words", "right words"]);
is("one of them is told", [left.state, right.state].sort(), ["apart", "saved"]);
await left.close(); await right.close();
const closing = await L.edit(note.id); closing.set("typed just before closing"); await closing.close();
is("closing a card saves what was typed", (await L.get(note.id)).text, "typed just before closing");
const watching = await L.edit(note.id); await L.remove(await L.get(note.id)); await wait(300);
is("a note deleted elsewhere is gone here", [watching.state, watching.text], ["gone", ""]);

const long = "x".repeat(200001), torn = await L.edit((await L.add("note", { text: "short" })).record.id);
torn.set(long); await torn.flush();
const tries = L.change; let tried = 0; L.change = (...all) => (tried++, tries.apply(L, all)); await wait(5600); L.change = tries;
is("and not tried again until it changes", tried, 0);
is("a text that cannot be saved is kept and named", [torn.state, torn.text.length], ["failed", 200001]);
torn.set("short"); await torn.flush();
is("typed back to what is saved, it is saved", torn.state, "saved");
await torn.close(); await L.remove(torn.note);
is("search finds words in any order", (await L.list(null, { search: "ines mail" })).map(r => r.title), ["Mail Ines"]);
is("and nothing for no match", await L.list(null, { search: "tractor" }), []);
const secret = OpenBrowserWindow({ private: true }); await wait(2000);
is("a private window gets no Library", [Library.for(secret), secret.gSennit.library.store], [null, null]);
secret.close();
const last = await L.edit((await L.add("note", { text: "" })).record.id); last.set("typed while quitting");
return bad.length ? bad : "PASS";
