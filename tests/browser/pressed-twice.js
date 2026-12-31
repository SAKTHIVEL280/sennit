// Two quick presses, as with a double click: a form saves once, two marks of a habit are both kept,
// one task is finished and not the next one too, and the message keeps its Undo. (BKM-02, HOM-06, HOM-12, TIM-05, CUS-07)
const { Bookmarks: B } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
const L = gSennit.library.store, sheet = () => document.getElementById("sennit-sheet");
await until("Spaces are ready", () => S.row);
const { bookmark } = await B.save({ url: "https://garden.example/", title: "Garden" });
await gSennit.bookmarks.edit(bookmark);
document.getElementById("sennit-bookmark-collection").value = "Plants";
const save = sheet().querySelector("button.main");
save.click(); save.click();
await until("the form closes", () => !sheet());
await wait(500);
is("a new collection is made once", (await L.list("collection")).map(c => c.title), ["Plants"]);
is("and the bookmark is in it", (await B.find("https://garden.example/")).collections.length, 1);

await gSennit.bookmarks.edit(await B.find("https://garden.example/"));
document.getElementById("sennit-bookmark-url").value = "nothing";
sheet().querySelector("button.main").click();
await wait(100);
is("after a wrong address the form can be used again", [!!sheet(), !!sheet()?.inert], [true, false]);
document.getElementById("sennit-bookmark-url").value = "https://garden.example/roses";
sheet().querySelector("button.main").click();
await until("the form closes", () => !sheet());
is("and saves", (await B.list()).map(b => b.url).filter(u => u.includes("garden")), ["https://garden.example/roses"]);

const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
gSennit.home.change(({ cards }) => cards.splice(0, cards.length, HomeRules.makeCard("habits")));
await L.add("habit", { title: "Stretch", days: [] });
BrowserCommands.home();
const marks = () => [...document.querySelectorAll(".week button:not(:disabled)")];
await until("the week is drawn", () => marks().length);
const wanted = marks().length; // On the first day of a week there is only one.
marks().forEach(one => one.click());
await wait(800);
is("each day that was marked is kept", (await L.list("habit"))[0].days.length, wanted);

// The card shows the next task where the first one stood, before the second click comes.
for (const title of ["Water", "Dig", "Rake"]) await L.add("task", { title });
gSennit.home.change(saved => (saved.cards = [HomeRules.makeCard("tasks", { id: "one", w: 4, h: 4, style: "one" })]));
const doneButton = () => [...document.querySelectorAll('#sennit-home .card[data-kind="tasks"] button')].find(b => b.textContent == "Done");
await until("the first task is there", doneButton);
await wait(300);
const box = doneButton().getBoundingClientRect();
const press = clickCount => ["mousedown", "mouseup"].forEach(type => window.synthesizeMouseEvent(type, box.left + box.width / 2, box.top + box.height / 2, { button: 0, clickCount }, { isDOMEventSynthesized: false }));
const finished = async () => (await L.list("task", { state: "done" })).map(task => task.title);
press(1); await wait(180); press(2); await wait(500);
is("a double click finishes one task", await finished(), ["Water"]);
await wait(300); press(1); await wait(400);
is("a click later finishes the next", (await finished()).sort(), ["Dig", "Water"]);

// Both presses come before the first one is saved.
await gSennit.bookmarks.edit(await B.find("https://garden.example/roses"));
const remove = [...sheet().querySelectorAll("button")].find(b => b.textContent == "Delete bookmark");
remove.click(); remove.click();
await wait(900);
const message = document.getElementById("sennit-message");
is("deleting twice deletes once and says so", [message.textContent.includes("Deleted the bookmark"), [...message.querySelectorAll("button")].some(b => b.textContent == "Undo")], [true, true]);

// The reading list in the side panel moves its next line up in the same way.
for (const name of ["one", "two", "three"]) {
  const saved = await B.save({ url: `https://read.example/${name}`, title: name });
  await B.change(saved.bookmark, { unread: true });
}
await gSennit.panel.open("reading");
const ticks = () => [...document.querySelectorAll('#sennit-panel button[aria-label^="Mark "]')];
await until("the reading list is there", () => ticks().length == 3);
await wait(400);
const tickBox = ticks()[0].getBoundingClientRect();
const pressTick = clickCount => ["mousedown", "mouseup"].forEach(type => window.synthesizeMouseEvent(type, tickBox.left + tickBox.width / 2, tickBox.top + tickBox.height / 2, { button: 0, clickCount }, { isDOMEventSynthesized: false }));
pressTick(1); await wait(350); pressTick(2); await wait(700);
is("a double click marks one page as read", (await B.list({ unread: true })).length, 2);
gSennit.panel.close();

// So does the list of missed reminders,
const twice = async find => {
  const { left, top, width, height } = find().getBoundingClientRect();
  for (const clickCount of [1, 2]) {
    ["mousedown", "mouseup"].forEach(type => window.synthesizeMouseEvent(type, left + width / 2, top + height / 2, { button: 0, clickCount }, { isDOMEventSynthesized: false }));
    await wait(350);
  }
  await wait(400);
};
const before = (await finished()).length;
const at = Temporal.Now.plainDateTimeISO().subtract({ hours: 2 }).toString({ smallestUnit: "minute" });
for (const title of ["Seeds", "Prices", "Ink"]) await L.add("task", { title, remind: { at, zone: null, repeat: "", told: 0 } });
gSennit.missed.toggle(true);
// The list stands at the bottom of the column, so the line above comes down to the place of the last one.
const missedDone = () => [...document.querySelectorAll("#sennit-missed .tool, #sennit-missed-list .tool")].findLast(b => b.title == "Done");
await until("the reminders are there", () => document.querySelectorAll("#sennit-missed li, #sennit-missed-list li").length == 3);
await wait(300);
await twice(missedDone);
is("a double click finishes one reminder", (await finished()).length - before, 1);

// and the questions of the first start, whose next one has its button in the same place.
gSennit.setUp();
await wait(600);
const go = () => document.querySelector("#sennit-setup footer .main");
await twice(go);
is("a double click goes on by one question", gSennit.setup.step, 1);
await twice(go);
is("and so does the next", gSennit.setup.step, 2);
