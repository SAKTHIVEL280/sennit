// Listing, exporting, importing and clearing. docs/home.md and docs/resilience.md.
const bad = [];
const is = (what, got, want) => (window.sennitStep = what, JSON.stringify(got) == JSON.stringify(want) || bad.push(`${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`));
const L = gSennit.library.store, MARK = "zebra-quartz-marker";
const folder = PathUtils.join(PathUtils.profileDir, "sennit");
const holds = async () => { const found = []; for (const p of await IOUtils.getChildren(folder)) if (new TextDecoder("latin1").decode(await IOUtils.read(p)).includes(MARK)) found.push(PathUtils.filename(p)); return found; };
const refused = async work => { try { await work(); return "nothing"; } catch (e) { return e.name; } };
const lines = async () => (await L.list(null)).map(r => `${r.kind} ${r.title || r.text} ${r.state}`).sort();

await L.add("note", { text: `${MARK} first` });
await L.add("task", { title: `${MARK} second`, due: "2027-01-08" });
await L.change((await L.add("habit", { title: "Read", days: ["2026-12-24"] })).record, { state: "archived" });
const before = await lines();
const text = await L.export();
const saved = JSON.parse(text);
is("the file names its format", [saved.format, saved.version, saved.records.length], ["sennit-library", 1, 3]);

is("importing the same file again finds nothing new", await L.import(text).then(({ fresh, same, changed, refused }) => ({ fresh, same, changed, refused })), { fresh: 0, same: 3, changed: 0, refused: 0 });
is("looking at a file changes nothing", await lines(), before);

// Another window has a draft open when everything is cleared.
const draft = await L.edit((await L.list("note"))[0].id); draft.set(`${MARK} being typed`);
let told = 0; const stop = L.listen(c => { if (c.kind === null) told++; });
await L.clear();
await wait(700);
is("clearing removes every record", await lines(), []);
is("tells every window", told, 1);
is("empties an open draft and does not save it", [draft.state, draft.text, await lines()], ["gone", "", []]);
is("and leaves the words in no file", await holds(), []);
stop();

const plan = await L.import(text);
is("the import is shown before it happens", [plan.fresh, await lines()], [3, []]);
const { undo } = await plan.apply();
is("everything comes back with its state", await lines(), before);
is("and its fields", (await L.list("task"))[0].due, "2027-01-08");
await undo();
is("and can be undone", await lines(), []);
await (await L.import(text)).apply();

// The same record changed on both sides: both stay.
const task = (await L.list("task"))[0]; await L.change(task, { title: "changed here" });
const both = await L.import(text);
is("a record changed on both sides is named", [both.same, both.changed], [2, 1]);
await both.apply();
is("and both versions stay", (await L.list("task")).map(t => t.title).sort(), ["changed here", `${MARK} second`]);

// Files that must not get in
const wrong = change => { const copy = structuredClone(saved); change(copy); return JSON.stringify(copy); };
for (const [what, file] of [["no JSON", "<script>"], ["another format", wrong(f => (f.format = "x"))], ["a newer version", wrong(f => (f.version = 2))], ["no list", wrong(f => (f.records = {}))], ["too many records", wrong(f => (f.records = Array(100001).fill(f.records[0])))]]) {
  is(`${what} is refused`, await refused(() => L.import(file)), "Invalid");
}
const mixed = await L.import(wrong(f => { f.records[0].id = "x' OR 1"; f.records[1].evil = 1; f.records[2].source = "javascript:alert(1)"; }));
is("wrong records are counted and left out", [mixed.fresh, mixed.refused], [0, 3]);

// What was cleared stays away, whatever is still open somewhere
const other = await L.edit((await L.add("note", { text: "keep me open" })).record.id);
const removed = await L.remove((await L.list("task"))[0]);
// One kind only
await L.clear("task");
is("clearing one kind keeps the others", (await lines()).map(l => l.split(" ")[0]), ["habit", "note", "note"]);
is("and an open note of another kind", other.state, "saved");
is("an older undo does not bring a cleared record back", [await refused(() => removed.undo()), (await L.list("task")).length], ["Conflict", 0]);
other.set("not saved yet"); await L.clear("note"); await wait(700);
is("clearing notes ends a note that is being typed", [other.state, (await L.list("note")).length], ["gone", 0]);
is("the empty Library takes new records", (await L.add("task", { title: "new" })).record.revision, 1);
return bad.length ? bad : "PASS";
