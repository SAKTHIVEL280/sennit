// Bookmarks: Firefox keeps the address, title, folder and tags. The Library adds the rest. ADR 6, BKM-01 to BKM-03.
const { Bookmarks: B } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
const L = gSennit.library.store, F = PlacesUtils.bookmarks, soon = () => wait(300);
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

const copy = (await B.save({ url: "https://journal.example/41?page=2", title: "Second copy", another: true }));
is("unless another copy is asked for", [copy.existed, (await F.search("Second copy")).length], [false, 1]);
await copy.undo();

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

// A next step holds on to its bookmarks
const near = (await B.save({ url: "https://near.example/", title: "Near" })).bookmark, far = (await B.save({ url: "https://far.example/", title: "Far" })).bookmark;
const step = (await L.add("step", { text: "Compare the prices", bookmarks: [near.id, far.id] })).record;
is("next steps that use it are known", (await B.uses(far)).map(u => u.text), ["Compare the prices"]);
const parted = await B.remove(near);
is("the step keeps its words and its other page", [(await L.get(step.id)).text, (await L.get(step.id)).bookmarks], ["Compare the prices", [far.id]]);
await parted.undo(); is("undo gives the page back, in its place", (await L.get(step.id)).bookmarks.length == 2 && (await L.get(step.id)).bookmarks[0] == (await B.find(near.url)).id, true);
await F.remove((await B.find(near.url)).guid); await soon();
is("deleted without Sennit, it is asked about, because the step needs it", (await B.lost()).map(b => b.title), ["Near"]);
await B.recover((await B.lost())[0]); await L.remove(await L.get(step.id)); await B.remove(await B.find(near.url)); await B.remove(await B.find(far.url));

// Two windows, and an impatient finger
const shown = (await B.save({ url: "https://two.example/", title: "Two" })).bookmark;
const linked = (await L.add("task", { title: "Compare", bookmark: shown.id })).record;
await B.change(await B.find(shown.url), { reason: "added in the other window" });
is("deleting an outdated copy is refused", await refused(() => B.remove(shown)), "Conflict");
is("before anything is changed", [(await B.find(shown.url))?.reason, (await L.get(linked.id)).bookmark == shown.id], ["added in the other window", true]);
const pressed = await Promise.all([1, 2, 3].map(() => B.save({ url: "https://pressed.example/", title: "Pressed" })));
is("Ctrl+D three times saves once", [pressed.filter(p => !p.existed).length, (await F.search("pressed.example")).length], [1, 1]);

// Undo never destroys what came after it
const first = await B.change(await B.find(shown.url), { reason: "mine" });
await B.change(await B.find(shown.url), { reason: "newer, from the other window" });
is("undo of an older change is refused", [await refused(() => first.undo()), (await B.find(shown.url)).reason], ["Conflict", "newer, from the other window"]);
const saved = await B.save({ url: "https://undone.example/", title: "Undone" });
await B.change(saved.bookmark, { reason: "added since" });
is("undo of a save keeps what was added since", [await refused(() => saved.undo()), !!(await B.find("https://undone.example/"))], ["Conflict", true]);
await B.remove(await B.find("https://undone.example/"));
is("undo of a save that is deleted by now", await refused(() => saved.undo()), "Conflict");

// A step in the middle fails
const whole = await B.find(shown.url), real = L.remove;
L.remove = async () => { throw new Error("full"); };
is("a delete that fails says so", await refused(() => B.remove(whole)), "Error");
L.remove = real;
is("and leaves everything", [(await B.find(shown.url))?.reason, (await L.get(linked.id)).bookmark == whole.id, (await F.fetch(whole.guid))?.title], ["newer, from the other window", true, "Two"]);

// Undo of a delete, after the folder went too
const drawer = await F.insert({ parentGuid: F.unfiledGuid, type: F.TYPE_FOLDER, title: "Drawer" });
const kept = (await B.save({ url: "https://drawer.example/", title: "In the drawer", folder: drawer.guid })).bookmark;
const deleted = await B.remove(kept); await F.remove(drawer.guid);
is("undo works without the folder", [await refused(() => deleted.undo()), (await B.find(kept.url))?.folder], ["nothing", F.unfiledGuid]);

// Tags belong to the address
const tagsOf = address => PlacesUtils.tagging.getTagsForURI(Services.io.newURI(address));
await B.change(await B.find(kept.url), { tags: ["moved"] });
await B.change(await B.find(kept.url), { url: "https://new-drawer.example/" });
is("a new address takes its tags along", [tagsOf("https://new-drawer.example/"), tagsOf("https://drawer.example/")], [["moved"], []]);
await B.remove(await B.find("https://new-drawer.example/"));
is("a deleted bookmark leaves no tag behind", tagsOf("https://new-drawer.example/"), []);

// Firefox's saved searches are not bookmarks
await F.insert({ parentGuid: F.menuGuid, url: "place:sort=8&maxResults=10", title: "Most Visited" });
is("Firefox's saved searches are left out", (await B.list({ search: "most visited" })).length, 0);

// Deleted while Sennit was not looking
const bare = (await B.save({ url: "https://bare.example/", title: "Bare" })).bookmark;
const known = (await B.change((await B.save({ url: "https://known.example/", title: "Known" })).bookmark, { reason: "because" })).bookmark;
for (const b of [bare, known]) await PlacesUtils.withConnectionWrapper("test", db => db.execute("DELETE FROM moz_bookmarks WHERE guid = ?", [b.guid]));
await B.start();
is("the start asks only about the one with a reason", (await B.lost()).map(b => b.title), ["Known"]);

// The start and the listener notice the same loss at the same moment
const both = await Promise.all([1, 2, 3].map(async i => (await B.change((await B.save({ url: `https://both${i}.example/`, title: `Both ${i}` })).bookmark, { reason: "r" })).bookmark));
await F.remove(both.map(b => ({ guid: b.guid })));
is("they do not get in each other's way", await refused(() => B.start()), "nothing");
is("and each loss is listed once", (await B.lost()).filter(b => b.title.startsWith("Both")).length, 3);

for (const b of await B.lost()) await B.remove(b);
is("a lost one can be let go", [(await B.lost()).length, (await L.list("bookmark")).some(r => r.lost)], [0, false]);

// Changed on Firefox's side while Sennit was not looking
const quiet = (await B.change((await B.save({ url: "https://quiet.example/", title: "Quiet" })).bookmark, { reason: "r" })).bookmark;
await PlacesUtils.withConnectionWrapper("test", db => db.execute("UPDATE moz_bookmarks SET title = 'Loud' WHERE guid = ?", [quiet.guid]));
await B.start();
is("the start copies the new title", (await L.get(quiet.id)).title, "Loud");

// Stopped half way: the Library has it, Firefox does not yet
await L.add("bookmark", { guid: "half_way_123", url: "https://half.example/", title: "Half way", reason: "stopped", pending: true });
await B.start();
is("the next start finishes the save", [(await F.fetch("half_way_123"))?.title, (await B.find("https://half.example/")).reason, (await L.list("bookmark")).filter(r => r.pending).length], ["Half way", "stopped", 0]);
is("nothing is there twice", (await F.search("half.example")).length, 1);
