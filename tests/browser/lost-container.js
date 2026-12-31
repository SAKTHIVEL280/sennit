// HOM-07, SPC-02: a page saved in a container opens in that container from everywhere. When the container was deleted, Sennit asks before it opens the page with another account. docs/resilience.md, docs/product.md.
await until("Spaces are ready", () => S.row); const { Containers } = ChromeUtils.importESModule("resource:///modules/sennit/Containers.sys.mjs"), { Bookmarks: B } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs"), L = gSennit.library.store;
await PlacesUtils.bookmarks.eraseEverything(); await L.clear(); await B.start(); await layout({ edge: "left", address: "bar" }, 1280, 800);
const clinic = Containers.save(null, { name: "Clinic", icon: "key", color: "rose" }), home = Containers.save(null, { name: "Household", icon: "user", color: "leaf" }); S.create({ name: "Garden", icon: "leaf", color: "leaf", container: home }); await wait(500);
const sheet = () => document.getElementById("sennit-sheet"), words = e => e.innerText.replace(/\s+/g, " ").trim(), press = async label => { [...sheet().querySelectorAll("button")].find(b => (b.getAttribute("aria-label") ?? b.textContent) == label).click(); await wait(600); };
const made = async (work, name) => { const before = new Set(gBrowser.tabs); await work(); await until(`${name}: a tab`, () => [...gBrowser.tabs].some(t => !before.has(t) && t.linkedBrowser.currentURI.spec.includes(encodeURIComponent(name)))); const tab = [...gBrowser.tabs].find(t => !before.has(t) && t.linkedBrowser.currentURI.spec.includes(encodeURIComponent(name))); const id = tab.userContextId; gBrowser.removeTab(tab); await wait(500); return id; };
const save = async (name, container) => (await B.save({ url: url(name), title: name, container, space: S.now.id })).bookmark;

// From everywhere with the login it was saved with
const results = await save("Results", clinic), beds = await save("Beds", home); await B.change(results, { unread: true });
is("from the list of bookmarks", await made(() => gSennit.bookmarks.visit(results), "Results"), clinic);
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs"); gSennit.home.change(saved => (saved.cards = ["sites", "reading", "next"].map((kind, i) => HomeRules.makeCard(kind, { id: `${kind}${i}`, w: 4, h: 4 })))); await wait(300);
const there = await open("Clinic hours"); const page = gBrowser.addTrustedTab(url("Ward"), { userContextId: clinic }); gBrowser.selectedTab = page; await until("the page is there", () => page.label == "Ward"); TabContextMenu.contextTab = page; document.getElementById("sennit-add-shortcut").doCommand(); await wait(500); gBrowser.removeTab(page); gBrowser.removeTab(there); await wait(600);
const onHome = async (kind, name) => { if (gSennit.home.element.hidden) { BrowserCommands.home(); await wait(500); } const b = await until(`${name} on Home`, () => [...document.querySelectorAll(`#sennit-home .card[data-kind=${kind}] .in button`)].find(b => (b.getAttribute("aria-label") ?? b.textContent).includes(name))); return made(() => b.click(), name); };
is("a shortcut on Home", await onHome("sites", "Ward"), clinic); is("the reading list on Home", await onHome("reading", "Results"), clinic);
is("no question for a container that is there", !!sheet(), false);

// The container goes. Both pages stay saved.
const step = (await L.add("step", { text: "Compare both", bookmarks: [results.id, beds.id], space: S.now.id })).record; await Containers.delete(clinic); await wait(600);
const count = () => gBrowser.tabs.length, tabs = count(); gSennit.bookmarks.visit(await B.find(url("Results"))); await until("it asks first", sheet);
is("the question", words(sheet().querySelector("h1")), "Where should this page open?"); is("nothing is open yet", count(), tabs); is("it names the page and why", words(sheet().querySelector("p")), "“Results” was saved in a container that was deleted. Another container means other logins.");
is("what there is to choose, the Space’s own first", [...sheet().querySelectorAll("li .text")].map(words), ["Household Used by Garden", "No container"]); is("the keyboard stands on Cancel", document.activeElement.textContent, "Cancel"); await wait(500); await picture("lost-container");
await press("Cancel"); is("Cancel opens nothing", [count(), !!sheet(), (await B.find(url("Results"))).container], [tabs, false, clinic]);
gSennit.bookmarks.visit(await B.find(url("Results"))); await until("it asks again", sheet); is("the choice counts", await made(() => press("Open in No container"), "Results"), 0);
is("it is asked once", await made(async () => gSennit.bookmarks.visit(await B.find(url("Results"))), "Results"), 0);

// Several pages of a next step, one of them without its container
await B.change(await B.find(url("Results")), { container: clinic }); await BrowserCommands.home(); await wait(900);
const card = () => document.querySelector('#sennit-home .card[data-kind="next"]'); [...(await until("the card", card)).querySelectorAll("button")].find(b => b.textContent == "Open both pages").click(); await until("the step asks too", sheet);
is("one question for the step", words(sheet().querySelector("p")), "“Results” was saved in a container that was deleted. Another container means other logins."); await press("Open in Household"); await until("both are open", () => S.tabs.filter(t => /Results|Beds/.test(t.linkedBrowser.currentURI.spec)).length == 2);
is("both in the chosen one", S.tabs.filter(t => /Results|Beds/.test(t.linkedBrowser.currentURI.spec)).map(t => t.userContextId), [home, home]);

// A reminder about a page, which is a task that knows it
const { Reminders } = ChromeUtils.importESModule("resource:///modules/sennit/Reminders.sys.mjs"), school = Containers.save(null, { name: "School", icon: "book", color: "teal" });
const about = gBrowser.addTrustedTab(url("Timetable"), { userContextId: school }); gBrowser.selectedTab = about; await until("the page is there", () => about.label == "Timetable"); gSennit.remind.page(about); await until("the form", () => document.getElementById("sennit-remind")); document.querySelector("#sennit-remind .ready button").click(); await wait(500);
let task = (await L.list("task")).find(t => t.source == url("Timetable")); is("the task knows the container", task?.container, school); gBrowser.removeTab(about); await wait(400);
is("its page opens there", await made(() => gSennit.missed.visit(task, task.source, {}), "Timetable"), school); await Containers.delete(school); await wait(500);
gSennit.missed.visit(task, task.source, {}); await until("without it, it asks", sheet); is("and names it", words(sheet().querySelector("p")).startsWith("“Timetable” was saved"), true); is("then it opens where the person says", await made(() => press("Open in Household"), "Timetable"), home);
task = (await L.list("task")).find(t => t.source == url("Timetable")); is("and the task remembers", task.container, home); const old = (await L.add("task", { title: "Ring the nursery", source: url("Nursery"), space: S.now.id })).record; is("one from before takes that of the Space", await made(() => gSennit.missed.visit(old, old.source, {}), "Nursery"), home);
