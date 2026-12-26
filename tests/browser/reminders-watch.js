// The watch over reminders: what is due, what Windows is told, and that finishing, deleting and undoing include it. docs/home.md.
const { Reminders } = ChromeUtils.importESModule("resource:///modules/sennit/Reminders.sys.mjs");
const L = gSennit.library.store, MARK = "zebra-quartz-marker";
const local = ms => Temporal.Instant.fromEpochMilliseconds(ms).toZonedDateTimeISO(Temporal.Now.timeZoneId()).toPlainDateTime().toString({ smallestUnit: "minute" });
const HOUR = 36e5, now = Date.now(), rule = (hours, repeat = "") => ({ at: local(now + hours * HOUR), zone: null, repeat });
const comes = async (test, ms = 5000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(50)) if (test()) return true; return false; };
const fresh = async id => (await L.get(id));
const dueNow = () => Reminders.due.map(({ record, count }) => `${record.title.replace(MARK, "").trim()} ${count}`);

const held = new Map([["r000000000000-other-profile", 1], ["timer-1", 1]]), said = [];
Object.defineProperty(Reminders, "alerts", { configurable: true, value: { allowed: true, waiting: () => [...held.keys()], schedule: (tag, text, time) => { if (tag.length > 64 || time <= Date.now()) throw new Error("refused"); held.set(tag, time); said.push(text); }, cancel: tag => held.delete(tag) } });
const mine = () => [...held.keys()].filter(t => /^r/.test(t) && !t.startsWith("r0000"));
await Reminders.start();
is("nothing is due at first", [Reminders.due, mine()], [[], []]);

let told = 0; const stop = Reminders.listen(() => told++);
let task = (await L.add("task", { title: `${MARK} Call the lab` })).record;
({ record: task } = await Reminders.set(task, rule(2)));
is("Windows holds one alert", await comes(() => mine().length == 1), true);
is("for that time", Math.abs([...held].find(([t]) => t == mine()[0])[1] - now - 2 * HOUR) < 60000, true);
is("its words and its tag say nothing about the task", [said, mine().some(t => t.includes(MARK) || t.length > 64)], [["Reminder"], false]);

const { undo } = await L.change(task, { state: "done" });
is("a finished task takes its alert back", await comes(() => !mine().length), true);
is("and opening it again brings none", await (async () => { const again = await L.change(await fresh(task.id), { state: "open" }); await wait(300); const r = [again.record.remind, mine()]; await again.undo(); return r; })(), [null, []]);
await L.change(await fresh(task.id), { state: "open" }); task = (await Reminders.set(await fresh(task.id), rule(2))).record;
const end = await L.change(task, { state: "done" }); await end.undo();
is("but undo does", await comes(() => mine().length == 1), true);
const gone = await L.remove(await fresh(task.id));
is("a deleted task takes it back too", await comes(() => !mine().length), true);
await gone.undo(); await comes(() => mine().length == 1);
await Reminders.set(await fresh(task.id), null);
is("and so does removing only the reminder", [await comes(() => !mine().length), (await fresh(task.id)).state], [true, "open"]);

let water = (await L.add("task", { title: `${MARK} Water the plots`, remind: { ...rule(-24 * 3, "day"), told: 0 } })).record;
await L.add("task", { title: `${MARK} Order seeds`, remind: { ...rule(-5), told: 0 } });
await L.add("task", { title: `${MARK} Old and seen`, remind: { ...rule(-5), told: now } });
is("missed ones are one line each, the oldest first", [await comes(() => Reminders.due.length == 2), dueNow()], [true, ["Order seeds 1", "Water the plots 4"]]);
is("a repeating one is with Windows for a week", mine().length, 7);
is("the windows were told", told > 0, true);

const away = await Reminders.dismiss(Reminders.due.map(d => d.record));
is("dismissing empties the list", [await comes(() => !Reminders.due.length), (await L.list("task", { state: "open" })).length], [true, 4]);
is("and a repeating one comes again", [(await fresh(water.id)).remind.repeat, mine().length], ["day", 7]);
await away.undo();
is("undo brings the list back", [await comes(() => Reminders.due.length == 2), dueNow()], [true, ["Order seeds 1", "Water the plots 4"]]);
is("alerts of the timer and of another profile stay", [held.has("timer-1"), held.has("r000000000000-other-profile")], [true, true]);
await L.clear();
is("clearing everything takes all of them back", [await comes(() => !Reminders.due.length && !mine().length)], [true]);

// Seen in Windows on 26 December 2026: Sennit took the alert back in the moment it was due, so nobody in another program heard of it.
const front = value => Object.defineProperty(Reminders, "inFront", { configurable: true, value }), soon = (await L.add("task", { title: "Soon" })).record;
front(true); await Reminders.set(soon, rule(2)); await comes(() => mine().length == 1); const late = `${mine()[0].split("-")[0]}-late-${(Date.now() - 1000).toString(36)}`; held.set(late, 1); await Reminders.set(await fresh(soon.id), rule(3));
is("in front, Sennit tells it alone", [await comes(() => !held.has(late)), mine().length], [true, 1]); front(false);
await Reminders.set(await fresh(soon.id), { at: local(Math.ceil((Date.now() + 1000) / 60000) * 60000), zone: null, repeat: "" });
is("a reminder comes by itself when its minute begins", await comes(() => Reminders.due.length == 1, 64000), true);
is("behind another program, the alert of Windows still comes", mine().length, 1);
stop();
