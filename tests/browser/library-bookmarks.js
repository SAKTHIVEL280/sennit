// Bookmarks: Firefox keeps the address, title, folder and tags. The Library adds the rest. ADR 6, BKM-01 to BKM-03.
const bad = [];
const is = (what, got, want) => (window.sennitStep = what, JSON.stringify(got) == JSON.stringify(want) || bad.push(`${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`));
const { Bookmarks: B } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
const L = gSennit.library.store, F = PlacesUtils.bookmarks, soon = () => new Promise(r => setTimeout(r, 300));
const refused = async work => { try { await work(); return "nothing"; } catch (e) { return e.name; } };
const titles = async what => (await B.list(what)).map(b => b.title);
await F.eraseEverything(); // Firefox brings four of its own
await B.start();

// Saving
const paper = await B.save({ url: "https://journal.example/41?page=2#table", title: "Sample size" });
is("one bookmark, in Firefox's own list", (await F.search("journal.example")).map(b => [b.title, b.url.href]), [["Sample size", "https://journal.example/41?page=2#table"]]);
is("and one record beside it", (await L.list("bookmark")).map(r => [r.guid == paper.bookmark.guid, r.pending]), [[true, false]]);
const again = await B.save({ url: "https://journal.example/41?page=2#table", title: "Other words" });
is("saving it again opens the one there is", [again.existed, again.bookmark.guid == paper.bookmark.guid, (await B.list()).length], [true, true, 1]);
is("another part of the page is another bookmark", (await B.save({ url: "https://journal.example/41?page=2", title: "Whole paper" })).existed, false);
for (const url of ["javascript:alert(1)", "about:config", "file:///etc/hosts", "https://ana:pw@site.example/"]) is(`${url} is not saved`, await refused(() => B.save({ url, title: "x" })), "Invalid");

// What Sennit adds, and what Firefox keeps
const thesis = (await L.add("collection", { title: "Thesis" })).record, stats = (await L.add("collection", { title: "Statistics" })).record;
let one = await B.find("https://journal.example/41?page=2#table");
const edited = await B.change(one, { reason: "Check the sample sizes", collections: [thesis.id, stats.id], unread: true, tags: ["methods", "plots"], title: "Sample size and drift" });
one = edited.bookmark;
is("both halves are read as one", [one.title, one.reason, one.unread, one.tags], ["Sample size and drift", "Check the sample sizes", true, ["methods", "plots"]]);
is("Firefox has the title and the tags", [(await F.fetch(one.guid)).title, PlacesUtils.tagging.getTagsForURI(Services.io.newURI(one.url))], ["Sample size and drift", ["methods", "plots"]]);
is("search finds the reason", await titles({ search: "sample sizes" }), ["Sample size and drift"]);
is("a tag, an address and a collection too", [await titles({ search: "plots" }), (await titles({ search: "journal.example/41" })).length, await titles({ search: "statistics" })], [["Sample size and drift"], 2, ["Sample size and drift"]]);
is("the reading list is every unread bookmark", await titles({ unread: true }), ["Sample size and drift"]);
await L.remove(stats);
is("deleting a collection keeps its bookmarks", [(await B.list()).length, await titles({ collection: thesis.id })], [2, ["Sample size and drift"]]);
await edited.undo();
is("undo reaches both halves", await B.find(one.url).then(b => [b.title, b.reason, b.unread, b.tags]), ["Sample size", "", false, []]);

// Someone else changes Firefox's half: an extension, an import, the bookmarks bar
one = (await B.change(await B.find(one.url), { reason: "why I kept it" })).bookmark;
await F.update({ guid: one.guid, title: "Renamed on the bar" }); await soon();
is("a new title elsewhere reaches the copy", (await L.list("bookmark")).find(r => r.guid == one.guid).title, "Renamed on the bar");
await F.remove(one.guid); await soon();
is("a bookmark deleted elsewhere is listed as lost, with its reason", (await B.lost()).map(b => [b.title, b.reason]), [["Renamed on the bar", "why I kept it"]]);
is("and is not in the list any more", (await B.list()).length, 1);
await B.recover((await B.lost())[0]);
is("it can be brought back", [(await B.find(one.url)).reason, (await B.lost()).length], ["why I kept it", 0]);
const plain = await B.save({ url: "https://plain.example/", title: "Plain" });
await F.remove(plain.bookmark.guid); await soon();
is("one without anything added asks nothing", [(await B.lost()).length, (await L.list("bookmark")).some(r => r.title == "Plain")], [0, false]);
await F.insert({ parentGuid: F.toolbarGuid, url: "https://bar.example/", title: "From the bar" });
is("a bookmark Sennit did not save is in the list too", (await B.find("https://bar.example/")).title, "From the bar");
is("and can get a reason", (await B.change(await B.find("https://bar.example/"), { reason: "later" })).bookmark.reason, "later");

// Deleting, with a task that points to it
const target = await B.find("https://bar.example/");
const task = (await L.add("task", { title: "Read it on Tuesday", bookmark: target.id })).record;
is("tasks that use it are known", (await B.uses(target)).map(t => t.title), ["Read it on Tuesday"]);
const gone = await B.remove(target);
is("deleting keeps the task as plain text", [await B.find(target.url), (await L.get(task.id)).title, (await L.get(task.id)).bookmark], [null, "Read it on Tuesday", null]);
await soon();
is("and is not mistaken for a loss", (await B.lost()).length, 0);
await gone.undo();
const back = await B.find(target.url);
is("undo brings back all of it", [back.guid == target.guid, back.reason, back.folder, (await L.get(task.id)).bookmark == back.id], [true, "later", F.toolbarGuid, true]);
await (await B.remove(back, { tasks: true })).undo();
is("also when the task went with it", (await L.get(task.id)).bookmark == (await B.find(target.url)).id, true);

// Stopped half way: the Library has it, Firefox does not yet
await L.add("bookmark", { guid: "half_way_123", url: "https://half.example/", title: "Half way", reason: "stopped", pending: true });
await F.eraseEverything(); // Firefox brings four of its own
await B.start();
is("the next start finishes the save", [(await F.fetch("half_way_123"))?.title, (await B.find("https://half.example/")).reason, (await L.list("bookmark")).filter(r => r.pending).length], ["Half way", "stopped", 0]);
is("nothing is there twice", (await F.search("half.example")).length, 1);
return bad.length ? bad : "PASS";
