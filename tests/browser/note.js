// PUH-02: coming back to a next step. Its words and the place for the answer stand beside its pages.
await until("Spaces are ready", () => S.row);
const { Bookmarks: B } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
const L = gSennit.library.store, note = () => document.getElementById("sennit-note"), r = e => e.getBoundingClientRect(), panels = () => r(document.getElementById("tabbrowser-tabpanels"));
const said = () => document.getElementById("sennit-message")?.querySelector("span").textContent, card = () => document.querySelector('#sennit-home .card[data-kind="next"]');
const press = async (root, text) => { const b = [...root.querySelectorAll("button")].find(b => (b.getAttribute("aria-label") || b.textContent) == text); if (!b) return bad.push(`no button ${text}`); const q = r(b); for (const type of ["mousemove", "mousedown", "mouseup"]) window.synthesizeMouseEvent(type, q.x + q.width / 2, q.y + q.height / 2, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); await wait(400); };
const type = (field, text) => { field.focus(); field.value = text; field.dispatchEvent(new Event("input", { bubbles: true })); };
const home = gBrowser.selectedTab;
await PlacesUtils.bookmarks.eraseEverything(); await L.clear(); await layout({ edge: "left", address: "bar" }, 1440, 800);
const save = async (text, names) => { const ids = []; for (const name of names) ids.push((await B.save({ url: url(name), title: name })).bookmark.id); return (await L.add("step", { text, bookmarks: ids, space: S.now.id })).record; };
const stepOf = async id => (await L.list("step")).find(s => s.id == id);

// One page: an answer
const one = await save("How many plots do two dry seasons need?", ["Field trials"]); await until("the card", () => card()?.textContent.includes("plots")); await press(card(), "Open the page");
await until("the page is there", () => gBrowser.selectedTab.label == "Field trials"); const trials = gBrowser.selectedTab;
is("the words stand beside the page", [note()?.hidden, note()?.querySelector("h2").textContent], [false, "How many plots do two dry seasons need?"]);
is("beside it, and not over it", [r(note()).left - panels().right, r(note()).top == panels().top, r(note()).bottom == panels().bottom, r(note()).right], [8, true, true, innerWidth - 8]);
const field = () => note().querySelector("textarea"); type(field(), "Twenty, four more than we have"); await picture("note-answer");
await until("the answer saves itself", async () => (await stepOf(one.id)).answer == "Twenty, four more than we have");
gBrowser.selectedTab = home; await wait(300); is("another tab has no note", [note().hidden, r(document.getElementById("sennit-home")).right], [true, innerWidth - 8]);
gBrowser.selectedTab = trials; await wait(300); is("the tab of the step has it again, with the answer", [note().hidden, field().value], [false, "Twenty, four more than we have"]);
// A save that fails
{ const change = L.change; L.change = async () => { throw new L.NotSaved(); }; type(field(), "Twenty-two"); await until("a failed save says so", () => note().querySelector("[role=status]").textContent.startsWith("Not saved")); await picture("note-failed");
  await press(note(), "Mark done"); is("and Mark done keeps the note and the words", [note().hidden, field().value], [false, "Twenty-two"]); L.change = change; await until("it is tried again by itself", async () => (await stepOf(one.id)).answer == "Twenty-two"); }
// The same step was changed in another window
{ await L.change(await stepOf(one.id), { answer: "Nineteen" }); await until("what another window wrote appears here", () => field().value == "Nineteen"); is("and a step that is opened again is the same note", await (async () => { type(field(), "Twenty"); await gSennit.note.start(await stepOf(one.id), [{ url: url("Field trials"), title: "Field trials" }], [trials]); return [field().value, note().querySelector("[role=status]").textContent]; })(), ["Twenty", ""]); await until("saved", async () => (await stepOf(one.id)).answer == "Twenty");
  type(field(), "Mine"); await L.change(await stepOf(one.id), { answer: "From the other window" }); await until("two windows: nothing is overwritten", () => note().querySelector("[role=status]").textContent.includes("another window")); is("both are there", [(await stepOf(one.id)).answer, field().value], ["From the other window", "Mine"]); }
await press(note(), "Not now"); is("Not now takes the note away and keeps the step and the tab", [note().hidden, trials.closing, (await stepOf(one.id)).state], [true, false, "open"]);
gBrowser.selectedTab = home; await wait(500); await press(card(), "Open the page"); is("Home brings it back", [note().hidden, gBrowser.selectedTab == trials, field().value], [false, true, "From the other window"]);
await press(note(), "Mark done"); is("Mark done ends it", [note().hidden, (await stepOf(one.id)).state, said()], [true, "done", "Marked done. The pages stay in your bookmarks."]);
gBrowser.removeTab(trials);

// Words that are not on the disk are not dropped at the first press, and closing the window right after typing loses nothing
{ const last = await save("Which seeds?", ["Seeds"]); const tab = await open("Seeds"); gBrowser.selectedTab = tab; await gSennit.note.start(last, [{ url: url("Seeds"), title: "Seeds" }], [tab]); const change = L.change; L.change = async () => { throw new L.NotSaved(); };
  field().focus(); field().value = "Clover"; field().dispatchEvent(new Event("input", { bubbles: true })); await press(note(), "Not now"); is("Not now first says that it is not saved", [note().hidden, note().querySelector("[role=status]")?.textContent.startsWith("Not saved")], [false, true]); L.change = change; await press(note(), "Not now"); is("then it closes, and the words are saved", [note().hidden, (await stepOf(last.id)).answer], [true, "Clover"]); gBrowser.removeTab(tab);
  const other = OpenBrowserWindow(); await until("another window", () => other.gSennit?.note?.box); await wait(800); const there = other.gBrowser.selectedTab; await other.gSennit.note.start(await stepOf(last.id), [{ url: url("Seeds"), title: "Seeds" }], [there]); const f = other.document.querySelector("#sennit-note textarea"); f.value = "Clover and vetch"; f.dispatchEvent(new other.Event("input", { bubbles: true })); await other.close(); await until("typed and closed at once: it is saved", async () => (await stepOf(last.id)).answer == "Clover and vetch"); await L.remove(await stepOf(last.id)); }

// Two pages: beside each other, with a list of what to compare
gBrowser.selectedTab = home; const two = await save("Which hut is cheaper for five nights with two dogs?", ["Birch hut", "Lakeside hut"]); await until("the card", () => card()?.textContent.includes("hut")); await press(card(), "Open both pages"); await wait(900);
const [birch, lake] = ["Birch hut", "Lakeside hut"].map(name => gBrowser.tabs.find(t => t.label == name)); is("both pages stand beside each other", [!!birch?.splitview, birch?.splitview == lake?.splitview], [true, true]);
const halves = () => [birch, lake].map(t => r(t.linkedBrowser)); is("in view, in order, before the note", (([a, b]) => a.width > 300 && b.width > 300 && a.right <= b.left && b.right <= r(note()).left)(halves()), true);
const fresh = () => note().querySelector("form input"), add = async name => { type(fresh(), name); fresh().form.requestSubmit(); await wait(200); };
await add("Five nights"); is("a new point waits for its first answer", document.activeElement.getAttribute("aria-label"), "Five nights, Birch hut");
type(document.activeElement, "410"); type(note().querySelector('[aria-label="Five nights, Lakeside hut"]'), "455"); await add("Two dogs"); type(document.activeElement, "Free");
{ const b = note().querySelector(".close"), c = getComputedStyle(b); is("the button that removes a point has a cross and no box", [c.backgroundImage.includes("close.svg"), c.borderTopWidth, r(b).right == r(note().querySelector(".points input:last-child")).right], [true, "0px", true]); }
await until("the points save themselves", async () => JSON.stringify((await stepOf(two.id)).points) == JSON.stringify([{ name: "Five nights", answers: ["410", "455"] }, { name: "Two dogs", answers: ["Free", ""] }])); await picture("note-compare");
gBrowser.selectedTab = lake; await wait(300); is("the other half has the same note", [note().hidden, note().querySelector('[aria-label="Five nights, Lakeside hut"]').value], [false, "455"]);
await press(note(), "Remove Two dogs"); await until("a point can go", async () => (await stepOf(two.id)).points.length == 1);
window.resizeTo(1000, 800); await wait(900); is("too narrow for both: one page, and a switch", [!!birch.splitview, note().querySelector("[role=status]").textContent, [...note().querySelectorAll(".sides button")].map(b => b.textContent)], [false, "Too narrow for both. One page at a time.", ["Birch hut", "Lakeside hut"]]); is("and each name once", note().querySelector(".names").checkVisibility(), false); await picture("note-narrow");
gSennit.say("Hello"); await wait(300); { const m = r(document.getElementById("sennit-message")), p = panels(); is("a message stands in the middle of the page", Math.abs(m.left - p.left - (p.right - m.right)) <= 1, true); } document.getElementById("sennit-message").remove();
await press(note().querySelector(".sides"), "Birch hut"); is("which shows the other page", gBrowser.selectedTab == birch, true); is("no page was loaded again", [birch, lake].map(t => t.linkedBrowser.browsingContext.sessionHistory?.count ?? 1), [1, 1]);
window.resizeTo(1440, 800); await wait(900); is("with room, both again", birch.splitview && birch.splitview == lake.splitview, true);
gBrowser.removeTab(lake); await wait(500); is("one page closed: the note stays with the other", [note().hidden, gBrowser.selectedTab == birch], [false, true]);
await add("Breakfast"); is("a new point still knows both", [...note().querySelectorAll('[aria-label^="Breakfast"]')].map(field => field.getAttribute("aria-label")), ["Breakfast, Birch hut", "Breakfast, Lakeside hut"]);
gBrowser.removeTab(birch); await wait(400); is("both closed: it goes, and the step stays", [note().hidden, (await stepOf(two.id)).state], [true, "open"]);

// A page that does not open
gBrowser.selectedTab = home; const { bookmark: dead } = await B.save({ url: "http://127.0.0.1:1/prices", title: "Mountain hut" }); const three = (await L.add("step", { text: "Ask for the price", bookmarks: [dead.id], space: S.now.id })).record; await until("the card", () => card()?.textContent.includes("Ask for the price")); await press(card(), "Open the page");
await until("a page that does not open is named", () => note().querySelector("[role=status]")?.textContent == "Mountain hut did not open. The address is still saved."); await picture("note-lost");
await L.change(await stepOf(three.id), { state: "done" }); await until("done elsewhere closes it here", () => note().hidden);

// In every layout, and small
gBrowser.selectedTab = home; await wait(300); const lamp = gBrowser.addTrustedTab(url("Order a lamp")); gBrowser.selectedTab = lamp; await wait(500);
const long = (await L.add("step", { text: "Ask Aleksandra Wiśniewska-Kowalczyk whether bartholomew.fitzgerald@northwind-industries-holdings.example.com still has the offer from last spring, and compare the deposit", bookmarks: [], space: S.now.id })).record; gSennit.note.start(long, [{ url: url("Order a lamp"), title: "Order a lamp" }], [lamp]);
for (const [name, how, w, h] of [["left", { edge: "left", address: "bar" }, 1280, 800], ["right", { edge: "right", address: "bar" }, 1280, 800], ["column", { edge: "left", address: "column", width: 256 }, 1280, 800], ["top", { edge: "top", address: "bar" }, 1280, 800], ["bottom", { edge: "bottom", address: "bar" }, 1280, 800], ["compact", { edge: "left", address: "bar", compact: true }, 1280, 800], ["small", { edge: "left", address: "bar" }, 760, 620]]) {
  await layout({ compact: false, ...how }, w, h); await wait(400); const n = r(note()), p = panels();
  is(`${name}: page and note share the place`, [n.left >= p.right || n.top >= p.bottom, n.right <= innerWidth && n.bottom <= innerHeight, p.width >= 400 && p.height >= 200], [true, true, true]);
  is(`${name}: everything can be clicked`, [...note().querySelectorAll("button, textarea")].filter(e => { const q = r(e); return !e.contains(document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2)); }).map(e => e.textContent || e.id), []);
  is(`${name}: nothing is cut`, [note().scrollWidth <= note().clientWidth, [...note().querySelectorAll("button")].every(b => b.scrollWidth <= b.clientWidth)], [true, true]); await picture(`note-${name}`);
}
await layout({ edge: "left", address: "bar", compact: false }, 1280, 800); Services.prefs.setIntPref("ui.systemUsesDarkTheme", 1); await wait(600); await picture("note-dark"); Services.prefs.clearUserPref("ui.systemUsesDarkTheme");
note().querySelector("textarea").focus(); note().querySelector("textarea").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); is("Escape goes back to the page", document.activeElement == gBrowser.selectedBrowser, true);
