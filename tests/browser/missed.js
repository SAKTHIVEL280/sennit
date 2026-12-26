// What came due: one quiet list, in the column or beside a bell. docs/home.md, design/reminders.html (missed, 1 and 3).
const { Reminders } = ChromeUtils.importESModule("resource:///modules/sennit/Reminders.sys.mjs");
const L = gSennit.library.store, M = gSennit.missed, r = e => e.getBoundingClientRect();
const plate = () => document.getElementById("sennit-missed"), float = () => document.getElementById("sennit-missed-list");
const list = () => (float() ?? plate()), rows = () => [...list().querySelectorAll("li")], bell = () => M.bells.find(b => b.checkVisibility());
const words = () => rows().map(l => [...l.querySelectorAll(".cut")].map(c => c.textContent));
const click = async e => { const b = r(e), x = b.left + b.width / 2, y = b.top + b.height / 2; is(`"${e.getAttribute("aria-label") || e.textContent}" can be hit`, e.contains(document.elementFromPoint(x, y)), true); for (const type of ["mousedown", "mouseup"]) window.synthesizeMouseEvent(type, x, y, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); await wait(350); };
const tool = (at, label) => [...rows()[at].querySelectorAll(".tool")].find(b => b.title == label);
const local = hours => Temporal.Now.plainDateTimeISO().add({ minutes: Math.round(hours * 60) }).toString({ smallestUnit: "minute" });
const remind = (hours, repeat = "") => ({ at: local(hours), zone: null, repeat, told: 0 });
const fits = name => { const box = r(list()); is(`${name}: inside the window`, box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight, true); is(`${name}: nothing leaves it`, [...list().querySelectorAll("button, h2, li")].filter(e => r(e).left < box.left - 0.5 || r(e).right > box.right + 0.5).map(e => e.textContent), []); };

await layout({ edge: "left", address: "bar" }, 1280, 800);
const page = await open("Birch hut"); gBrowser.selectedTab = page; await wait(300); page.linkedBrowser.focus();
is("without anything due there is no trace of it", [plate().checkVisibility(), !!bell(), !!float()], [false, false, false]);
const seeds = (await L.add("task", { title: "Ask Aleksandra Wiśniewska-Kowalczyk whether the seeds have come", remind: remind(-50) })).record;
await until("one opens by itself in the column", () => plate().querySelector("li"));
is("and says so", [plate().querySelector("h2").textContent, document.activeElement.closest("#sennit-missed")], ["1 missed reminder", null]);
await L.add("task", { title: "Read about the hut", source: url("Prices"), remind: remind(-3) });
await L.add("task", { title: "Water the plots", remind: remind(-24 * 4 - 1, "day") });
await until("all three stand in it, the oldest first", () => rows().length == 3); fits("column"); is("every line begins and ends on the same place", [new Set(rows().map(l => r(l.querySelector(".cut")).left)).size, new Set(rows().map(l => r(l.querySelector(".tool:last-child")).right)).size], [1, 1]); is("every time can be read whole", rows().filter(l => l.querySelector(".note").scrollWidth > l.querySelector(".note").clientWidth).map(l => l.textContent), []); await picture("missed-column");
is("a repeating one is one line", /^5 times, last (today|yesterday)/.test(words().find(([t]) => t == "Water the plots")[1]), true);
await click(plate().querySelector(".close")); is("closed, one line stays", [plate().textContent, rows().length], ["3 missed reminders", 0]); await picture("missed-plate");
await click(plate().querySelector(".plate")); is("and opens again", rows().length, 3);

await click(tool(rows().findIndex(l => l.textContent.includes("Aleksandra")), "Remind me tomorrow"));
is("tomorrow is one click", [(await L.get(seeds.id)).remind.at, rows().length], [`${Temporal.Now.plainDateISO().add({ days: 1 }).toString()}T09:00`, 2]);
await click([...document.querySelectorAll("#sennit-message button")].find(b => b.textContent == "Undo")); await until("Undo brings it back", () => rows().length == 3);
await click(tool(words().findIndex(([t]) => t == "Water the plots"), "Done for this time"));
is("a repeating one is only done for this time", (({ state, remind }) => [state, remind.repeat])((await L.list("task")).find(t => t.title == "Water the plots")), ["open", "day"]);
await click(rows().find(l => l.textContent.includes("hut")).querySelector(".two")); await until("a line opens its page", () => gBrowser.selectedBrowser.currentURI.spec == url("Prices"));
await click(tool(words().findIndex(([t]) => t.includes("hut")), "Done")); is("done ends the task", (await L.list("task")).find(t => t.title.includes("hut")).state, "done");
await L.add("task", { title: "Ink", remind: remind(-2) }); await until("two again", () => rows().length == 2); tool(0, "Done").focus(); await L.change((await L.list("task")).find(t => t.title == "Ink"), { remind: null }); await until("one again", () => rows().length == 1);
is("the keyboard stays in the list", !!document.activeElement.closest("#sennit-missed"), true); page.linkedBrowser.focus();
for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) await L.add("task", { title: `Reading ${n} of the plots`, remind: remind(-n) });
await until("ten are still one list", () => rows().length == 10); fits("ten"); await picture("missed-ten");

for (const [name, change, w, h] of [["top", { edge: "top", address: "bar" }, 1280, 800], ["bottom", { edge: "bottom", address: "bar" }, 900, 600], ["rail", { edge: "left", address: "bar", compact: true, hide: "titles" }, 1280, 800], ["right", { edge: "right", address: "bar", compact: false }, 1280, 800], ["small", { edge: "left", address: "column" , hide: "none" }, 760, 480], ["hidden", { edge: "left", address: "bar", compact: true, hide: "both" }, 1280, 800]]) {
  await layout(change, w, h); await wait(300); M.toggle(true); await wait(200); fits(name);
  const column = name == "right" || name == "small"; is(`${name}: the right place`, [!!float(), plate().checkVisibility()], [!column, column]);
  if (bell()) is(`${name}: a bell counts them`, [bell().textContent, r(bell()).bottom <= r(float()).top || r(bell()).top >= r(float()).bottom || r(bell()).right <= r(float()).left], ["10", true]);
  if (name == "rail") is("the number stands inside the bell's button", r(bell().lastChild).right <= r(bell()).right - 4 && r(bell().lastChild).left >= r(bell()).left + 4, true);
  await picture(`missed-${name}`);
}
await layout({ edge: "top", address: "bar", compact: false }, 1280, 800); M.toggle(true); await wait(200);
await click(float().querySelector(".close")); is("closed, the bell stays", [!!float(), bell().textContent], [false, "10"]); await picture("missed-bell");
await click(bell()); is("and opens it", rows().length, 10);
await click([...float().querySelectorAll("button")].find(b => b.textContent == "Dismiss all")); await until("dismissing all takes everything away", () => !float() && !bell());
is("and the tasks stay open", (await L.list("task", { state: "open" })).length, 12);
