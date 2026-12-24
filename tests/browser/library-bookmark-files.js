// Leaving with the bookmarks and coming back. BKM-04, docs/product.md "Leave".
const { Bookmarks: B } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
const { BookmarkFiles: X } = ChromeUtils.importESModule("resource:///modules/sennit/BookmarkFiles.sys.mjs");
const L = gSennit.library.store, F = PlacesUtils.bookmarks;
const refused = async work => { try { await work(); return "nothing"; } catch (e) { return e.name; } };
const empty = async () => { await F.eraseEverything(); await wait(300); await L.clear("bookmark"); await L.clear("collection"); };
const shape = async () => { const walk = n => n.type == PlacesUtils.TYPE_X_MOZ_PLACE_CONTAINER ? { [n.title]: (n.children ?? []).map(walk) } : n.type == PlacesUtils.TYPE_X_MOZ_PLACE_SEPARATOR ? "-----" : n.uri; const t = await PlacesUtils.promiseBookmarksTree(""); return t.children.map(walk); };
const details = async () => { const names = new Map((await L.list("collection")).map(c => [c.id, c.title])); return (await B.list()).map(b => [b.title, b.reason, b.unread, b.tags, b.collections.map(id => names.get(id))]).sort(); };
await empty(); await B.start();

const odd = `<script>alert("x")</script> & "quotes" 日本`;
await F.insertTree({ guid: F.toolbarGuid, children: [
  { url: "https://first.example/?a=1&b=2", title: odd },
  { type: F.TYPE_FOLDER, title: "Field trials", children: [{ url: "https://plots.example/", title: "Plots" }, { type: F.TYPE_SEPARATOR }, { type: F.TYPE_FOLDER, title: "Old", children: [{ url: "https://old.example/", title: "Old one" }] }, { url: "https://drift.example/", title: "Drift" }] },
  { type: F.TYPE_FOLDER, title: "Empty", children: [{ url: "https://drift.example/", title: "Drift again" }] }, { type: F.TYPE_FOLDER, title: "Nothing in it", children: [] }] });
await F.insertTree({ guid: F.menuGuid, children: [{ url: "https://menu.example/", title: "In the menu" }] });
const thesis = (await L.add("collection", { title: "Thesis" })).record;
await B.change(await B.find("https://plots.example/"), { reason: "Line one\nline <two>", collections: [thesis.id], unread: true, tags: ["methods", "a tag"] });
const [tree, all] = [await shape(), await details()];
const [json, html] = [await X.write("json"), await X.write("html")];

is("the same file again finds everything there", await X.read(json).then(p => [p.fresh, p.there, p.refused]), [0, 6, 0]);
await (await X.read(json)).apply();
is("and adds nothing, not even a line between bookmarks", await shape(), tree);
await empty();
let plan = await X.read(json);
is("looking adds nothing", [plan.fresh, (await B.list()).length], [6, 0]);
const done = await plan.apply();
is("JSON keeps folders and order", await shape(), tree);
is("and reasons, tags, collections and the unread mark", await details(), all);
await done.undo();
is("undo leaves no bookmark, folder or record", [(await B.list()).length, (await shape()).map(r => Object.values(r)[0].length), (await L.list("bookmark")).length, (await L.list("collection")).length], [0, [0, 0, 0, 0], 0, 0]);

plan = await X.read(html); await plan.apply();
is("HTML keeps folders and order", await shape(), tree);
is("and titles, reasons and tags", (await details()).map(d => [d[0], d[1], d[3]]), all.map(d => [d[0], d[1], d[3]]));
is("the page's text never becomes markup", html.includes("<script>"), false);

// Undo takes back the import and nothing else
await empty();
const taken = await (await X.read(json)).apply(), trials = (await B.find("https://plots.example/")).folder;
await B.save({ url: "https://mine.example/", title: "Saved since", folder: trials });
await F.remove((await B.find("https://menu.example/")).guid); await wait(300);
await taken.undo(); await wait(300);
is("a bookmark saved since stays, in its folder", (await B.list()).map(b => [b.title, b.folderName]), [["Saved since", "Field trials"]]);
is("and nothing is mistaken for a loss", (await B.lost()).length, 0);

await empty();
const later = await (await X.read(json)).apply();
await B.change(await B.find("https://plots.example/"), { reason: "edited since" });
await later.undo(); await wait(300);
is("an imported one that was edited since stays whole", [await details().then(l => l.map(d => d.slice(0, 2))), (await B.lost()).length], [[["Plots", "edited since"]], 0]);

// A bookmark that is there keeps its folder, and gets a reason only if it has none.
await empty(); await F.insert({ parentGuid: F.unfiledGuid, url: "https://plots.example/", title: "Mine" });
await (await X.read(json)).apply();
is("a bookmark that is already there stays as it is and gets the reason", await B.list().then(l => l.filter(b => b.url == "https://plots.example/").map(b => [b.title, b.reason, b.folder == F.unfiledGuid])), [["Mine", "Line one\nline <two>", true]]);
await B.change(await B.find("https://plots.example/"), { reason: "my own words" });
await (await X.read(json)).apply();
is("its own reason is never replaced", (await B.find("https://plots.example/")).reason, "my own words");

await empty(); await F.insert({ parentGuid: F.unfiledGuid, url: "https://plots.example/", title: "Mine" });
await B.change(await B.find("https://plots.example/"), { reason: "my own words" });
const filled = await (await X.read(json)).apply();
is("one with a reason still gets the tags and collections it lacks", (await details()).find(d => d[0] == "Mine"), ["Mine", "my own words", false, ["a tag", "methods"], ["Thesis"]]);
await filled.undo();
is("and undo takes them back", await details(), [["Mine", "my own words", false, [], []]]);

// The disk is full in the middle: Firefox has its half, the Library does not
const real = L.import; L.import = async () => { throw new Error("full"); };
is("an import that fails says so", await refused(async () => (await X.read(json)).apply()), "Error");
L.import = real;
is("and leaves nothing behind", [await details(), (await shape()).map(r => Object.values(r)[0].length)], [[["Mine", "my own words", false, [], []]], [0, 0, 1, 0]]);

// What other browsers write, and files that must not get in
await empty();
const chrome = `<!DOCTYPE NETSCAPE-Bookmark-file-1><META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8"><TITLE>Bookmarks</TITLE><H1>Bookmarks</H1><DL><p>
<DT><H3 ADD_DATE="1700000000" PERSONAL_TOOLBAR_FOLDER="true">Bookmarks bar</H3><DL><p><DT><A HREF="https://chrome.example/" ADD_DATE="1700000000" ICON="data:image/png;base64,x">From Chrome</A>
<DT><H3>Papers</H3><DL><p><DT><A HREF="https://paper.example/">Paper</A><DT><A HREF="javascript:alert(1)">Bad</A></DL><p></DL><p><DT><A HREF="https://other.example/">Other</A></DL><p><img src="http://127.0.0.1:8765/spy">`;
await fetch("http://127.0.0.1:8765/seen-requests");
plan = await X.read(chrome); await plan.apply();
is("a file from another browser is read", [plan.fresh, plan.refused, (await B.list()).map(b => [b.title, b.folderName]).sort()], [3, 1, [["From Chrome", "toolbar"], ["Other", "unfiled"], ["Paper", "Papers"]]]);
is("the date it was saved comes along", (await B.find("https://chrome.example/")).added, 1700000000000);
is("nothing is fetched while reading", await (await fetch("http://127.0.0.1:8765/seen-requests")).json(), []);
let deep = { title: "x", children: [] }; for (let i = 0; i < 60; i++) deep = { title: "x", children: [deep] };
for (const [what, text] of [["nonsense", "hello"], ["a newer version", json.replace('"version":1', '"version":2')], ["folders without end", JSON.stringify({ format: "sennit-bookmarks", version: 1, roots: { toolbar: deep.children } })]]) is(`${what} is refused`, await refused(() => X.read(text)), "Invalid");
