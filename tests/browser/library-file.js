// The Library's file under faults, each in a folder of its own. docs/resilience.md, "Prove recovery with faults".
const { LibraryFile } = ChromeUtils.importESModule("resource:///modules/sennit/LibraryFile.sys.mjs");
const { Sqlite } = ChromeUtils.importESModule("resource://gre/modules/Sqlite.sys.mjs");
const root = await IOUtils.createUniqueDirectory(PathUtils.tempDir, "sennit-library");
const MARK = "zebra-quartz-marker";
const add = (file, id, text) => file.write(db => db.execute("INSERT INTO records VALUES (?, 'note', 1, 'open', 1, 1, 1, ?)", [id, JSON.stringify({ text })]));
const texts = async file => (await file.read("SELECT fields FROM records ORDER BY id")).map(r => JSON.parse(r.getResultByIndex(0)).text);
const lifetime = async file => (await file.read("SELECT lifetime FROM profile"))[0].getResultByIndex(0);
const refused = async work => { try { await work(); return "nothing"; } catch (e) { return e.name; } };
const holds = async path => new TextDecoder("latin1").decode(await IOUtils.read(path)).includes(MARK);
const inFolder = async folder => (await IOUtils.getChildren(folder)).map(p => PathUtils.filename(p).replace(/\d{10,}/, "#")).sort();
const junk = new TextEncoder().encode("this is no database ".repeat(400));
const made = async (name, ...notes) => {
  const folder = PathUtils.join(root, name), file = new LibraryFile(folder);
  for (const [i, text] of notes.entries()) await add(file, `n${i}`, text);
  const born = await lifetime(file);
  await file.close();
  return { folder, born, path: PathUtils.join(folder, "library.sqlite"), copy: PathUtils.join(folder, "library-copy.sqlite"), again: () => new LibraryFile(folder) };
};

{ const k = await made("plain", "one", "two"), file = k.again();
  is("what was written is there", [await texts(file), file.problem], [["one", "two"], null]);
  await file.close(); }

{ const k = await made("half", "one"), file = k.again();
  is("a write that fails half way is reported", await refused(() => file.write(async db => { await db.execute("UPDATE records SET fields = '{}'"); await db.execute("INSERT INTO nowhere VALUES (1)"); })), "NotSaved");
  is("and leaves everything as it was", await texts(file), ["one"]);
  await add(file, "n9", "after");
  is("the next write works", await texts(file), ["one", "after"]);
  await file.close(); }

{ // SQLite reports a limit on the size of the file with the same error as a full disk.
  const k = await made("full", "one"), file = k.again();
  let connection; await file.write(async db => { connection = db; });
  const pages = (await file.read("PRAGMA page_count"))[0].getResultByIndex(0);
  await connection.execute(`PRAGMA max_page_count = ${pages}`);
  is("a full disk is reported", await refused(() => add(file, "big", "x".repeat(200000))), "NotSaved");
  is("and the old records can be read", await texts(file), ["one"]);
  await connection.execute("PRAGMA max_page_count = 1000000");
  await add(file, "small", "fits again");
  is("with room it goes on", (await texts(file)).length, 2);
  await file.close(); }

{ const k = await made("damaged", "one"); await IOUtils.write(k.path, junk); await IOUtils.write(`${k.path}-journal`, junk);
  const file = k.again();
  is("for a damaged library the copy takes its place", [await texts(file), file.problem], [["one"], "restored"]);
  is("the damaged file is kept, and SQLite dealt with its journal", await inFolder(k.folder), ["library-copy.sqlite", "library-damaged-#.sqlite", "library.sqlite"]);
  is("alerts from before belong to another lifetime", (await lifetime(file)) != k.born, true);
  await file.close(); }

{ const k = await made("inside", ...Array.from({ length: 60 }, (_, i) => `${i} `.repeat(8000)));
  const bytes = await IOUtils.read(k.path); bytes.fill(255, bytes.length >> 1, (bytes.length >> 1) + 200000); await IOUtils.write(k.path, bytes);
  const file = k.again();
  is("damage in the middle is found", [(await texts(file)).length, file.problem], [60, "restored"]);
  await file.close(); }

{ const k = await made("both", "one"); await IOUtils.write(k.path, junk); await IOUtils.write(k.copy, junk);
  const file = k.again();
  is("without a good copy it starts empty and says so", [await texts(file), file.problem], [[], "damaged"]);
  is("and keeps both files", (await inFolder(k.folder)).filter(n => n.includes("damaged")).length, 2);
  await file.close(); }

// A power cut can leave a file of nothing. SQLite takes that for a new database.
{ const k = await made("empty", "one"), before = await IOUtils.read(k.copy); await IOUtils.write(k.path, new Uint8Array(0));
  const file = k.again();
  is("for an empty library the copy takes its place", [await texts(file), file.problem], [["one"], "restored"]);
  await file.close();
  is("and the copy still holds everything", (await IOUtils.stat(k.copy)).size >= before.length, true); }

{ const k = await made("empties", "one"); for (const path of [k.path, k.copy]) await IOUtils.write(path, new Uint8Array(0));
  const file = k.again();
  is("without any it starts empty and says so", [await texts(file), file.problem], [[], "damaged"]);
  await file.close(); }

{ const k = await made("stopped", "one"); await IOUtils.remove(k.path);
  const file = k.again();
  is("a recovery that was stopped goes on", [await texts(file), file.problem], [["one"], "restored"]);
  await file.close(); }

{ // Another program holds the file, as a virus scanner or a backup does
  const k = await made("locked", "one"), other = await Sqlite.openConnection({ path: k.path });
  await other.execute("BEGIN EXCLUSIVE");
  const file = k.again();
  is("a file that cannot be read now is not called damaged", [await refused(() => texts(file)), file.problem, (await inFolder(k.folder)).filter(n => n.includes("damaged"))], ["NotSaved", null, []]);
  await other.execute("ROLLBACK"); await other.close();
  is("and is used as soon as it can be", await texts(file), ["one"]);
  await file.close(); }

{ const k = await made("newer", "one");
  const db = await Sqlite.openConnection({ path: k.path }); await db.execute("PRAGMA user_version = 999"); await db.close();
  const before = await IOUtils.computeHexDigest(k.path, "sha256"), file = k.again();
  is("a file from a newer Sennit is refused", [await refused(() => texts(file)), await refused(() => add(file, "n5", "x")), file.problem], ["NotSaved", "NotSaved", "newer"]);
  await file.close();
  is("and not touched", (await IOUtils.computeHexDigest(k.path, "sha256")) == before, true); }

{ const k = await made("deleted", "one", MARK);
  is("before deleting, both files hold the word", [await holds(k.path), await holds(k.copy)], [true, true]);
  const old = await IOUtils.read(k.copy);
  let file = k.again(); await file.write(db => db.execute("DELETE FROM records WHERE id = 'n1'")); await file.close();
  for (const path of await IOUtils.getChildren(k.folder)) is(`no trace of it in ${PathUtils.filename(path)}`, await holds(path), false);
  await IOUtils.write(k.copy, old); await IOUtils.setModificationTime(k.copy, Date.now() - 60000);
  file = k.again(); await texts(file); 
  is("after a crash the next start renews the copy", await holds(k.copy), false);
  await file.close(); }
{ // The copy is renewed while Sennit runs, not only when it quits
  const k = await made("hourly", "one"), often = new LibraryFile(k.folder, { copyAfter: 0 }), hourly = k.again();
  await add(often, "n5", MARK);
  is("a change after the pause renews the copy", await holds(k.copy), true);
  await often.close(); const old = await IOUtils.read(k.copy);
  await add(hourly, "n6", "soon after");
  is("a change soon after does not", (await IOUtils.read(k.copy)).length == old.length && !new TextDecoder("latin1").decode(await IOUtils.read(k.copy)).includes("soon after"), true);
  await hourly.close(); }
{ // A change while the copy is being made is in the next one, at the latest when Sennit quits
  const k = await made("meanwhile", "x".repeat(20_000_000)), file = k.again(), fresh = PathUtils.join(k.folder, "library-fresh.sqlite"); await texts(file);
  const first = file.forget(db => db.execute("UPDATE records SET position = 2"));
  while (!(await IOUtils.exists(fresh))) { await wait(1); }
  const second = add(file, "n8", MARK); is("the first is told that it worked", await refused(() => first), "nothing"); await second; await file.close();
  is("the change is in the copy", await holds(k.copy), true); }
{ // Two things are deleted for good at the same time
  const k = await made("twice", "one", "two", "x".repeat(5_000_000)), file = k.again(); await texts(file);
  is("both are told that it worked", await Promise.all([0, 1, 2].map(n => refused(() => file.forget(db => db.execute("DELETE FROM records WHERE id = ?", [`n${n}`]))))), ["nothing", "nothing", "nothing"]);
  await file.close(); }
await IOUtils.remove(root, { recursive: true });
