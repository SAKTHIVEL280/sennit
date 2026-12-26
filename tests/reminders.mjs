// When a reminder is due: clock changes, repeats, travel and a long sleep. Run with: node tests/reminders.mjs
import assert from "node:assert/strict";
import { ReminderRules as R } from "../sennit/modules/ReminderRules.sys.mjs";

const utc = text => Date.parse(`${text}:00Z`);
const day = (at, zone, repeat = "") => ({ at, zone, repeat });
const at = found => found && [new Date(found.time).toISOString().slice(0, 16), found.local, found.clock];

// Clocks go forward: 02:30 does not exist in Berlin on 28 March 2027. The next time that does is 03:00.
assert.deepEqual(at(R.first(day("2027-03-28T02:30", "Europe/Berlin"))), ["2027-03-28T01:00", "2027-03-28T03:00", "skipped"]);
// Clocks go back: 02:30 comes twice on 31 October 2027. The first one counts, and it is labeled.
assert.deepEqual(at(R.first(day("2027-10-31T02:30", "Europe/Berlin"))), ["2027-10-31T00:30", "2027-10-31T02:30", "twice"]);
assert.deepEqual(at(R.first(day("2027-06-01T09:00", "Europe/Berlin"))), ["2027-06-01T07:00", "2027-06-01T09:00", ""]);
// Lord Howe Island moves its clocks by half an hour only.
assert.deepEqual(at(R.first(day("2027-10-03T02:10", "Australia/Lord_Howe"))), ["2027-10-02T15:30", "2027-10-03T02:30", "skipped"]);

// Every day at 02:30 over both changes: one alert a day, and back at 02:30 the day after
const daily = day("2027-03-26T02:30", "Europe/Berlin", "day");
const run = (rule, from, n) => { const out = []; let t = from; while (out.length < n) { const f = R.next(rule, t); out.push(f.local + (f.clock && ` ${f.clock}`)); t = f.time; } return out; };
assert.deepEqual(run(daily, 0, 4), ["2027-03-26T02:30", "2027-03-27T02:30", "2027-03-28T03:00 skipped", "2027-03-29T02:30"]);
assert.deepEqual(run(daily, utc("2027-10-29T23:00"), 3), ["2027-10-30T02:30", "2027-10-31T02:30 twice", "2027-11-01T02:30"]);
assert.deepEqual(R.next(daily, utc("2027-10-31T00:30")).local, "2027-11-01T02:30", "the second 02:30 of that night is not another alert");

// Repeats
assert.deepEqual(run(day("2027-01-08T09:00", "Europe/Berlin", "workday"), 0, 3), ["2027-01-08T09:00", "2027-01-11T09:00", "2027-01-12T09:00"]);
assert.deepEqual(run(day("2027-01-09T09:00", "Europe/Berlin", "workday"), 0, 1), ["2027-01-11T09:00"], "begun on a Saturday");
assert.deepEqual(run(day("2027-01-08T09:00", "Europe/Berlin", "week"), 0, 2), ["2027-01-08T09:00", "2027-01-15T09:00"]);
assert.deepEqual(run(day("2027-01-31T09:00", "Europe/Berlin", "month"), 0, 4), ["2027-01-31T09:00", "2027-02-28T09:00", "2027-03-31T09:00", "2027-04-30T09:00"], "the 31st is the last day of short months, and comes back");
assert.deepEqual(run(day("2028-02-29T09:00", "Europe/Berlin", "year"), 0, 2), ["2028-02-29T09:00", "2029-02-28T09:00"]);
assert.equal(R.next(day("2027-01-08T09:00", "Europe/Berlin"), utc("2027-01-08T08:00")), null, "one that does not repeat has no next one");
// Many years later it answers at once, without walking through every day.
const began = performance.now();
assert.equal(R.next(day("1970-01-01T09:00", "Europe/Berlin", "day"), utc("2099-05-05T12:00")).local, "2099-05-06T09:00");
assert.ok(performance.now() - began < 100);

// "Every day at 9 here" goes along on a journey. A meeting fixed to a city does not.
assert.deepEqual(at(R.first(day("2027-01-08T09:00", null), "America/New_York")), ["2027-01-08T14:00", "2027-01-08T09:00", ""]);
assert.deepEqual(at(R.first(day("2027-01-08T09:00", null), "Asia/Tokyo")), ["2027-01-08T00:00", "2027-01-08T09:00", ""]);
assert.deepEqual(at(R.first(day("2027-01-08T09:00", "Europe/Berlin"), "Asia/Tokyo")), ["2027-01-08T08:00", "2027-01-08T09:00", ""]);

// The PC slept: seven alerts were missed, and the list has one line
const seven = R.missed(day("2027-01-01T09:00", "Europe/Berlin", "day"), utc("2027-01-01T08:00"), utc("2027-01-08T10:00"));
assert.deepEqual([seven.count, seven.last.local], [7, "2027-01-08T09:00"]);
assert.equal(R.missed(day("2027-01-08T09:00", "Europe/Berlin"), utc("2027-01-08T07:00"), utc("2027-01-08T08:00")).count, 1, "due this moment");
assert.equal(R.missed(day("2027-01-08T09:00", "Europe/Berlin"), utc("2027-01-08T07:00"), utc("2027-01-08T07:59")), null, "not yet");
assert.equal(R.missed(day("2027-01-08T09:00", "Europe/Berlin", "week"), utc("2027-01-08T08:00"), utc("2027-01-14T08:00")), null, "already told");
for (const [repeat, latest] of [["day", "2027-01-08"], ["workday", "2027-01-08"], ["week", "2027-01-04"], ["month", "2027-01-01"]]) {
  const many = R.missed(day("1990-01-01T09:00", "Europe/Berlin", repeat), 0, utc("2027-01-08T10:00"));
  assert.deepEqual([many.count, many.last.local], [100, `${latest}T09:00`], `it stops counting at 100 and still knows the latest: ${repeat}`);
}

// What was saved is checked
assert.deepEqual(R.check({ at: "2027-01-08T09:00", zone: null, repeat: "" }), { at: "2027-01-08T09:00", zone: null, repeat: "" });
for (const wrong of [{}, null, { at: "2027-02-30T09:00" }, { at: "2027-01-08" }, { at: "2027-01-08T25:00" }, { at: "2027-01-08T09:00Z" }, { at: "2027-01-08T09:00", zone: "Mars/Base" }, { at: "2027-01-08T09:00", zone: "+01:00" }, { at: "2027-01-08T09:00", repeat: "hour" }, { at: "2027-01-08T09:00", repeat: "toString" }, { at: "9999-01-08T09:00" }]) assert.equal(R.check(wrong), null, JSON.stringify(wrong));
// The ready times. 10:24 on Wednesday, 6 January 2027 in Berlin
const ready = (time, zone = "Europe/Berlin") => R.ready(utc(time), zone).map(({ key, rule }) => `${key} ${rule.at}${rule.zone ?? ""}`);
assert.deepEqual(ready("2027-01-06T09:24"), ["hour 2027-01-06T11:24", "evening 2027-01-06T18:00", "morning 2027-01-07T09:00", "monday 2027-01-11T09:00"]);
assert.deepEqual(ready("2027-01-06T16:30"), ["hour 2027-01-06T18:30", "morning 2027-01-07T09:00", "monday 2027-01-11T09:00"], "an evening that is less than an hour away is not offered");
assert.deepEqual(ready("2027-01-10T09:00"), ["hour 2027-01-10T11:00", "evening 2027-01-10T18:00", "morning 2027-01-11T09:00", "monday 2027-01-18T09:00"], "on a Sunday, tomorrow and next Monday are two days");
assert.deepEqual(ready("2027-01-11T09:00")[3], "monday 2027-01-18T09:00", "on a Monday it is the next one");
assert.deepEqual(ready("2027-01-06T23:30", "UTC"), ["hour 2027-01-07T00:30", "morning 2027-01-07T09:00", "monday 2027-01-11T09:00"]);
// 02:10 before the clocks go back: in one hour it is 02:10 again, and the rule must mean the second one.
for (const [now, wanted] of [["2027-10-31T00:10", "2027-10-31T01:10"], ["2027-03-28T00:30", "2027-03-28T01:30"], ["2027-06-01T09:24", "2027-06-01T10:24"]]) {
  assert.equal(R.first(R.ready(utc(now), "Europe/Berlin")[0].rule, "Europe/Berlin").time, utc(wanted), `in 1 hour from ${now}`);
}
for (const { rule } of R.ready(utc("2027-01-06T09:24"), "Europe/Berlin")) assert.deepEqual(R.check(rule), rule);

console.log("PASS reminders: clock changes, repeats, travel and missed ones");
