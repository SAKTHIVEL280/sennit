// The data manager's list: every file and setting of Sennit's has a row. HOM-08.
const bad = [];
const is = (what, got, want) => (window.sennitStep = what, JSON.stringify(got) == JSON.stringify(want) || bad.push(`${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`));
const { Stored } = ChromeUtils.importESModule("resource:///modules/sennit/Stored.sys.mjs");
const L = gSennit.library.store, folder = PathUtils.join(PathUtils.profileDir, "sennit");
await L.add("note", { text: "a" }); await L.add("task", { title: "b" }); await L.add("task", { title: "c" });
const OLD = ["library-damaged-1798125144265.sqlite", "spaces.json-1.corrupt", "spaces.json.corrupt", "spaces.json.kept"];
for (const name of ["spaces.json", "spaces.json.backup", ...OLD]) await IOUtils.writeUTF8(PathUtils.join(folder, name), "{}");
await IOUtils.writeUTF8(PathUtils.join(folder, "surprise.bin"), "?");
const { records, files } = await Stored.list();
is("records are counted by kind", [records.note, records.task, records.habit], [1, 2, 0]);
is("every file has a row", files.map(f => f.name).sort(), (await IOUtils.getChildren(folder)).map(p => PathUtils.filename(p)).sort());
is("a file nobody expected is named as unknown", files.filter(f => /^Unknown/.test(f.what)).map(f => f.name), ["surprise.bin"]);
is("old copies are the ones that may go", files.filter(f => f.old).map(f => f.name).sort(), OLD);
await Stored.removeOld();
is("removing them leaves the rest", (await Stored.list()).files.map(f => f.name).sort(), ["library-copy.sqlite", "library.sqlite", "spaces.json", "spaces.json.backup", "surprise.bin"]);
return bad.length ? bad : "PASS";
