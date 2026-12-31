// HOM-08: one screen lists, exports and clears what Sennit itself stores.
const { LibraryRules: R } = ChromeUtils.importESModule("resource:///modules/sennit/LibraryRules.sys.mjs");
const L = gSennit.library.store, D = gSennit.data, folder = PathUtils.join(PathUtils.profileDir, "sennit");
const sheet = () => document.getElementById("sennit-sheet"), heading = () => sheet()?.querySelector("h1").textContent;
const said = () => document.getElementById("sennit-message")?.querySelector("span").textContent;
const press = async words => { [...sheet().querySelectorAll("button")].find(b => (b.getAttribute("aria-label") || b.textContent) == words).click(); await wait(500); };
const lines = () => [...sheet().querySelectorAll("ul")][0].innerText.split("\n").filter(Boolean);
await L.clear();
await D.open();
is("nothing written yet", [heading(), sheet().innerText.includes("You have written nothing down yet"), sheet().innerText.includes("Delete everything")], ["Your data", true, false]);
const samples = { note: { text: "Marigold note\nsecond line" }, task: { title: "Marigold task" }, habit: { title: "Marigold habit", days: [] }, countdown: { title: "Marigold day", date: "2027-01-08" }, collection: { title: "Marigold set" }, bookmark: { guid: "abcdefghijkl", url: "https://example.org/", title: "x", reason: "Marigold reason" }, step: { text: "Marigold step", bookmarks: [] }, block: { title: "Marigold block", day: "2027-01-08", from: 540, to: 600 } };
is("every kind of record is known here", Object.keys(samples).sort(), [...R.kinds].sort());
for (const [kind, fields] of Object.entries(samples)) await L.add(kind, fields);
const { record: done } = await L.add("task", { title: "Finished one" }); await L.change(done, { state: "done" });
await IOUtils.writeUTF8(PathUtils.join(folder, "spaces.json.corrupt"), "{}");
await D.open();
is("no kind goes without words", /undefined|NaN/.test(sheet().innerText), false);
is("one Space has its own words", lines().some(l => l.startsWith("With its pins and its Home")), true);
is("each is counted", ["1 note", "2 tasks", "1 habit", "1 countdown", "1 collection of bookmarks", "1 record of a bookmark", "1 next step", "1 time block"].filter(w => !lines().some(l => l.startsWith(w))), []);
{ const names = (await ChromeUtils.importESModule("resource:///modules/sennit/Stored.sys.mjs").Stored.list()).files.map(f => f.name); is("the file itself stands before its copy", names.indexOf("library.sqlite") < (names.indexOf("library-copy.sqlite") + 1 || 99), true); }
await wait(400); await picture("data");
await press("Show tasks");
is("finished ones are listed too", [heading(), lines().filter(l => l != "Delete")], ["2 tasks", ["Marigold task", "Finished one", "Done"]]); await picture("tasks");
await press("Delete Finished one"); is("one can be deleted", [heading(), said()], ["1 task", "Deleted the task"]);
document.querySelector("#sennit-message button").click(); await wait(500); is("Undo shows it again", [heading(), lines().filter(l => l != "Delete")], ["2 tasks", ["Marigold task", "Finished one", "Done"]]);
{ const remove = [...sheet().querySelectorAll("button")].filter(b => b.textContent == "Delete"); remove[0].focus(); remove[0].click(); await wait(500); is("the keyboard goes on to the next one", document.activeElement.getAttribute("aria-label"), "Delete Finished one"); }
await L.add("task", { title: "From elsewhere" }); await wait(300); is("a change from another window shows too", heading(), "2 tasks");
{ gURLBar.focus(); await L.add("task", { title: "And again" }); await wait(300); is("without taking the keyboard away", [heading(), gURLBar.focused], ["3 tasks", true]); }
await L.clear("task"); await wait(300); is("an empty list says so", [heading(), lines()], ["0 tasks", ["No tasks"]]); await L.add("task", samples.task); await wait(300);
await press("Back"); await press("Delete all notes");
is("deleting many asks first", [heading(), document.activeElement.textContent, (await L.list("note")).length], ["Delete 1 note?", "Cancel", 1]); await picture("ask");
is("in words for one or many, with the same order of buttons as elsewhere", [sheet().querySelector("p").textContent, [...sheet().querySelectorAll(".sennit-row button")].map(b => b.textContent)], ["Sennit’s own copy goes too. This cannot be undone.", ["Delete for good", "Cancel"]]);
await press("Delete for good"); is("then they are gone", [(await L.list("note")).length, said(), heading()], [0, "Deleted all notes", "Your data"]);
const file = PathUtils.join(PathUtils.tempDir, `sennit-data-${Date.now()}.json`);
await D.export(file); const out = JSON.parse(await IOUtils.readUTF8(file)); await IOUtils.remove(file);
is("the export holds all of it", [out.library.records.map(r => r.kind).sort(), out.layout.edge, out.spaces.spaces?.length ?? out.spaces.length], [["block", "bookmark", "collection", "countdown", "habit", "step", "task"], "left", Spaces.all.length]);
await press("Delete old copies"); is("old copies go on request", await IOUtils.exists(PathUtils.join(folder, "spaces.json.corrupt")), false);
// A folder with something in it cannot be deleted like a file, as one that another program holds in Windows.
{ const held = PathUtils.join(folder, "spaces.json.corrupt"); await IOUtils.makeDirectory(PathUtils.join(held, "x")); await D.open(); await wait(300); await press("Delete old copies"); is("a file that cannot be deleted is told", said(), "Not everything could be deleted. Another program may be using it"); await IOUtils.remove(held, { recursive: true }); await D.open(); await wait(300); }
await press("Reset the layout"); is("the layout goes back", gSennit.Layout.get().edge, gSennit.Layout.DEFAULTS.edge); gSennit.Layout.undo(); await wait(300);
await press("Delete everything you wrote"); await press("Delete for good");
is("nothing is left", (await L.list(null)).length, 0);
const left = []; for (const path of await IOUtils.getChildren(folder)) { const bytes = await IOUtils.read(path); if (new TextDecoder("latin1").decode(bytes).includes("Marigold")) left.push(PathUtils.filename(path)); }
is("no file still holds the words", left, []);
for (let i = 0; i < 101; i++) await L.add("task", { title: `Task ${i}` });
await D.show("task"); is("long lists come in parts", sheet().querySelectorAll("li").length, 100); await press("Show more of 101"); is("and go on", sheet().querySelectorAll("li").length, 101);
await layout({ edge: "left" }, 700, 600); await D.open(); await wait(400); is("it starts at its heading", document.getElementById("sennit-sheet").scrollTop, 0); await picture("small");
