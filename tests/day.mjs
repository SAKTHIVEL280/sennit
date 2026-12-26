// The board for a day or a week: which days and hours, what clashes, and how blocks move. Run with: node tests/day.mjs
import assert from "node:assert/strict";
import { DayRules as D } from "../sennit/modules/DayRules.sys.mjs";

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
assert.deepEqual(D.move(seminar, 9999, 30), { day: "2027-02-05", from: 1350, to: 1440 }, "it keeps its length at the end of the day");
assert.deepEqual([D.stretch(seminar, 30), D.stretch(seminar, -9999), D.stretch(seminar, 9999)], [{ to: 780 }, { to: 675 }, { to: 1440 }]);

const water = { id: "w", remind: { at: "2027-03-26T02:30", zone: null, repeat: "day" } }, once = { id: "o", remind: { at: "2027-03-28T18:00", zone: null, repeat: "" } }, tokyo = { id: "t", remind: { at: "2027-03-29T06:00", zone: "Asia/Tokyo", repeat: "" } };
const on = day => D.reminders([water, once, tokyo], day, "Europe/Berlin").map(({ record, at }) => `${record.id} ${D.clock(at)}`);
assert.deepEqual(on("2027-03-25"), []);
assert.deepEqual(on("2027-03-27"), ["w 02:30"]);
assert.deepEqual(on("2027-03-28"), ["w 03:00", "o 18:00", "t 23:00"], "clocks go forward that night, and a city stays a city");
assert.deepEqual(on("2027-03-29"), ["w 02:30"]);
console.log("PASS day: days, hours, clashes, places, moves and reminders");
