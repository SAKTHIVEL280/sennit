// BKM-01 to BKM-04: one list of bookmarks. Every way Firefox has into it leads to Sennit's screens.
const { Bookmarks: B } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
const L = gSennit.library.store, F = PlacesUtils.bookmarks, M = gSennit.bookmarks;
const sheet = () => document.getElementById("sennit-sheet");
const heading = () => sheet()?.querySelector("h1").textContent;
const said = () => document.getElementById("sennit-message")?.querySelector("span").textContent;
const say = async words => { [...document.querySelectorAll("#sennit-message button")].find(b => b.textContent == words).click(); await wait(500); };
const press = async words => { [...sheet().querySelectorAll("button")].find(b => (b.getAttribute("aria-label") || b.textContent) == words).click(); await wait(500); };
const field = name => document.getElementById(`sennit-bookmark-${name}`);
const rows = () => [...sheet().querySelectorAll("li .text")].map(r => r.innerText.split("\n"));
const command = async id => { document.getElementById(id).doCommand(); await wait(700); };
const firefoxWindows = () => [!!Services.wm.getMostRecentWindow("Places:Organizer"), !!document.querySelector("#window-modal-dialog[open]"), document.getElementById("editBookmarkPanel")?.state ?? "closed", SidebarController.isOpen];
const quiet = [false, false, "closed", false];
await F.eraseEverything(); await wait(300);

// Saving
const paper = await open("Sample sizes"); gBrowser.selectedTab = paper; await wait(300);
await command("Browser:AddBookmarkAs");
is("Ctrl+D saves in one step", [said(), (await B.list()).map(b => [b.title, b.url]), !!sheet()], ["Saved to your bookmarks", [["Sample sizes", paper.linkedBrowser.currentURI.spec]], false]);
await picture("saved");
await say("Undo");
is("Undo takes it back", (await B.list()).length, 0);
await command("Browser:AddBookmarkAs"); await say("Add a reason");
is("the reason can follow", [heading(), document.activeElement.id], ["Bookmark", "sennit-bookmark-reason"]);
field("reason").value = "Compare the sample sizes"; field("collection").value = "Thesis"; field("tags").value = "drift, trials, drift";
await picture("edit");
sheet().requestSubmit(); await wait(700);
const kept = (await B.list())[0];
is("it is kept", [kept.reason, kept.tags, (await L.list("collection")).map(c => c.title), kept.collections.length, !!sheet()], ["Compare the sample sizes", ["drift", "trials"], ["Thesis"], 1, false]);
await command("Browser:AddBookmarkAs");
is("a second Ctrl+D opens the one there is", [heading(), field("reason").value, (await B.list()).length], ["Bookmark", "Compare the sample sizes", 1]);
// Another command closes the form. What was typed can be brought back. Cancel means it.
document.getElementById("sennit-message")?.remove(); field("reason").focus(); field("reason").select(); field("reason").setUserInput("Ask Mira about the plots");
await M.open(); await wait(400);
is("what was typed is not lost", [heading(), said()], ["Bookmarks", "Your changes were not saved"]); await picture("typed");
await say("Open them again");
is("it stands there as before", [heading(), field("reason").value, document.activeElement.id], ["Bookmark", "Ask Mira about the plots", "sennit-bookmark-reason"]);
await press("Cancel"); is("Cancel asks nothing", [sheet(), document.getElementById("sennit-message")], [null, null]);
// Enter saves a reason, as in every other field. Shift+Enter starts a new line.
const enter = async shift => { const key = new KeyboardEvent("", { key: "Enter", code: "Enter", keyCode: 13, shiftKey: shift }), tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor); tip.beginInputTransactionForTests(window); const held = new KeyboardEvent("", { key: "Shift", code: "ShiftLeft" }); if (shift) tip.keydown(held); tip.keydown(key); tip.keyup(key); if (shift) tip.keyup(held); await wait(600); };
await command("Browser:AddBookmarkAs"); field("reason").focus(); field("reason").setSelectionRange(99, 99);
await enter(true); is("Shift+Enter starts a line", [field("reason")?.value, !!sheet()], ["Compare the sample sizes\n", true]);
field("reason").setUserInput("Compare the sizes"); await enter(false);
is("Enter saves it", [sheet(), (await B.list())[0].reason, said()], [null, "Compare the sizes", "Changed the bookmark"]);
await say("Undo"); is("and Undo works", (await B.list())[0].reason, "Compare the sample sizes");

// Not a web page, a link, all tabs
const strange = gBrowser.addTrustedTab("about:license"); gBrowser.selectedTab = strange; await wait(700); await command("Browser:AddBookmarkAs");
is("only web pages are saved", [said(), (await B.list()).length], ["Only web pages can be saved", 1]); gBrowser.removeTab(strange);
gBrowser.selectedTab = paper; await PlacesCommandHook.bookmarkLink(url("Linked"), "A link"); await wait(300);
is("a link is saved with its text", (await B.list())[0].title, "A link");
await open("Second"); await open("Third"); await command("Browser:BookmarkAllTabs");
is("all tabs are saved, but none twice", [said(), (await B.list()).length], ["Saved 2 bookmarks, 1 was there already", 4]);

// Firefox's own ways in
for (const [name, act] of Object.entries({
  "Ctrl+Shift+O": () => command("Browser:ShowAllBookmarks"),
  "Ctrl+B": () => SidebarController.toggle("viewBookmarksSidebar"),
  "a menu": () => PlacesCommandHook.showPlacesOrganizer("BookmarksToolbar"),
})) {
  await act(); await wait(700);
  is(`${name} opens this list and nothing of Firefox's`, [heading(), firefoxWindows()], ["Bookmarks", quiet]);
  await press("Done");
}
const node = await PlacesUIUtils.promiseNodeLikeFromFetchInfo(await F.fetch(kept.guid));
await PlacesUIUtils.showBookmarkDialog({ action: "edit", node }, window); await wait(500);
is("editing from the bookmarks bar too", [heading(), field("title").value, firefoxWindows()], ["Bookmark", "Sample sizes", quiet]);
await press("Cancel");

// The list
await M.open();
is("newest first, with the reason", [rows().length, rows().at(-1)], [4, ["Sample sizes", "127.0.0.1:8765", "Thesis", "Compare the sample sizes"]]);
is("nothing stands above the search", sheet().innerText.split("\n").filter(Boolean)[1], "Third");
const drop = () => [...sheet().querySelectorAll("button")].find(b => b.textContent == "Delete this collection").checkVisibility();
is("no collection is chosen, so none can be deleted", drop(), false);
await wait(400); await picture("list");
const find = sheet().querySelector("#sennit-find-bookmark"); find.value = "SAMPLE thesis"; find.dispatchEvent(new Event("input")); await wait(500);
is("words from the reason and the collection find it", rows().map(r => r[0]), ["Sample sizes"]);
await press("Edit Sample sizes"); field("title").value = "Drift in trials"; sheet().requestSubmit(); await wait(700);
is("after a change the list is where it was", [heading(), sheet().querySelector("#sennit-find-bookmark").value, rows()[0][0], said()], ["Bookmarks", "SAMPLE thesis", "Drift in trials", "Changed the bookmark"]);
await say("Undo"); is("a change can be undone", (await B.find(kept.url)).title, "Sample sizes");
await M.open(); await press("Edit Sample sizes"); field("url").value = "https://mira:secret@example.org/"; sheet().requestSubmit(); await wait(300);
is("an address with a password is refused", [heading(), document.activeElement.id, sheet().querySelector(".sennit-wrong").hidden], ["Bookmark", "sennit-bookmark-url", false]);
await press("Cancel");
const before = gBrowser.tabs.length; sheet().querySelectorAll("li .text")[0].click(); await wait(900);
is("a click opens it in a new tab", [!!sheet(), gBrowser.tabs.length - before], [false, 1]);

// Collections and tasks
const thesis = (await L.list("collection"))[0].id;
await M.open({ show: thesis }); is("one collection", rows().map(r => r[0]), ["Sample sizes"]);
is("this one can be deleted", drop(), true);
await press("Delete this collection");
is("its bookmarks stay", [(await L.list("collection")).length, (await B.list()).length], [0, 4]);
const mine = await B.find(kept.url); await L.add("task", { title: "Read page 4", bookmark: mine.id }); const step = (await L.add("step", { text: "Ask about page 5", bookmarks: [mine.id] })).record;
await M.edit(mine); await press("Delete bookmark");
is("tasks and next steps are named first", ["1 task and 1 next step belong to it", "Read page 4", "Ask about page 5"].filter(t => !sheet().innerText.includes(t)), []); await picture("tasks");
await press("Delete only the bookmark");
is("the task stays", [await B.find(kept.url), (await L.list("task")).map(t => [t.title, t.bookmark])], [null, [["Read page 4", null]]]);
is("the next step too", [(await L.get(step.id)).text, (await L.get(step.id)).bookmarks], ["Ask about page 5", []]); await L.remove(await L.get(step.id));

// Files
const file = PathUtils.join(PathUtils.tempDir, `sennit-${Date.now()}.json`);
await M.exportFile("json", file); is("export says so", said(), "Exported your bookmarks");
await F.eraseEverything(); await wait(400); await M.importFile(file);
is("an import is shown first", [heading(), sheet().querySelector("li").textContent, (await B.list()).length], ["Import bookmarks", "3 new", 0]); is("and nothing else", sheet().innerText.split("\n").filter(Boolean), ["Import bookmarks", "3 new", "Import 3 bookmarks", "Cancel"]); await wait(400); await picture("import");
await press("Import 3 bookmarks"); await wait(500);
is("then it is there", [(await B.list()).length, heading()], [3, "Bookmarks"]);
await IOUtils.writeUTF8(file, `<!DOCTYPE NETSCAPE-Bookmark-file-1><DL><p><DT><A HREF="${url("One of them")}">One of them</A><DT><A HREF="javascript:1">Script</A></DL>`); await M.importFile(file); const first = [...sheet().querySelectorAll("li")].map(l => l.textContent);
is("one that is left out is spoken of as one", first, ["1 new", "1 left out, because it is not a web address"]); sheet().querySelector(".main").click(); await wait(500); await M.importFile(file);
is("and so is one that is there", [...sheet().querySelectorAll("li")].map(l => l.textContent)[1], "1 there already. It stays where it is and only gets what it lacks."); is("the button too", sheet().querySelector(".main").textContent, "Add what it lacks"); sheet().querySelector(".main").click(); await wait(500); await F.remove((await F.fetch({ url: url("One of them") })).guid);
await IOUtils.writeUTF8(file, "no bookmarks"); await M.importFile(file); is("another file is refused in words", said(), "This file holds no bookmarks that Sennit can read"); await IOUtils.remove(file);
await press("Done");

// Many
await F.insertTree({ guid: F.unfiledGuid, children: Array.from({ length: 3000 }, (_, i) => ({ url: `https://example.org/${i}`, title: `Page ${i}` })) });
const start = performance.now(); await M.open(); const took = performance.now() - start;
is("3,000 bookmarks open in under a second, 100 at a time", [took < 1000 || took, rows().length], [true, 100]);
await press("Show more of 3003"); is("more on request", rows().length, 200);
await layout({ edge: "left" }, 700, 600); await picture("small");

// Firefox's window for history also held its bookmarks. History alone opens beside the page.
await layout({ edge: "left" }, 1280, 768); gSennit.spaces.closeForm(); PlacesCommandHook.showPlacesOrganizer("History"); await wait(1500);
is("history opens in its panel", [SidebarController.isOpen, SidebarController.currentID, firefoxWindows()[0]], [true, "viewHistorySidebar", false]); await picture("history");
await layout({ edge: "top" }, 1280, 768); await wait(500); await picture("history-top");
