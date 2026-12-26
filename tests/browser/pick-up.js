// PUH-01 and PUH-03: a page saved with its next step, and the card on Home that brings both back.
await until("Spaces are ready", () => S.row);
const { Bookmarks: B } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
const L = gSennit.library.store, { home } = gSennit;
const opener = () => document.getElementById("sennit-pick-up"), form = () => document.getElementById("sennit-next"), words = () => form().querySelector("textarea");
const said = () => document.getElementById("sennit-message")?.querySelector("span").textContent;
const card = () => document.querySelector('#sennit-home .card[data-kind="next"]');
const press = async (root, text) => { [...root.querySelectorAll("button")].find(b => (b.getAttribute("aria-label") || b.textContent) == text).click(); await wait(400); };
const mouse = async (x, y) => { for (const type of ["mousedown", "mouseup"]) window.synthesizeMouseEvent(type, x, y, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); await wait(400); };
const click = async element => { const r = element.getBoundingClientRect(); await mouse(r.x + r.width / 2, r.y + r.height / 2); };
const type = text => { words().focus(); words().value = text; words().dispatchEvent(new Event("input", { bubbles: true })); };
const enter = async () => { words().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); await wait(600); };
await PlacesUtils.bookmarks.eraseEverything(); await L.clear();
await layout({ edge: "left", address: "bar" }, 1280, 800);

// The button
const empty = gBrowser.selectedTab;
is("on Home there is no page to save", opener().disabled, true);
const table = await open("Timetable"); gBrowser.selectedTab = table; await wait(300);
is("on a page there is", [opener().disabled, opener().getAttribute("label"), opener().getAttribute("tooltiptext")], [false, "Pick up here", "Save this page with a next step"]);
is("its words stand beside its mark", opener().querySelector(".toolbarbutton-text").checkVisibility(), true); await picture("pick-up-bar");

// Saving
await click(opener());
is("a click opens the form on its question", [form()?.matches(":popover-open"), document.activeElement == words()], [true, true]);
is("which shows the page", form().querySelector(".source").textContent.includes("Timetable"), true); await picture("pick-up-form");
await press(form(), "Save next step");
is("without words nothing is saved, and the question keeps the cursor", [form()?.matches(":popover-open"), document.activeElement == words(), words().getAttribute("aria-invalid"), (await L.list("step")).length, (await B.list()).length], [true, true, "true", 0, 0]); await picture("pick-up-empty");
type("Check the last train after sunset");
await mouse(1100, 600); is("a click beside it closes it", form(), null);
await click(opener()); is("and what was typed is still there", words().value, "Check the last train after sunset");
await click(opener()); is("the button closes it too", form(), null); await click(opener());
{ const add = L.add; L.add = async (kind, ...rest) => { if (kind == "step") throw new L.NotSaved(); return add.call(L, kind, ...rest); };
  await enter(); await until("the answer comes", () => form().querySelector("[role=alert]").textContent); is("a save that fails keeps the words and says so", [words().value, form().querySelector("[role=alert]").textContent, gBrowser.selectedTab == table], ["Check the last train after sunset", "Not saved. The library could not be written", true]); await picture("pick-up-failed"); L.add = add; }
await enter(); await until("the form closes", () => !form());
const [step] = await L.list("step"), [mark] = await B.list();
is("Enter saves the page and the words", [form(), step?.text, mark?.title, mark?.url == url("Timetable"), JSON.stringify(step?.bookmarks) == JSON.stringify([mark?.id]), step?.space], [null, "Check the last train after sunset", "Timetable", true, true, S.now.id]);
is("the tab stays open", [table.closing, gBrowser.selectedTab == table], [false, true]);
is("and a message says where it is", said(), `Saved. ${S.now.name} Home shows it when you come back.`); await picture("pick-up-saved");
await press(document.getElementById("sennit-message"), "Undo"); is("Undo takes both back", [(await L.list("step")).length, (await B.list()).length], [0, 0]);
{ const kept = (await B.save({ url: url("Timetable"), title: "Timetable" })).bookmark; await click(opener()); type("Check the last train after sunset"); await enter(); await press(document.getElementById("sennit-message"), "Undo");
  is("a bookmark that was there before stays", [(await L.list("step")).length, (await B.list()).map(b => b.guid)], [0, [kept.guid]]); }
const map = await open("Trail map"), shop = await open("Shop"); gBrowser.addTabGroup([table, map], { label: "Hike" }); gBrowser.selectedTab = table; await wait(400);
await click(opener()); is("tabs of the same group can come along", [...form().querySelectorAll("fieldset label")].map(l => l.textContent)[0], "Trail map");
form().querySelector("fieldset input").click(); type("Check the last train after sunset"); await picture("pick-up-group"); await enter();
is("in their order", (await L.list("step"))[0].bookmarks.length == 2 && (await B.list()).find(b => b.id)?.title.length > 0, true);

// The card
gBrowser.removeTab(map); gBrowser.removeTab(shop); gBrowser.selectedTab = empty; await wait(600);
is("Home shows the words, with both pages", [card()?.querySelector(".statement").textContent, [...card().querySelectorAll(".source .cut:first-of-type")].map(e => e.textContent)], ["Check the last train after sunset", ["Timetable", "Trail map"]]);
is("and since when", card().querySelector("header").textContent.includes("Saved today"), true); await picture("pick-up-card");
await press(card(), "Open both pages");
is("the page that is open is shown, the other one opens beside it", [gBrowser.selectedTab == table, gBrowser.visibleTabs.filter(t => t.linkedBrowser.currentURI.spec == url("Trail map") || t.label.includes("Trail map")).length], [true, 1]);
const again = await L.add("step", { text: "Order the book", bookmarks: [], space: S.now.id }); gBrowser.selectedTab = empty; await wait(500);
is("the latest comes first", card().querySelector(".statement").textContent, "Order the book"); is("without a page there is nothing to open", [...card().querySelectorAll(".sennit-row button")].map(b => b.textContent), ["Mark done", "Show another (1)"]);
await press(card(), "Show another (1)"); is("the other one is a click away", card().querySelector(".statement").textContent, "Check the last train after sunset");
await press(card(), "Show another (1)"); await press(card(), "Mark done");
is("done takes it off Home", [card().querySelector(".statement").textContent, said()], ["Check the last train after sunset", "Marked done. The pages stay in your bookmarks."]);
await press(card(), "Mark done"); is("without a next step the card is not there, and leaves no gap", [card(), Math.min(...[...document.querySelectorAll("#sennit-home .card")].map(c => parseInt(c.style.gridRowStart)))], [null, 1]); await picture("pick-up-none");
is("the bookmarks stay", (await B.list()).length, 2);
await press(document.getElementById("sennit-message"), "Undo"); is("Undo brings it back", card()?.querySelector(".statement").textContent, "Check the last train after sunset");
home.edit(true); await wait(300); await picture("pick-up-edit"); home.edit(false);
home.change(saved => (saved.cards = saved.cards.filter(c => c.kind != "next"))); await wait(300);
is("removing the card keeps the step and the bookmarks", [card(), (await L.list("step", { state: "open" })).length, (await B.list()).length], [null, 1, 2]);
gBrowser.selectedTab = table; await wait(300); await click(opener()); type("Ask about seats"); await enter();
is("a Home without the card is not promised", said(), "Saved. You find it when you add “Pick up here” to Home."); await press(document.getElementById("sennit-message"), "Add it to Home");
gBrowser.selectedTab = empty; await wait(500); is("one click adds it", card()?.querySelector(".statement").textContent, "Ask about seats");
is("each Space has its own", await (async () => { const first = S.now; S.create({ name: "Thesis", icon: "school", color: "violet" }); await wait(500); const seen = !!card(); S.switchTo(Spaces.get(first.id)); await wait(500); return seen; })(), false);

// Where it stands, at every width
gBrowser.selectedTab = table;
const inside = () => { const r = form().getBoundingClientRect(); return r.left >= 8 && r.top >= 8 && r.right <= innerWidth - 8 && r.bottom <= innerHeight - 8; };
for (const [name, how, w, shown] of [["left", { edge: "left", address: "bar" }, 1280, "text"], ["top", { edge: "top" }, 1280, "text"], ["column", { edge: "left", address: "column", width: 256 }, 1280, "icon"], ["column-right", { edge: "right", address: "column", width: 256 }, 1280, "icon"], ["narrow", { edge: "left", address: "bar" }, 860, "none"]]) {
  await layout(how, w, 800); await wait(300);
  const seen = opener().checkVisibility() && opener().getBoundingClientRect().width > 0 && !opener().closest("#widget-overflow-list");
  is(`${name}: the button`, !seen ? "none" : opener().querySelector(".toolbarbutton-text").checkVisibility() ? "text" : "icon", shown);
  gSennit.pickUp.open(); await wait(400); is(`${name}: the form is inside the window`, inside(), true);
  if (how.address == "column") { const r = form().getBoundingClientRect(), c = document.getElementById("nav-bar").getBoundingClientRect(); is(`${name}: beside the column`, how.edge == "left" ? r.left >= c.right : r.right <= c.left, true); }
  await picture(`pick-up-${name}`); gSennit.pickUp.close();
}
const entry = PanelMultiView.getViewNode(document, "sennit-menu-pick-up"); is("the menu has it at every width", [entry.getAttribute("label"), entry.disabled], ["Pick up here", false]);

// The page in Peek is the one that is saved, and its form closes with it
await layout({ edge: "left", address: "bar" }, 1280, 800); gBrowser.selectedTab = table; gSennit.peek.next = table; gBrowser.addTrustedTab(url("In Peek")); await wait(900);
gSennit.pickUp.open(); await wait(300); is("the page in Peek", form().querySelector(".source").textContent.includes("In Peek"), true); await picture("pick-up-peek"); await gSennit.peek.close(); await wait(400); is("closing Peek closes the form", form(), null);

// Leaves one for the restart
await layout({ edge: "left", address: "bar" }, 1280, 800);
for (const old of await L.list("step")) await L.remove(old);
gBrowser.selectedTab = table; await wait(300); await click(opener()); type("Ask Ines about plot 7"); await enter();
gBrowser.selectedTab = empty; for (const tab of [...gBrowser.tabs]) if (tab != empty) gBrowser.removeTab(tab);
