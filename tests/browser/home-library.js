// The cards that show what a person wrote down: tasks, notes, countdown, habits, shortcuts and reading list.
await until("Spaces are ready", () => S.row);
await layout({ edge: "left" }, 1600, 900);
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
const { Bookmarks } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
const { home, library } = gSennit;
const store = library.store;
const card = (kind, n = 0) => document.querySelectorAll(`#sennit-home .card[data-kind="${kind}"]`)[n];
const texts = (kind, inside, n) => [...card(kind, n).querySelectorAll(`.in ${inside}`)].map(e => e.textContent);
const set = async (...cards) => (home.change(saved => (saved.cards = cards.map(([kind, more], i) => HomeRules.makeCard(kind, { id: `${kind}${i}`, w: 4, h: 4, ...more })))), await wait(400));
const type = (element, value, name = "input") => { element.focus(); element.value = value; element.dispatchEvent(new Event(name, { bubbles: true })); };
const enter = async element => (element.closest("form").requestSubmit(), await wait(300));
const undo = async () => (document.querySelector("#sennit-message button:not(.close)").click(), await wait(300));
const button = (root, label) => [...root.querySelectorAll("button")].find(b => (b.getAttribute("aria-label") ?? b.textContent) == label);
const menu = () => document.querySelector("#sennit-home :popover-open");
const day = by => HomeRules.isoDay(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() + by));

// Tasks
await set(["tasks"], ["notes"]);
const add = () => card("tasks").querySelector("form input");
for (const title of ["Call the lab", "Mail Ines", "Sort photos"]) { type(add(), title); await enter(add()); }
is("tasks can be added one after the other", [texts("tasks", ".task .title"), document.activeElement == add(), add().value], [["Call the lab", "Mail Ines", "Sort photos"], true, ""]);
type(add(), "Half typ");
await store.add("task", { title: "From another window" }); await wait(300);
is("a task from another window never touches what is being typed", [add().value, document.activeElement == add(), texts("tasks", ".task .title").length], ["Half typ", true, 4]);
type(add(), "");
const boxes = () => [...card("tasks").querySelectorAll(".task input")];
boxes()[0].click(); await wait(300);
is("a finished task stays for today, crossed out", [boxes()[0].checked, (await store.list("task", { state: "done" })).map(t => t.title)], [true, ["Call the lab"]]);
boxes()[0].click(); await wait(300);
is("and can be opened again", (await store.list("task", { state: "open" })).length, 4);
button(card("tasks"), "Change Mail Ines").click(); await wait(200);
is("a task has a menu", menu()?.getAttribute("aria-label"), "Change task");
{ const go = [...menu().querySelectorAll(".sennit-button.main")]; is("one filled button, in the words of the other forms", go.map(b => b.textContent), ["Save changes"]); await picture("change-task"); }
type(menu().querySelector("[data-key=title]"), "Mail Ines and Tom"); type(menu().querySelector("[type=date]"), day(1)); await enter(menu().querySelector("[data-key=title]"));
is("which changes its words and its day", [texts("tasks", ".task .title")[1], texts("tasks", ".task .due")], ["Mail Ines and Tom", ["Tomorrow"]]);
await undo();
is("and can be undone", texts("tasks", ".task .title")[1], "Mail Ines");
button(card("tasks"), "Change Sort photos").click(); await wait(200); button(menu(), "Move up").click(); await wait(300);
is("a task moves up", texts("tasks", ".task .title"), ["Call the lab", "Sort photos", "Mail Ines", "From another window"]);
button(card("tasks"), "Change Sort photos").click(); await wait(200); button(menu(), "Delete").click(); await wait(300);
is("a task can be deleted", texts("tasks", ".task .title").length, 3);
await undo();
is("and comes back to its place", texts("tasks", ".task .title")[1], "Sort photos");
home.change(saved => saved.cards.shift()); await wait(200);
is("removing the card keeps every task", (await store.list("task")).length, 4);
await store.add("task", { title: "Only here", space: S.now.id, due: day(-1) });
await set(["tasks", { style: "days" }], ["tasks", { style: "one" }], ["tasks", { here: true }], ["notes"]);
is("the same tasks by day", texts("tasks", "h4", 0), ["Yesterday", "Any time"]);
is("or one at a time", texts("tasks", ".big", 1), ["Call the lab"]);
button(card("tasks", 1), "Done").click(); await wait(300);
is("where the next one follows", texts("tasks", ".big", 1), ["Sort photos"]);
S.create({ name: "Lab", icon: "flask", color: "leaf", container: 0 }); await wait(500);
is("a card can show the tasks of one Space", texts("tasks", ".task .title", 2), []);
await S.delete(S.now); await wait(400);

// Notes
const note = n => card("notes", n).querySelector("textarea");
await set(["notes"], ["calc"]);
type(note(), "First line"); note().setSelectionRange(5, 5); await wait(700);
is("typing in an empty card starts a note", (await store.list("note")).map(n => n.text), ["First line"]);
is("and never moves the cursor", [document.activeElement == note(), note().selectionStart], [true, 5]);
openTrustedLinkIn(url("Behind"), "tabshifted"); await wait(600);
is("a tab that opens behind it does not either", [document.activeElement == note(), note().value, note().selectionStart], [true, "First line", 5]);
const [record] = await store.list("note");
note().blur(); await store.change(record, { text: "Changed elsewhere" }); await wait(400);
is("a change from another window shows", note().value, "Changed elsewhere");
type(note(), "Mine"); await store.change((await store.list("note"))[0], { text: "Theirs" }); await wait(900);
is("two edits at once keep both", (await store.list("note")).map(n => n.text).sort(), ["Mine", "Theirs"]);
is("and the card says so", /another window/.test(card("notes").querySelector("[role=status]").textContent), true);
button(card("notes"), "All notes").click(); await wait(300);
is("all notes are one press away", menu()?.getAttribute("aria-label"), "All notes");
type(menu().querySelector("input"), "their"); await wait(300);
is("and can be searched", [...menu().querySelectorAll(".row .cut")].map(e => e.textContent), ["Theirs"]);
menu().querySelector(".row").click(); await wait(400);
is("the card shows the chosen one", [note().value, home.saved.cards[0].record != ""], ["Theirs", true]);
const [gone] = (await store.list("note")).filter(n => n.text == "Theirs");
note().focus(); await store.remove(gone); await wait(400);
is("a note deleted under the cursor leaves an empty page, not another note", [note().value, card("notes").querySelector("[role=status]").textContent], ["", "This note was deleted."]);
await store.add("note", { text: "Theirs" }); await wait(200);
button(card("notes"), "New note").click(); await wait(200); type(note(), "Third"); await wait(700);
is("a new note starts empty and is kept", (await store.list("note")).map(n => n.text).sort(), ["Mine", "Theirs", "Third"]);
button(card("notes"), "New note").click(); await wait(300); is("the pencil gives an empty page", note().value, "");
note().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); await wait(500);
is("Escape brings the note before it back, ready to write on", [note().value, document.activeElement == note(), (await store.list("note")).length], ["Third", true, 3]);
home.change(saved => (saved.cards[0].style = "paper")); await wait(300);
is("another style keeps the note", [note().value, note().classList.contains("paper")], ["Third", true]);
type(note(), "Third, last words"); home.change(saved => saved.cards.shift()); await wait(500);
is("removing the card saves the last words", (await store.list("note", { search: "last words" })).length, 1);

// Emptied twice, the card is empty twice
await set(["notes"]);
for (const text of ["Once", "Twice"]) {
  type(note(), text); await wait(700); note().blur();
  await store.clear(); await wait(400);
  is(`clearing the Library empties the card, ${text}`, note().value, "");
}

// Countdown and habits
await set(["until"], ["habits"], ["habits", { style: "row" }]);
button(card("until"), "Choose a date").click(); await wait(200);
type(menu().querySelector("[data-key=title]"), "Hand in the thesis"); type(menu().querySelector("[type=date]"), day(12)); await enter(menu().querySelector("[data-key=title]"));
is("a countdown says how long it is", [texts("until", ".big"), texts("until", ".cut")], [["12 days"], ["Hand in the thesis"]]);
const habit = card("habits").querySelector("form input");
type(habit, "Read"); await enter(habit);
const today = () => card("habits").querySelector(".week [aria-current]");
is("a habit shows this week", card("habits").querySelectorAll(".week button").length, 7);
today().focus(); today().click(); await wait(300);
is("today can be marked", [today().getAttribute("aria-pressed"), (await store.list("habit"))[0].days, document.activeElement == today()], ["true", [day(0)], true]);
is("days in a row count it", texts("habits", "b", 1), ["1 day"]);

// Shortcuts and reading list
await set(["sites"], ["reading"], ["sites", { style: "names" }]);
const kept = async () => (await Bookmarks.list()).filter(b => b.title == "Weather").length; // Firefox starts with bookmarks of its own.
const page = await open("Weather"); gBrowser.selectedTab = page; await wait(300);
TabContextMenu.contextTab = page; document.getElementById("sennit-add-shortcut").doCommand(); await wait(400); await undo(); await wait(200);
is("Undo takes the shortcut, its bookmark and the collection away", [await kept(), (await store.list("collection")).length, home.saved.cards.map(c => [c.kind, c.record ?? null])], [0, 0, [["sites", ""], ["reading", null], ["sites", ""]]]);
TabContextMenu.contextTab = page; document.getElementById("sennit-add-shortcut").doCommand(); await wait(300);
BrowserCommands.home(); await wait(300);
is("a tab can become a shortcut", texts("sites", ".cut", 1), ["Weather"]);
gBrowser.removeTab(page); await wait(300);
if (home.element.hidden) { BrowserCommands.home(); await wait(300); }
card("sites").querySelector(".in button").click(); await until("the shortcut opens", () => gBrowser.selectedTab.label == "Weather");
is("which opens in one tab", gBrowser.visibleTabs.filter(t => t.label == "Weather").length, 1);
BrowserCommands.home(); await wait(300);
card("sites").querySelector(".in button").click(); await wait(500);
is("and goes to the one that is open", gBrowser.visibleTabs.filter(t => t.label == "Weather").length, 1);
await Bookmarks.save({ url: url("Long read"), title: "Long read", container: 0 });
await Bookmarks.change(await Bookmarks.find(url("Long read")), { unread: true });
BrowserCommands.home(); await wait(500);
is("the reading list shows pages that are not read yet", texts("reading", ".cut"), ["Long read"]);

// A private window gets none of it, a closed window saves what was typed
await set(["notes"]);
type(note(), "Before closing");
const second = OpenBrowserWindow(); await until("a second window", () => second.gSennit?.spaces?.row); await wait(500);
const other = second.document.querySelector("#sennit-home textarea");
other.focus(); other.value = "Typed and closed"; other.dispatchEvent(new second.Event("input", { bubbles: true }));
second.close(); await wait(900);
is("closing a window keeps the last words", (await store.list("note", { search: "Typed and closed" })).length, 1);
const tips = Cc["@mozilla.org/embedcomp/default-tooltiptextprovider;1"].getService(Ci.nsITooltipTextProvider), tip = {};
is("a button has a tooltip", [tips.getNodeText(card("notes").querySelector(".tool"), tip, {}), !!tip.value, home.element.getAttribute("tooltip")], [true, true, "aHTMLTooltip"]);
const secret = OpenBrowserWindow({ private: true }); await until("a private window", () => secret.gSennit?.spaces?.hasHome); await wait(300);
is("a private window has no Library and no shortcut to add", [secret.gSennit.library.store, secret.document.getElementById("sennit-add-shortcut")], [null, null]);
secret.close();
