const bad = [];
const is = (what, got, want) => (window.sennitStep = what, JSON.stringify(got) == JSON.stringify(want) || bad.push(`${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`));
const { LibraryFile } = ChromeUtils.importESModule("resource:///modules/sennit/LibraryFile.sys.mjs");
const L = gSennit.library.store, file = new LibraryFile(PathUtils.join(PathUtils.profileDir, "sennit"));
is("a receipt without a record, or the reverse", (await file.read("SELECT COUNT(*) FROM records r FULL JOIN receipts o ON o.record = r.id WHERE (o.operation IS NULL AND NOT instr(r.fields, 'kept')) OR r.id IS NULL"))[0].getResultByIndex(0), 0);
await file.close(); // Firefox opens a database for one user only
const tasks = await L.list("task"), last = tasks.length - 2;
is("what was saved before the stop is there, without a gap", tasks.map(t => t.title), ["kept", ...Array.from({ length: last + 1 }, (_, i) => `task ${i}`)]);
is("nothing had to be repaired", L.problem, null);
const again = await L.add("task", { title: `task ${last}` }, { operation: `op-${last}` });
is("sending the last one again does not double it", [again.record.id == tasks.at(-1).id, (await L.list("task")).length], [true, tasks.length]);
return bad.length ? bad : `PASS after ${tasks.length} tasks`;
