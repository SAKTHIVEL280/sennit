// What the Library accepts, without a browser. Run with: node tests/library.mjs
import assert from "node:assert/strict";
import { LibraryRules as R } from "../sennit/modules/LibraryRules.sys.mjs";

const bad = (kind, fields, why) => assert.throws(() => R.check(kind, fields), R.Invalid, why);

// Missing fields get their usual value, so a card never has to ask whether one is there.
assert.deepEqual(R.check("note", { text: "Ask about plot 7" }), { text: "Ask about plot 7", title: "", space: null, source: null, pinned: false });
assert.deepEqual(R.check("task", { title: "  Mail the library  " }), { title: "Mail the library", due: null, space: null, source: null, container: null, bookmark: null, remind: null });

// Nothing unknown, wrong or too long gets in.
bad("diary", {}, "an unknown kind");
bad("note", { text: "a", evil: 1 }, "an undeclared field");
bad("note", { text: 3 }, "a number as text");
bad("note", { text: "a".repeat(200001) }, "too long");
bad("note", { text: "a\0b" }, "a zero character");
bad("task", {}, "a task without a title");
bad("task", { title: "   " }, "an empty title");
bad("task", { title: "a", due: "2026-02-30" }, "a day that does not exist");
bad("task", { title: "a", due: "tomorrow" }, "words as a date");
assert.equal(R.check("task", { title: "a", due: "2028-02-29" }).due, "2028-02-29");

// A next step holds the words and which bookmarks they belong to, in the order they were chosen.
assert.deepEqual(R.check("step", { text: " Check the last train \n", bookmarks: ["b2", "b1", "b2"] }), { text: "Check the last train", bookmarks: ["b2", "b1"], space: null, answer: "", points: [], mark: "", width: 0 });
assert.deepEqual(R.check("step", { text: "a", answer: "Twenty\n", points: [{ name: " Price ", answers: ["82", "91"], more: 1 }] }).points, [{ name: "Price", answers: ["82", "91"] }]);
bad("step", { text: "a", points: [{ name: "", answers: [] }] }, "a point without a name");
// A reminder is part of its task or bookmark, with its rule and until when the person was told.
const remind = { at: "2027-01-07T09:00", zone: null, repeat: "", told: 5 };
assert.deepEqual(R.check("task", { title: "Call the lab", remind: { at: remind.at, told: 5 } }).remind, remind);
assert.deepEqual(R.check("bookmark", { guid: "abcdefghijkl", url: "https://site.example/", remind }).remind, remind);
assert.equal(R.check("task", { title: "a" }).remind, null);
for (const [wrong, why] of [[{ at: "2027-02-30T09:00" }, "a day that does not exist"], [{ repeat: "hour" }, "a repeat nobody knows"], [{ zone: "Middle/Earth" }, "a city that does not exist"], [{ at: undefined }, "no time"], [{ told: -1 }, "told before all time"]]) {
  bad("task", { title: "a", remind: { ...remind, ...wrong } }, why);
}
bad("task", { title: "a", remind: "tomorrow" }, "words instead of a rule");
const block = { title: "Seminar", day: "2027-01-06", from: 660, to: 750 };
assert.deepEqual(R.check("block", block), { ...block, space: null, repeat: "", skip: [], until: null });
for (const wrong of [{ to: 660 }, { from: 750.5 }, { to: 660 + 1441 }, { from: 1440, to: 1500 }, { repeat: "hour" }, { skip: ["2027-02-30"] }, { skip: "2027-01-06" }, { day: "2027-02-30" }, { until: "2027-02-30" }, { title: " " }]) {
  bad("block", { ...block, ...wrong }, JSON.stringify(wrong));
}
assert.deepEqual(R.check("block", { ...block, from: 1320, to: 1800, repeat: "week", skip: ["2027-01-20", "2027-01-13", "2027-01-20"], until: "2027-06-30" }), { ...block, from: 1320, to: 1800, space: null, repeat: "week", skip: ["2027-01-13", "2027-01-20"], until: "2027-06-30" }, "a night that repeats");
bad("step", { text: "a", width: -1 }, "a width below nothing");
bad("step", { text: "a", width: "390" }, "a width that is a word");
bad("step", { text: "a", points: ["Price"] }, "a point that is only a word");
bad("step", { text: "a", points: [{ name: "Price", answers: ["1", "2", "3"] }] }, "three answers for two pages");
bad("step", { bookmarks: ["b1"] }, "a next step without words");
bad("step", { text: "  " }, "a next step of spaces");
bad("step", { text: "a".repeat(2001) }, "a long next step");
bad("step", { text: "a", bookmarks: ["https://site.example/"] }, "an address in place of a bookmark");

// Addresses: ordinary websites only, and never with a password inside.
for (const source of ["javascript:alert(1)", "file:///etc/passwd", "about:config", "https://ana:secret@site.example/", "not an address", "data:text/html,x"]) {
  bad("note", { text: "a", source }, source);
}
assert.equal(R.check("note", { text: "a", source: "https://site.example/a?b=1#c" }).source, "https://site.example/a?b=1#c");

// Wrong types and limits of ids, lists, addresses and of the fields themselves.
bad("note", { text: "a", space: 7 }, "a number as an id");
bad("note", { text: "a", space: "a b" }, "an id with a space");
bad("note", { text: "a", space: "a".repeat(65) }, "a long id");
bad("note", { text: "a", source: 7 }, "a number as an address");
bad("note", { text: "a", source: `https://site.example/${"a".repeat(8200)}` }, "a long address");
bad("note", { text: "a", pinned: "yes" }, "words as yes or no");
bad("habit", { title: "a", days: "2026-12-24" }, "a word as a list");
bad("habit", { title: "a", days: Array(20001).fill("2026-12-24") }, "a long list");
for (const fields of [null, undefined, [], "text"]) {
  bad("note", fields, `${JSON.stringify(fields)} as the fields`);
}

// Habits count each day once and in order.
assert.deepEqual(R.check("habit", { title: "Read", days: ["2026-12-24", "2026-12-01", "2026-12-24"] }).days, ["2026-12-01", "2026-12-24"]);
bad("habit", { title: "Read", days: ["2026-13-01"] }, "a month that does not exist");

// Changing keeps what was not named.
assert.deepEqual(R.merge("task", R.check("task", { title: "a", due: "2026-12-24" }), { title: "b" }).due, "2026-12-24");

// An export with one id twice: the second would destroy the first.
const twin = (kind, fields) => ({ id: "same", kind, state: "open", created: 1, changed: 1, ...fields });
const read = R.readExport(JSON.stringify({ format: "sennit-library", version: 1, records: [twin("note", { text: "mine" }), twin("task", { title: "other" })] }));
assert.deepEqual([read.records.map(r => r.text), read.refused], [["mine"], 1]);

// Links that may carry a login are shown before they are saved.
for (const [url, private_] of [["https://site.example/a?page=2#part", 0], ["https://site.example/reset?token=ab12", 1], ["https://site.example/?access_token=x", 1], ["https://site.example/#id_token=x", 1], ["https://site.example/?SID=x", 1], ["https://site.example/keyboards?q=token", 0], ["https://site.example/?X-Amz-Signature=x", 1], ["https://site.example/?monkey=1", 0]]) {
  assert.equal(R.looksPrivate(url), !!private_, url);
}

// Which states follow each other.
for (const [from, to, ok] of [["open", "done", 1], ["open", "archived", 1], ["done", "archived", 1], ["done", "open", 1], ["archived", "open", 1], ["archived", "done", 0], ["open", "open", 0], ["open", "gone", 0]]) {
  assert.equal(R.canGo(from, to), !!ok, `${from} to ${to}`);
}

// Search ignores case and accents and needs every word.
const note = R.check("note", { text: "Die Prüfung im CAFÉ: sample sizes" });
assert.ok(R.matches(note, "cafe SAMPLE") && R.matches(note, "prufung"));
assert.ok(!R.matches(note, "cafe tractor"));
console.log("PASS Library rules: fields, addresses, dates, states and search");
