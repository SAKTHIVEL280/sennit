// "Remind me": a ready time is one click, on a task, on a page and on a bookmark. docs/home.md, design/reminders.html (1).
const { home, library } = gSennit, L = library.store;
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
const { ReminderRules: R } = ChromeUtils.importESModule("resource:///modules/sennit/ReminderRules.sys.mjs");
const { Bookmarks } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
const form = () => document.getElementById("sennit-remind"), r = e => e.getBoundingClientRect();
const by = (root, text) => [...root.querySelectorAll("button")].find(b => b.textContent.startsWith(text) && r(b).width);
const click = async e => { const b = r(e), x = b.left + b.width / 2, y = b.top + b.height / 2; const hit = document.elementFromPoint(x, y); is(`"${e.textContent || e.title}" can be hit`, e.contains(hit), true); for (const type of ["mousedown", "mouseup"]) window.synthesizeMouseEvent(type, x, y, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); await wait(150); };
const fits = name => { const p = r(form()); is(`${name}: inside the window`, p.left >= 8 && p.top >= 8 && p.right <= innerWidth - 8 && p.bottom <= innerHeight - 8, true); is(`${name}: nothing is cut`, [...form().querySelectorAll("button, input, select, p, h2")].filter(e => r(e).width && (r(e).right > p.right - 7 || r(e).left < p.left + 7 || (e.localName == "button" && e.scrollWidth > e.clientWidth + 1))).map(e => e.textContent), []); };

const empty = gBrowser.selectedTab; await layout({ edge: "left", address: "bar" }, 1280, 800);
const page = await open("Birch hut"); gBrowser.selectedTab = page; await wait(300); const task = (await L.add("task", { title: "Ask Aleksandra Wiśniewska-Kowalczyk for the key of the birch hut before the weekend" })).record;
gSennit.remind.page(page); await wait(250);
is("a page brings its name", form().querySelector("input").value, "Birch hut"); fits("page");
const now = Date.now(), wanted = R.ready(now).map(({ key }) => ({ hour: "In 1 hour", evening: "This evening", morning: "Tomorrow morning", monday: "Next Monday" })[key]);
is("the ready times of now stand there with their hours", [...form().querySelectorAll(".ready button")].map(b => b.firstChild.textContent), [...wanted, "Another time"]);
is("each names its hour", [...form().querySelectorAll(".ready .note")].slice(0, -1).every(n => /\d/.test(n.textContent)), true);
is("the cross can be seen", /close/.test(getComputedStyle(form().querySelector(".close")).backgroundImage), true); await picture("remind-page");
await click(by(form(), "Tomorrow morning"));
await until("it closes", () => !form());
const made = (await L.list("task")).find(t => t.title == "Birch hut");
is("one click makes a task with its page and its time", [made?.source, made?.remind?.at], [url("Birch hut"), R.ready(now).find(x => x.key == "morning").rule.at]);
is("and says when", /Tomorrow/.test(document.getElementById("sennit-message").textContent), true);
await picture("remind-said");

home.change(saved => (saved.cards = [HomeRules.makeCard("tasks", { id: "t" }), HomeRules.makeCard("notes", { id: "n" })])); gBrowser.selectedTab = empty; await wait(500);
await until("the tasks stand there", () => document.querySelectorAll("#sennit-home .task").length == 2);
const row = title => [...document.querySelectorAll("#sennit-home .task")].find(t => t.textContent.includes(title));
is("a task shows its reminder", /Tomorrow/.test(row("Birch hut").querySelector(".due.at")?.textContent ?? ""), true);
await click(row("Aleksandra").querySelector(".tool")); await click(by(document.querySelector("#sennit-home .menu"), "Remind me")); await wait(200);
is("the window for a task names it", form()?.textContent.includes("Aleksandra"), true); fits("task"); await picture("remind-task");
await click(by(form(), "Another time"));
is("another time asks for day, time and repeat", [...form().querySelectorAll(".fields label")].map(l => l.firstChild.textContent), ["Day", "Time", "Repeat"]); fits("another time"); is("the list has its arrow, and what stands in the fields is not bold", [/arrow-down/.test(getComputedStyle(form().querySelector("select")).backgroundImage), getComputedStyle(form().querySelector("select")).fontWeight], [true, "400"]);
const [day, time, repeat] = form().querySelectorAll(".fields .sennit-field");
day.value = "2020-01-07"; form().requestSubmit(); await wait(150);
is("a time that is over is refused, and nothing is saved", [!!form(), /over/.test(form()?.querySelector(".sennit-wrong").textContent), (await L.get(task.id)).remind], [true, true, null]); is("the reason stands over the buttons", r(form().querySelector(".sennit-wrong")).bottom <= r(form().querySelector(".sennit-row")).top, true); await picture("remind-over");
day.value = "2031-01-07"; time.value = "14:30"; repeat.value = "week"; repeat.dispatchEvent(new Event("input", { bubbles: true })); form().requestSubmit(); await until("it closes again", () => !form());
is("the chosen time is saved", (({ at, repeat }) => [at, repeat])((await L.get(task.id)).remind), ["2031-01-07T14:30", "week"]);
await wait(300); is("the row shows both", /14:30|2:30/.test(row("Aleksandra").textContent) && /every week/.test(row("Aleksandra").textContent), true); await picture("remind-tasks");
await click(row("Aleksandra").querySelector(".tool")); await click(by(document.querySelector("#sennit-home .menu"), "Remind me")); await wait(200);
await click(by(form(), "No reminder")); await wait(300);
is("it can be taken away, and the task stays", (({ state, remind }) => [state, remind])(await L.get(task.id)), ["open", null]);

gBrowser.selectedTab = page; await wait(300);
const { bookmark } = await Bookmarks.save({ url: url("Birch hut"), title: "Birch hut" });
await gSennit.bookmarks.edit(bookmark); await wait(300);
const sheet = document.getElementById("sennit-sheet"); by(sheet, "Remind me").scrollIntoView({ block: "center" }); await wait(100);
await click(by(sheet, "Remind me")); await wait(200); fits("bookmark"); is("it leaves its own button in view", r(form()).bottom <= r(by(sheet, "Remind me")).top || r(form()).top >= r(by(sheet, "Remind me")).bottom, true); await picture("remind-bookmark"); await click(by(form(), "Next Monday")); await wait(200);
is("a bookmark saves it with its other changes", [(await Bookmarks.find(bookmark.url)).remind ?? null, !!by(sheet, "Remind me")], [null, false]);
sheet.querySelector("form, .sennit-button.main").closest("form").requestSubmit(); await wait(500);
is("and then has it", (await Bookmarks.find(bookmark.url)).remind?.at, R.ready(now).find(x => x.key == "monday").rule.at);

gSennit.remind.page(page); await wait(200);
form().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await wait(100); is("Escape closes it", !!form(), false);
for (const [name, change, w, h] of [["column", { edge: "left", address: "column" }, 1280, 800], ["right", { edge: "right", address: "bar" }, 1280, 800], ["bottom", { edge: "bottom", address: "bar" }, 760, 480]]) { await layout(change, w, h); gSennit.remind.page(page); await wait(250); fits(name); await click(by(form(), "Another time")); fits(`${name}, another time`); await picture(`remind-${name}`); gSennit.remind.close(); }
// Windows reports a new size up to two seconds late, also when it is the old one. That closes nothing, a real one does.
gSennit.remind.open({ title: "Water the beans", named: true, save: () => null }); await wait(300); const small = () => !!document.getElementById("sennit-remind")?.checkVisibility(); window.dispatchEvent(new Event("resize")); await wait(100); is("stays when the size is the same", small(), true);
window.resizeBy(-60, 0); await until("it closes when the window gets another size", () => !small());
