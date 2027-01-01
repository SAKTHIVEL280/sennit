// The board for a day or a week: which days and hours, what clashes, and how blocks move. Run with: node tests/day.mjs
import assert from "node:assert/strict";
import { DayRules as D } from "../sennit/modules/DayRules.sys.mjs";
import { ReminderRules as R } from "../sennit/modules/ReminderRules.sys.mjs";

const block = (id, from, to, day = "2027-01-06") => ({ id, day, from: D.minutes(from), to: D.minutes(to) });
assert.deepEqual([D.minutes("09:30"), D.clock(570), D.clock(1440)], [570, "09:30", "24:00"]);

// 6 January 2027 is a Wednesday
assert.deepEqual(D.days("2027-01-06", false), ["2027-01-06", "2027-01-07"]);
assert.deepEqual([D.days("2027-01-06", true)[0], D.days("2027-01-06", true)[6]], ["2027-01-04", "2027-01-10"]);
assert.equal(D.days("2027-01-06", true, 7)[0], "2027-01-03", "a week that begins on Sunday");
assert.equal(D.days("2027-01-10", true)[0], "2027-01-04", "Sunday belongs to the week before it");
assert.deepEqual(D.days("2027-02-28", false), ["2027-02-28", "2027-03-01"]);

assert.deepEqual(D.hours([], []), [7, 21]);
assert.deepEqual(D.hours([block("a", "05:30", "06:00")], [23 * 60 + 30]), [5, 24]);
assert.deepEqual(D.hours([block("a", "20:00", "21:00")], []), [7, 22], "one that ends at the last hour is not cut");

const seminar = block("a", "11:00", "12:30"), call = block("b", "12:00", "13:00"), lunch = block("c", "13:00", "14:00"), other = block("d", "11:00", "13:00", "2027-01-07");
const all = [seminar, call, lunch, other];
assert.deepEqual(all.map(one => D.clash(one, all)?.id ?? ""), ["b", "a", "", ""], "touching ends and other days do not clash");
const lanes = blocks => D.lanes(blocks).map(({ block, at, of }) => `${block.id} ${at + 1}/${of}`);
assert.deepEqual(lanes([lunch, call, seminar]), ["a 1/2", "b 2/2", "c 1/1"]);
assert.deepEqual(lanes([block("a", "09:00", "12:00"), block("b", "09:00", "10:00"), block("c", "10:00", "11:00"), block("d", "10:30", "12:00")]), ["a 1/3", "b 2/3", "c 2/3", "d 3/3"], "a free place is used again");
assert.deepEqual(lanes([]), []);
const short = [block("a", "09:00", "09:15"), block("b", "09:15", "10:00")];
assert.deepEqual([lanes(short), D.lanes(short, 30).map(({ of }) => of)], [["a 1/1", "b 1/1"], [2, 2]], "a short one is drawn longer, and nothing lies over it");

assert.deepEqual(D.move(seminar, 15), { day: "2027-01-06", from: 675, to: 765 });
assert.deepEqual(D.move(seminar, -9999, -1), { day: "2027-01-05", from: 0, to: 90 });
assert.deepEqual(D.move(seminar, 9999, 30), { day: "2027-02-05", from: 1425, to: 1515 }, "it keeps its length and begins on that day, also when it ends after midnight");
assert.deepEqual([D.stretch(seminar, 30), D.stretch(seminar, -9999), D.stretch(seminar, 9999)], [{ to: 780 }, { to: 675 }, { to: 660 + 1440 }], "never longer than a day");

// What stands on a day: past midnight, and again and again
const pieces = (blocks, day) => D.on(blocks, day).map(({ id, day: on, from, to, start, late }) => `${id} ${on} ${D.clock(from)}-${D.clock(to)}${late ? ` from ${start}` : ""}`);
const night = { ...block("n", "22:00", "00:00"), to: 1440 + 360 };
assert.deepEqual([pieces([night], "2027-01-06"), pieces([night], "2027-01-07"), pieces([night], "2027-01-08")], [["n 2027-01-06 22:00-24:00"], ["n 2027-01-07 00:00-06:00 from 2027-01-06"], []]);
assert.deepEqual(pieces([{ ...night, to: 1440 }], "2027-01-07"), [], "one that ends at midnight has nothing on the next day");
const days = (repeat, day, ...asked) => asked.filter(on => D.starts({ day, repeat }, on));
assert.deepEqual(days(undefined, "2027-01-06", "2027-01-05", "2027-01-06", "2027-01-07"), ["2027-01-06"], "a block of an older version has no repeat");
assert.deepEqual(days("day", "2027-01-06", "2027-01-05", "2027-01-06", "2027-01-09"), ["2027-01-06", "2027-01-09"]);
assert.deepEqual(days("workday", "2027-01-09", "2027-01-08", "2027-01-09", "2027-01-10", "2027-01-11", "2027-01-15", "2027-01-16"), ["2027-01-11", "2027-01-15"], "chosen on a Saturday it begins on Monday");
assert.deepEqual(days("week", "2027-03-24", "2027-03-17", "2027-03-30", "2027-03-31", "2027-04-07"), ["2027-03-31", "2027-04-07"], "also over a change of the clocks");
assert.deepEqual(days("month", "2027-01-31", "2027-02-27", "2027-02-28", "2027-03-28", "2027-03-31", "2027-04-30", "2028-02-29"), ["2027-02-28", "2027-03-31", "2027-04-30", "2028-02-29"], "the 31st comes back after a short month");
assert.deepEqual(days("year", "2028-02-29", "2027-02-28", "2029-02-28", "2029-03-01", "2032-02-28", "2032-02-29"), ["2029-02-28", "2032-02-29"]);
assert.deepEqual(["2027-01-08", "2027-01-09", "2027-01-10"].map(D.workday), ["2027-01-08", "2027-01-11", "2027-01-11"]);
const daily = { ...night, repeat: "day", skip: ["2027-01-07"] };
assert.deepEqual([pieces([daily], "2027-01-07"), pieces([daily], "2027-01-08"), pieces([daily], "2027-01-09")], [["n 2027-01-07 00:00-06:00 from 2027-01-06"], ["n 2027-01-08 22:00-24:00"], ["n 2027-01-09 00:00-06:00 from 2027-01-08", "n 2027-01-09 22:00-24:00"]], "a day that is left out takes its night with it");
const early = block("e", "05:00", "07:00", "2027-01-07"), thing = D.on([night, early], "2027-01-07");
assert.deepEqual([D.clash(thing[0], thing)?.id, D.clash(thing[1], thing)?.id], ["e", "n"], "a night clashes with the morning after it");
assert.deepEqual([D.meets(night, [early])?.id, D.meets(early, [night])?.id, D.meets(seminar, [night]), D.meets({ ...seminar, repeat: "week" }, [block("x", "12:00", "13:00", "2027-01-20")])?.id, D.meets({ ...early, day: "2027-02-10" }, [daily])?.id, D.meets({ ...night, id: undefined }, [night])?.id, D.meets(daily, [daily])], ["e", "n", null, "x", "n", "n", null], "what the form warns of");
const weekly = { ...seminar, repeat: "week", skip: ["2027-01-13"] };
assert.deepEqual(D.move(weekly, 15, 1), { day: "2027-01-07", from: 675, to: 765, skip: ["2027-01-14"] }, "what was left out moves along");
assert.deepEqual([D.move({ ...seminar, repeat: "day" }, 15, 1), D.move({ ...seminar, repeat: "workday" }, 0, -3)], [{ day: "2027-01-06", from: 675, to: 765 }, { day: "2027-01-06", from: 660, to: 750 }], "one of every day has no other day to go to");

const water = { id: "w", remind: { at: "2027-03-26T02:30", zone: null, repeat: "day" } }, once = { id: "o", remind: { at: "2027-03-28T18:00", zone: null, repeat: "" } }, tokyo = { id: "t", remind: { at: "2027-03-29T06:00", zone: "Asia/Tokyo", repeat: "" } };
const on = day => D.reminders([water, once, tokyo], day, "Europe/Berlin").map(({ record, at }) => `${record.id} ${D.clock(at)}`);
assert.deepEqual(on("2027-03-25"), []);
assert.deepEqual(on("2027-03-27"), ["w 02:30"]);
assert.deepEqual(on("2027-03-28"), ["w 03:00", "o 18:00", "t 23:00"], "clocks go forward that night, and a city stays a city");
assert.deepEqual(on("2027-03-29"), ["w 02:30"]);

// A block comes on the same days as a reminder with the same repeat. Those rules are older, and count in another way.
let seed = 7;
const chance = most => (seed = (seed * 48271) % 2147483647) % most;
for (let i = 0; i < 300; i++) {
  const repeat = ["", "day", "workday", "week", "month", "year"][i % 6];
  const first = Temporal.PlainDate.from("2026-12-20").add({ days: chance(1500) });
  const asked = first.add({ days: chance(3) ? chance(800) - 5 : chance(4000) });
  for (let days = 0; days < 32; days++) {
    const on = asked.add({ days });
    const from = on.toZonedDateTime("UTC").epochMilliseconds;
    const found = R.next({ at: `${first}T00:00`, zone: null, repeat }, from - 1, "UTC");
    const comes = !!found && found.time == from;
    const block = { id: "x", day: first.toString(), repeat, from: 1380, to: 1500 };
    const isRest = !repeat ? false : repeat == "workday" && on.dayOfWeek > 5;
    assert.equal(D.starts(block, on.toString()), comes && !isRest, `${repeat || "once"} from ${first} on ${on}`);
    assert.equal(D.on([block], on.add({ days: 1 }).toString()).some(({ late }) => late), D.starts(block, on.toString()), "its night follows");
  }
}
console.log("PASS day: days, hours, clashes, places, moves and reminders");

// A repeat that ends, and reminders moved on the board
assert.deepEqual([D.starts({ day: "2027-01-06", repeat: "day", until: "2027-01-08" }, "2027-01-08"), D.starts({ day: "2027-01-06", repeat: "day", until: "2027-01-08" }, "2027-01-09")], [true, false], "the last day counts");
assert.equal(D.starts({ day: "2027-01-06", repeat: "", until: "2027-01-01" }, "2027-01-06"), true, "without a repeat there is no last day");
assert.deepEqual(D.move({ ...seminar, repeat: "week", until: "2027-02-03" }, 0, 1), { day: "2027-01-07", from: 660, to: 750, until: "2027-02-04" }, "the last day moves too");
const moved = (rule, ...way) => D.moveReminder({ zone: null, repeat: "", ...rule }, ...way).at;
assert.deepEqual([moved({ at: "2027-01-06T09:10" }, 15, 1), moved({ at: "2027-01-06T09:00" }, -9999), moved({ at: "2027-01-06T09:00" }, 9999)], ["2027-01-07T09:25", "2027-01-06T00:00", "2027-01-06T23:45"]);
assert.deepEqual([moved({ at: "2027-01-06T09:00", repeat: "day" }, 15, 1), moved({ at: "2027-01-06T09:00", repeat: "week" }, 0, 1)], ["2027-01-06T09:15", "2027-01-07T09:00"], "one of every day stays on its days");
assert.equal(moved({ at: "2027-01-06T00:30", zone: "Asia/Tokyo" }, -60), "2027-01-05T23:30", "midnight in Tokyo is the middle of the day here");
